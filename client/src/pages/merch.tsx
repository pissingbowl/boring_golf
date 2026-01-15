import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { 
  Shirt, 
  Plus, 
  Download,
  Clock,
  CheckCircle2,
  Package,
  AlertCircle,
  ShoppingBag,
  Users,
  Calendar
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import { format, differenceInDays, differenceInHours, isPast } from "date-fns";
import type { Trip, MerchOrder, GuestMerch, Guest, InsertMerchOrder } from "@shared/schema";

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  collecting: { label: "Collecting Sizes", variant: "secondary" },
  ordered: { label: "Ordered", variant: "default" },
  shipped: { label: "Shipped", variant: "default" },
  delivered: { label: "Delivered", variant: "outline" },
  staged: { label: "Staged", variant: "outline" }
};

const sizeOptions = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];

interface MerchFormData {
  designName: string;
  deadline: string;
  notes: string;
}

function DeadlineCountdown({ deadline }: { deadline: Date | null }) {
  if (!deadline) return null;
  
  const deadlineDate = new Date(deadline);
  const isDeadlinePast = isPast(deadlineDate);
  const daysLeft = differenceInDays(deadlineDate, new Date());
  const hoursLeft = differenceInHours(deadlineDate, new Date()) % 24;

  if (isDeadlinePast) {
    return (
      <div className="flex items-center gap-2 text-destructive" data-testid="deadline-past">
        <AlertCircle className="h-4 w-4" />
        <span className="text-sm font-medium">Deadline passed</span>
      </div>
    );
  }

  return (
    <div className="text-center" data-testid="deadline-countdown">
      <div className="flex items-center justify-center gap-4">
        <div className="text-center">
          <span className="block text-2xl font-serif font-medium" style={{ color: 'var(--bg-primary)' }}>
            {daysLeft}
          </span>
          <span className="text-xs text-muted-foreground uppercase tracking-wide">Days</span>
        </div>
        <span className="text-xl text-muted-foreground">:</span>
        <div className="text-center">
          <span className="block text-2xl font-serif font-medium" style={{ color: 'var(--bg-primary)' }}>
            {hoursLeft}
          </span>
          <span className="text-xs text-muted-foreground uppercase tracking-wide">Hours</span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-2">Until collection deadline</p>
    </div>
  );
}

