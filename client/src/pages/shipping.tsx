import { useQuery, useMutation } from "@tanstack/react-query";
import { ShippingTracker } from "@/components/operator/shipping-tracker";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Package } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import type { Trip, Shipment, Guest, InsertShipment } from "@shared/schema";

export default function Shipping() {
  const [selectedTripId, setSelectedTripId] = useState<string>("");

  const { data: trips = [], isLoading: tripsLoading } = useQuery<Trip[]>({
    queryKey: ["/api/trips"]
  });

  const { data: shipments = [], isLoading: shipmentsLoading } = useQuery<Shipment[]>({
    queryKey: ["/api/trips", selectedTripId, "shipments"],
    enabled: !!selectedTripId
  });

  const { data: guests = [] } = useQuery<Guest[]>({
    queryKey: ["/api/trips", selectedTripId, "guests"],
    enabled: !!selectedTripId
  });

  const addShipmentMutation = useMutation({
    mutationFn: async (shipment: InsertShipment) => {
      return apiRequest("POST", `/api/trips/${selectedTripId}/shipments`, shipment);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "shipments"] });
    }
  });

  const updateShipmentMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Shipment> }) => {
      return apiRequest("PATCH", `/api/shipments/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "shipments"] });
    }
  });

  const selectedTrip = trips.find(t => t.id === selectedTripId);

  if (tripsLoading) {
    return (
      <div className="p-6">
        <Skeleton className="h-8 w-48 mb-6" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Shipping</h1>
          <p className="text-muted-foreground">Track club and gear shipments</p>
        </div>
        <Select value={selectedTripId} onValueChange={setSelectedTripId}>
          <SelectTrigger className="w-64" data-testid="select-trip-shipping">
            <SelectValue placeholder="Select a trip" />
          </SelectTrigger>
          <SelectContent>
            {trips.map(trip => (
              <SelectItem key={trip.id} value={trip.id}>{trip.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!selectedTripId ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Package className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium mb-1">Select a trip</h3>
            <p className="text-sm text-muted-foreground">Choose a trip to track shipments</p>
          </CardContent>
        </Card>
      ) : shipmentsLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : selectedTrip ? (
        <ShippingTracker
          tripId={selectedTripId}
          shipments={shipments}
          guests={guests}
          arrivalDate={new Date(selectedTrip.startDate)}
          onAddShipment={(shipment) => addShipmentMutation.mutate(shipment)}
          onUpdateShipment={(id, updates) => updateShipmentMutation.mutate({ id, updates })}
        />
      ) : null}
    </div>
  );
}
