import { useQuery, useMutation } from "@tanstack/react-query";
import { TournamentAdmin } from "@/components/operator/tournament-admin";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import type { Trip, Tournament, Team, Round, Score, Guest, InsertTournament, InsertTeam, InsertRound } from "@shared/schema";

export default function Tournaments() {
  const [selectedTripId, setSelectedTripId] = useState<string>("");

  const { data: trips = [], isLoading: tripsLoading } = useQuery<Trip[]>({
    queryKey: ["/api/trips"]
  });

  const { data: tournaments = [], isLoading: tournamentsLoading } = useQuery<Tournament[]>({
    queryKey: ["/api/trips", selectedTripId, "tournaments"],
    enabled: !!selectedTripId
  });

  const { data: teams = [] } = useQuery<Team[]>({
    queryKey: ["/api/trips", selectedTripId, "teams"],
    enabled: !!selectedTripId
  });

  const { data: rounds = [] } = useQuery<Round[]>({
    queryKey: ["/api/trips", selectedTripId, "rounds"],
    enabled: !!selectedTripId
  });

  const { data: scores = [] } = useQuery<Score[]>({
    queryKey: ["/api/trips", selectedTripId, "scores"],
    enabled: !!selectedTripId
  });

  const { data: guests = [] } = useQuery<Guest[]>({
    queryKey: ["/api/trips", selectedTripId, "guests"],
    enabled: !!selectedTripId
  });

  const addTournamentMutation = useMutation({
    mutationFn: async (tournament: InsertTournament) => {
      return apiRequest("POST", `/api/trips/${selectedTripId}/tournaments`, tournament);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "tournaments"] });
    }
  });

  const updateTournamentMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Tournament> }) => {
      return apiRequest("PATCH", `/api/tournaments/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "tournaments"] });
    }
  });

  const addTeamMutation = useMutation({
    mutationFn: async (team: InsertTeam) => {
      return apiRequest("POST", `/api/tournaments/${team.tournamentId}/teams`, team);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "teams"] });
    }
  });

  const addRoundMutation = useMutation({
    mutationFn: async (round: InsertRound) => {
      return apiRequest("POST", `/api/tournaments/${round.tournamentId}/rounds`, round);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "rounds"] });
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
          <h1 className="text-2xl font-semibold tracking-tight">Tournaments</h1>
          <p className="text-muted-foreground">Manage competition formats and scoring</p>
        </div>
        <Select value={selectedTripId} onValueChange={setSelectedTripId}>
          <SelectTrigger className="w-64" data-testid="select-trip-tournaments">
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
            <Trophy className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium mb-1">Select a trip</h3>
            <p className="text-sm text-muted-foreground">Choose a trip to manage tournaments</p>
          </CardContent>
        </Card>
      ) : tournamentsLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <TournamentAdmin
          tripId={selectedTripId}
          tournaments={tournaments}
          teams={teams}
          rounds={rounds}
          scores={scores}
          guests={guests}
          onAddTournament={(tournament) => addTournamentMutation.mutate(tournament)}
          onUpdateTournament={(id, updates) => updateTournamentMutation.mutate({ id, updates })}
          onAddTeam={(team) => addTeamMutation.mutate(team)}
          onAddRound={(round) => addRoundMutation.mutate(round)}
        />
      )}
    </div>
  );
}
