import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { TripDashboard, TripList } from "@/components/operator/trip-dashboard";
import { CreateTripForm } from "@/components/operator/create-trip-form";
import { Skeleton } from "@/components/ui/skeleton";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Trip, Guest, Task, Shipment, ItineraryBlock, InsertTrip } from "@shared/schema";

export default function Dashboard() {
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [isCreatingTrip, setIsCreatingTrip] = useState(false);

  const { data: trips = [], isLoading: tripsLoading } = useQuery<Trip[]>({
    queryKey: ["/api/trips"]
  });

  const { data: selectedTripData } = useQuery<{
    trip: Trip;
    guests: Guest[];
    tasks: Task[];
    shipments: Shipment[];
    blocks: ItineraryBlock[];
  }>({
    queryKey: ["/api/trips", selectedTripId, "full"],
    enabled: !!selectedTripId
  });

  const createTripMutation = useMutation({
    mutationFn: async (trip: InsertTrip) => {
      return apiRequest("POST", "/api/trips", trip);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips"] });
      setIsCreatingTrip(false);
    }
  });

  const handleSelectTrip = (trip: Trip) => {
    setSelectedTripId(trip.id);
  };

  const handleBackToList = () => {
    setSelectedTripId(null);
  };

  if (tripsLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-9 w-24" />
        </div>
        <div className="grid gap-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (selectedTripId && selectedTripData) {
    return (
      <div className="p-6">
        <button 
          onClick={handleBackToList}
          className="text-sm text-muted-foreground hover:text-foreground mb-4 flex items-center gap-1"
          data-testid="button-back-to-trips"
        >
          Back to trips
        </button>
        <TripDashboard
          trip={selectedTripData.trip}
          guests={selectedTripData.guests}
          tasks={selectedTripData.tasks}
          shipments={selectedTripData.shipments}
          blocks={selectedTripData.blocks}
          onViewTrip={() => {}}
        />
      </div>
    );
  }

  return (
    <div className="p-6">
      <TripList
        trips={trips}
        onSelectTrip={handleSelectTrip}
        onCreateTrip={() => setIsCreatingTrip(true)}
      />
      <CreateTripForm
        isOpen={isCreatingTrip}
        onClose={() => setIsCreatingTrip(false)}
        onSubmit={(trip) => createTripMutation.mutate(trip)}
      />
    </div>
  );
}
