import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Minus, Plus, Cloud } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { CaddieRound, CourseData } from "@shared/domain";

interface CaddieModeProps {
  round: CaddieRound;
  courseData: CourseData;
  onRoundEnd: () => void;
}

export function CaddieMode({ round, courseData, onRoundEnd }: CaddieModeProps) {
  const [showEndDialog, setShowEndDialog] = useState(false);
  const currentHoleIndex = round.currentHole - 1;
  const currentHole = courseData.holes[currentHoleIndex];

  const updateScoreMutation = useMutation({
    mutationFn: async ({ playerId, holeIndex, score }: { playerId: string; holeIndex: number; score: number }) => {
      const response = await apiRequest("PATCH", `/api/rounds/${round.id}/scores`, {
        playerId,
        holeIndex,
        score,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rounds/active?tripId=trip-001"] });
    },
  });

  const advanceRoundMutation = useMutation({
    mutationFn: async (direction: 'next' | 'prev') => {
      const response = await apiRequest("POST", `/api/rounds/${round.id}/advance`, { direction });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rounds/active?tripId=trip-001"] });
    },
  });

  const goToHoleMutation = useMutation({
    mutationFn: async (holeNumber: number) => {
      const response = await apiRequest("POST", `/api/rounds/${round.id}/go-to-hole`, { holeNumber });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rounds/active?tripId=trip-001"] });
    },
  });

  const endRoundMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/rounds/${round.id}/end`, {});
      return response.json();
    },
    onSuccess: () => {
      setShowEndDialog(false);
      onRoundEnd();
    },
  });

  const handleScoreChange = (playerId: string, delta: number) => {
    const player = round.players.find(p => p.playerId === playerId);
    if (!player) return;

    const currentScore = player.holeScores[currentHoleIndex];
    const newScore = currentScore === null ? currentHole.par + delta : currentScore + delta;
    
    if (newScore < 1 || newScore > 15) return;

    updateScoreMutation.mutate({
      playerId,
      holeIndex: currentHoleIndex,
      score: newScore,
    });
  };

  const getScoreLabel = (score: number | null, par: number) => {
    if (score === null) return null;
    const diff = score - par;
    if (diff <= -2) return { text: "Eagle", class: "eagle" };
    if (diff === -1) return { text: "Birdie", class: "birdie" };
    if (diff === 0) return null;
    if (diff === 1) return { text: "Bogey", class: "bogey" };
    return { text: "Double+", class: "double" };
  };

  const getScoreRowClass = (score: number | null, par: number) => {
    if (score === null) return "";
    const diff = score - par;
    if (diff <= -2) return "eagle";
    if (diff === -1) return "birdie";
    if (diff === 1) return "bogey";
    if (diff >= 2) return "double";
    return "";
  };

  const formatRunningTotal = (total: number) => {
    if (total === 0) return "E";
    return total > 0 ? `+${total}` : `${total}`;
  };

  return (
    <div className="caddie-mode-container" data-testid="caddie-mode">
      <header className="caddie-mode-header">
        <div className="caddie-header-top">
          <div className="caddie-live-indicator" data-testid="caddie-live-indicator">
            <div className="caddie-live-dot" />
            <span>Live</span>
          </div>
          <div className="caddie-course-name" data-testid="caddie-course-name">
            {round.courseName}
          </div>
          <div className="caddie-weather">
            <Cloud className="w-4 h-4 inline-block mr-1" />
            62°F
          </div>
        </div>
        
        <div className="hole-progress" data-testid="hole-progress">
          {Array.from({ length: 18 }, (_, i) => {
            const holeNum = i + 1;
            let dotClass = "hole-progress-dot";
            if (holeNum < round.currentHole) {
              dotClass += " completed";
            } else if (holeNum === round.currentHole) {
              dotClass += " current";
            } else {
              dotClass += " future";
            }
            return (
              <button
                key={holeNum}
                className={dotClass}
                onClick={() => goToHoleMutation.mutate(holeNum)}
                data-testid={`hole-dot-${holeNum}`}
              >
                {holeNum}
              </button>
            );
          })}
        </div>
      </header>

      <main className="caddie-main">
        <div className="hole-illustration" data-testid="hole-illustration">
          <div className="hole-number-badge">Hole {round.currentHole}</div>
          <svg 
            className="hole-illustration-placeholder" 
            viewBox="0 0 400 200"
            fill="none"
          >
            <path
              d="M50 180 Q100 170 150 150 Q200 130 250 120 Q300 110 350 100"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="40"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="345" cy="95" r="15" fill="rgba(76,175,80,0.5)" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
            <rect x="40" y="175" width="30" height="10" rx="2" fill="rgba(255,255,255,0.4)" />
          </svg>
        </div>

        <div className="hole-info" data-testid="hole-info">
          <h1 className="hole-title">Hole {round.currentHole}</h1>
          <div className="hole-details">
            <div className="hole-detail-item">
              <span className="hole-detail-value">{currentHole.par}</span>
              <span className="hole-detail-label">Par</span>
            </div>
            <div className="hole-detail-item">
              <span className="hole-detail-value">{currentHole.yardage}</span>
              <span className="hole-detail-label">Yards</span>
            </div>
            <div className="hole-detail-item">
              <span className="hole-detail-value">{currentHole.handicap}</span>
              <span className="hole-detail-label">Handicap</span>
            </div>
          </div>
        </div>

        {currentHole.notes && (
          <div className="caddie-notes" data-testid="caddie-notes">
            <div className="caddie-notes-label">Caddie Notes</div>
            <p className="caddie-notes-text">{currentHole.notes}</p>
          </div>
        )}

        <div className="score-section" data-testid="score-section">
          <div className="score-section-header">Scores - Hole {round.currentHole}</div>
          {round.players.map((player) => {
            const score = player.holeScores[currentHoleIndex];
            const label = getScoreLabel(score, currentHole.par);
            const rowClass = getScoreRowClass(score, currentHole.par);
            
            return (
              <div 
                key={player.playerId} 
                className={`score-row ${rowClass}`}
                data-testid={`score-row-${player.playerId}`}
              >
                <div className="score-player-avatar">
                  {player.avatarInitials}
                </div>
                <div className="score-player-info">
                  <div className="score-player-name">{player.playerName}</div>
                  <div className={`score-player-total ${player.runningTotal < 0 ? 'under-par' : player.runningTotal > 0 ? 'over-par' : ''}`}>
                    {formatRunningTotal(player.runningTotal)}
                  </div>
                </div>
                <div className="score-controls">
                  <button
                    className="score-btn"
                    onClick={() => handleScoreChange(player.playerId, -1)}
                    disabled={updateScoreMutation.isPending}
                    data-testid={`score-minus-${player.playerId}`}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className={`score-value ${score === null ? 'empty' : ''}`}>
                    {score === null ? '-' : score}
                  </span>
                  <button
                    className="score-btn"
                    onClick={() => handleScoreChange(player.playerId, 1)}
                    disabled={updateScoreMutation.isPending}
                    data-testid={`score-plus-${player.playerId}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  {label && (
                    <span className={`score-label ${label.class}`}>
                      {label.text}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="hole-navigation" data-testid="hole-navigation">
          <button
            className="nav-btn secondary"
            onClick={() => advanceRoundMutation.mutate('prev')}
            disabled={round.currentHole === 1 || advanceRoundMutation.isPending}
            data-testid="button-prev-hole"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous Hole
          </button>
          <button
            className="nav-btn danger"
            onClick={() => setShowEndDialog(true)}
            data-testid="button-end-round"
          >
            End Round
          </button>
          <button
            className="nav-btn primary"
            onClick={() => advanceRoundMutation.mutate('next')}
            disabled={round.currentHole === 18 || advanceRoundMutation.isPending}
            data-testid="button-next-hole"
          >
            Next Hole
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </main>

      {showEndDialog && (
        <div className="end-round-dialog" data-testid="end-round-dialog">
          <div className="end-round-content">
            <h2 className="end-round-title">End Round?</h2>
            <p className="end-round-message">
              Are you sure you want to end the round? This will finalize all scores.
            </p>
            <div className="end-round-actions">
              <button
                className="nav-btn secondary"
                onClick={() => setShowEndDialog(false)}
                data-testid="button-cancel-end"
              >
                Cancel
              </button>
              <button
                className="nav-btn danger"
                onClick={() => endRoundMutation.mutate()}
                disabled={endRoundMutation.isPending}
                data-testid="button-confirm-end"
              >
                {endRoundMutation.isPending ? "Ending..." : "End Round"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
