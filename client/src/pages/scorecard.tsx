import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTripContext } from "@/contexts/trip-context";
import { useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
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
  Check,
  MapPin,
  Users
} from "lucide-react";
import { Link } from "wouter";
import type { GameDefinition, TripMember, Round, TripWithDetails, HoleChallengeConfig, ChallengeType } from "@shared/domain";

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

function getScoreClass(score: number, par: number): string {
  if (score === 0) return "";
  const diff = score - par;
  if (diff <= -2) return "bg-[#C9A227] text-white font-bold"; // Eagle - Gold
  if (diff === -1) return "bg-[#1A2F23] text-white font-semibold"; // Birdie - Deep green
  if (diff === 0) return "bg-muted/50"; // Par - Neutral
  if (diff === 1) return "bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300"; // Bogey
  return "bg-red-200 dark:bg-red-900/50 text-red-800 dark:text-red-200 font-semibold"; // Double+
}

function getScoreLabel(score: number, par: number): string {
  if (score === 0) return "";
  const diff = score - par;
  if (diff <= -2) return "Eagle";
  if (diff === -1) return "Birdie";
  if (diff === 0) return "Par";
  if (diff === 1) return "Bogey";
  if (diff === 2) return "Double";
  return `+${diff}`;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map(n => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default function Scorecard() {
  const { tripId } = useTripContext();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const gameIdFromUrl = params.get("gameId");

  const [selectedGameId, setSelectedGameId] = useState<string>(gameIdFromUrl || "");
  const [selectedRoundId, setSelectedRoundId] = useState<string>("");
  const [currentHole, setCurrentHole] = useState(1);
  const [scores, setScores] = useState<Record<string, number[]>>({});
  const [activeNine, setActiveNine] = useState<"front" | "back">("front");
  
  const [snakeHolderId, setSnakeHolderId] = useState<string | undefined>();
  const [skinsCarryover, setSkinsCarryover] = useState(0);
  const [challengeResults, setChallengeResults] = useState<Record<string, { winnerId?: string; metadata?: Record<string, unknown> }>>({});

  const { data: tripData, isLoading: tripLoading } = useQuery<TripWithDetails>({
    queryKey: ["/api/trips", tripId, "full"],
    enabled: !!tripId,
  });

  const { data: games = [], isLoading: gamesLoading } = useQuery<GameDefinition[]>({
    queryKey: ["/api/trips", tripId, "games"],
    enabled: !!tripId,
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

  useEffect(() => {
    if (selectedGame && rounds.length > 0) {
      const currentRoundIsLinked = selectedRoundId && 
        selectedGame.linkedRoundIds?.includes(selectedRoundId);
      
      if (!selectedRoundId || !currentRoundIsLinked) {
        if (selectedGame.linkedRoundIds && selectedGame.linkedRoundIds.length > 0) {
          const linkedRound = rounds.find(r => selectedGame.linkedRoundIds?.includes(r.id));
          if (linkedRound) {
            setSelectedRoundId(linkedRound.id);
          }
        } else if (rounds.length > 0) {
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

  const handleScoreChange = (memberId: string, hole: number, value: number) => {
    setScores(prev => {
      const playerScores = [...(prev[memberId] || Array(18).fill(0))];
      playerScores[hole - 1] = value;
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

  const getFrontNine = (memberId: string): number => {
    const playerScores = scores[memberId] || [];
    return playerScores.slice(0, 9).reduce((sum, s) => sum + (s || 0), 0);
  };

  const getBackNine = (memberId: string): number => {
    const playerScores = scores[memberId] || [];
    return playerScores.slice(9, 18).reduce((sum, s) => sum + (s || 0), 0);
  };

  const getHolesThroughScore = (memberId: string): number => {
    const playerScores = scores[memberId] || [];
    return playerScores.filter(s => s > 0).length;
  };

  const getVsPar = (memberId: string): number => {
    const playerScores = scores[memberId] || [];
    const parByHole = selectedRound?.parByHole || Array(18).fill(4);
    let total = 0;
    for (let i = 0; i < 18; i++) {
      if (playerScores[i] > 0) {
        total += playerScores[i] - (parByHole[i] || 4);
      }
    }
    return total;
  };

  const formatVsPar = (vsPar: number): string => {
    if (vsPar === 0) return "E";
    return vsPar > 0 ? `+${vsPar}` : `${vsPar}`;
  };

  const goToPrevHole = () => setCurrentHole(h => Math.max(1, h - 1));
  const goToNextHole = () => setCurrentHole(h => Math.min(18, h + 1));

  const getCurrentHoleChallenges = (): HoleChallengeConfig[] => {
    if (!selectedGame?.holeChallenges) return [];
    return selectedGame.holeChallenges.filter(c => c.hole === currentHole);
  };

  const currentHoleChallenges = getCurrentHoleChallenges();
  const displayChallenges = currentHoleChallenges.filter(c => c.challengeType !== 'skins');
  const hasSkins = currentHoleChallenges.some(c => c.challengeType === 'skins');
  
  const handleRecordChallengeResult = (challengeId: string, winnerId?: string, metadata?: Record<string, unknown>) => {
    setChallengeResults(prev => ({
      ...prev,
      [challengeId]: { winnerId, metadata }
    }));
    
    if (metadata?.threePuttPlayerIds) {
      const threePutters = metadata.threePuttPlayerIds as string[];
      if (threePutters.length > 0) {
        setSnakeHolderId(threePutters[threePutters.length - 1]);
      }
    }
    
    if (winnerId === 'tie' || !winnerId) {
      const challenge = currentHoleChallenges.find(c => c.id === challengeId);
      if (challenge?.challengeType === 'skins') {
        setSkinsCarryover(prev => prev + 1);
      }
    } else {
      const challenge = currentHoleChallenges.find(c => c.id === challengeId);
      if (challenge?.challengeType === 'skins') {
        setSkinsCarryover(0);
      }
    }
  };

  const isLoading = tripLoading || gamesLoading || roundsLoading;

  const parByHole = selectedRound?.parByHole || Array(18).fill(4);
  const frontNinePar = parByHole.slice(0, 9).reduce((sum: number, p: number) => sum + p, 0);
  const backNinePar = parByHole.slice(9, 18).reduce((sum: number, p: number) => sum + p, 0);
  const totalPar = frontNinePar + backNinePar;

  if (isLoading) {
    return (
      <div className="min-h-screen p-6" style={{ backgroundColor: 'var(--bg-background)' }}>
        <div className="max-w-6xl mx-auto space-y-6">
          <Skeleton className="h-12 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-6" style={{ backgroundColor: 'var(--bg-background)' }} data-testid="scorecard-page">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 
              className="text-3xl md:text-4xl font-medium tracking-tight"
              style={{ fontFamily: 'var(--font-serif)', color: 'var(--bg-primary)' }}
              data-testid="text-page-title"
            >
              Scorecard
            </h1>
            {selectedRound && (
              <p className="text-muted-foreground mt-1 flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                {selectedRound.courseName}
              </p>
            )}
          </div>
          <Link href="/tournaments">
            <Button variant="outline" data-testid="button-back-tournaments">
              Back to Tournaments
            </Button>
          </Link>
        </div>

        {/* Game & Round Selectors */}
        <Card className="bg-white dark:bg-card shadow-md border-0" data-testid="card-selectors">
          <CardContent className="p-4 md:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label 
                  className="text-sm font-medium"
                  style={{ color: 'var(--bg-primary)' }}
                >
                  Game / Tournament
                </label>
                <Select value={selectedGameId} onValueChange={setSelectedGameId}>
                  <SelectTrigger data-testid="select-game" className="bg-white dark:bg-card">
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
                <label 
                  className="text-sm font-medium"
                  style={{ color: 'var(--bg-primary)' }}
                >
                  Round
                </label>
                <Select value={selectedRoundId} onValueChange={setSelectedRoundId}>
                  <SelectTrigger data-testid="select-round" className="bg-white dark:bg-card">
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
              <div className="flex flex-wrap items-center gap-2 pt-4 mt-4 border-t">
                <Badge variant="secondary">{selectedGame.category}</Badge>
                <Badge variant="outline">{selectedGame.style}</Badge>
                <span className="text-sm text-muted-foreground flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  {gamePlayers.length} players
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {selectedGame && selectedRound ? (
          <>
            {/* Scoring Grid Card */}
            <Card className="bg-white dark:bg-card shadow-md border-0 overflow-hidden" data-testid="card-scoring-grid">
              <CardContent className="p-0">
                {/* Nine Tabs */}
                <Tabs value={activeNine} onValueChange={(v) => setActiveNine(v as "front" | "back")} className="w-full">
                  <div className="border-b px-4 pt-4">
                    <TabsList className="grid w-full max-w-xs grid-cols-2">
                      <TabsTrigger value="front" data-testid="tab-front-nine">Front Nine</TabsTrigger>
                      <TabsTrigger value="back" data-testid="tab-back-nine">Back Nine</TabsTrigger>
                    </TabsList>
                  </div>
                  
                  <TabsContent value="front" className="m-0">
                    <ScoringGrid 
                      holes={[1, 2, 3, 4, 5, 6, 7, 8, 9]}
                      parByHole={parByHole}
                      players={gamePlayers}
                      scores={scores}
                      onScoreChange={handleScoreChange}
                      getPlayerScore={getPlayerScore}
                      subtotalLabel="OUT"
                      subtotalPar={frontNinePar}
                      getSubtotal={getFrontNine}
                    />
                  </TabsContent>
                  
                  <TabsContent value="back" className="m-0">
                    <ScoringGrid 
                      holes={[10, 11, 12, 13, 14, 15, 16, 17, 18]}
                      parByHole={parByHole}
                      players={gamePlayers}
                      scores={scores}
                      onScoreChange={handleScoreChange}
                      getPlayerScore={getPlayerScore}
                      subtotalLabel="IN"
                      subtotalPar={backNinePar}
                      getSubtotal={getBackNine}
                    />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Current Hole Quick Entry */}
            <Card className="bg-white dark:bg-card shadow-md border-0" data-testid="card-quick-entry">
              <CardContent className="p-4 md:p-6">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <Button 
                      variant="outline" 
                      size="icon"
                      onClick={goToPrevHole}
                      disabled={currentHole === 1}
                      data-testid="button-prev-hole"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="text-center">
                      <h3 
                        className="text-xl font-medium"
                        style={{ fontFamily: 'var(--font-serif)', color: 'var(--bg-primary)' }}
                      >
                        Hole {currentHole}
                      </h3>
                      <Badge 
                        variant="outline" 
                        className="mt-1"
                        style={{ borderColor: 'var(--bg-accent)', color: 'var(--bg-accent)' }}
                      >
                        Par {parByHole[currentHole - 1] || 4}
                      </Badge>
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
                  
                  <div className="flex gap-1 overflow-x-auto">
                    {Array.from({ length: 18 }, (_, i) => i + 1).map(hole => (
                      <Button
                        key={hole}
                        variant={hole === currentHole ? "default" : "ghost"}
                        size="sm"
                        className="min-w-8 px-2 h-8"
                        onClick={() => setCurrentHole(hole)}
                        data-testid={`button-hole-${hole}`}
                        style={hole === currentHole ? { backgroundColor: 'var(--bg-primary)' } : undefined}
                      >
                        {hole}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Challenges Section */}
                {(displayChallenges.length > 0 || hasSkins) && (
                  <div className="space-y-2 mb-4 pb-4 border-b" data-testid="challenges-section">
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

                {/* Snake Status */}
                {selectedGame.style === 'snake' && (
                  <div className="rounded-md border p-3 bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 mb-4" data-testid="snake-status">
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
                  </div>
                )}

                {/* Quick Score Entry */}
                <div className="space-y-3">
                  {gamePlayers.map(player => {
                    const currentScore = getPlayerScore(player.id, currentHole);
                    const holePar = parByHole[currentHole - 1] || 4;
                    return (
                      <div 
                        key={player.id}
                        className="flex items-center gap-4 p-3 rounded-md bg-muted/30"
                        data-testid={`player-row-${player.id}`}
                      >
                        <Avatar className="h-10 w-10 border-2" style={{ borderColor: 'var(--bg-accent)' }}>
                          <AvatarFallback 
                            className="text-sm font-medium"
                            style={{ backgroundColor: 'var(--bg-primary)', color: 'white' }}
                          >
                            {getInitials(player.profile?.name || "?")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{player.profile?.name}</p>
                          <p className="text-xs text-muted-foreground">
                            Thru {getHolesThroughScore(player.id)} | {formatVsPar(getVsPar(player.id))}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5, 6, 7, 8].map(score => (
                            <button
                              key={score}
                              onClick={() => handleScoreChange(player.id, currentHole, score)}
                              className={`w-9 h-9 rounded-md text-sm font-medium transition-all ${
                                currentScore === score 
                                  ? getScoreClass(score, holePar)
                                  : 'bg-muted/50 hover:bg-muted'
                              } ${currentScore === score ? 'ring-2 ring-offset-1 ring-primary' : ''}`}
                              data-testid={`input-score-${player.id}-hole-${currentHole}-value-${score}`}
                            >
                              {score}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Summary Stats */}
            <Card className="bg-white dark:bg-card shadow-md border-0" data-testid="card-summary">
              <CardContent className="p-4 md:p-6">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h3 
                    className="text-xl font-medium"
                    style={{ fontFamily: 'var(--font-serif)', color: 'var(--bg-primary)' }}
                  >
                    Summary
                  </h3>
                  <Button size="sm" data-testid="button-save-scores">
                    <Save className="h-4 w-4 mr-2" />
                    Save Scores
                  </Button>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 pr-4 font-medium">Player</th>
                        <th className="text-center py-2 px-2 font-medium">OUT</th>
                        <th className="text-center py-2 px-2 font-medium">IN</th>
                        <th className="text-center py-2 px-2 font-medium">Total</th>
                        <th className="text-center py-2 pl-2 font-medium">vs Par</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b text-muted-foreground bg-muted/30">
                        <td className="py-2 pr-4">Par</td>
                        <td className="text-center py-2 px-2">{frontNinePar}</td>
                        <td className="text-center py-2 px-2">{backNinePar}</td>
                        <td className="text-center py-2 px-2 font-medium">{totalPar}</td>
                        <td className="text-center py-2 pl-2">-</td>
                      </tr>
                      {gamePlayers
                        .map(player => ({
                          player,
                          total: getTotalScore(player.id),
                          front: getFrontNine(player.id),
                          back: getBackNine(player.id),
                          vsPar: getVsPar(player.id),
                          thru: getHolesThroughScore(player.id),
                        }))
                        .sort((a, b) => {
                          if (a.thru === 0 && b.thru === 0) return 0;
                          if (a.thru === 0) return 1;
                          if (b.thru === 0) return -1;
                          return a.vsPar - b.vsPar;
                        })
                        .map((entry, index) => (
                          <tr 
                            key={entry.player.id}
                            className={`border-b ${index === 0 && entry.thru > 0 ? 'bg-amber-50 dark:bg-amber-950/30' : ''}`}
                            data-testid={`summary-row-${entry.player.id}`}
                          >
                            <td className="py-2 pr-4">
                              <div className="flex items-center gap-2">
                                <Avatar className="h-6 w-6">
                                  <AvatarFallback 
                                    className="text-xs"
                                    style={{ backgroundColor: 'var(--bg-primary)', color: 'white' }}
                                  >
                                    {getInitials(entry.player.profile?.name || "?")}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="font-medium truncate">{entry.player.profile?.name}</span>
                                {index === 0 && entry.thru > 0 && (
                                  <Trophy className="h-4 w-4" style={{ color: 'var(--bg-accent)' }} />
                                )}
                              </div>
                            </td>
                            <td className="text-center py-2 px-2 tabular-nums">
                              {entry.front > 0 ? entry.front : '-'}
                            </td>
                            <td className="text-center py-2 px-2 tabular-nums">
                              {entry.back > 0 ? entry.back : '-'}
                            </td>
                            <td className="text-center py-2 px-2 font-bold tabular-nums">
                              {entry.total > 0 ? entry.total : '-'}
                            </td>
                            <td className={`text-center py-2 pl-2 font-medium tabular-nums ${
                              entry.vsPar < 0 ? 'text-green-600 dark:text-green-400' : 
                              entry.vsPar > 0 ? 'text-red-600 dark:text-red-400' : ''
                            }`}>
                              {entry.thru > 0 ? formatVsPar(entry.vsPar) : '-'}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          /* Empty State */
          <Card 
            className="bg-white dark:bg-card shadow-md border-0"
            data-testid="card-empty-state"
          >
            <CardContent className="py-16 text-center">
              <div 
                className="w-16 h-16 mx-auto mb-6 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--bg-surface)' }}
              >
                <Flag className="h-8 w-8" style={{ color: 'var(--bg-accent)' }} />
              </div>
              <h3 
                className="text-2xl font-medium mb-3"
                style={{ fontFamily: 'var(--font-serif)', color: 'var(--bg-primary)' }}
              >
                Select a Game
              </h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Choose a tournament, game, or side game from the dropdown above, 
                then select which round you're scoring to begin.
              </p>
              {games.length === 0 && (
                <div className="mt-6">
                  <Link href="/tournaments">
                    <Button 
                      data-testid="button-create-game"
                      style={{ backgroundColor: 'var(--bg-primary)' }}
                    >
                      Create Your First Game
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

interface ScoringGridProps {
  holes: number[];
  parByHole: number[];
  players: TripMember[];
  scores: Record<string, number[]>;
  onScoreChange: (memberId: string, hole: number, value: number) => void;
  getPlayerScore: (memberId: string, hole: number) => number;
  subtotalLabel: string;
  subtotalPar: number;
  getSubtotal: (memberId: string) => number;
}

function ScoringGrid({
  holes,
  parByHole,
  players,
  onScoreChange,
  getPlayerScore,
  subtotalLabel,
  subtotalPar,
  getSubtotal,
}: ScoringGridProps) {
  const [editingCell, setEditingCell] = useState<{ playerId: string; hole: number } | null>(null);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm" data-testid={`scoring-grid-${subtotalLabel.toLowerCase()}`}>
        <thead>
          <tr className="border-b" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <th className="text-left py-3 px-4 font-medium text-white sticky left-0 z-10 min-w-32" style={{ backgroundColor: 'var(--bg-primary)' }}>
              Hole
            </th>
            {holes.map(hole => (
              <th key={hole} className="text-center py-3 px-2 font-medium text-white min-w-10">
                {hole}
              </th>
            ))}
            <th className="text-center py-3 px-3 font-bold text-white min-w-12" style={{ backgroundColor: 'var(--bg-accent)' }}>
              {subtotalLabel}
            </th>
          </tr>
        </thead>
        <tbody>
          {/* Par Row */}
          <tr className="border-b bg-muted/30">
            <td className="py-2 px-4 font-medium text-muted-foreground sticky left-0 z-10 bg-muted/30">
              Par
            </td>
            {holes.map(hole => (
              <td key={hole} className="text-center py-2 px-2 text-muted-foreground">
                {parByHole[hole - 1] || 4}
              </td>
            ))}
            <td className="text-center py-2 px-3 font-medium text-muted-foreground bg-muted/50">
              {subtotalPar}
            </td>
          </tr>
          
          {/* Player Rows */}
          {players.map(player => (
            <tr key={player.id} className="border-b hover:bg-muted/20 transition-colors">
              <td className="py-2 px-4 sticky left-0 z-10 bg-white dark:bg-card">
                <div className="flex items-center gap-2">
                  <Avatar className="h-6 w-6">
                    <AvatarFallback 
                      className="text-xs"
                      style={{ backgroundColor: 'var(--bg-primary)', color: 'white' }}
                    >
                      {getInitials(player.profile?.name || "?")}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium truncate max-w-20">{player.profile?.name}</span>
                </div>
              </td>
              {holes.map(hole => {
                const score = getPlayerScore(player.id, hole);
                const holePar = parByHole[hole - 1] || 4;
                const isEditing = editingCell?.playerId === player.id && editingCell?.hole === hole;
                
                return (
                  <td key={hole} className="text-center py-1 px-1">
                    {isEditing ? (
                      <input
                        type="number"
                        min={1}
                        max={15}
                        className="w-8 h-8 text-center text-sm font-medium rounded border-2 focus:outline-none"
                        style={{ borderColor: 'var(--bg-accent)' }}
                        value={score || ''}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0;
                          if (val >= 0 && val <= 15) {
                            onScoreChange(player.id, hole, val);
                          }
                        }}
                        onBlur={() => setEditingCell(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Tab') {
                            setEditingCell(null);
                          }
                        }}
                        autoFocus
                        data-testid={`input-score-${player.id}-hole-${hole}`}
                      />
                    ) : (
                      <button
                        onClick={() => setEditingCell({ playerId: player.id, hole })}
                        className={`w-8 h-8 rounded-md text-sm font-medium transition-all hover:ring-2 hover:ring-offset-1 ${
                          score > 0 ? getScoreClass(score, holePar) : 'bg-muted/30 text-muted-foreground'
                        }`}
                        title={score > 0 ? getScoreLabel(score, holePar) : 'Click to enter score'}
                        data-testid={`cell-score-${player.id}-hole-${hole}`}
                      >
                        {score > 0 ? score : '-'}
                      </button>
                    )}
                  </td>
                );
              })}
              <td 
                className="text-center py-2 px-3 font-bold tabular-nums"
                style={{ backgroundColor: 'rgba(201, 162, 39, 0.1)' }}
              >
                {getSubtotal(player.id) > 0 ? getSubtotal(player.id) : '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
