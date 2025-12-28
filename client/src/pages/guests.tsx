import { useQuery, useMutation } from "@tanstack/react-query";
import { GuestManagement } from "@/components/operator/guest-management";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Users } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import type { Trip, Guest, InsertGuest } from "@shared/schema";

export default function Guests() {
  const [selectedTripId, setSelectedTripId] = useState<string>("");

  const { data: trips = [], isLoading: tripsLoading } = useQuery<Trip[]>({
    queryKey: ["/api/trips"]
  });

  const { data: guests = [], isLoading: guestsLoading } = useQuery<Guest[]>({
    queryKey: ["/api/trips", selectedTripId, "guests"],
    enabled: !!selectedTripId
  });

  const addGuestMutation = useMutation({
    mutationFn: async (guest: InsertGuest) => {
      return apiRequest("POST", `/api/trips/${selectedTripId}/guests`, guest);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "guests"] });
    }
  });

  const updateGuestMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Guest> }) => {
      return apiRequest("PATCH", `/api/guests/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "guests"] });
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
          <h1 className="text-2xl font-semibold tracking-tight">Guests</h1>
          <p className="text-muted-foreground">Manage trip rosters and invites</p>
        </div>
        <Select value={selectedTripId} onValueChange={setSelectedTripId}>
          <SelectTrigger className="w-64" data-testid="select-trip-guests">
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
            <Users className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium mb-1">Select a trip</h3>
            <p className="text-sm text-muted-foreground">Choose a trip to manage its guest roster</p>
          </CardContent>
        </Card>
      ) : guestsLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : selectedTrip ? (
        <GuestManagement
          tripId={selectedTripId}
          guests={guests}
          inviteCode={selectedTrip.inviteCode || ""}
          onAddGuest={(guest) => addGuestMutation.mutate(guest)}
          onUpdateGuest={(id, updates) => updateGuestMutation.mutate({ id, updates })}
        />
      ) : null}
    </div>
  );
}
