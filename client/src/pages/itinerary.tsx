import { useQuery, useMutation } from "@tanstack/react-query";
import { ItineraryBuilder } from "@/components/operator/itinerary-builder";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import type { Trip, ItineraryBlock, InsertItineraryBlock } from "@shared/schema";

export default function Itinerary() {
  const [selectedTripId, setSelectedTripId] = useState<string>("");

  const { data: trips = [], isLoading: tripsLoading } = useQuery<Trip[]>({
    queryKey: ["/api/trips"]
  });

  const { data: blocks = [], isLoading: blocksLoading } = useQuery<ItineraryBlock[]>({
    queryKey: ["/api/trips", selectedTripId, "blocks"],
    enabled: !!selectedTripId
  });

  const addBlockMutation = useMutation({
    mutationFn: async (block: InsertItineraryBlock) => {
      return apiRequest("POST", `/api/trips/${selectedTripId}/blocks`, block);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "blocks"] });
    }
  });

  const updateBlockMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<ItineraryBlock> }) => {
      return apiRequest("PATCH", `/api/blocks/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "blocks"] });
    }
  });

  const deleteBlockMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/blocks/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "blocks"] });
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
          <h1 className="text-2xl font-semibold tracking-tight">Itinerary</h1>
          <p className="text-muted-foreground">Build and manage trip schedules</p>
        </div>
        <Select value={selectedTripId} onValueChange={setSelectedTripId}>
          <SelectTrigger className="w-64" data-testid="select-trip">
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
            <Calendar className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium mb-1">Select a trip</h3>
            <p className="text-sm text-muted-foreground">Choose a trip to manage its itinerary</p>
          </CardContent>
        </Card>
      ) : blocksLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : selectedTrip ? (
        <ItineraryBuilder
          tripId={selectedTripId}
          blocks={blocks}
          startDate={new Date(selectedTrip.startDate)}
          endDate={new Date(selectedTrip.endDate)}
          onAddBlock={(block) => addBlockMutation.mutate(block)}
          onUpdateBlock={(id, updates) => updateBlockMutation.mutate({ id, updates })}
          onDeleteBlock={(id) => deleteBlockMutation.mutate(id)}
        />
      ) : null}
    </div>
  );
}
