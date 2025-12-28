import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Package, 
  Truck, 
  MapPin, 
  AlertTriangle,
  CheckCircle2,
  Mail,
  ExternalLink,
  Briefcase
} from "lucide-react";
import { format } from "date-fns";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Shipment, Bag, Trip, TripMember, ShipmentStatus, BagStatus } from "@shared/domain";

const TRIP_ID = "trip-001";

const shipmentStatusConfig: Record<ShipmentStatus, { label: string; color: string }> = {
  invite_sent: { label: "Invite Sent", color: "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400" },
  address_confirmed: { label: "Address Confirmed", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" },
  label_created: { label: "Label Created", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400" },
  in_transit: { label: "In Transit", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" },
  received: { label: "Received", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" },
  issue: { label: "Issue", color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" }
};

const bagStatusConfig: Record<BagStatus, { label: string; color: string }> = {
  at_home: { label: "At Home", color: "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400" },
  in_transit: { label: "In Transit", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" },
  at_destination: { label: "At Destination", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" },
  with_guest: { label: "With Guest", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" },
  lost: { label: "Lost", color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" }
};

const statusOrder: ShipmentStatus[] = ["invite_sent", "address_confirmed", "label_created", "in_transit", "delivered", "received"];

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
  const status = shipmentStatusConfig[shipment.status];
  const hasIssue = shipment.status === "issue";
  const isLate = shipment.eta && new Date(shipment.eta) > new Date(arrivalDate);
  const member = members.find(m => m.userId === shipment.guestId || m.id === shipment.guestId);
  const currentStep = statusOrder.indexOf(shipment.status);

  return (
    <Card className={hasIssue ? "border-red-300 dark:border-red-800" : ""} data-testid={`shipment-${shipment.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-md bg-primary/10">
              <Package className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h4 className="font-medium">{member?.profile?.name || "Unknown Guest"}</h4>
              <p className="text-sm text-muted-foreground">{shipment.itemDescription || "Golf clubs"}</p>
            </div>
          </div>
          <Badge className={status.color}>{status.label}</Badge>
        </div>

        <div className="mb-4">
          <div className="flex items-center gap-1">
            {statusOrder.map((s, i) => (
              <div
                key={s}
                className={`h-1.5 flex-1 rounded-full ${
                  i <= currentStep && shipment.status !== "issue"
                    ? "bg-green-500"
                    : "bg-muted"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          {shipment.carrier && (
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Carrier</p>
              <p className="font-medium capitalize">{shipment.carrier.replace("_", " ")}</p>
            </div>
          )}
          {shipment.trackingNumber && (
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Tracking</p>
              <p className="font-medium flex items-center gap-1">
                {shipment.trackingNumber}
                <ExternalLink className="h-3 w-3 text-muted-foreground" />
              </p>
            </div>
          )}
          {shipment.eta && (
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">ETA</p>
              <p className={`font-medium flex items-center gap-1 ${isLate ? "text-red-600" : ""}`}>
                {isLate && <AlertTriangle className="h-3 w-3" />}
                {format(new Date(shipment.eta), "MMM d, h:mm a")}
              </p>
            </div>
          )}
          {shipment.shipTo && (
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Destination</p>
              <p className="font-medium truncate">{shipment.shipTo}</p>
            </div>
          )}
        </div>

        {shipment.issues && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/30 rounded-md">
            <p className="text-sm text-red-800 dark:text-red-400">{shipment.issues}</p>
          </div>
        )}

        <div className="mt-4 pt-4 border-t flex items-center justify-between gap-2">
          <Select value={shipment.status} onValueChange={(v) => onStatusChange(v as ShipmentStatus)}>
            <SelectTrigger className="w-40" data-testid={`select-status-${shipment.id}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(shipmentStatusConfig).map(([key, config]) => (
                <SelectItem key={key} value={key}>{config.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {shipment.trackingNumber && (
            <Button variant="ghost" size="sm" asChild data-testid={`button-track-${shipment.id}`}>
              <a href={`https://www.google.com/search?q=${shipment.carrier}+${shipment.trackingNumber}`} target="_blank" rel="noopener noreferrer">
                Track
                <ExternalLink className="h-3 w-3 ml-1" />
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
  
  return (
    <Card data-testid={`bag-${bag.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-md bg-primary/10">
              <Briefcase className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h4 className="font-medium">{member?.profile?.name || "Unknown"}</h4>
              <p className="text-sm text-muted-foreground capitalize">{bag.type} - {bag.description}</p>
            </div>
          </div>
          <Badge className={status.color}>{status.label}</Badge>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
          {bag.carrier && (
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Carrier</p>
              <p className="font-medium">{bag.carrier}</p>
            </div>
          )}
          {bag.trackingNumber && (
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Tracking</p>
              <p className="font-medium">{bag.trackingNumber}</p>
            </div>
          )}
          {bag.lastLocation && (
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Last Location</p>
              <p className="font-medium">{bag.lastLocation}</p>
            </div>
          )}
          {bag.lastUpdated && (
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Updated</p>
              <p className="font-medium">{format(new Date(bag.lastUpdated), "MMM d, h:mm a")}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ShippingSkeleton() {
  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <Skeleton className="h-10 w-64 mb-6" />
      <div className="grid md:grid-cols-2 gap-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    </div>
  );
}

export default function Shipping() {
  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", TRIP_ID]
  });

  const { data: shipments = [], isLoading: shipmentsLoading } = useQuery<Shipment[]>({
    queryKey: ["/api/trips", TRIP_ID, "shipments"]
  });

  const { data: bags = [], isLoading: bagsLoading } = useQuery<Bag[]>({
    queryKey: ["/api/trips", TRIP_ID, "bags"]
  });

  const { data: members = [] } = useQuery<TripMember[]>({
    queryKey: ["/api/trips", TRIP_ID, "members"]
  });

  const updateShipmentMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Shipment> }) => {
      return apiRequest("PATCH", `/api/shipments/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "shipments"] });
    }
  });

  if (tripLoading || shipmentsLoading || bagsLoading) {
    return <ShippingSkeleton />;
  }

  const issueCount = shipments.filter(s => s.status === "issue").length;
  const receivedCount = shipments.filter(s => s.status === "received" || s.status === "delivered").length;
  const inTransitCount = shipments.filter(s => s.status === "in_transit").length;
  const arrivalDate = trip?.startDate ? new Date(trip.startDate) : new Date();

  const lostBags = bags.filter(b => b.status === "lost").length;
  const inTransitBags = bags.filter(b => b.status === "in_transit").length;

  return (
    <div className="p-6" data-testid="shipping-container">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Shipping & Bags</h1>
          <p className="text-muted-foreground">
            {trip?.name} - {receivedCount} received, {inTransitCount} in transit
            {issueCount > 0 && <span className="text-red-600 ml-1">, {issueCount} issues</span>}
          </p>
        </div>
      </div>

      {issueCount > 0 && (
        <Card className="border-red-200 dark:border-red-800/50 bg-red-50/50 dark:bg-red-950/20 mb-6">
          <CardContent className="flex items-center gap-3 py-3">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <span className="font-medium text-red-800 dark:text-red-400">
              {issueCount} shipment{issueCount > 1 ? "s" : ""} with issues - action required
            </span>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="shipments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="shipments" data-testid="tab-shipments">
            Shipments ({shipments.length})
          </TabsTrigger>
          <TabsTrigger value="bags" data-testid="tab-bags">
            Bags ({bags.length})
            {lostBags > 0 && (
              <Badge variant="destructive" className="ml-2 text-xs">{lostBags} lost</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="shipments">
          {shipments.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {shipments.map(shipment => (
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
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Package className="h-12 w-12 text-muted-foreground/50 mb-3" />
                <h3 className="font-medium mb-1">No shipments tracked</h3>
                <p className="text-sm text-muted-foreground">No club or gear shipments for this trip</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="bags">
          {bags.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {bags.map(bag => {
                const member = members.find(m => m.id === bag.tripMemberId);
                return <BagCard key={bag.id} bag={bag} member={member} />;
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Briefcase className="h-12 w-12 text-muted-foreground/50 mb-3" />
                <h3 className="font-medium mb-1">No bags tracked</h3>
                <p className="text-sm text-muted-foreground">No guest bags being tracked for this trip</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
