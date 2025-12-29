import { useState, useEffect } from "react";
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
  Calendar,
  Zap,
  Circle,
  AlertTriangle,
  Award,
  Check
} from "lucide-react";
import { Link } from "wouter";
import type { GameDefinition, TripMember, Round, TripWithDetails, HoleChallengeConfig, ChallengeType } from "@shared/domain";

const TRIP_ID = "trip-001";

// Challenge display configuration
const challengeConfig: Record<ChallengeType, { icon: typeof Zap; label: string; color: string; bgColor: string }> = {
  long_drive: { icon: Zap, label: "Long Drive", color: "text-amber-600 dark:text-amber-400", bgColor: "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800" },
  closest_to_pin: { icon: Target, label: "Closest to Pin", color: "text-green-600 dark:text-green-400", bgColor: "bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-800" },
  skins: { icon: Award, label: "Skin", color: "text-blue-600 dark:text-blue-400", bgColor: "bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800" },
  snake: { icon: AlertTriangle, label: "Snake", color: "text-red-600 dark:text-red-400", bgColor: "bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800" },
  bingo_bango_bongo: { icon: Trophy, label: "Bingo Bango Bongo", color: "text-purple-600 dark:text-purple-400", bgColor: "bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800" },
  greenies: { icon: Circle, label: "Greenie", color: "text-emerald-600 dark:text-emerald-400", bgColor: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800" },
  sandies: { icon: Sparkles, label: "Sandy", color: "text-yellow-600 dark:text-yellow-400", bgColor: "bg-yellow-50 dark:bg-yellow-950/50 border-yellow-200 dark:border-yellow-800" },
  barkies: { icon: Sparkles, label: "Barkie", color: "text-orange-600 dark:text-orange-400", bgColor: "bg-orange-50 dark:bg-orange-950/50 border-orange-200 dark:border-orange-800" },
};

// Challenge indicator component
function ChallengeIndicator({ 
  challenge, 
  players, 
  onRecordResult 
}: { 
  challenge: HoleChallengeConfig; 
  players: TripMember[];
  onRecordResult?: (challengeId: string, winnerId?: string, metadata?: Record<string, unknown>) => void;
}) {
  const config = challengeConfig[challenge.challengeType];
  const Icon = config.icon;
  const [showPrompt, setShowPrompt] = useState(false);
  const [selectedWinner, setSelectedWinner] = useState<string>("");
  const [threePutters, setThreePutters] = useState<Set<string>>(new Set());

  const handleConfirm = () => {
    if (challenge.challengeType === 'snake') {
      onRecordResult?.(challenge.id, undefined, { threePuttPlayerIds: Array.from(threePutters) });
    } else if (selectedWinner) {
      onRecordResult?.(challenge.id, selectedWinner);
    }
    setShowPrompt(false);
  };

  const toggleThreePutter = (playerId: string) => {
    setThreePutters(prev => {
      const next = new Set(prev);
      if (next.has(playerId)) {
        next.delete(playerId);
      } else {
        next.add(playerId);
      }
      return next;
    });
  };

  return (
    <div className={`rounded-md border p-3 ${config.bgColor}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon className={`h-4 w-4 ${config.color}`} />
          <span className={`font-medium text-sm ${config.color}`}>{config.label}</span>
          {challenge.prizeAmount && (
            <Badge variant="secondary" className="text-xs">${challenge.prizeAmount}</Badge>
          )}
        </div>
        <Button 
          size="sm" 
          variant="outline"
          onClick={() => setShowPrompt(!showPrompt)}
          data-testid={`button-challenge-${challenge.id}`}
        >
          {showPrompt ? "Cancel" : "Record"}
        </Button>
      </div>
      
      {showPrompt && (
        <div className="mt-3 pt-3 border-t space-y-3">
          {challenge.challengeType === 'snake' ? (
            <>
              <p className="text-sm font-medium">Who three-putted this hole?</p>
              <div className="space-y-2">
                {players.map(player => (
                  <label 
                    key={player.id} 
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={threePutters.has(player.id)}
                      onChange={() => toggleThreePutter(player.id)}
                      className="rounded"
                    />
                    <span className="text-sm">{player.profile?.name}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Last player to three-putt holds the snake
              </p>
            </>
          ) : challenge.challengeType === 'bingo_bango_bongo' ? (
            <>
              <p className="text-sm font-medium">Record BBB Points</p>
              <div className="grid gap-2">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Bingo (First on green)</label>
                  <Select value={selectedWinner} onValueChange={setSelectedWinner}>
                    <SelectTrigger className="h-8">
                      <SelectValue placeholder="Select player..." />
                    </SelectTrigger>
                    <SelectContent>
                      {players.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.profile?.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm font-medium">Who won?</p>
              <Select value={selectedWinner} onValueChange={setSelectedWinner}>
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="Select winner..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tie">No winner (tie/push)</SelectItem>
                  {players.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.profile?.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
          <Button 
            size="sm" 
            onClick={handleConfirm}
            className="w-full"
            data-testid={`button-confirm-${challenge.id}`}
          >
            <Check className="h-4 w-4 mr-2" />
            Confirm
          </Button>
        </div>
      )}
    </div>
  );
}

export default function Scorecard() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const gameIdFromUrl = params.get("gameId");

  const [selectedGameId, setSelectedGameId] = useState<string>(gameIdFromUrl || "");
  const [selectedRoundId, setSelectedRoundId] = useState<string>("");
  const [currentHole, setCurrentHole] = useState(1);
  const [scores, setScores] = useState<Record<string, number[]>>({});
  
  // Local state for challenge tracking (will be persisted to backend later)
  const [snakeHolderId, setSnakeHolderId] = useState<string | undefined>();
  const [skinsCarryover, setSkinsCarryover] = useState(0);
  const [challengeResults, setChallengeResults] = useState<Record<string, { winnerId?: string; metadata?: Record<string, unknown> }>>({});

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

  // Auto-select first linked round when game is selected
  useEffect(() => {
    if (selectedGame && rounds.length > 0) {
      // Check if current round is linked to selected game
      const currentRoundIsLinked = selectedRoundId && 
        selectedGame.linkedRoundIds?.includes(selectedRoundId);
      
      // If no round selected or current round isn't linked to new game, auto-select
      if (!selectedRoundId || !currentRoundIsLinked) {
        if (selectedGame.linkedRoundIds && selectedGame.linkedRoundIds.length > 0) {
          const linkedRound = rounds.find(r => selectedGame.linkedRoundIds?.includes(r.id));
          if (linkedRound) {
            setSelectedRoundId(linkedRound.id);
          }
        } else if (rounds.length > 0) {
          // Default to first available round
          setSelectedRoundId(rounds[0].id);
        }
      }
    }
  }, [selectedGame, rounds, selectedRoundId]);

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

  // Get challenges for current hole from selected game
  const getCurrentHoleChallenges = (): HoleChallengeConfig[] => {
    if (!selectedGame?.holeChallenges) return [];
    return selectedGame.holeChallenges.filter(c => c.hole === currentHole);
  };

  const currentHoleChallenges = getCurrentHoleChallenges();
  
  // Get unique non-skins challenges (skins appear on every hole, so filter for display)
  const displayChallenges = currentHoleChallenges.filter(c => c.challengeType !== 'skins');
  const hasSkins = currentHoleChallenges.some(c => c.challengeType === 'skins');
  
  // Handle recording challenge results with local state update
  const handleRecordChallengeResult = (challengeId: string, winnerId?: string, metadata?: Record<string, unknown>) => {
    console.log('Recording challenge result:', { challengeId, winnerId, metadata });
    
    // Update local challenge results
    setChallengeResults(prev => ({
      ...prev,
      [challengeId]: { winnerId, metadata }
    }));
    
    // Handle snake-specific updates
    if (metadata?.threePuttPlayerIds) {
      const threePutters = metadata.threePuttPlayerIds as string[];
      if (threePutters.length > 0) {
        // Last person to three-putt holds the snake
        setSnakeHolderId(threePutters[threePutters.length - 1]);
      }
    }
    
    // Handle skins carryover
    if (winnerId === 'tie' || !winnerId) {
      const challenge = currentHoleChallenges.find(c => c.id === challengeId);
      if (challenge?.challengeType === 'skins') {
        setSkinsCarryover(prev => prev + 1);
      }
    } else {
      // Skin was won, reset carryover
      const challenge = currentHoleChallenges.find(c => c.id === challengeId);
      if (challenge?.challengeType === 'skins') {
        setSkinsCarryover(0);
      }
    }
    
    // TODO: Persist to backend when connected
  };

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

              {/* Contextual Challenge Indicators */}
              {(displayChallenges.length > 0 || hasSkins) && (
                <div className="space-y-2" data-testid="challenges-section">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Award className="h-4 w-4" />
                    Active Challenges
                  </div>
                  <div className="space-y-2">
                    {displayChallenges.map(challenge => (
                      <ChallengeIndicator
                        key={challenge.id}
                        challenge={challenge}
                        players={gamePlayers}
                        onRecordResult={handleRecordChallengeResult}
                      />
                    ))}
                    {hasSkins && (
                      <div className="rounded-md border p-3 bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800">
                        <div className="flex items-center gap-2">
                          <Award className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                          <span className="font-medium text-sm text-blue-600 dark:text-blue-400">
                            Skin in play
                          </span>
                          {skinsCarryover > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              +{skinsCarryover} carryover
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Snake holder status */}
              {selectedGame.style === 'snake' && (
                <div className="rounded-md border p-3 bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800" data-testid="snake-status">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
                      <span className="font-medium text-sm text-red-600 dark:text-red-400">
                        {snakeHolderId 
                          ? `Snake held by ${gamePlayers.find(p => p.id === snakeHolderId)?.profile?.name || 'Unknown'}`
                          : 'No snake holder yet'}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Record any three-putts after completing this hole
                  </p>
                </div>
              )}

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
