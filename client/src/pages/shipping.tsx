import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTripContext } from "@/contexts/trip-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  Package, 
  Truck, 
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Plus,
  ChevronDown,
  MapPin,
  Calendar,
  Clock
} from "lucide-react";
import { format } from "date-fns";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Shipment, Bag, Trip, TripMember, ShipmentStatus, BagStatus } from "@shared/domain";

const shipmentStatusConfig: Record<ShipmentStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  invite_sent: { label: "Preparing", variant: "secondary" },
  address_confirmed: { label: "Preparing", variant: "secondary" },
  label_created: { label: "Preparing", variant: "secondary" },
  in_transit: { label: "In Transit", variant: "default" },
  delivered: { label: "Delivered", variant: "outline" },
  received: { label: "Delivered", variant: "outline" },
  issue: { label: "Issue", variant: "destructive" }
};

const bagStatusConfig: Record<BagStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  at_home: { label: "At Home", variant: "secondary" },
  in_transit: { label: "In Transit", variant: "default" },
  at_destination: { label: "At Destination", variant: "outline" },
  with_guest: { label: "With Guest", variant: "outline" },
  lost: { label: "Lost", variant: "destructive" }
};

const statusOrder: ShipmentStatus[] = ["invite_sent", "address_confirmed", "label_created", "in_transit", "delivered", "received"];

