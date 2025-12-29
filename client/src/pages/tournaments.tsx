import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Trophy, 
  Users, 
  Medal,
  Play,
  Pause,
  TrendingUp,
  TrendingDown,
  Minus,
  Target,
  Sparkles
} from "lucide-react";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Tournament, Team, Leaderboard, LeaderboardEntry, Trip, TripMember, GameDefinition } from "@shared/domain";
import { TournamentDesigner, GameCard } from "@/components/operator/tournament-designer";

const TRIP_ID = "trip-001";

const formatDescriptions: Record<string, { name: string; description: string }> = {
  scramble: { name: "Scramble", description: "All players hit, best shot selected" },
  best_ball: { name: "Best Ball", description: "Lowest individual score counts" },
  match_play: { name: "Match Play", description: "Hole-by-hole competition" },
  stableford: { name: "Stableford", description: "Points-based scoring" },
  skins: { name: "Skins", description: "Win outright to take the skin" },
  ryder_cup: { name: "Ryder Cup", description: "Team competition" }
};

function LeaderboardView({
  tournament,
  leaderboard,
  teams,
  members
}: {
  tournament: Tournament;
  leaderboard?: Leaderboard;
  teams: Team[];
  members: TripMember[];
}) {
  const entries = leaderboard?.entries || [];
  
  return (
    <Card data-testid="card-leaderboard">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-4">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            Leaderboard
          </CardTitle>
          <Badge variant={tournament.isActive ? "default" : "secondary"}>
            {tournament.isActive ? "Live" : "Final"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {entries.length > 0 ? (
          entries.map((entry, index) => {
            const team = teams.find(t => t.id === entry.entityId);
            const rankChange = entry.previousRank ? entry.previousRank - entry.rank : 0;
            
            return (
              <div
                key={entry.entityId}
                className={`flex items-center gap-3 p-3 rounded-md ${
                  index === 0 ? "bg-amber-50 dark:bg-amber-950/30" : "bg-muted/50"
                }`}
                data-testid={`leaderboard-entry-${entry.entityId}`}
              >
                <div className="flex-shrink-0 w-8 text-center">
                  {index === 0 ? (
                    <Medal className="h-5 w-5 text-amber-500 mx-auto" />
                  ) : index === 1 ? (
                    <Medal className="h-5 w-5 text-gray-400 mx-auto" />
                  ) : index === 2 ? (
                    <Medal className="h-5 w-5 text-amber-700 mx-auto" />
                  ) : (
                    <span className="text-lg font-semibold text-muted-foreground">{entry.rank}</span>
                  )}
                </div>
                
                {team?.color && (
                  <div
                    className="h-3 w-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: team.color }}
                  />
                )}
                
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{entry.entityName}</p>
                  <p className="text-xs text-muted-foreground">
                    {entry.isTeam ? `${team?.memberIds?.length || 0} players` : "Individual"}
                    {entry.thru > 0 && ` - Thru ${entry.thru}`}
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  {rankChange !== 0 && (
                    <span className={`flex items-center text-xs ${rankChange > 0 ? "text-green-600" : "text-red-600"}`}>
                      {rankChange > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {Math.abs(rankChange)}
                    </span>
                  )}
                  {rankChange === 0 && entry.previousRank && (
                    <Minus className="h-3 w-3 text-muted-foreground" />
                  )}
                </div>
                
                <div className="text-right">
                  <p className="text-xl font-semibold tabular-nums">
                    {tournament.format === "stableford" ? entry.totalScore : entry.totalScore}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {tournament.format === "stableford" ? "pts" : "strokes"}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-sm text-muted-foreground text-center py-6">
            No scores recorded yet
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function TournamentCard({
  tournament,
  teams,
  members,
  leaderboard,
  onToggleActive
}: {
  tournament: Tournament;
  teams: Team[];
  members: TripMember[];
  leaderboard?: Leaderboard;
  onToggleActive: () => void;
}) {
  const tournamentTeams = teams.filter(t => t.tournamentId === tournament.id);
  const formatInfo = formatDescriptions[tournament.format] || { name: tournament.format, description: "" };

  return (
    <div className="space-y-6" data-testid={`tournament-${tournament.id}`}>
      <Card>
        <CardContent className="flex items-center justify-between gap-4 py-4">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h3 className="font-semibold text-lg">{tournament.name}</h3>
              <Badge variant="secondary" className="capitalize">
                {formatInfo.name}
              </Badge>
              {tournament.isActive && (
                <Badge className="bg-green-600">Live</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{formatInfo.description}</p>
            {tournament.rules && (
              <p className="text-sm text-muted-foreground mt-1">{tournament.rules}</p>
            )}
            {tournament.prizePool && (
              <p className="text-sm font-medium mt-2">Prize Pool: ${tournament.prizePool}</p>
            )}
          </div>
          <Button
            variant={tournament.isActive ? "secondary" : "default"}
            size="sm"
            onClick={onToggleActive}
            data-testid={`button-toggle-${tournament.id}`}
          >
            {tournament.isActive ? (
              <>
                <Pause className="h-3 w-3 mr-1" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3 w-3 mr-1" />
                Resume
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-medium flex items-center gap-2">
              <Users className="h-4 w-4" />
              Teams ({tournamentTeams.length})
            </h3>
          </div>

          <div className="space-y-3">
            {tournamentTeams.map(team => (
              <Card key={team.id} data-testid={`team-card-${team.id}`}>
                <CardContent className="py-3">
                  <div className="flex items-center gap-3 mb-2">
                    <div
                      className="h-4 w-4 rounded-full"
                      style={{ backgroundColor: team.color || "#6b7280" }}
                    />
                    <h4 className="font-medium">{team.name}</h4>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(team.memberIds || []).map(memberId => {
                      const member = members.find(m => m.id === memberId || m.userId === memberId);
                      return member ? (
                        <Badge key={memberId} variant="secondary" className="text-xs">
                          {member.profile?.name}
                          {member.profile?.preferences?.handicap != null && ` (${member.profile.preferences.handicap})`}
                        </Badge>
                      ) : null;
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}
            {tournamentTeams.length === 0 && (
              <Card>
                <CardContent className="py-8 text-center">
                  <Users className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No teams created yet</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <LeaderboardView
          tournament={tournament}
          leaderboard={leaderboard}
          teams={tournamentTeams}
          members={members}
        />
      </div>
    </div>
  );
}

function TournamentsSkeleton() {
  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <Skeleton className="h-10 w-64 mb-6" />
      <div className="grid lg:grid-cols-2 gap-6">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

// Category icon mapping for games list
const CATEGORY_ICONS: Record<string, typeof Trophy> = {
  tournament: Trophy,
  game: Target,
  side_game: Sparkles,
};

export default function Tournaments() {
  const [selectedTournamentId, setSelectedTournamentId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"tournaments" | "games">("games");

  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", TRIP_ID]
  });

  const { data: tournaments = [], isLoading: tournamentsLoading } = useQuery<Tournament[]>({
    queryKey: ["/api/trips", TRIP_ID, "tournaments"]
  });

  const { data: games = [], isLoading: gamesLoading } = useQuery<GameDefinition[]>({
    queryKey: ["/api/trips", TRIP_ID, "games"]
  });

  const { data: members = [] } = useQuery<TripMember[]>({
    queryKey: ["/api/trips", TRIP_ID, "members"]
  });

  const activeTournamentId = selectedTournamentId || tournaments[0]?.id;

  const { data: teams = [] } = useQuery<Team[]>({
    queryKey: ["/api/tournaments", activeTournamentId, "teams"],
    enabled: !!activeTournamentId
  });

  const { data: leaderboard } = useQuery<Leaderboard>({
    queryKey: ["/api/tournaments", activeTournamentId, "leaderboard"],
    enabled: !!activeTournamentId
  });

  const updateTournamentMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Tournament> }) => {
      return apiRequest("PATCH", `/api/tournaments/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "tournaments"] });
    }
  });

  if (tripLoading || tournamentsLoading || gamesLoading) {
    return <TournamentsSkeleton />;
  }

  const selectedTournament = tournaments.find(t => t.id === activeTournamentId);

  // Group games by category
  const tournamentGames = games.filter(g => g.category === 'tournament');
  const regularGames = games.filter(g => g.category === 'game');
  const sideGames = games.filter(g => g.category === 'side_game');

  return (
    <div className="p-6" data-testid="tournaments-container">
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tournaments & Games</h1>
          <p className="text-muted-foreground">
            {trip?.name} - {tournaments.length + games.length} competition{(tournaments.length + games.length) !== 1 ? "s" : ""} configured
          </p>
        </div>
        <TournamentDesigner tripId={TRIP_ID} members={members} />
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "tournaments" | "games")}>
        <TabsList className="mb-6">
          <TabsTrigger value="games" data-testid="tab-games">
            Games & Side Games ({games.length})
          </TabsTrigger>
          <TabsTrigger value="tournaments" data-testid="tab-tournaments">
            Tournaments ({tournaments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="games" className="space-y-8">
          {/* Side Games Section */}
          {sideGames.length > 0 && (
            <div>
              <h2 className="text-lg font-medium flex items-center gap-2 mb-4">
                <Sparkles className="h-5 w-5 text-amber-500" />
                Side Games ({sideGames.length})
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sideGames.map(game => (
                  <GameCard key={game.id} game={game} members={members} tripId={TRIP_ID} />
                ))}
              </div>
            </div>
          )}

          {/* Regular Games Section */}
          {regularGames.length > 0 && (
            <div>
              <h2 className="text-lg font-medium flex items-center gap-2 mb-4">
                <Target className="h-5 w-5 text-blue-500" />
                Games ({regularGames.length})
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {regularGames.map(game => (
                  <GameCard key={game.id} game={game} members={members} tripId={TRIP_ID} />
                ))}
              </div>
            </div>
          )}

          {/* Tournament-style Games */}
          {tournamentGames.length > 0 && (
            <div>
              <h2 className="text-lg font-medium flex items-center gap-2 mb-4">
                <Trophy className="h-5 w-5 text-green-600" />
                Tournament-Style Games ({tournamentGames.length})
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tournamentGames.map(game => (
                  <GameCard key={game.id} game={game} members={members} tripId={TRIP_ID} />
                ))}
              </div>
            </div>
          )}

          {games.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Target className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h3 className="font-medium mb-1">No games yet</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Create a game, side game, or tournament to get started
                </p>
                <TournamentDesigner tripId={TRIP_ID} members={members} />
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="tournaments">
          {tournaments.length > 0 ? (
            <Tabs value={activeTournamentId || undefined} onValueChange={setSelectedTournamentId}>
              <TabsList className="mb-6">
                {tournaments.map(t => (
                  <TabsTrigger key={t.id} value={t.id} data-testid={`tab-tournament-${t.id}`}>
                    {t.name}
                    {t.isActive && <span className="ml-2 h-2 w-2 rounded-full bg-green-500" />}
                  </TabsTrigger>
                ))}
              </TabsList>

              {selectedTournament && (
                <TabsContent value={selectedTournament.id}>
                  <TournamentCard
                    tournament={selectedTournament}
                    teams={teams}
                    members={members}
                    leaderboard={leaderboard}
                    onToggleActive={() => 
                      updateTournamentMutation.mutate({
                        id: selectedTournament.id,
                        updates: { isActive: !selectedTournament.isActive }
                      })
                    }
                  />
                </TabsContent>
              )}
            </Tabs>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Trophy className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h3 className="font-medium mb-1">No tournaments yet</h3>
                <p className="text-sm text-muted-foreground">
                  Create a tournament from the designer above
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
