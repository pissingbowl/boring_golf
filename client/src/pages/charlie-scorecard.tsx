import { useState, useEffect } from "react";
import { COURSES, getCourse, type Course } from "@/lib/courses";
import { ChevronDown } from "lucide-react";
import { NavBar } from "@/components/navbar";

// Design system colors
const COLORS = {
  background: "#1A2F23",
  cardSurface: "#FFFFFF",
  rough: "#3D5A47",
  brass: "#C9A227",
  positive: "#22A55B",
  negative: "#DC2626",
  neutral: "#6B7280",
};

// Player data
const PLAYERS = [
  { id: "mc", name: "Marcus Chen", initials: "MC" },
  { id: "jm", name: "Jake Morrison", initials: "JM" },
  { id: "dw", name: "Devon Williams", initials: "DW" },
  { id: "ro", name: "Ryan O'Connor", initials: "RO" },
  { id: "tn", name: "Tommy Nguyen", initials: "TN" },
  { id: "ah", name: "Alex Hartman", initials: "AH" },
];

const SKIN_VALUE = 20;

// Initial scores (pre-populated to look live)
const INITIAL_SCORES: Record<string, Record<number, number>> = {
  mc: { 1: 4, 2: 4, 3: 3, 4: 5, 5: 4, 6: 4, 7: 3, 8: 2, 9: 5 },
  jm: { 1: 4, 2: 4, 3: 3, 4: 5, 5: 4, 6: 4, 7: 4, 8: 3, 9: 4 },
  dw: { 1: 4, 2: 4, 3: 3, 4: 5, 5: 5, 6: 4, 7: 4, 8: 3, 9: 4 },
  ro: { 1: 5, 2: 4, 3: 3, 4: 5, 5: 4, 6: 4, 7: 4, 8: 3 },
  tn: { 1: 4, 2: 5, 3: 3, 4: 6, 5: 4, 6: 5, 7: 4 },
  ah: { 1: 4, 2: 4, 3: 4, 4: 5, 5: 4, 6: 4, 7: 5, 8: 3 },
};

type Tab = "leaderboard" | "scorecard" | "skins";

interface LiveFeedItem {
  id: string;
  message: string;
  timestamp: number;
}

interface SkinResult {
  hole: number;
  winner: string | null;
  carryover: boolean;
  potValue: number;
}

