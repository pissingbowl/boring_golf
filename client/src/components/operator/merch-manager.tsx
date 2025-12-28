import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { 
  Shirt, 
  Plus, 
  Download,
  Clock,
  CheckCircle2,
  Package,
  AlertCircle
} from "lucide-react";
import type { MerchOrder, GuestMerch, Guest, InsertMerchOrder } from "@shared/schema";
import { format, differenceInDays, isPast } from "date-fns";

interface MerchManagerProps {
  tripId: string;
  merchOrders: MerchOrder[];
  guestMerch: GuestMerch[];
  guests: Guest[];
  onAddMerchOrder: (order: InsertMerchOrder) => void;
  onUpdateMerchOrder: (id: string, updates: Partial<MerchOrder>) => void;
}

const statusConfig: Record<string, { label: string; color: string; icon: typeof Shirt }> = {
  collecting: { label: "Collecting Sizes", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400", icon: Clock },
  ordered: { label: "Ordered", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400", icon: Package },
  shipped: { label: "Shipped", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400", icon: Package },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400", icon: CheckCircle2 },
  staged: { label: "Staged", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400", icon: CheckCircle2 }
};

const sizeOptions = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];

interface MerchFormData {
  designName: string;
  deadline: string;
  notes: string;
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
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="designName">Design Name</Label>
        <Input
          id="designName"
          value={formData.designName}
          onChange={(e) => setFormData(d => ({ ...d, designName: e.target.value }))}
          placeholder="e.g., Team Polo 2024"
          required
          data-testid="input-merch-name"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="deadline">Size Collection Deadline</Label>
        <Input
          id="deadline"
          type="datetime-local"
          value={formData.deadline}
          onChange={(e) => setFormData(d => ({ ...d, deadline: e.target.value }))}
          data-testid="input-merch-deadline"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData(d => ({ ...d, notes: e.target.value }))}
          placeholder="Design details, vendor info, etc."
          className="resize-none"
          data-testid="input-merch-notes"
        />
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="ghost" onClick={onCancel} data-testid="button-cancel-merch">
          Cancel
        </Button>
        <Button type="submit" data-testid="button-save-merch">
          Create Order
        </Button>
      </div>
    </form>
  );
}

function SizeMatrix({ guests, guestMerch, merchOrderId }: { guests: Guest[]; guestMerch: GuestMerch[]; merchOrderId: string }) {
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
      <h4 className="text-sm font-medium">Size Run</h4>
      <div className="grid grid-cols-7 gap-2">
        {sizeOptions.map(size => (
          <div key={size} className="text-center p-2 bg-muted rounded-md">
            <p className="text-xs text-muted-foreground">{size}</p>
            <p className="text-lg font-semibold tabular-nums">{sizeCounts[size]}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground text-right">Total: {total} items</p>
    </div>
  );
}

function MerchOrderCard({
  order,
  guests,
  guestMerch,
  onStatusChange,
  onExportCSV
}: {
  order: MerchOrder;
  guests: Guest[];
  guestMerch: GuestMerch[];
  onStatusChange: (status: MerchOrder["status"]) => void;
  onExportCSV: () => void;
}) {
  const status = statusConfig[order.status || "collecting"];
  const StatusIcon = status.icon;
  
  const guestsWithSizes = guests.filter(g => g.tshirtSize).length;
  const progress = (guestsWithSizes / Math.max(guests.length, 1)) * 100;
  
  const isDeadlinePast = order.deadline && isPast(new Date(order.deadline));
  const daysToDeadline = order.deadline ? differenceInDays(new Date(order.deadline), new Date()) : null;

  return (
    <Card data-testid={`merch-order-${order.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="text-base font-medium">{order.designName}</CardTitle>
            {order.deadline && (
              <p className={`text-xs mt-1 ${isDeadlinePast ? "text-red-600" : "text-muted-foreground"}`}>
                {isDeadlinePast ? (
                  <span className="flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    Deadline passed
                  </span>
                ) : daysToDeadline !== null && daysToDeadline <= 3 ? (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {daysToDeadline} day{daysToDeadline !== 1 ? "s" : ""} left
                  </span>
                ) : (
                  `Due ${format(new Date(order.deadline), "MMM d")}`
                )}
              </p>
            )}
          </div>
          <Badge className={status.color}>{status.label}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-muted-foreground">Size collection</span>
            <span className="font-medium">{guestsWithSizes}/{guests.length} submitted</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {guests.filter(g => !g.tshirtSize).length > 0 && order.status === "collecting" && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-md">
            <p className="text-sm text-amber-800 dark:text-amber-400">
              Missing sizes: {guests.filter(g => !g.tshirtSize).map(g => g.name).join(", ")}
            </p>
          </div>
        )}

        <SizeMatrix guests={guests} guestMerch={guestMerch.filter(gm => gm.merchOrderId === order.id)} merchOrderId={order.id} />

        {order.notes && (
          <p className="text-sm text-muted-foreground">{order.notes}</p>
        )}

        <div className="flex items-center justify-between gap-2 pt-2 border-t">
          <Select value={order.status || "collecting"} onValueChange={(v) => onStatusChange(v as MerchOrder["status"])}>
            <SelectTrigger className="w-40" data-testid={`select-merch-status-${order.id}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(statusConfig).map(([key, config]) => (
                <SelectItem key={key} value={key}>{config.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button variant="ghost" size="sm" onClick={onExportCSV} data-testid={`button-export-${order.id}`}>
            <Download className="h-3 w-3 mr-1" />
            Export CSV
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function MerchManager({
  tripId,
  merchOrders,
  guestMerch,
  guests,
  onAddMerchOrder,
  onUpdateMerchOrder
}: MerchManagerProps) {
  const [isAddingOrder, setIsAddingOrder] = useState(false);

  const handleAddOrder = (data: MerchFormData) => {
    onAddMerchOrder({
      tripId,
      designName: data.designName,
      deadline: data.deadline ? new Date(data.deadline) : null,
      notes: data.notes || null,
      status: "collecting",
      items: null,
      sizeRuns: null,
      cost: null
    });
    setIsAddingOrder(false);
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

  const collectingCount = merchOrders.filter(o => o.status === "collecting").length;
  const orderedCount = merchOrders.filter(o => o.status === "ordered" || o.status === "shipped").length;
  const completedCount = merchOrders.filter(o => o.status === "delivered" || o.status === "staged").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Merchandise</h2>
          <p className="text-sm text-muted-foreground">
            {collectingCount} collecting, {orderedCount} in production, {completedCount} complete
          </p>
        </div>
        <Dialog open={isAddingOrder} onOpenChange={setIsAddingOrder}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-merch-order">
              <Plus className="h-4 w-4 mr-2" />
              New Order
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Merch Order</DialogTitle>
            </DialogHeader>
            <MerchForm
              onSubmit={handleAddOrder}
              onCancel={() => setIsAddingOrder(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {merchOrders.map(order => (
          <MerchOrderCard
            key={order.id}
            order={order}
            guests={guests}
            guestMerch={guestMerch}
            onStatusChange={(status) => onUpdateMerchOrder(order.id, { status })}
            onExportCSV={() => handleExportCSV(order)}
          />
        ))}
      </div>

      {merchOrders.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Shirt className="h-12 w-12 text-muted-foreground/50 mb-3" />
            <h3 className="font-medium mb-1">No merch orders</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">
              Create an order to start collecting sizes from guests
            </p>
            <Button onClick={() => setIsAddingOrder(true)} data-testid="button-create-first-merch">
              <Plus className="h-4 w-4 mr-2" />
              Create Order
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
