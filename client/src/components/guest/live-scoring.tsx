import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Trophy, 
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2
} from "lucide-react";
import type { Score, Round, Team, Guest, Tournament } from "@shared/schema";

interface LiveScoringProps {
  round: Round;
  tournament: Tournament;
  teams: Team[];
  guests: Guest[];
  currentGuestId: string;
  currentScore: Score | null;
  onSubmitScore: (holeNumber: number, strokes: number) => void;
  isSyncing?: boolean;
}

const parByHole = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];

function ScoreButton({ 
  value, 
  label, 
  par, 
  isSelected, 
  onClick 
}: { 
  value: number;
  label: string;
  par: number;
  isSelected: boolean;
  onClick: () => void;
}) {
  const getColor = () => {
    const diff = value - par;
    if (diff <= -2) return "bg-amber-500 text-white";
    if (diff === -1) return "bg-green-600 text-white";
    if (diff === 0) return "bg-muted";
    if (diff === 1) return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
  };

  return (
    <button
      className={`flex flex-col items-center justify-center p-4 rounded-md transition-all ${
        isSelected 
          ? `${getColor()} ring-2 ring-offset-2 ring-primary` 
          : "bg-muted hover-elevate"
      }`}
      onClick={onClick}
      data-testid={`button-score-${value}`}
    >
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
      <span className="text-xs opacity-70">{label}</span>
    </button>
  );
}