export default function CharlieScorecard() {
  const [activeTab, setActiveTab] = useState<Tab>("leaderboard");
  const [selectedCourseId, setSelectedCourseId] = useState<string>("pinehurst-no2");
  const [showCourseSelector, setShowCourseSelector] = useState(false);
  const [scores, setScores] = useState<Record<string, Record<number, number>>>(INITIAL_SCORES);
  const [editingCell, setEditingCell] = useState<{ playerId: string; hole: number } | null>(null);
  const [liveFeed, setLiveFeed] = useState<LiveFeedItem[]>([]);

  const selectedCourse = getCourse(selectedCourseId) || COURSES[0];
  const holes = selectedCourse.holes;

  // Handle course change
  const handleCourseChange = (courseId: string) => {
    setSelectedCourseId(courseId);
    setShowCourseSelector(false);
    setScores(INITIAL_SCORES);
  };

  // Calculate skins results
  const calculateSkins = (): SkinResult[] => {
    const results: SkinResult[] = [];
    let carryoverPot = 0;

    for (const hole of holes) {
      const holeScores: { playerId: string; score: number }[] = [];

      for (const player of PLAYERS) {
        const score = scores[player.id]?.[hole.number];
        if (score !== undefined) {
          holeScores.push({ playerId: player.id, score });
        }
      }

      if (holeScores.length === 0) {
        break; // No scores for this hole yet
      }

      const minScore = Math.min(...holeScores.map((s) => s.score));
      const winners = holeScores.filter((s) => s.score === minScore);

      if (winners.length === 1) {
        carryoverPot += SKIN_VALUE;
        results.push({
          hole: hole.number,
          winner: winners[0].playerId,
          carryover: false,
          potValue: carryoverPot,
        });
        carryoverPot = 0;
      } else if (holeScores.length === PLAYERS.length) {
        carryoverPot += SKIN_VALUE;
        results.push({
          hole: hole.number,
          winner: null,
          carryover: true,
          potValue: carryoverPot,
        });
      }
    }

    return results;
  };

  // Calculate leaderboard data
  const calculateLeaderboard = () => {
    return PLAYERS.map((player) => {
      const playerScores = scores[player.id] || {};
      const holesPlayed = Object.keys(playerScores).length;
      let totalScore = 0;
      let totalPar = 0;

      for (const [holeNum, score] of Object.entries(playerScores)) {
        totalScore += score;
        const hole = holes.find((h) => h.number === parseInt(holeNum));
        if (hole) totalPar += hole.par;
      }

      const scoreToPar = totalScore - totalPar;
      const skinsResults = calculateSkins();
      const skinsWon = skinsResults.filter((s) => s.winner === player.id).length;

      return {
        ...player,
        holesPlayed,
        totalScore,
        scoreToPar,
        skinsWon,
      };
    })
      .sort((a, b) => {
        if (a.holesPlayed === 0 && b.holesPlayed === 0) return 0;
        if (a.holesPlayed === 0) return 1;
        if (b.holesPlayed === 0) return -1;
        return a.scoreToPar - b.scoreToPar;
      });
  };

  // Add live feed item
  const addLiveFeedItem = (message: string) => {
    const newItem: LiveFeedItem = {
      id: Date.now().toString(),
      message,
      timestamp: Date.now(),
    };
    setLiveFeed((prev) => [...prev, newItem]);
  };

  // Auto-dismiss live feed items
  useEffect(() => {
    const timer = setInterval(() => {
      setLiveFeed((prev) => prev.filter((item) => Date.now() - item.timestamp < 5000));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Handle score update
  const updateScore = (playerId: string, hole: number, newScore: number) => {
    const player = PLAYERS.find((p) => p.id === playerId);
    const holeData = holes.find((h) => h.number === hole);
    if (!player || !holeData) return;

    const oldScore = scores[playerId]?.[hole];
    setScores((prev) => ({
      ...prev,
      [playerId]: {
        ...prev[playerId],
        [hole]: newScore,
      },
    }));
    setEditingCell(null);

    // Generate live feed message
    const diff = newScore - holeData.par;
    let scoreType = "";
    if (diff <= -2) scoreType = "eagles";
    else if (diff === -1) scoreType = "birdies";
    else if (diff === 0) scoreType = "pars";
    else if (diff === 1) scoreType = "bogeys";
    else scoreType = "double bogeys";

    if (oldScore === undefined) {
      addLiveFeedItem(`${player.name.split(" ")[0]} ${scoreType} #${hole}`);
    }

    // Check if this created a skin winner
    setTimeout(() => {
      const skins = calculateSkins();
      const holeSkin = skins.find((s) => s.hole === hole);
      if (holeSkin) {
        if (holeSkin.winner === playerId) {
          addLiveFeedItem(`${player.name.split(" ")[0]} takes skin on #${hole} — $${holeSkin.potValue}`);
        } else if (holeSkin.carryover) {
          addLiveFeedItem(`Carryover on #${hole} — pot now $${holeSkin.potValue}`);
        }
      }
    }, 100);
  };

  // Get score cell background color
  const getScoreBgColor = (score: number, par: number) => {
    const diff = score - par;
    if (diff <= -2) return "bg-amber-400"; // Eagle or better
    if (diff === -1) return "bg-emerald-500"; // Birdie
    if (diff === 0) return "bg-gray-300"; // Par
    if (diff === 1) return "bg-red-200"; // Bogey
    return "bg-red-400"; // Double+
  };

  const leaderboard = calculateLeaderboard();
  const skinsResults = calculateSkins();
  const totalSkinsWon = skinsResults.filter((s) => s.winner !== null).length;
  const currentCarryover = skinsResults.filter((s) => s.carryover).reduce((acc, s) => acc + SKIN_VALUE, 0);
  const potRemaining = holes.length * SKIN_VALUE - totalSkinsWon * SKIN_VALUE;

  return (
    <div
      style={{ backgroundColor: COLORS.background, minHeight: "100vh" }}
      className="text-white"
      data-testid="charlie-scorecard-page"
    >
      <NavBar />
      {/* Header */}
      <div className="px-4 py-6" data-testid="scorecard-header">
        <h1
          style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontSize: "24px",
            fontWeight: 500,
          }}
          data-testid="text-scorecard-title"
        >
          Charlie Cup Invitational
        </h1>
        
        {/* Course Selector */}
        <div className="relative mt-2">
          <button
            onClick={() => setShowCourseSelector(!showCourseSelector)}
            data-testid="button-course-selector"
            className="flex items-center gap-2 px-3 py-2 rounded-md transition-all"
            style={{
              backgroundColor: COLORS.rough,
              border: `1px solid ${COLORS.brass}40`,
            }}
          >
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "13px",
                fontWeight: 500,
                color: "white",
              }}
            >
              {selectedCourse.name}
            </span>
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "11px",
                color: COLORS.neutral,
              }}
            >
              {selectedCourse.location}
            </span>
            <ChevronDown 
              className={`w-4 h-4 transition-transform ${showCourseSelector ? 'rotate-180' : ''}`}
              style={{ color: COLORS.brass }}
            />
          </button>
          
          {showCourseSelector && (
            <div
              className="absolute top-full left-0 mt-1 w-72 rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto"
              style={{ backgroundColor: COLORS.rough }}
              data-testid="course-selector-dropdown"
            >
              {COURSES.map((course) => (
                <button
                  key={course.id}
                  onClick={() => handleCourseChange(course.id)}
                  data-testid={`button-course-${course.id}`}
                  className="w-full px-4 py-3 text-left border-b border-white/10 last:border-0 transition-all"
                  style={{
                    backgroundColor: course.id === selectedCourseId ? `${COLORS.brass}20` : 'transparent',
                  }}
                >
                  <div
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                      fontWeight: 500,
                      color: course.id === selectedCourseId ? COLORS.brass : "white",
                    }}
                  >
                    {course.name}
                  </div>
                  <div
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "11px",
                      color: COLORS.neutral,
                    }}
                  >
                    {course.location} {course.rating && `• ${course.rating}/${course.slope}`}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
        
        <p
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "11px",
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            color: COLORS.neutral,
            marginTop: "8px",
          }}
        >
          Round 1 • Par {holes.reduce((a, h) => a + h.par, 0)} • {holes.reduce((a, h) => a + h.yards, 0).toLocaleString()} yards
        </p>
      </div>

      {/* Tabs */}
      <div
        className="flex border-b border-white/20 px-4"
        data-testid="scorecard-tabs"
      >
        {(["leaderboard", "scorecard", "skins"] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            data-testid={`button-tab-${tab}`}
            className="px-4 py-3 transition-all"
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "11px",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              borderBottom: activeTab === tab ? `2px solid ${COLORS.brass}` : "2px solid transparent",
              color: activeTab === tab ? COLORS.brass : COLORS.neutral,
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Leaderboard View */}
        {activeTab === "leaderboard" && (
          <div data-testid="leaderboard-view">
            <div
              className="rounded-lg overflow-hidden"
              style={{ backgroundColor: COLORS.rough }}
            >
              {/* Header row */}
              <div
                className="flex items-center py-2 px-3"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "11px",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.1em",
                  color: COLORS.neutral,
                }}
              >
                <span className="w-8">Pos</span>
                <span className="w-10"></span>
                <span className="flex-1 ml-3">Player</span>
                <span className="w-12 text-right">Score</span>
                <span className="w-20 text-right">Skins</span>
              </div>

              {/* Player rows */}
              {leaderboard.map((player, index) => (
                <div
                  key={player.id}
                  className="flex items-center py-3 px-3 border-t border-white/10"
                  data-testid={`leaderboard-row-${player.id}`}
                >
                  <span
                    className="w-8"
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      color: COLORS.brass,
                    }}
                  >
                    {index + 1}
                  </span>
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: COLORS.rough }}
                  >
                    <span
                      className="text-white text-sm font-medium"
                      style={{ fontFamily: "Inter, sans-serif" }}
                    >
                      {player.initials}
                    </span>
                  </div>
                  <span
                    className="flex-1 ml-3 text-white"
                    style={{ fontFamily: "Inter, sans-serif", fontSize: "15px", fontWeight: 500 }}
                    data-testid={`text-player-name-${player.id}`}
                  >
                    {player.name}
                  </span>
                  <span
                    className="w-12 text-right"
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "16px",
                      fontWeight: 600,
                      color:
                        player.scoreToPar < 0
                          ? COLORS.positive
                          : player.scoreToPar > 0
                          ? COLORS.negative
                          : "white",
                    }}
                    data-testid={`text-score-${player.id}`}
                  >
                    {player.holesPlayed === 0
                      ? "-"
                      : player.scoreToPar === 0
                      ? "E"
                      : player.scoreToPar > 0
                      ? `+${player.scoreToPar}`
                      : player.scoreToPar}
                  </span>
                  <span
                    className="w-20 text-right"
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "14px",
                      color: COLORS.brass,
                    }}
                    data-testid={`text-skins-${player.id}`}
                  >
                    {player.skinsWon} skins
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scorecard View */}
        {activeTab === "scorecard" && (
          <div data-testid="scorecard-view" className="overflow-x-auto">
            <div style={{ minWidth: "900px" }}>
              {/* Hole numbers row */}
              <div className="flex">
                <div
                  className="w-32 py-2 px-3 sticky left-0 z-10"
                  style={{
                    backgroundColor: COLORS.rough,
                    fontFamily: "Inter, sans-serif",
                    fontSize: "11px",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                  }}
                >
                  Hole
                </div>
                {holes.map((hole) => (
                  <div
                    key={hole.number}
                    className="w-12 py-2 text-center"
                    style={{
                      backgroundColor: COLORS.rough,
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "14px",
                      fontWeight: 600,
                    }}
                  >
                    {hole.number}
                  </div>
                ))}
                <div
                  className="w-14 py-2 text-center"
                  style={{
                    backgroundColor: COLORS.rough,
                    fontFamily: "Inter, sans-serif",
                    fontSize: "11px",
                    fontWeight: 600,
                  }}
                >
                  Tot
                </div>
              </div>

              {/* Par row */}
              <div className="flex border-b border-white/20">
                <div
                  className="w-32 py-2 px-3 sticky left-0 z-10"
                  style={{
                    backgroundColor: COLORS.background,
                    fontFamily: "Inter, sans-serif",
                    fontSize: "11px",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    color: COLORS.neutral,
                  }}
                >
                  Par
                </div>
                {holes.map((hole) => (
                  <div
                    key={hole.number}
                    className="w-12 py-2 text-center"
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "14px",
                      color: COLORS.neutral,
                    }}
                  >
                    {hole.par}
                  </div>
                ))}
                <div
                  className="w-14 py-2 text-center"
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "14px",
                    fontWeight: 600,
                    color: COLORS.neutral,
                  }}
                >
                  {holes.reduce((a, h) => a + h.par, 0)}
                </div>
              </div>

              {/* Player rows */}
              {PLAYERS.map((player) => {
                const playerScores = scores[player.id] || {};
                const total = Object.values(playerScores).reduce((a, b) => a + b, 0);

                return (
                  <div
                    key={player.id}
                    className="flex border-b border-white/10"
                    data-testid={`scorecard-row-${player.id}`}
                  >
                    <div
                      className="w-32 py-2 px-3 flex items-center gap-2 sticky left-0 z-10"
                      style={{ backgroundColor: COLORS.background }}
                    >
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center text-xs"
                        style={{ backgroundColor: COLORS.rough }}
                      >
                        {player.initials}
                      </div>
                      <span
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontSize: "13px",
                          fontWeight: 500,
                        }}
                      >
                        {player.name.split(" ")[0]}
                      </span>
                    </div>
                    {holes.map((hole) => {
                      const score = playerScores[hole.number];
                      const isEditing =
                        editingCell?.playerId === player.id && editingCell?.hole === hole.number;

                      return (
                        <div
                          key={hole.number}
                          className={`w-12 py-2 text-center cursor-pointer ${
                            score !== undefined ? getScoreBgColor(score, hole.par) : ""
                          }`}
                          onClick={() => setEditingCell({ playerId: player.id, hole: hole.number })}
                          data-testid={`cell-${player.id}-${hole.number}`}
                        >
                          {isEditing ? (
                            <input
                              type="number"
                              min="1"
                              max="12"
                              defaultValue={score || ""}
                              autoFocus
                              className="w-10 h-6 text-center bg-white text-black rounded"
                              style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "14px" }}
                              onBlur={(e) => {
                                const val = parseInt(e.target.value);
                                if (val >= 1 && val <= 12) {
                                  updateScore(player.id, hole.number, val);
                                } else {
                                  setEditingCell(null);
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  (e.target as HTMLInputElement).blur();
                                }
                                if (e.key === "Escape") {
                                  setEditingCell(null);
                                }
                              }}
                              data-testid={`input-score-${player.id}-${hole.number}`}
                            />
                          ) : (
                            <span
                              style={{
                                fontFamily: "'JetBrains Mono', monospace",
                                fontSize: "14px",
                                fontWeight: 600,
                                color: score !== undefined ? "#1A2F23" : COLORS.neutral,
                              }}
                            >
                              {score ?? "-"}
                            </span>
                          )}
                        </div>
                      );
                    })}
                    <div
                      className="w-14 py-2 text-center"
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: "14px",
                        fontWeight: 600,
                      }}
                    >
                      {total > 0 ? total : "-"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Skins View */}
        {activeTab === "skins" && (
          <div data-testid="skins-view">
            <div
              className="rounded-lg overflow-hidden"
              style={{ backgroundColor: COLORS.rough }}
            >
              {/* Header */}
              <div
                className="flex items-center py-2 px-3 border-b border-white/10"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "11px",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.1em",
                  color: COLORS.neutral,
                }}
              >
                <span className="w-16">Hole</span>
                <span className="flex-1">Result</span>
                <span className="w-20 text-right">Value</span>
              </div>

              {/* Skin results */}
              {skinsResults.map((result) => {
                const winner = result.winner
                  ? PLAYERS.find((p) => p.id === result.winner)
                  : null;

                return (
                  <div
                    key={result.hole}
                    className="flex items-center py-3 px-3 border-b border-white/10"
                    data-testid={`skins-row-${result.hole}`}
                  >
                    <span
                      className="w-16"
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: "14px",
                        fontWeight: 600,
                      }}
                    >
                      #{result.hole}
                    </span>
                    <span
                      className="flex-1"
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: "14px",
                        color: result.carryover ? COLORS.neutral : "white",
                      }}
                    >
                      {result.carryover ? "Carryover" : winner?.name}
                    </span>
                    <span
                      className="w-20 text-right"
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: "14px",
                        color: COLORS.brass,
                      }}
                    >
                      ${result.carryover ? result.potValue : SKIN_VALUE}
                    </span>
                  </div>
                );
              })}

              {skinsResults.length === 0 && (
                <div
                  className="py-8 text-center"
                  style={{ color: COLORS.neutral }}
                >
                  No holes completed yet
                </div>
              )}
            </div>

            {/* Running totals */}
            <div
              className="mt-4 p-4 rounded-lg text-center"
              style={{
                backgroundColor: COLORS.rough,
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "14px",
                color: COLORS.brass,
              }}
              data-testid="skins-summary"
            >
              ${currentCarryover} carryover • {totalSkinsWon} skins won • ${potRemaining} pot left
            </div>
          </div>
        )}
      </div>

      {/* Live Feed */}
      <div
        className="fixed bottom-4 right-4 flex flex-col gap-2 z-50"
        data-testid="live-feed"
      >
        {liveFeed.map((item) => (
          <div
            key={item.id}
            className="p-3 rounded-lg shadow-lg animate-in slide-in-from-right"
            style={{
              backgroundColor: COLORS.cardSurface,
              borderLeft: `4px solid ${COLORS.brass}`,
              maxWidth: "280px",
            }}
            data-testid={`live-feed-item-${item.id}`}
          >
            <p
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "14px",
                color: "#1A2F23",
                fontWeight: 500,
              }}
            >
              {item.message}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