function getInitials(name: string): string {
  return name
    .split(" ")
    .map(n => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function StatCard({ 
  label, 
  value, 
  icon: Icon, 
  accent = false 
}: { 
  label: string; 
  value: number; 
  icon: React.ElementType;
  accent?: boolean;
}) {
  return (
    <div 
      className={`bg-white rounded-lg p-5 shadow-sm border border-border/50 ${accent ? 'ring-1 ring-[var(--bg-accent)]/20' : ''}`}
      data-testid={`stat-${label.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground font-sans">{label}</p>
          <p className="text-3xl font-serif font-medium mt-1" style={{ color: accent ? 'var(--bg-accent)' : 'var(--bg-primary)' }}>
            {value}
          </p>
        </div>
        <div className={`p-3 rounded-full ${accent ? 'bg-[var(--bg-accent)]/10' : 'bg-[var(--bg-primary)]/5'}`}>
          <Icon className={`h-5 w-5 ${accent ? 'text-[var(--bg-accent)]' : 'text-[var(--bg-primary)]'}`} />
        </div>
      </div>
    </div>
  );
}

function ShipmentCard({
  shipment,
  members,
  arrivalDate,
  onStatusChange
}: {
  shipment: Shipment;
  members: TripMember[];
  arrivalDate: Date;
  onStatusChange: (status: ShipmentStatus) => void;
}) {
  const { toast } = useToast();
  const status = shipmentStatusConfig[shipment.status];
  const hasIssue = shipment.status === "issue";
  const isLate = shipment.eta && new Date(shipment.eta) > new Date(arrivalDate);
  const member = members.find(m => m.userId === shipment.guestId || m.id === shipment.guestId);
  const memberName = member?.profile?.name || "Unknown Guest";
  const currentStep = statusOrder.indexOf(shipment.status);

  const copyTrackingNumber = () => {
    if (shipment.trackingNumber) {
      navigator.clipboard.writeText(shipment.trackingNumber);
      toast({
        title: "Copied",
        description: "Tracking number copied to clipboard",
      });
    }
  };

  return (
    <Card 
      className={`bg-white shadow-sm border-border/50 overflow-hidden ${hasIssue ? 'ring-2 ring-red-500/20' : ''}`} 
      data-testid={`shipment-card-${shipment.id}`}
    >
      {hasIssue && (
        <div className="bg-red-50 dark:bg-red-950/30 px-5 py-2.5 flex items-center gap-2 border-b border-red-200 dark:border-red-800">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <span className="text-sm font-medium text-red-700 dark:text-red-400">
            {shipment.issues || "Issue with this shipment"}
          </span>
        </div>
      )}
      
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <Avatar className="h-11 w-11 border-2 border-[var(--bg-primary)]/10">
              <AvatarFallback 
                className="text-sm font-medium"
                style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--bg-background)' }}
              >
                {getInitials(memberName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h4 className="font-serif text-lg font-medium" style={{ color: 'var(--bg-primary)' }}>
                {memberName}
              </h4>
              <p className="text-sm text-muted-foreground">
                {shipment.itemDescription || "Golf clubs & equipment"}
              </p>
            </div>
          </div>
          <Badge 
            variant={status.variant}
            className="font-sans"
            data-testid={`badge-status-${shipment.id}`}
          >
            {status.label}
          </Badge>
        </div>

        <div className="mb-5">
          <div className="flex items-center gap-1.5 mb-2">
            {statusOrder.slice(0, 5).map((s, i) => {
              const isCompleted = i <= currentStep && shipment.status !== "issue";
              const isCurrent = i === currentStep && shipment.status !== "issue";
              return (
                <div
                  key={s}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    isCompleted
                      ? isCurrent 
                        ? "bg-[var(--bg-accent)]"
                        : "bg-[var(--bg-primary)]"
                      : "bg-muted"
                  }`}
                  data-testid={`progress-step-${i}`}
                />
              );
            })}
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Preparing</span>
            <span>In Transit</span>
            <span>Delivered</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm mb-5">
          {shipment.shipTo && (
            <div className="col-span-2">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Shipping Address</p>
                  <p className="font-medium" style={{ color: 'var(--bg-primary)' }}>{shipment.shipTo}</p>
                </div>
              </div>
            </div>
          )}
          
          {shipment.trackingNumber && (
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Tracking Number</p>
              <div className="flex items-center gap-2">
                <p className="font-mono text-sm font-medium" style={{ color: 'var(--bg-primary)' }}>
                  {shipment.trackingNumber}
                </p>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-6 w-6"
                  onClick={copyTrackingNumber}
                  data-testid={`button-copy-tracking-${shipment.id}`}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            </div>
          )}
          
          {shipment.carrier && (
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Carrier</p>
              <p className="font-medium capitalize" style={{ color: 'var(--bg-primary)' }}>
                {shipment.carrier.replace("_", " ")}
              </p>
            </div>
          )}
          
          {shipment.eta && (
            <div>
              <div className="flex items-start gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Expected Delivery</p>
                  <p className={`font-medium flex items-center gap-1 ${isLate ? "text-red-600" : ""}`} style={{ color: isLate ? undefined : 'var(--bg-primary)' }}>
                    {isLate && <AlertTriangle className="h-3 w-3" />}
                    {format(new Date(shipment.eta), "MMMM d, yyyy")}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-border/50 flex items-center justify-between gap-3">
          <Select value={shipment.status} onValueChange={(v) => onStatusChange(v as ShipmentStatus)}>
            <SelectTrigger className="w-44 bg-white" data-testid={`select-status-${shipment.id}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(shipmentStatusConfig).map(([key, config]) => (
                <SelectItem key={key} value={key}>{config.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {shipment.trackingNumber && (
            <Button 
              variant="outline" 
              size="sm" 
              asChild 
              className="gap-1.5"
              data-testid={`button-track-${shipment.id}`}
            >
              <a 
                href={`https://www.google.com/search?q=${shipment.carrier}+${shipment.trackingNumber}`} 
                target="_blank" 
                rel="noopener noreferrer"
              >
                Track Package
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function BagCard({ bag, member }: { bag: Bag; member?: TripMember }) {
  const status = bagStatusConfig[bag.status];
  const memberName = member?.profile?.name || "Unknown";
  
  return (
    <Card className="bg-white shadow-sm border-border/50" data-testid={`bag-card-${bag.id}`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 border-2 border-[var(--bg-primary)]/10">
              <AvatarFallback 
                className="text-sm font-medium"
                style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--bg-background)' }}
              >
                {getInitials(memberName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h4 className="font-serif text-lg font-medium" style={{ color: 'var(--bg-primary)' }}>
                {memberName}
              </h4>
              <p className="text-sm text-muted-foreground capitalize">
                {bag.type} - {bag.description}
              </p>
            </div>
          </div>
          <Badge variant={status.variant} className="font-sans">
            {status.label}
          </Badge>
        </div>
        
        <div className="grid grid-cols-2 gap-4 text-sm">
          {bag.carrier && (
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Carrier</p>
              <p className="font-medium" style={{ color: 'var(--bg-primary)' }}>{bag.carrier}</p>
            </div>
          )}
          {bag.trackingNumber && (
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Tracking</p>
              <p className="font-mono font-medium" style={{ color: 'var(--bg-primary)' }}>{bag.trackingNumber}</p>
            </div>
          )}
          {bag.lastLocation && (
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Last Location</p>
              <p className="font-medium" style={{ color: 'var(--bg-primary)' }}>{bag.lastLocation}</p>
            </div>
          )}
          {bag.lastUpdated && (
            <div className="flex items-start gap-2">
              <Clock className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Last Updated</p>
                <p className="font-medium" style={{ color: 'var(--bg-primary)' }}>
                  {format(new Date(bag.lastUpdated), "MMM d, h:mm a")}
                </p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ShippingSkeleton() {
  return (
    <div className="p-6 lg:p-8" style={{ backgroundColor: 'var(--bg-background)' }}>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <div className="grid md:grid-cols-2 gap-5">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    </div>
  );
}

function EmptyState({ type }: { type: "shipments" | "bags" }) {
  return (
    <Card className="bg-white shadow-sm border-border/50">
      <CardContent className="flex flex-col items-center justify-center py-16 px-6 text-center">
        <div 
          className="p-4 rounded-full mb-4"
          style={{ backgroundColor: 'rgba(26, 47, 35, 0.05)' }}
        >
          {type === "shipments" ? (
            <Package className="h-8 w-8" style={{ color: 'var(--bg-primary)' }} />
          ) : (
            <Truck className="h-8 w-8" style={{ color: 'var(--bg-primary)' }} />
          )}
        </div>
        <h3 className="font-serif text-xl font-medium mb-2" style={{ color: 'var(--bg-primary)' }}>
          {type === "shipments" ? "No Shipments Yet" : "No Bags Tracked"}
        </h3>
        <p className="text-muted-foreground max-w-sm">
          {type === "shipments" 
            ? "When you add shipments for this trip, they will appear here for easy tracking and management."
            : "Guest bags being shipped will appear here once added to the system."
          }
        </p>
      </CardContent>
    </Card>
  );
}

export default function Shipping() {
  const { tripId } = useTripContext();
  const [deliveredOpen, setDeliveredOpen] = useState(false);

  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", tripId],
    enabled: !!tripId,
  });

  const { data: shipments = [], isLoading: shipmentsLoading } = useQuery<Shipment[]>({
    queryKey: ["/api/trips", tripId, "shipments"],
    enabled: !!tripId,
  });

  const { data: bags = [], isLoading: bagsLoading } = useQuery<Bag[]>({
    queryKey: ["/api/trips", tripId, "bags"],
    enabled: !!tripId,
  });

  const { data: members = [] } = useQuery<TripMember[]>({
    queryKey: ["/api/trips", tripId, "members"],
    enabled: !!tripId,
  });

  const updateShipmentMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Shipment> }) => {
      return apiRequest("PATCH", `/api/shipments/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "shipments"] });
    }
  });

  if (tripLoading || shipmentsLoading || bagsLoading) {
    return <ShippingSkeleton />;
  }

  const issueCount = shipments.filter(s => s.status === "issue").length;
  const deliveredCount = shipments.filter(s => s.status === "received" || s.status === "delivered").length;
  const inTransitCount = shipments.filter(s => s.status === "in_transit").length;
  const totalCount = shipments.length;
  const arrivalDate = trip?.startDate ? new Date(trip.startDate) : new Date();

  const activeShipments = shipments.filter(s => s.status !== "received" && s.status !== "delivered");
  const deliveredShipments = shipments.filter(s => s.status === "received" || s.status === "delivered");

  return (
    <div 
      className="min-h-screen p-6 lg:p-8" 
      style={{ backgroundColor: 'var(--bg-background)' }}
      data-testid="shipping-page"
    >
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 
              className="font-serif text-3xl lg:text-4xl font-medium tracking-tight"
              style={{ color: 'var(--bg-primary)' }}
              data-testid="shipping-title"
            >
              Shipping
            </h1>
            {trip?.name && (
              <p className="text-muted-foreground mt-1">{trip.name}</p>
            )}
          </div>
          <Button 
            className="gap-2 font-sans"
            style={{ 
              backgroundColor: 'var(--bg-accent)', 
              color: 'var(--bg-primary)',
              borderColor: 'var(--bg-accent)'
            }}
            data-testid="button-add-shipment"
          >
            <Plus className="h-4 w-4" />
            Add Shipment
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Shipments" value={totalCount} icon={Package} />
          <StatCard label="In Transit" value={inTransitCount} icon={Truck} accent />
          <StatCard label="Delivered" value={deliveredCount} icon={CheckCircle2} />
          <StatCard 
            label="Issues" 
            value={issueCount} 
            icon={AlertTriangle} 
            accent={issueCount > 0}
          />
        </div>

        {issueCount > 0 && (
          <div 
            className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg px-5 py-4 mb-6 flex items-center gap-3"
            data-testid="issues-alert"
          >
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
            <div>
              <span className="font-medium text-red-800 dark:text-red-400">
                {issueCount} shipment{issueCount > 1 ? "s" : ""} require{issueCount === 1 ? "s" : ""} attention
              </span>
              <p className="text-sm text-red-700 dark:text-red-500">
                Review the flagged shipments below to resolve any delivery issues.
              </p>
            </div>
          </div>
        )}

        <div className="space-y-8">
          <section>
            <h2 
              className="font-serif text-xl font-medium mb-5"
              style={{ color: 'var(--bg-primary)' }}
              data-testid="section-active-shipments"
            >
              Active Shipments
            </h2>
            {activeShipments.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-5">
                {activeShipments.map(shipment => (
                  <ShipmentCard
                    key={shipment.id}
                    shipment={shipment}
                    members={members}
                    arrivalDate={arrivalDate}
                    onStatusChange={(status) => updateShipmentMutation.mutate({ id: shipment.id, updates: { status } })}
                  />
                ))}
              </div>
            ) : (
              <EmptyState type="shipments" />
            )}
          </section>

          {deliveredShipments.length > 0 && (
            <Collapsible open={deliveredOpen} onOpenChange={setDeliveredOpen}>
              <CollapsibleTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="w-full justify-between py-3 h-auto font-serif text-lg font-medium gap-2"
                  style={{ color: 'var(--bg-primary)' }}
                  data-testid="toggle-delivered-shipments"
                >
                  <span>Delivered Shipments ({deliveredShipments.length})</span>
                  <ChevronDown className={`h-5 w-5 transition-transform ${deliveredOpen ? 'rotate-180' : ''}`} />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-4">
                <div className="grid md:grid-cols-2 gap-5">
                  {deliveredShipments.map(shipment => (
                    <ShipmentCard
                      key={shipment.id}
                      shipment={shipment}
                      members={members}
                      arrivalDate={arrivalDate}
                      onStatusChange={(status) => updateShipmentMutation.mutate({ id: shipment.id, updates: { status } })}
                    />
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>
          )}

          {bags.length > 0 && (
            <section>
              <h2 
                className="font-serif text-xl font-medium mb-5"
                style={{ color: 'var(--bg-primary)' }}
                data-testid="section-bags"
              >
                Guest Bags
              </h2>
              <div className="grid md:grid-cols-2 gap-5">
                {bags.map(bag => {
                  const member = members.find(m => m.id === bag.tripMemberId);
                  return <BagCard key={bag.id} bag={bag} member={member} />;
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
