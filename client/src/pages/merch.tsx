import { useQuery, useMutation } from "@tanstack/react-query";
import { MerchManager } from "@/components/operator/merch-manager";
import { BoringSwag } from "@/components/operator/boring-swag";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Shirt, ShoppingBag } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import type { Trip, MerchOrder, GuestMerch, Guest, InsertMerchOrder } from "@shared/schema";

export default function Merch() {
  const [selectedTripId, setSelectedTripId] = useState<string>("");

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
          <h1 className="text-2xl font-semibold tracking-tight">Merchandise</h1>
          <p className="text-muted-foreground">Manage team gear and size collection</p>
        </div>
        <Select value={selectedTripId} onValueChange={setSelectedTripId}>
          <SelectTrigger className="w-64" data-testid="select-trip-merch">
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
            <Shirt className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium mb-1">Select a trip</h3>
            <p className="text-sm text-muted-foreground">Choose a trip to manage merchandise</p>
          </CardContent>
        </Card>
      ) : merchLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <Tabs defaultValue="team-gear" className="space-y-6">
          <TabsList>
            <TabsTrigger value="team-gear" data-testid="tab-team-gear">
              <Shirt className="h-4 w-4 mr-2" />
              Team Gear
            </TabsTrigger>
            <TabsTrigger value="boring-swag" data-testid="tab-boring-swag">
              <ShoppingBag className="h-4 w-4 mr-2" />
              Boring Swag
            </TabsTrigger>
          </TabsList>

          <TabsContent value="team-gear">
            <MerchManager
              tripId={selectedTripId}
              merchOrders={merchOrders}
              guestMerch={guestMerch}
              guests={guests}
              onAddMerchOrder={(order) => addMerchOrderMutation.mutate(order)}
              onUpdateMerchOrder={(id, updates) => updateMerchOrderMutation.mutate({ id, updates })}
            />
          </TabsContent>

          <TabsContent value="boring-swag">
            <BoringSwag
              tripId={selectedTripId}
              tripName={trips.find(t => t.id === selectedTripId)?.name}
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
