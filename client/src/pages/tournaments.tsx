import { useQuery, useMutation } from "@tanstack/react-query";
import { useTripContext } from "@/contexts/trip-context";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Trophy, 
  Users, 
  Medal,
  Play,
  Pause,
  TrendingUp,
  TrendingDown,
  Target,
  Star,
  Plus,
  Calendar,
  DollarSign,
  FileText,
  Clock
} from "lucide-react";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Tournament, Team, Leaderboard, LeaderboardEntry, Trip, TripMember, GameDefinition } from "@shared/domain";
import { TournamentDesigner, GameCard } from "@/components/operator/tournament-designer";
import { useActiveTripRole } from "@/hooks/use-user-role";

function TournamentsSkeleton() {
  return (
    <div className="min-h-screen p-6 md:p-8" style={{ background: "var(--bg-background)" }}>
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <Skeleton className="h-10 w-56 mb-2" />
            <Skeleton className="h-5 w-72" />
          </div>
          <Skeleton className="h-11 w-48" />
        </div>
        <Skeleton className="h-12 w-96 mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status, isActive }: { status: "upcoming" | "active" | "completed"; isActive?: boolean }) {
  if (status === "active" || isActive) {
    return (
      <Badge 
        className="bg-[var(--bg-accent)]/15 text-[var(--bg-accent)] border-0 flex items-center gap-1.5"
        data-testid="badge-status-active"
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--bg-accent)] opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--bg-accent)]"></span>
        </span>
        Active
      </Badge>
    );
  }
  
  if (status === "completed") {
    return (
      <Badge 
        variant="secondary" 
        className="bg-[var(--bg-secondary)]/15 text-[var(--bg-secondary)] border-0"
        data-testid="badge-status-completed"
      >
        Completed
      </Badge>
    );
  }
  
  return (
    <Badge 
      variant="outline" 
      className="text-[var(--bg-muted)] border-[var(--bg-muted)]/30"
      data-testid="badge-status-upcoming"
    >
      <Clock className="w-3 h-3 mr-1" />
      Upcoming
    </Badge>
  );
}

function FormatBadge({ format }: { format: string }) {
  const formatLabels: Record<string, string> = {
    scramble: "Scramble",
    best_ball: "Best Ball",
    match_play: "Match Play",
    stableford: "Stableford",
    skins: "Skins",
    ryder_cup: "Ryder Cup",
    stroke_play: "Stroke Play",
    alternate_shot: "Alternate Shot",
    shamble: "Shamble",
    nassau: "Nassau",
    closest_to_pin: "Closest to Pin",
    long_drive: "Long Drive",
    wolf: "Wolf",
    bingo_bango_bongo: "Bingo Bango Bongo",
    snake: "Snake",
    scramble_tournament: "Scramble Tournament"
  };
  
  return (
    <Badge 
      variant="outline" 
      className="text-[var(--bg-primary)] border-[var(--bg-primary)]/20 font-medium"
      data-testid="badge-format"
    >
      {formatLabels[format] || format}
    </Badge>
  );
}