function MerchForm({
  initialData,
  onSubmit,
  onCancel
}: {
  initialData?: Partial<MerchFormData>;
  onSubmit: (data: MerchFormData) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<MerchFormData>({
    designName: initialData?.designName || "",
    deadline: initialData?.deadline || "",
    notes: initialData?.notes || ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="designName" className="text-sm font-medium">Product Name</Label>
        <Input
          id="designName"
          value={formData.designName}
          onChange={(e) => setFormData(d => ({ ...d, designName: e.target.value }))}
          placeholder="e.g., Classic Tournament Polo"
          required
          data-testid="input-merch-name"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="deadline" className="text-sm font-medium">Collection Deadline</Label>
        <Input
          id="deadline"
          type="datetime-local"
          value={formData.deadline}
          onChange={(e) => setFormData(d => ({ ...d, deadline: e.target.value }))}
          data-testid="input-merch-deadline"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes" className="text-sm font-medium">Description</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData(d => ({ ...d, notes: e.target.value }))}
          placeholder="Product details, fabric, vendor information..."
          className="resize-none min-h-[100px]"
          data-testid="input-merch-notes"
        />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="ghost" onClick={onCancel} data-testid="button-cancel-merch">
          Cancel
        </Button>
        <Button 
          type="submit" 
          data-testid="button-save-merch"
          style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--bg-primary)' }}
          className="hover:opacity-90"
        >
          Add Product
        </Button>
      </div>
    </form>
  );
}

function SizeMatrix({ guests }: { guests: Guest[] }) {
  const sizeCounts: Record<string, number> = {};
  sizeOptions.forEach(size => { sizeCounts[size] = 0; });

  guests.forEach(guest => {
    if (guest.tshirtSize && sizeOptions.includes(guest.tshirtSize)) {
      sizeCounts[guest.tshirtSize] = (sizeCounts[guest.tshirtSize] || 0) + 1;
    }
  });

  const total = Object.values(sizeCounts).reduce((sum, count) => sum + count, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium" style={{ fontFamily: 'var(--font-serif)' }}>Size Distribution</h4>
        <span className="text-xs text-muted-foreground">{total} orders</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {sizeOptions.map(size => (
          <div 
            key={size} 
            className={`text-center px-3 py-2 rounded-md border ${
              sizeCounts[size] > 0 ? 'bg-card border-border' : 'bg-muted/30 border-transparent'
            }`}
            data-testid={`size-count-${size}`}
          >
            <p className="text-xs text-muted-foreground">{size}</p>
            <p className="text-sm font-medium tabular-nums">{sizeCounts[size]}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function MemberOrderStatus({ guests, merchOrders }: { guests: Guest[]; merchOrders: MerchOrder[] }) {
  const guestsWithSizes = guests.filter(g => g.tshirtSize);
  const guestsWithoutSizes = guests.filter(g => !g.tshirtSize);

  if (guests.length === 0) return null;

  return (
    <Card className="bg-white shadow-sm" data-testid="member-order-status">
      <CardContent className="p-6">
        <h3 className="text-lg font-medium mb-4" style={{ fontFamily: 'var(--font-serif)' }}>
          Member Orders
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Orders Submitted</span>
            <span className="font-medium">{guestsWithSizes.length} / {guests.length}</span>
          </div>
          <Progress value={(guestsWithSizes.length / Math.max(guests.length, 1)) * 100} className="h-2" />
          
          {guestsWithSizes.length > 0 && (
            <div className="pt-4 border-t">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-3">Completed</p>
              <div className="flex flex-wrap gap-2">
                {guestsWithSizes.map(guest => (
                  <Badge 
                    key={guest.id} 
                    variant="secondary"
                    className="gap-1"
                    data-testid={`guest-ordered-${guest.id}`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {guest.name} ({guest.tshirtSize})
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {guestsWithoutSizes.length > 0 && merchOrders.some(o => o.status === "collecting") && (
            <div className="pt-4 border-t">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-3">Awaiting Response</p>
              <div className="flex flex-wrap gap-2">
                {guestsWithoutSizes.map(guest => (
                  <Badge 
                    key={guest.id} 
                    variant="outline"
                    className="gap-1"
                    data-testid={`guest-pending-${guest.id}`}
                  >
                    <Clock className="h-3 w-3" />
                    {guest.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ProductCard({
  order,
  guests,
  onStatusChange,
  onExportCSV
}: {
  order: MerchOrder;
  guests: Guest[];
  onStatusChange: (status: MerchOrder["status"]) => void;
  onExportCSV: () => void;
}) {
  const status = statusConfig[order.status || "collecting"];
  const guestsWithSizes = guests.filter(g => g.tshirtSize).length;
  const progress = (guestsWithSizes / Math.max(guests.length, 1)) * 100;

  return (
    <Card className="bg-white shadow-sm overflow-hidden" data-testid={`product-card-${order.id}`}>
      <CardContent className="p-0">
        <div className="aspect-[4/3] bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center border-b">
          <div className="w-24 h-24 rounded-full bg-white/80 flex items-center justify-center shadow-inner">
            <Shirt className="h-12 w-12" style={{ color: 'var(--bg-primary)' }} />
          </div>
        </div>
        
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 
                className="text-lg font-medium leading-tight" 
                style={{ fontFamily: 'var(--font-serif)' }}
                data-testid={`product-name-${order.id}`}
              >
                {order.designName}
              </h3>
              {order.deadline && (
                <p className="text-xs text-muted-foreground mt-1">
                  Due {format(new Date(order.deadline), "MMM d, yyyy")}
                </p>
              )}
            </div>
            <Badge variant={status.variant} data-testid={`product-status-${order.id}`}>
              {status.label}
            </Badge>
          </div>

          {order.notes && (
            <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`product-description-${order.id}`}>
              {order.notes}
            </p>
          )}

          <SizeMatrix guests={guests} />

          <div className="flex items-center justify-between text-sm pt-2">
            <span className="text-muted-foreground">Collection Progress</span>
            <span className="font-medium">{guestsWithSizes}/{guests.length}</span>
          </div>
          <Progress value={progress} className="h-1.5" />

          <div className="flex items-center gap-2 pt-3 border-t">
            <Select value={order.status || "collecting"} onValueChange={(v) => onStatusChange(v as MerchOrder["status"])}>
              <SelectTrigger className="flex-1" data-testid={`select-status-${order.id}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(statusConfig).map(([key, config]) => (
                  <SelectItem key={key} value={key}>{config.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button 
              variant="outline" 
              size="icon" 
              onClick={onExportCSV}
              data-testid={`button-export-${order.id}`}
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SummaryStats({ merchOrders, guests }: { merchOrders: MerchOrder[]; guests: Guest[] }) {
  const totalProducts = merchOrders.length;
  const ordersPlaced = guests.filter(g => g.tshirtSize).length;
  const collectingOrders = merchOrders.filter(o => o.status === "collecting");
  const nextDeadline = collectingOrders
    .filter(o => o.deadline)
    .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())[0];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4" data-testid="summary-stats">
      <Card className="bg-white shadow-sm">
        <CardContent className="p-5">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'rgba(201, 162, 39, 0.12)' }}
            >
              <Package className="h-5 w-5" style={{ color: 'var(--bg-accent)' }} />
            </div>
            <div>
              <p className="text-2xl font-serif font-medium" style={{ color: 'var(--bg-primary)' }} data-testid="stat-total-products">
                {totalProducts}
              </p>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Products</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white shadow-sm">
        <CardContent className="p-5">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'rgba(26, 47, 35, 0.08)' }}
            >
              <Users className="h-5 w-5" style={{ color: 'var(--bg-primary)' }} />
            </div>
            <div>
              <p className="text-2xl font-serif font-medium" style={{ color: 'var(--bg-primary)' }} data-testid="stat-orders-placed">
                {ordersPlaced}
              </p>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Orders Placed</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white shadow-sm">
        <CardContent className="p-5">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'rgba(201, 162, 39, 0.12)' }}
            >
              <Calendar className="h-5 w-5" style={{ color: 'var(--bg-accent)' }} />
            </div>
            <div className="flex-1">
              {nextDeadline?.deadline ? (
                <DeadlineCountdown deadline={new Date(nextDeadline.deadline)} />
              ) : (
                <>
                  <p className="text-2xl font-serif font-medium" style={{ color: 'var(--bg-primary)' }} data-testid="stat-no-deadline">—</p>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">No Deadline Set</p>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function EmptyState({ onAddProduct }: { onAddProduct: () => void }) {
  return (
    <Card className="bg-white shadow-sm" data-testid="empty-state">
      <CardContent className="flex flex-col items-center justify-center py-16 px-8">
        <div 
          className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
          style={{ backgroundColor: 'rgba(26, 47, 35, 0.06)' }}
        >
          <Shirt className="h-10 w-10" style={{ color: 'var(--bg-primary)', opacity: 0.4 }} />
        </div>
        <h3 
          className="text-xl font-medium mb-2" 
          style={{ fontFamily: 'var(--font-serif)', color: 'var(--bg-primary)' }}
        >
          No Products Yet
        </h3>
        <p className="text-sm text-muted-foreground text-center mb-6 max-w-sm">
          Add your first merchandise item to begin collecting sizes from your members.
        </p>
        <Button 
          onClick={onAddProduct} 
          data-testid="button-add-first-product"
          style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--bg-primary)' }}
          className="hover:opacity-90"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Your First Product
        </Button>
      </CardContent>
    </Card>
  );
}

export default function Merch() {
  const [selectedTripId, setSelectedTripId] = useState<string>("");
  const [isAddingProduct, setIsAddingProduct] = useState(false);

  const { data: trips = [], isLoading: tripsLoading } = useQuery<Trip[]>({
    queryKey: ["/api/trips"]
  });

  const { data: merchOrders = [], isLoading: merchLoading } = useQuery<MerchOrder[]>({
    queryKey: ["/api/trips", selectedTripId, "merch"],
    enabled: !!selectedTripId
  });

  const { data: guestMerch = [] } = useQuery<GuestMerch[]>({
    queryKey: ["/api/trips", selectedTripId, "guest-merch"],
    enabled: !!selectedTripId
  });

  const { data: guests = [] } = useQuery<Guest[]>({
    queryKey: ["/api/trips", selectedTripId, "guests"],
    enabled: !!selectedTripId
  });

  const addMerchOrderMutation = useMutation({
    mutationFn: async (order: InsertMerchOrder) => {
      return apiRequest("POST", `/api/trips/${selectedTripId}/merch`, order);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "merch"] });
    }
  });

  const updateMerchOrderMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<MerchOrder> }) => {
      return apiRequest("PATCH", `/api/merch/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "merch"] });
    }
  });

  const handleAddProduct = (data: MerchFormData) => {
    addMerchOrderMutation.mutate({
      tripId: selectedTripId,
      designName: data.designName,
      deadline: data.deadline ? new Date(data.deadline) : null,
      notes: data.notes || null,
      status: "collecting",
      items: null,
      sizeRuns: null,
      cost: null
    });
    setIsAddingProduct(false);
  };

  const handleExportCSV = (order: MerchOrder) => {
    const rows = [["Name", "Email", "T-Shirt Size", "Hat Size"]];
    guests.forEach(guest => {
      rows.push([
        guest.name,
        guest.email || "",
        guest.tshirtSize || "",
        guest.hatSize || ""
      ]);
    });
    
    const csvContent = rows.map(row => row.map(cell => `"${cell}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${order.designName.replace(/\s+/g, "_")}_sizes.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (tripsLoading) {
    return (
      <div className="p-6 md:p-8 space-y-6" style={{ backgroundColor: 'var(--bg-background)', minHeight: '100vh' }}>
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div 
      className="p-6 md:p-8 space-y-8" 
      style={{ backgroundColor: 'var(--bg-background)', minHeight: '100vh' }}
      data-testid="merch-page"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 
            className="text-3xl font-medium tracking-tight" 
            style={{ fontFamily: 'var(--font-serif)', color: 'var(--bg-primary)' }}
            data-testid="page-title"
          >
            Merchandise
          </h1>
          <p className="text-muted-foreground mt-1">Curated apparel for your trip</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Select value={selectedTripId} onValueChange={setSelectedTripId}>
            <SelectTrigger className="w-56 bg-white" data-testid="select-trip">
              <SelectValue placeholder="Select a trip" />
            </SelectTrigger>
            <SelectContent>
              {trips.map(trip => (
                <SelectItem key={trip.id} value={trip.id}>{trip.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedTripId && (
            <Dialog open={isAddingProduct} onOpenChange={setIsAddingProduct}>
              <DialogTrigger asChild>
                <Button 
                  data-testid="button-add-product"
                  style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--bg-primary)' }}
                  className="hover:opacity-90"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Product
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle style={{ fontFamily: 'var(--font-serif)' }}>Add New Product</DialogTitle>
                </DialogHeader>
                <MerchForm
                  onSubmit={handleAddProduct}
                  onCancel={() => setIsAddingProduct(false)}
                />
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {!selectedTripId ? (
        <Card className="bg-white shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
              style={{ backgroundColor: 'rgba(26, 47, 35, 0.06)' }}
            >
              <ShoppingBag className="h-8 w-8" style={{ color: 'var(--bg-primary)', opacity: 0.4 }} />
            </div>
            <h3 
              className="text-lg font-medium mb-1" 
              style={{ fontFamily: 'var(--font-serif)', color: 'var(--bg-primary)' }}
            >
              Select a Trip
            </h3>
            <p className="text-sm text-muted-foreground">Choose a trip to manage merchandise</p>
          </CardContent>
        </Card>
      ) : merchLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Skeleton className="h-80" />
            <Skeleton className="h-80" />
          </div>
        </div>
      ) : merchOrders.length === 0 ? (
        <EmptyState onAddProduct={() => setIsAddingProduct(true)} />
      ) : (
        <div className="space-y-8">
          <SummaryStats merchOrders={merchOrders} guests={guests} />

          <div>
            <h2 
              className="text-xl font-medium mb-4" 
              style={{ fontFamily: 'var(--font-serif)', color: 'var(--bg-primary)' }}
              data-testid="products-section-title"
            >
              Products
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {merchOrders.map(order => (
                <ProductCard
                  key={order.id}
                  order={order}
                  guests={guests}
                  onStatusChange={(status) => updateMerchOrderMutation.mutate({ id: order.id, updates: { status } })}
                  onExportCSV={() => handleExportCSV(order)}
                />
              ))}
            </div>
          </div>

          <MemberOrderStatus guests={guests} merchOrders={merchOrders} />
        </div>
      )}
    </div>
  );
}
