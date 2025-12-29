import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearch } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  ClipboardList, 
  MapPin, 
  Users, 
  Flag,
  ChevronLeft,
  ChevronRight,
  Save,
  Trophy,
  Target,
  Sparkles,
  Calendar
} from "lucide-react";
import { Link } from "wouter";
import type { GameDefinition, TripMember, Round, TripWithDetails } from "@shared/domain";

const TRIP_ID = "trip-001";

export default function Scorecard() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const gameIdFromUrl = params.get("gameId");

  const [selectedGameId, setSelectedGameId] = useState<string>(gameIdFromUrl || "");
  const [selectedRoundId, setSelectedRoundId] = useState<string>("");
  const [currentHole, setCurrentHole] = useState(1);
  const [scores, setScores] = useState<Record<string, number[]>>({});

  const { data: tripData, isLoading: tripLoading } = useQuery<TripWithDetails>({
    queryKey: ["/api/trips", TRIP_ID, "full"],
  });

  const { data: games = [], isLoading: gamesLoading } = useQuery<GameDefinition[]>({
    queryKey: ["/api/trips", TRIP_ID, "games"],
  });

  const { data: rounds = [], isLoading: roundsLoading } = useQuery<Round[]>({
    queryKey: ["/api/tournaments", "tourn-001", "rounds"],
  });

  const members = tripData?.members || [];
  const selectedGame = games.find(g => g.id === selectedGameId);
  const selectedRound = rounds.find(r => r.id === selectedRoundId);
  
  const gamePlayers = selectedGame 
    ? members.filter(m => selectedGame.playerIds.includes(m.id))
    : [];

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "tournament": return Trophy;
      case "game": return Target;
      case "side_game": return Sparkles;
      default: return Target;
    }
  };

  const handleScoreChange = (memberId: string, hole: number, value: string) => {
    const numValue = parseInt(value) || 0;
    setScores(prev => {
      const playerScores = [...(prev[memberId] || Array(18).fill(0))];
      playerScores[hole - 1] = numValue;
      return { ...prev, [memberId]: playerScores };
    });
  };

  const getPlayerScore = (memberId: string, hole: number): number => {
    return scores[memberId]?.[hole - 1] || 0;
  };

  const getTotalScore = (memberId: string): number => {
    const playerScores = scores[memberId] || [];
    return playerScores.reduce((sum, s) => sum + (s || 0), 0);
  };

  const getHolesThroughScore = (memberId: string): number => {
    const playerScores = scores[memberId] || [];
    return playerScores.filter(s => s > 0).length;
  };

  const goToPrevHole = () => setCurrentHole(h => Math.max(1, h - 1));
  const goToNextHole = () => setCurrentHole(h => Math.min(18, h + 1));

  const isLoading = tripLoading || gamesLoading || roundsLoading;

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-page-title">
            <ClipboardList className="h-6 w-6 text-primary" />
            Scorecard
          </h1>
          <p className="text-muted-foreground mt-1">
            Enter scores as you play
          </p>
        </div>
        <Link href="/tournaments">
          <Button variant="outline" data-testid="button-back-tournaments">
            Back to Tournaments
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Select Game & Round</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Game / Tournament</label>
              <Select value={selectedGameId} onValueChange={setSelectedGameId}>
                <SelectTrigger data-testid="select-game">
                  <SelectValue placeholder="Select a game..." />
                </SelectTrigger>
                <SelectContent>
                  {games.map(game => {
                    const Icon = getCategoryIcon(game.category);
                    return (
                      <SelectItem key={game.id} value={game.id}>
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4" />
                          {game.name}
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Round</label>
              <Select value={selectedRoundId} onValueChange={setSelectedRoundId}>
                <SelectTrigger data-testid="select-round">
                  <SelectValue placeholder="Select a round..." />
                </SelectTrigger>
                <SelectContent>
                  {rounds.map(round => (
                    <SelectItem key={round.id} value={round.id}>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        {round.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedGame && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
              <Badge variant="secondary">{selectedGame.category}</Badge>
              <Badge variant="outline">{selectedGame.style}</Badge>
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <Users className="h-4 w-4" />
                {gamePlayers.length} players
              </span>
            </div>
          )}

          {selectedRound && (
            <div className="flex flex-wrap items-center gap-4 pt-2 border-t text-sm">
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{selectedRound.courseName}</span>
              </span>
              <span className="text-muted-foreground">
                Rating: {selectedRound.courseRating} / Slope: {selectedRound.slopeRating}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedGame && selectedRound ? (
        <>
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <Flag className="h-4 w-4" />
                  Hole {currentHole}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    Par {selectedRound.parByHole?.[currentHole - 1] || 4}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={goToPrevHole}
                  disabled={currentHole === 1}
                  data-testid="button-prev-hole"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                <div className="flex gap-1 overflow-x-auto py-1">
                  {Array.from({ length: 18 }, (_, i) => i + 1).map(hole => (
                    <Button
                      key={hole}
                      variant={hole === currentHole ? "default" : "ghost"}
                      size="sm"
                      className="min-w-8 px-2"
                      onClick={() => setCurrentHole(hole)}
                      data-testid={`button-hole-${hole}`}
                    >
                      {hole}
                    </Button>
                  ))}
                </div>

                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={goToNextHole}
                  disabled={currentHole === 18}
                  data-testid="button-next-hole"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-3">
                {gamePlayers.map(player => (
                  <div 
                    key={player.id}
                    className="flex items-center gap-4 p-3 bg-muted/50 rounded-md"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{player.profile?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Thru {getHolesThroughScore(player.id)} | Total: {getTotalScore(player.id)}
                      </p>
                    </div>
                    <Input
                      type="number"
                      min={1}
                      max={15}
                      className="w-20 text-center text-lg font-bold"
                      value={getPlayerScore(player.id, currentHole) || ""}
                      onChange={(e) => handleScoreChange(player.id, currentHole, e.target.value)}
                      placeholder="-"
                      data-testid={`input-score-${player.id}-hole-${currentHole}`}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-4">
                <CardTitle className="text-base">Leaderboard</CardTitle>
                <Button size="sm" data-testid="button-save-scores">
                  <Save className="h-4 w-4 mr-2" />
                  Save Scores
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {gamePlayers
                  .map(player => ({
                    player,
                    total: getTotalScore(player.id),
                    thru: getHolesThroughScore(player.id),
                  }))
                  .sort((a, b) => {
                    if (a.thru === 0 && b.thru === 0) return 0;
                    if (a.thru === 0) return 1;
                    if (b.thru === 0) return -1;
                    return a.total - b.total;
                  })
                  .map((entry, index) => (
                    <div 
                      key={entry.player.id}
                      className={`flex items-center gap-3 p-3 rounded-md ${
                        index === 0 && entry.thru > 0 ? "bg-amber-50 dark:bg-amber-950/30" : "bg-muted/50"
                      }`}
                      data-testid={`leaderboard-row-${entry.player.id}`}
                    >
                      <div className="w-8 text-center text-lg font-semibold text-muted-foreground">
                        {entry.thru > 0 ? index + 1 : "-"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{entry.player.profile?.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold tabular-nums">
                          {entry.thru > 0 ? entry.total : "-"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Thru {entry.thru}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          <div className="text-center text-sm text-muted-foreground p-4 bg-muted/30 rounded-md">
            <p className="font-medium mb-1">Score Entry Coming Soon</p>
            <p>
              Full score persistence, real-time sync, and automatic leaderboard 
              calculations will be available when connected to the backend.
            </p>
          </div>
        </>
      ) : (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <ClipboardList className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Select a Game and Round</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Choose a tournament, game, or side game from the dropdown above, 
              then select which round you're scoring to start entering scores.
            </p>
            {games.length === 0 && (
              <div className="mt-4">
                <Link href="/tournaments">
                  <Button data-testid="button-create-game">
                    Create Your First Game
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
