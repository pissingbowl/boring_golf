import { useQuery, useMutation } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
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
  Star,
  Plus,
  MoreHorizontal
} from "lucide-react";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Tournament, Team, Leaderboard, LeaderboardEntry, Trip, TripMember, GameDefinition } from "@shared/domain";
import { TournamentDesigner, GameCard } from "@/components/operator/tournament-designer";
import { useActiveTripRole } from "@/hooks/use-user-role";

const TRIP_ID = "trip-001";

function TournamentsSkeleton() {
  return (
    <div className="bg-page">
      <div className="bg-page-header">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <Skeleton className="h-10 w-64 mb-8" />
      <div className="bg-games-grid">
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function Tournaments() {
  const [activeTab, setActiveTab] = useState<"games" | "tournaments">("games");
  const { isCaptain } = useActiveTripRole();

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

  if (tripLoading || tournamentsLoading || gamesLoading) {
    return <TournamentsSkeleton />;
  }

  const sideGames = games.filter(g => g.category === 'side_game');
  const regularGames = games.filter(g => g.category === 'game');
  const tournamentGames = games.filter(g => g.category === 'tournament');

  const gamesCount = sideGames.length + regularGames.length;
  const tournamentsCount = tournaments.length + tournamentGames.length;
  const totalCount = games.length + tournaments.length;

  return (
    <div className="bg-page" data-testid="tournaments-container">
      {/* Page Header */}
      <div className="bg-page-header">
        <div>
          <h1 className="bg-page-title" data-testid="text-page-title">Tournaments & Games</h1>
          <p className="bg-page-subtitle" data-testid="text-page-subtitle">
            {trip?.name} · {totalCount} competition{totalCount !== 1 ? "s" : ""} configured
          </p>
        </div>
        <TournamentDesigner tripId={TRIP_ID} members={members} />
      </div>

      {/* Tabs */}
      <div className="bg-tabs" data-testid="tabs-container">
        <button
          className={`bg-tab ${activeTab === "games" ? "active" : ""}`}
          onClick={() => setActiveTab("games")}
          data-testid="tab-games"
        >
          Games & Side Games ({gamesCount})
        </button>
        <button
          className={`bg-tab ${activeTab === "tournaments" ? "active" : ""}`}
          onClick={() => setActiveTab("tournaments")}
          data-testid="tab-tournaments"
        >
          Tournaments ({tournamentsCount})
        </button>
      </div>

      {/* Games & Side Games Tab */}
      {activeTab === "games" && (
        <div className="space-y-10">
          {/* Side Games Section */}
          {sideGames.length > 0 && (
            <div>
              <div className="bg-section-header">
                <Star className="bg-section-icon" />
                <span>Side Games</span>
                <span className="bg-section-count">({sideGames.length})</span>
              </div>
              <div className="bg-games-grid">
                {sideGames.map(game => (
                  <GameCard key={game.id} game={game} members={members} tripId={TRIP_ID} showManageGroups={isCaptain} />
                ))}
              </div>
            </div>
          )}

          {/* Regular Games Section */}
          {regularGames.length > 0 && (
            <div>
              <div className="bg-section-header">
                <Target className="bg-section-icon" />
                <span>Games</span>
                <span className="bg-section-count">({regularGames.length})</span>
              </div>
              <div className="bg-games-grid">
                {regularGames.map(game => (
                  <GameCard key={game.id} game={game} members={members} tripId={TRIP_ID} showManageGroups={isCaptain} />
                ))}
              </div>
            </div>
          )}

          {/* Tournament-Style Games */}
          {tournamentGames.length > 0 && (
            <div>
              <div className="bg-section-header">
                <Trophy className="bg-section-icon" />
                <span>Tournament-Style Games</span>
                <span className="bg-section-count">({tournamentGames.length})</span>
              </div>
              <div className="bg-games-grid">
                {tournamentGames.map(game => (
                  <GameCard key={game.id} game={game} members={members} tripId={TRIP_ID} showManageGroups={isCaptain} />
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {games.length === 0 && (
            <div className="bg-empty-state">
              <Target className="bg-empty-icon" />
              <h3>No games yet</h3>
              <p>Create a game, side game, or tournament to get started</p>
              <div style={{ marginTop: "var(--space-4)" }}>
                <TournamentDesigner tripId={TRIP_ID} members={members} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tournaments Tab */}
      {activeTab === "tournaments" && (
        <div className="space-y-10">
          {tournaments.length > 0 ? (
            tournaments.map(tournament => (
              <TournamentView 
                key={tournament.id} 
                tournament={tournament} 
                members={members} 
              />
            ))
          ) : (
            <div className="bg-empty-state">
              <Trophy className="bg-empty-icon" />
              <h3>No tournaments yet</h3>
              <p>Create a tournament from the button above</p>
            </div>
          )}
        </div>
      )}
    </div>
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
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "tournaments"] });
    }
  });

  const formatDescriptions: Record<string, { name: string; description: string }> = {
    scramble: { name: "Scramble", description: "All players hit, best shot selected" },
    best_ball: { name: "Best Ball", description: "Lowest individual score counts" },
    match_play: { name: "Match Play", description: "Hole-by-hole competition" },
    stableford: { name: "Stableford", description: "Points-based scoring" },
    skins: { name: "Skins", description: "Win outright to take the skin" },
    ryder_cup: { name: "Ryder Cup", description: "Team competition" }
  };

  const formatInfo = formatDescriptions[tournament.format] || { name: tournament.format, description: "" };
  const tournamentTeams = teams.filter(t => t.tournamentId === tournament.id);
  const entries = leaderboard?.entries || [];

  return (
    <div className="space-y-6" data-testid={`tournament-${tournament.id}`}>
      {/* Tournament Header Card */}
      <div className="bg-game-card">
        <div className="bg-card-header">
          <div className="bg-card-title-row">
            <Trophy className="bg-card-icon" />
            <span className="bg-card-title">{tournament.name}</span>
          </div>
          <div className="bg-badges">
            <span className="bg-badge bg-badge-type">{formatInfo.name}</span>
            {tournament.isActive && <span className="bg-badge bg-badge-active">Live</span>}
          </div>
        </div>
        
        <p className="bg-card-description">{formatInfo.description}</p>
        
        {tournament.rules && (
          <p className="bg-rules-text">{tournament.rules}</p>
        )}
        
        {tournament.prizePool && (
          <div className="bg-stakes-row">
            Prize Pool: <strong>${tournament.prizePool}</strong>
          </div>
        )}
        
        <div style={{ marginTop: "var(--space-4)" }}>
          <button
            className={`bg-btn ${tournament.isActive ? "bg-btn-secondary" : "bg-btn-primary"}`}
            onClick={() => updateTournamentMutation.mutate({
              id: tournament.id,
              updates: { isActive: !tournament.isActive }
            })}
            data-testid={`button-toggle-${tournament.id}`}
          >
            {tournament.isActive ? (
              <>
                <Pause className="w-4 h-4" />
                Pause Tournament
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Resume Tournament
              </>
            )}
          </button>
        </div>
      </div>

      {/* Teams and Leaderboard */}
      <div className="bg-games-grid">
        {/* Teams */}
        <div className="bg-game-card">
          <div className="bg-card-header">
            <div className="bg-card-title-row">
              <Users className="bg-card-icon" />
              <span className="bg-card-title">Teams</span>
            </div>
            <span className="bg-badge bg-badge-type">{tournamentTeams.length} teams</span>
          </div>
          
          {tournamentTeams.length > 0 ? (
            <div className="space-y-3">
              {tournamentTeams.map(team => (
                <div key={team.id} className="flex items-start gap-3">
                  <div
                    className="w-3 h-3 rounded-full mt-1.5 flex-shrink-0"
                    style={{ backgroundColor: team.color || "#6b7280" }}
                  />
                  <div>
                    <p className="font-medium text-sm">{team.name}</p>
                    <div className="bg-player-chips" style={{ marginTop: "var(--space-2)" }}>
                      {(team.memberIds || []).map(memberId => {
                        const member = members.find(m => m.id === memberId || m.userId === memberId);
                        return member ? (
                          <span key={memberId} className="bg-player-chip">
                            {member.profile?.name}
                          </span>
                        ) : null;
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm" style={{ color: "var(--bg-muted)" }}>No teams created yet</p>
          )}
        </div>

        {/* Leaderboard */}
        <div className="bg-game-card">
          <div className="bg-card-header">
            <div className="bg-card-title-row">
              <Trophy className="bg-card-icon" />
              <span className="bg-card-title">Leaderboard</span>
            </div>
            <span className={`bg-badge ${tournament.isActive ? "bg-badge-active" : "bg-badge-type"}`}>
              {tournament.isActive ? "Live" : "Final"}
            </span>
          </div>
          
          {entries.length > 0 ? (
            <div className="space-y-2">
              {entries.map((entry, index) => {
                const team = teams.find(t => t.id === entry.entityId);
                const rankChange = entry.previousRank ? entry.previousRank - entry.rank : 0;
                
                return (
                  <div
                    key={entry.entityId}
                    className="flex items-center gap-3 p-2 rounded-md"
                    style={{ 
                      background: index === 0 ? "rgba(201, 162, 39, 0.1)" : "var(--bg-surface)" 
                    }}
                  >
                    <div className="w-6 text-center flex-shrink-0">
                      {index === 0 ? (
                        <Medal className="w-4 h-4 mx-auto" style={{ color: "var(--bg-accent)" }} />
                      ) : (
                        <span className="text-sm font-medium" style={{ color: "var(--bg-muted)" }}>{entry.rank}</span>
                      )}
                    </div>
                    
                    {team?.color && (
                      <div
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: team.color }}
                      />
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{entry.entityName}</p>
                    </div>
                    
                    {rankChange !== 0 && (
                      <span className="flex items-center text-xs" style={{ color: rankChange > 0 ? "#16a34a" : "#dc2626" }}>
                        {rankChange > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      </span>
                    )}
                    
                    <div className="text-right">
                      <p className="text-lg font-semibold tabular-nums">{entry.totalScore}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm" style={{ color: "var(--bg-muted)" }}>No scores recorded yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