export default function Tournaments() {
  const { tripId } = useTripContext();
  const [activeTab, setActiveTab] = useState<"tournaments" | "games" | "side_games">("tournaments");
  const { isCaptain } = useActiveTripRole();

  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", tripId],
    enabled: !!tripId,
  });

  const { data: tournaments = [], isLoading: tournamentsLoading } = useQuery<Tournament[]>({
    queryKey: ["/api/trips", tripId, "tournaments"],
    enabled: !!tripId,
  });

  const { data: games = [], isLoading: gamesLoading } = useQuery<GameDefinition[]>({
    queryKey: ["/api/trips", tripId, "games"],
    enabled: !!tripId,
  });

  const { data: members = [] } = useQuery<TripMember[]>({
    queryKey: ["/api/trips", tripId, "members"],
    enabled: !!tripId,
  });

  if (tripLoading || tournamentsLoading || gamesLoading) {
    return <TournamentsSkeleton />;
  }

  const sideGames = games.filter(g => g.category === 'side_game');
  const regularGames = games.filter(g => g.category === 'game');
  const tournamentGames = games.filter(g => g.category === 'tournament');

  const tournamentsCount = tournaments.length + tournamentGames.length;
  const totalCount = games.length + tournaments.length;

  return (
    <div 
      className="min-h-screen p-6 md:p-8" 
      style={{ background: "var(--bg-background)" }}
      data-testid="tournaments-container"
    >
      <div className="max-w-6xl mx-auto">
        {/* Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
          <div>
            <h1 
              className="text-4xl md:text-5xl font-medium tracking-tight mb-2"
              style={{ fontFamily: "var(--font-serif)", color: "var(--bg-primary)" }}
              data-testid="text-page-title"
            >
              Tournaments
            </h1>
            <p 
              className="text-base"
              style={{ color: "var(--bg-muted)", fontFamily: "var(--font-sans)" }}
              data-testid="text-page-subtitle"
            >
              {trip?.name} · {totalCount} competition{totalCount !== 1 ? "s" : ""} configured
            </p>
          </div>
          <Button 
            className="text-white font-medium shadow-md hover:shadow-lg transition-shadow"
            style={{ 
              background: "var(--bg-accent)", 
              fontFamily: "var(--font-sans)"
            }}
            onClick={() => {
              const trigger = document.querySelector('[data-testid="button-create-game"]') as HTMLElement;
              trigger?.click();
            }}
            data-testid="button-create-tournament"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Tournament
          </Button>
          <div className="hidden">
            <TournamentDesigner tripId={tripId} members={members} />
          </div>
        </div>

        {/* Elegant Tabs */}
        <div 
          className="flex gap-1 p-1 rounded-lg mb-8 w-fit"
          style={{ background: "var(--bg-surface)" }}
          data-testid="tabs-container"
        >
          <button
            className={`px-5 py-2.5 rounded-md text-sm font-medium transition-all ${
              activeTab === "tournaments" 
                ? "bg-white shadow-sm" 
                : "hover:bg-white/50"
            }`}
            style={{ 
              color: activeTab === "tournaments" ? "var(--bg-primary)" : "var(--bg-muted)",
              fontFamily: "var(--font-sans)"
            }}
            onClick={() => setActiveTab("tournaments")}
            data-testid="tab-tournaments"
          >
            Tournaments ({tournamentsCount})
          </button>
          <button
            className={`px-5 py-2.5 rounded-md text-sm font-medium transition-all ${
              activeTab === "games" 
                ? "bg-white shadow-sm" 
                : "hover:bg-white/50"
            }`}
            style={{ 
              color: activeTab === "games" ? "var(--bg-primary)" : "var(--bg-muted)",
              fontFamily: "var(--font-sans)"
            }}
            onClick={() => setActiveTab("games")}
            data-testid="tab-games"
          >
            Games ({regularGames.length})
          </button>
          <button
            className={`px-5 py-2.5 rounded-md text-sm font-medium transition-all ${
              activeTab === "side_games" 
                ? "bg-white shadow-sm" 
                : "hover:bg-white/50"
            }`}
            style={{ 
              color: activeTab === "side_games" ? "var(--bg-primary)" : "var(--bg-muted)",
              fontFamily: "var(--font-sans)"
            }}
            onClick={() => setActiveTab("side_games")}
            data-testid="tab-side-games"
          >
            Side Games ({sideGames.length})
          </button>
        </div>

        {/* Tournaments Tab */}
        {activeTab === "tournaments" && (
          <div className="space-y-8">
            {tournamentGames.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {tournamentGames.map(game => (
                  <GameCard key={game.id} game={game} members={members} tripId={tripId} showManageGroups={isCaptain} />
                ))}
              </div>
            )}
            
            {tournaments.length > 0 ? (
              tournaments.map(tournament => (
                <TournamentView 
                  key={tournament.id} 
                  tournament={tournament} 
                  members={members} 
                />
              ))
            ) : tournamentGames.length === 0 ? (
              <EmptyState 
                icon={Trophy}
                title="No Tournaments Yet"
                description="Create your first tournament to get started with the competition."
                tripId={tripId}
                members={members}
              />
            ) : null}
          </div>
        )}

        {/* Games Tab */}
        {activeTab === "games" && (
          <div className="space-y-8">
            {regularGames.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {regularGames.map(game => (
                  <GameCard key={game.id} game={game} members={members} tripId={tripId} showManageGroups={isCaptain} />
                ))}
              </div>
            ) : (
              <EmptyState 
                icon={Target}
                title="No Games Yet"
                description="Add a game to track scores and keep everyone competing."
                tripId={tripId}
                members={members}
              />
            )}
          </div>
        )}

        {/* Side Games Tab */}
        {activeTab === "side_games" && (
          <div className="space-y-8">
            {sideGames.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {sideGames.map(game => (
                  <GameCard key={game.id} game={game} members={members} tripId={tripId} showManageGroups={isCaptain} />
                ))}
              </div>
            ) : (
              <EmptyState 
                icon={Star}
                title="No Side Games Yet"
                description="Side games add extra fun with contests like closest to pin and long drive."
                tripId={tripId}
                members={members}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState({ 
  icon: Icon, 
  title, 
  description,
  tripId,
  members
}: { 
  icon: typeof Trophy; 
  title: string; 
  description: string;
  tripId: string;
  members: TripMember[];
}) {
  return (
    <Card 
      className="bg-white border-0 shadow-md"
      data-testid="empty-state"
    >
      <CardContent className="flex flex-col items-center justify-center py-16 px-8 text-center">
        <div 
          className="w-16 h-16 rounded-full flex items-center justify-center mb-6"
          style={{ background: "var(--bg-surface)" }}
        >
          <Icon className="w-8 h-8" style={{ color: "var(--bg-accent)" }} />
        </div>
        <h3 
          className="text-2xl font-medium mb-2"
          style={{ fontFamily: "var(--font-serif)", color: "var(--bg-primary)" }}
        >
          {title}
        </h3>
        <p 
          className="max-w-md mb-6"
          style={{ color: "var(--bg-muted)", fontFamily: "var(--font-sans)" }}
        >
          {description}
        </p>
        <TournamentDesigner tripId={tripId} members={members} />
      </CardContent>
    </Card>
  );
}

function TournamentView({ tournament, members }: { tournament: Tournament; members: TripMember[] }) {
  const { data: teams = [] } = useQuery<Team[]>({
    queryKey: ["/api/tournaments", tournament.id, "teams"],
  });

  const { data: leaderboard } = useQuery<Leaderboard>({
    queryKey: ["/api/tournaments", tournament.id, "leaderboard"],
  });

  const updateTournamentMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Tournament> }) => {
      return apiRequest("PATCH", `/api/tournaments/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "tournaments"] });
    }
  });

  const formatDescriptions: Record<string, { name: string; description: string }> = {
    scramble: { name: "Scramble", description: "All players hit, best shot selected" },
    best_ball: { name: "Best Ball", description: "Lowest individual score counts" },
    match_play: { name: "Match Play", description: "Hole-by-hole competition" },
    stableford: { name: "Stableford", description: "Points-based scoring" },
    skins: { name: "Skins", description: "Win outright to take the skin" },
    ryder_cup: { name: "Ryder Cup", description: "Team competition" },
    stroke_play: { name: "Stroke Play", description: "Total strokes over all rounds" }
  };

  const formatInfo = formatDescriptions[tournament.format] || { name: tournament.format, description: "" };
  const tournamentTeams = teams.filter(t => t.tournamentId === tournament.id);
  const entries = leaderboard?.entries || [];

  const getStatus = (): "upcoming" | "active" | "completed" => {
    if (tournament.isActive) return "active";
    if (entries.length > 0) return "completed";
    return "upcoming";
  };

  return (
    <div className="space-y-6" data-testid={`tournament-${tournament.id}`}>
      {/* Tournament Header Card */}
      <Card 
        className={`bg-white border-0 shadow-md overflow-hidden ${
          tournament.isActive ? "ring-2 ring-[var(--bg-accent)] ring-offset-2" : ""
        }`}
        data-testid={`card-tournament-${tournament.id}`}
      >
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div 
                className="w-12 h-12 rounded-lg flex items-center justify-center"
                style={{ background: "var(--bg-primary)" }}
              >
                <Trophy className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 
                  className="text-2xl font-medium"
                  style={{ fontFamily: "var(--font-serif)", color: "var(--bg-primary)" }}
                  data-testid={`text-tournament-name-${tournament.id}`}
                >
                  {tournament.name}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <FormatBadge format={tournament.format} />
                  <StatusBadge status={getStatus()} isActive={tournament.isActive} />
                </div>
              </div>
            </div>
            
            <Button
              variant={tournament.isActive ? "outline" : "default"}
              className={tournament.isActive ? "" : "text-white"}
              style={tournament.isActive ? {} : { background: "var(--bg-primary)" }}
              onClick={() => updateTournamentMutation.mutate({
                id: tournament.id,
                updates: { isActive: !tournament.isActive }
              })}
              data-testid={`button-toggle-${tournament.id}`}
            >
              {tournament.isActive ? (
                <>
                  <Pause className="w-4 h-4 mr-2" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Start
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <p 
            className="text-sm"
            style={{ color: "var(--bg-muted)", fontFamily: "var(--font-sans)" }}
            data-testid={`text-format-description-${tournament.id}`}
          >
            {formatInfo.description}
          </p>
          
          {tournament.rules && (
            <div 
              className="p-4 rounded-lg"
              style={{ background: "var(--bg-surface)" }}
            >
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4" style={{ color: "var(--bg-muted)" }} />
                <span 
                  className="text-sm font-medium"
                  style={{ color: "var(--bg-primary)", fontFamily: "var(--font-sans)" }}
                >
                  Rules
                </span>
              </div>
              <p 
                className="text-sm"
                style={{ color: "var(--bg-muted)", fontFamily: "var(--font-sans)" }}
                data-testid={`text-rules-${tournament.id}`}
              >
                {tournament.rules}
              </p>
            </div>
          )}
          
          {tournament.prizePool && (
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4" style={{ color: "var(--bg-accent)" }} />
              <span 
                className="text-sm"
                style={{ color: "var(--bg-muted)", fontFamily: "var(--font-sans)" }}
              >
                Prize Pool:
              </span>
              <span 
                className="text-lg font-semibold"
                style={{ color: "var(--bg-accent)", fontFamily: "var(--font-serif)" }}
                data-testid={`text-prize-pool-${tournament.id}`}
              >
                ${tournament.prizePool.toLocaleString()}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Teams and Leaderboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Teams Card */}
        <Card className="bg-white border-0 shadow-md" data-testid={`card-teams-${tournament.id}`}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5" style={{ color: "var(--bg-primary)" }} />
                <h3 
                  className="text-lg font-medium"
                  style={{ fontFamily: "var(--font-serif)", color: "var(--bg-primary)" }}
                >
                  Teams
                </h3>
              </div>
              <Badge 
                variant="secondary"
                className="text-xs"
                style={{ background: "var(--bg-surface)", color: "var(--bg-muted)" }}
              >
                {tournamentTeams.length} team{tournamentTeams.length !== 1 ? "s" : ""}
              </Badge>
            </div>
          </CardHeader>
          
          <CardContent>
            {tournamentTeams.length > 0 ? (
              <div className="space-y-4">
                {tournamentTeams.map(team => (
                  <div 
                    key={team.id} 
                    className="p-4 rounded-lg border"
                    style={{ 
                      borderColor: team.color || "var(--bg-surface)",
                      borderLeftWidth: "4px"
                    }}
                    data-testid={`team-${team.id}`}
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: team.color || "#6b7280" }}
                      />
                      <span 
                        className="font-medium"
                        style={{ fontFamily: "var(--font-serif)", color: "var(--bg-primary)" }}
                        data-testid={`text-team-name-${team.id}`}
                      >
                        {team.name}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(team.memberIds || []).map(memberId => {
                        const member = members.find(m => m.id === memberId || m.userId === memberId);
                        if (!member) return null;
                        const initials = member.profile?.name
                          ?.split(' ')
                          .map(n => n[0])
                          .join('')
                          .toUpperCase()
                          .slice(0, 2) || '??';
                        return (
                          <div 
                            key={memberId} 
                            className="flex items-center gap-2 px-2 py-1 rounded-full"
                            style={{ background: "var(--bg-surface)" }}
                            data-testid={`member-${memberId}`}
                          >
                            <Avatar className="w-6 h-6">
                              <AvatarFallback 
                                className="text-xs text-white"
                                style={{ background: team.color || "var(--bg-secondary)" }}
                              >
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <span 
                              className="text-sm"
                              style={{ color: "var(--bg-primary)", fontFamily: "var(--font-sans)" }}
                            >
                              {member.profile?.name}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p 
                className="text-sm text-center py-8"
                style={{ color: "var(--bg-muted)", fontFamily: "var(--font-sans)" }}
              >
                No teams created yet
              </p>
            )}
          </CardContent>
        </Card>

        {/* Leaderboard Card */}
        <Card className="bg-white border-0 shadow-md" data-testid={`card-leaderboard-${tournament.id}`}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5" style={{ color: "var(--bg-accent)" }} />
                <h3 
                  className="text-lg font-medium"
                  style={{ fontFamily: "var(--font-serif)", color: "var(--bg-primary)" }}
                >
                  Leaderboard
                </h3>
              </div>
              <StatusBadge status={getStatus()} isActive={tournament.isActive} />
            </div>
          </CardHeader>
          
          <CardContent>
            {entries.length > 0 ? (
              <div className="overflow-hidden rounded-lg border" style={{ borderColor: "var(--bg-surface)" }}>
                <table className="w-full" data-testid={`table-leaderboard-${tournament.id}`}>
                  <thead>
                    <tr style={{ background: "var(--bg-surface)" }}>
                      <th 
                        className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider"
                        style={{ color: "var(--bg-muted)", fontFamily: "var(--font-sans)" }}
                      >
                        Rank
                      </th>
                      <th 
                        className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider"
                        style={{ color: "var(--bg-muted)", fontFamily: "var(--font-sans)" }}
                      >
                        Name
                      </th>
                      <th 
                        className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider"
                        style={{ color: "var(--bg-muted)", fontFamily: "var(--font-sans)" }}
                      >
                        Score
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--bg-surface)" }}>
                    {entries.map((entry, index) => {
                      const team = teams.find(t => t.id === entry.entityId);
                      const rankChange = entry.previousRank ? entry.previousRank - entry.rank : 0;
                      
                      return (
                        <tr
                          key={entry.entityId}
                          className={index === 0 ? "" : ""}
                          style={{ 
                            background: index === 0 ? "rgba(201, 162, 39, 0.08)" : "white" 
                          }}
                          data-testid={`leaderboard-row-${entry.entityId}`}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {index === 0 ? (
                                <Medal className="w-5 h-5" style={{ color: "var(--bg-accent)" }} />
                              ) : index === 1 ? (
                                <Medal className="w-5 h-5 text-gray-400" />
                              ) : index === 2 ? (
                                <Medal className="w-5 h-5 text-amber-600" />
                              ) : (
                                <span 
                                  className="text-sm font-medium w-5 text-center"
                                  style={{ color: "var(--bg-muted)" }}
                                >
                                  {entry.rank}
                                </span>
                              )}
                              {rankChange !== 0 && (
                                <span 
                                  className="flex items-center text-xs"
                                  style={{ color: rankChange > 0 ? "#16a34a" : "#dc2626" }}
                                >
                                  {rankChange > 0 ? (
                                    <TrendingUp className="w-3 h-3" />
                                  ) : (
                                    <TrendingDown className="w-3 h-3" />
                                  )}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {team?.color && (
                                <div
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: team.color }}
                                />
                              )}
                              <span 
                                className="font-medium"
                                style={{ 
                                  fontFamily: "var(--font-sans)", 
                                  color: "var(--bg-primary)" 
                                }}
                              >
                                {entry.entityName}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span 
                              className="text-xl font-semibold tabular-nums"
                              style={{ 
                                fontFamily: "var(--font-serif)", 
                                color: index === 0 ? "var(--bg-accent)" : "var(--bg-primary)" 
                              }}
                            >
                              {entry.totalScore}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <Trophy className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--bg-surface)" }} />
                <p 
                  className="text-sm"
                  style={{ color: "var(--bg-muted)", fontFamily: "var(--font-sans)" }}
                >
                  No scores recorded yet
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
