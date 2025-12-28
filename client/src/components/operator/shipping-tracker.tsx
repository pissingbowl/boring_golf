import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Package, 
  Truck, 
  MapPin, 
  AlertTriangle,
  CheckCircle2,
  Clock,
  Mail,
  ExternalLink,
  Plus
} from "lucide-react";
import type { Shipment, Guest, InsertShipment } from "@shared/schema";
import { format } from "date-fns";

interface ShippingTrackerProps {
  tripId: string;
  shipments: Shipment[];
  guests: Guest[];
  arrivalDate: Date;
  onAddShipment: (shipment: InsertShipment) => void;
  onUpdateShipment: (id: string, updates: Partial<Shipment>) => void;
}

const statusConfig: Record<string, { label: string; color: string; icon: typeof Package }> = {
  invite_sent: { label: "Invite Sent", color: "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400", icon: Mail },
  address_confirmed: { label: "Address Confirmed", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400", icon: MapPin },
  label_created: { label: "Label Created", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400", icon: Package },
  in_transit: { label: "In Transit", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400", icon: Truck },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400", icon: CheckCircle2 },
  received: { label: "Received & Staged", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400", icon: CheckCircle2 },
  issue: { label: "Issue", color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400", icon: AlertTriangle }
};

const statusOrder = ["invite_sent", "address_confirmed", "label_created", "in_transit", "delivered", "received"];

interface ShipmentFormData {
  guestId: string;
  carrier: string;
  trackingNumber: string;
  shipTo: string;
  eta: string;
  itemDescription: string;
  status: string;
}

function ShipmentForm({
  guests,
  initialData,
  onSubmit,
  onCancel
}: {
  guests: Guest[];
  initialData?: Partial<ShipmentFormData>;
  onSubmit: (data: ShipmentFormData) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<ShipmentFormData>({
    guestId: initialData?.guestId || "",
    carrier: initialData?.carrier || "",
    trackingNumber: initialData?.trackingNumber || "",
    shipTo: initialData?.shipTo || "",
    eta: initialData?.eta || "",
    itemDescription: initialData?.itemDescription || "Golf clubs",
    status: initialData?.status || "invite_sent"
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="guestId">Guest</Label>
        <Select value={formData.guestId} onValueChange={(v) => setFormData(d => ({ ...d, guestId: v }))}>
          <SelectTrigger data-testid="select-shipment-guest">
            <SelectValue placeholder="Select guest" />
          </SelectTrigger>
          <SelectContent>
            {guests.map(guest => (
              <SelectItem key={guest.id} value={guest.id}>{guest.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="itemDescription">Item Description</Label>
        <Input
          id="itemDescription"
          value={formData.itemDescription}
          onChange={(e) => setFormData(d => ({ ...d, itemDescription: e.target.value }))}
          placeholder="e.g., Golf clubs, luggage"
          data-testid="input-shipment-item"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="carrier">Carrier</Label>
          <Select value={formData.carrier} onValueChange={(v) => setFormData(d => ({ ...d, carrier: v }))}>
            <SelectTrigger data-testid="select-shipment-carrier">
              <SelectValue placeholder="Select carrier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ship_sticks">Ship Sticks</SelectItem>
              <SelectItem value="fedex">FedEx</SelectItem>
              <SelectItem value="ups">UPS</SelectItem>
              <SelectItem value="usps">USPS</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="trackingNumber">Tracking Number</Label>
          <Input
            id="trackingNumber"
            value={formData.trackingNumber}
            onChange={(e) => setFormData(d => ({ ...d, trackingNumber: e.target.value }))}
            placeholder="Optional"
            data-testid="input-shipment-tracking"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="shipTo">Ship To</Label>
          <Input
            id="shipTo"
            value={formData.shipTo}
            onChange={(e) => setFormData(d => ({ ...d, shipTo: e.target.value }))}
            placeholder="Destination address"
            data-testid="input-shipment-address"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="eta">ETA</Label>
          <Input
            id="eta"
            type="datetime-local"
            value={formData.eta}
            onChange={(e) => setFormData(d => ({ ...d, eta: e.target.value }))}
            data-testid="input-shipment-eta"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <Select value={formData.status} onValueChange={(v) => setFormData(d => ({ ...d, status: v }))}>
          <SelectTrigger data-testid="select-shipment-status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(statusConfig).map(([key, config]) => (
              <SelectItem key={key} value={key}>{config.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="ghost" onClick={onCancel} data-testid="button-cancel-shipment">
          Cancel
        </Button>
        <Button type="submit" data-testid="button-save-shipment">
          Save Shipment
        </Button>
      </div>
    </form>
  );
}

function ShipmentCard({
  shipment,
  guest,
  arrivalDate,
  onStatusChange
}: {
  shipment: Shipment;
  guest: Guest | undefined;
  arrivalDate: Date;
  onStatusChange: (status: Shipment["status"]) => void;
}) {
  const status = statusConfig[shipment.status || "invite_sent"];
  const StatusIcon = status.icon;
  const hasIssue = shipment.status === "issue";
  const isLate = shipment.eta && new Date(shipment.eta) > new Date(arrivalDate);

  const currentStep = statusOrder.indexOf(shipment.status || "invite_sent");

  return (
    <Card className={hasIssue ? "border-red-300 dark:border-red-800" : ""} data-testid={`shipment-${shipment.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-md ${status.color.replace("text-", "bg-").split(" ")[0]}/20`}>
              <StatusIcon className={`h-5 w-5 ${status.color.split(" ").find(c => c.startsWith("text-"))}`} />
            </div>
            <div>
              <h4 className="font-medium">{guest?.name || "Unknown Guest"}</h4>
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
          <Select value={shipment.status || "invite_sent"} onValueChange={(v) => onStatusChange(v as Shipment["status"])}>
            <SelectTrigger className="w-40" data-testid={`select-status-${shipment.id}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(statusConfig).map(([key, config]) => (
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

export function ShippingTracker({
  tripId,
  shipments,
  guests,
  arrivalDate,
  onAddShipment,
  onUpdateShipment
}: ShippingTrackerProps) {
  const [isAddingShipment, setIsAddingShipment] = useState(false);

  const handleAddShipment = (data: ShipmentFormData) => {
    onAddShipment({
      tripId,
      guestId: data.guestId,
      carrier: data.carrier || null,
      trackingNumber: data.trackingNumber || null,
      shipTo: data.shipTo || null,
      eta: data.eta ? new Date(data.eta) : null,
      itemDescription: data.itemDescription || null,
      status: data.status as any,
      issues: null
    });
    setIsAddingShipment(false);
  };

  const issueCount = shipments.filter(s => s.status === "issue").length;
  const receivedCount = shipments.filter(s => s.status === "received" || s.status === "delivered").length;
  const inTransitCount = shipments.filter(s => s.status === "in_transit").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Shipping</h2>
          <p className="text-sm text-muted-foreground">
            {receivedCount} received, {inTransitCount} in transit
            {issueCount > 0 && <span className="text-red-600 ml-1">, {issueCount} issues</span>}
          </p>
        </div>
        <Dialog open={isAddingShipment} onOpenChange={setIsAddingShipment}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-shipment">
              <Plus className="h-4 w-4 mr-2" />
              Add Shipment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Shipment</DialogTitle>
            </DialogHeader>
            <ShipmentForm
              guests={guests}
              onSubmit={handleAddShipment}
              onCancel={() => setIsAddingShipment(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {issueCount > 0 && (
        <Card className="border-red-200 dark:border-red-800/50 bg-red-50/50 dark:bg-red-950/20">
          <CardContent className="flex items-center gap-3 py-3">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <span className="font-medium text-red-800 dark:text-red-400">
              {issueCount} shipment{issueCount > 1 ? "s" : ""} with issues - action required
            </span>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {shipments.map(shipment => (
          <ShipmentCard
            key={shipment.id}
            shipment={shipment}
            guest={guests.find(g => g.id === shipment.guestId)}
            arrivalDate={arrivalDate}
            onStatusChange={(status) => onUpdateShipment(shipment.id, { status })}
          />
        ))}
      </div>

      {shipments.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-muted-foreground/50 mb-3" />
            <h3 className="font-medium mb-1">No shipments tracked</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">
              Add shipments to track club deliveries and gear for guests
            </p>
            <Button onClick={() => setIsAddingShipment(true)} data-testid="button-add-first-shipment">
              <Plus className="h-4 w-4 mr-2" />
              Add Shipment
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