export function LiveScoring({
  round,
  tournament,
  teams,
  guests,
  currentGuestId,
  currentScore,
  onSubmitScore,
  isSyncing
}: LiveScoringProps) {
  const [currentHole, setCurrentHole] = useState(1);
  const holeScores = (currentScore?.holeScores as Record<string, number>) || {};
  
  const par = parByHole[currentHole - 1] || 4;
  const currentHoleScore = holeScores[currentHole.toString()];

  const handleScoreSelect = (strokes: number) => {
    onSubmitScore(currentHole, strokes);
  };

  const goToPrevHole = () => {
    if (currentHole > 1) setCurrentHole(currentHole - 1);
  };

  const goToNextHole = () => {
    if (currentHole < 18) setCurrentHole(currentHole + 1);
  };

  const totalStrokes = Object.values(holeScores).reduce((sum, s) => sum + (s || 0), 0);
  const totalPar = Object.keys(holeScores).reduce((sum, h) => sum + (parByHole[parseInt(h) - 1] || 4), 0);
  const scoreToPar = totalStrokes - totalPar;

  const scoreLabels: Record<number, string> = {
    [par - 3]: "Albatross",
    [par - 2]: "Eagle",
    [par - 1]: "Birdie",
    [par]: "Par",
    [par + 1]: "Bogey",
    [par + 2]: "Double",
    [par + 3]: "Triple+"
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">{round.courseName || "Round"}</p>
            <h1 className="text-lg font-semibold">{tournament.name}</h1>
          </div>
          <div className="text-right">
            <p className={`text-2xl font-semibold tabular-nums ${
              scoreToPar < 0 ? "text-green-600" : scoreToPar > 0 ? "text-red-600" : ""
            }`}>
              {scoreToPar === 0 ? "E" : scoreToPar > 0 ? `+${scoreToPar}` : scoreToPar}
            </p>
            <p className="text-xs text-muted-foreground">thru {Object.keys(holeScores).length}</p>
          </div>
        </div>
      </header>

      <main className="p-4 max-w-lg mx-auto space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between gap-4 mb-6">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={goToPrevHole}
                disabled={currentHole === 1}
                data-testid="button-prev-hole"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Hole</p>
                <p className="text-5xl font-semibold tabular-nums">{currentHole}</p>
                <p className="text-sm text-muted-foreground">Par {par}</p>
              </div>
              
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={goToNextHole}
                disabled={currentHole === 18}
                data-testid="button-next-hole"
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[par - 2, par - 1, par, par + 1].map(score => (
                <ScoreButton
                  key={score}
                  value={score}
                  label={scoreLabels[score] || ""}
                  par={par}
                  isSelected={currentHoleScore === score}
                  onClick={() => handleScoreSelect(score)}
                />
              ))}
            </div>
            
            <div className="grid grid-cols-3 gap-2 mt-2">
              {[par + 2, par + 3, par + 4].map(score => (
                <ScoreButton
                  key={score}
                  value={score}
                  label={scoreLabels[score] || `+${score - par}`}
                  par={par}
                  isSelected={currentHoleScore === score}
                  onClick={() => handleScoreSelect(score)}
                />
              ))}
            </div>

            {currentHoleScore !== undefined && (
              <div className="flex items-center justify-center gap-2 mt-4 text-sm text-muted-foreground">
                {isSyncing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 text-green-600" />
                    Saved
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Scorecard</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-9 gap-1 text-xs">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(hole => (
                <div 
                  key={hole}
                  className={`text-center p-1.5 rounded ${
                    hole === currentHole ? "bg-primary text-primary-foreground" : "bg-muted"
                  }`}
                >
                  <p className="text-muted-foreground">{hole}</p>
                  <p className="font-semibold tabular-nums">
                    {holeScores[hole.toString()] || "-"}
                  </p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-9 gap-1 text-xs mt-1">
              {[10, 11, 12, 13, 14, 15, 16, 17, 18].map(hole => (
                <div 
                  key={hole}
                  className={`text-center p-1.5 rounded ${
                    hole === currentHole ? "bg-primary text-primary-foreground" : "bg-muted"
                  }`}
                >
                  <p className="text-muted-foreground">{hole}</p>
                  <p className="font-semibold tabular-nums">
                    {holeScores[hole.toString()] || "-"}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export function Leaderboard({
  tournament,
  teams,
  scores,
  guests
}: {
  tournament: Tournament;
  teams: Team[];
  scores: Score[];
  guests: Guest[];
}) {
  const teamScores = teams.map(team => {
    const teamGuestIds = team.members || [];
    const teamScoreRecords = scores.filter(s => teamGuestIds.includes(s.guestId));
    const totalStrokes = teamScoreRecords.reduce((sum, s) => sum + (s.totalStrokes || 0), 0);
    const totalPoints = teamScoreRecords.reduce((sum, s) => sum + (s.points || 0), 0);
    
    return {
      team,
      totalStrokes,
      totalPoints
    };
  }).sort((a, b) => {
    if (tournament.format === "stableford") return b.totalPoints - a.totalPoints;
    return a.totalStrokes - b.totalStrokes;
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">{tournament.format?.replace("_", " ")}</p>
            <h1 className="text-lg font-semibold flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              {tournament.name}
            </h1>
          </div>
          <Badge variant={tournament.isActive ? "default" : "secondary"}>
            {tournament.isActive ? "Live" : "Final"}
          </Badge>
        </div>
      </header>

      <main className="p-4 max-w-lg mx-auto">
        <div className="space-y-3">
          {teamScores.map((entry, index) => (
            <Card 
              key={entry.team.id}
              className={index === 0 ? "border-amber-300 dark:border-amber-700" : ""}
              data-testid={`leaderboard-entry-${entry.team.id}`}
            >
              <CardContent className="flex items-center gap-4 py-4">
                <div className="flex-shrink-0 w-8 text-center">
                  {index === 0 ? (
                    <Trophy className="h-6 w-6 text-amber-500 mx-auto" />
                  ) : (
                    <span className="text-2xl font-semibold text-muted-foreground">{index + 1}</span>
                  )}
                </div>
                <div
                  className="h-4 w-4 rounded-full flex-shrink-0"
                  style={{ backgroundColor: entry.team.color || "#6b7280" }}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">{entry.team.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(entry.team.members || []).map(id => guests.find(g => g.id === id)?.name).filter(Boolean).join(", ")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-semibold tabular-nums">
                    {tournament.format === "stableford" ? entry.totalPoints : entry.totalStrokes}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {tournament.format === "stableford" ? "pts" : "strokes"}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
