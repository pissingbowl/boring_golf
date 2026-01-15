import { useState, useEffect, useCallback } from "react";
import { useRoute, Link } from "wouter";
import { NavBar } from "@/components/navbar";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, X, Flame, Target, DollarSign, Trophy } from "lucide-react";
import type { GameDefinition, TripMember } from "@shared/domain";

interface LeaderboardEntry {
  playerId: string;
  playerName: string;
  initials: string;
  skins: number;
  winnings: number;
  position: number;
}

interface HoleResult {
  hole: number;
  winner: string | null;
  isCarry: boolean;
  value: number | null;
}

interface Banner {
  id: string;
  icon: string;
  title: string;
  message: string;
}

export default function GameLeaderboard() {
  const [, params] = useRoute("/trip/:tripId/games/:gameId/leaderboard");
  const tripId = params?.tripId || "trip-001";
  const gameId = params?.gameId || "";

  const [activeGameId, setActiveGameId] = useState(gameId);
  const [bannerQueue, setBannerQueue] = useState<Banner[]>([]);
  const [activeBanner, setActiveBanner] = useState<Banner | null>(null);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [bannerExiting, setBannerExiting] = useState(false);

  const { data: games = [] } = useQuery<GameDefinition[]>({
    queryKey: ["/api/trips", tripId, "games"],
  });

  const { data: members = [] } = useQuery<TripMember[]>({
    queryKey: ["/api/trips", tripId, "members"],
  });

  const currentGame = games.find(g => g.id === activeGameId) || games[0];

  // Get initials from name
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  // Mock leaderboard data based on game players
  const leaderboardData: LeaderboardEntry[] = currentGame?.playerIds
    .map((playerId, index) => {
      const member = members.find(m => m.id === playerId);
      const name = member?.profile?.name || "Unknown";
      const mockSkins = [3, 2, 1, 0, 0, 0][index] || 0;
      const mockWinnings = mockSkins * 20;
      return {
        playerId,
        playerName: name,
        initials: getInitials(name),
        skins: mockSkins,
        winnings: mockWinnings,
        position: mockSkins > 0 ? index + 1 : 0,
      };
    })
    .sort((a, b) => b.skins - a.skins) || [];

  // Assign positions after sorting
  let currentPosition = 1;
  leaderboardData.forEach((entry, index) => {
    if (entry.skins > 0) {
      if (index > 0 && entry.skins === leaderboardData[index - 1].skins) {
        entry.position = leaderboardData[index - 1].position;
      } else {
        entry.position = currentPosition;
      }
      currentPosition++;
    } else {
      entry.position = 0;
    }
  });

  // Mock hole-by-hole data
  const holeResults: HoleResult[] = [
    { hole: 1, winner: "Chen", isCarry: false, value: 20 },
    { hole: 2, winner: null, isCarry: true, value: null },
    { hole: 3, winner: "Morrison", isCarry: false, value: 40 },
    { hole: 4, winner: null, isCarry: true, value: null },
    { hole: 5, winner: null, isCarry: true, value: null },
    { hole: 6, winner: "Williams", isCarry: false, value: 20 },
    { hole: 7, winner: "Chen", isCarry: false, value: 40 },
    { hole: 8, winner: "Morrison", isCarry: false, value: 20 },
    { hole: 9, winner: null, isCarry: true, value: null },
  ];

  const currentHole = 9;
  const totalHoles = 18;
  const carryoverAmount = 40;
  const carryoverHoles = 2;
  const potRemaining = 60;

  // Banner system
  const showBanner = useCallback((banner: Banner) => {
    setActiveBanner(banner);
    setBannerExiting(false);
    setBannerVisible(true);

    // Auto-dismiss after 4 seconds
    setTimeout(() => {
      dismissBanner();
    }, 4000);
  }, []);

  const dismissBanner = useCallback(() => {
    setBannerExiting(true);
    setBannerVisible(false);

    // Check queue after dismiss animation
    setTimeout(() => {
      setActiveBanner(null);
      setBannerExiting(false);
    }, 200);
  }, []);

  // Process banner queue
  useEffect(() => {
    if (!activeBanner && bannerQueue.length > 0) {
      const [next, ...rest] = bannerQueue;
      setBannerQueue(rest);
      setTimeout(() => showBanner(next), 500);
    }
  }, [activeBanner, bannerQueue, showBanner]);

  // Demo: Show banners periodically
  useEffect(() => {
    const sampleBanners: Omit<Banner, 'id'>[] = [
      { icon: "fire", title: "Skin Won — Hole 7", message: "Marcus Chen wins $40 (2-hole carryover)" },
      { icon: "target", title: "Birdie!", message: "Jake Morrison birdies #8 to win the skin" },
      { icon: "dollar", title: "Carryover", message: "Hole 9 pushes — $60 carries to #10" },
      { icon: "trophy", title: "New Leader", message: "Marcus Chen takes the lead with 3 skins" },
    ];

    let bannerIndex = 0;
    
    const showDemoBanner = () => {
      const banner = {
        ...sampleBanners[bannerIndex],
        id: `banner-${Date.now()}`,
      };
      if (activeBanner) {
        setBannerQueue(q => [...q, banner]);
      } else {
        showBanner(banner);
      }
      bannerIndex = (bannerIndex + 1) % sampleBanners.length;
    };

    // Start demo after 2 seconds
    const initialTimeout = setTimeout(showDemoBanner, 2000);
    // Then every 8 seconds
    const interval = setInterval(showDemoBanner, 8000);

    return () => {
      clearTimeout(initialTimeout);
      clearInterval(interval);
    };
  }, []);

  const getBannerIcon = (iconName: string) => {
    switch (iconName) {
      case "fire": return <Flame className="w-5 h-5" />;
      case "target": return <Target className="w-5 h-5" />;
      case "dollar": return <DollarSign className="w-5 h-5" />;
      case "trophy": return <Trophy className="w-5 h-5" />;
      default: return <Trophy className="w-5 h-5" />;
    }
  };

  const getStyleLabel = (style: string) => {
    const labels: Record<string, string> = {
      skins: "Skins",
      closest_to_pin: "Closest to Pin",
      long_drive: "Long Drive",
      nassau: "Nassau",
      wolf: "Wolf",
      snake: "Snake",
      scramble: "Scramble",
      best_ball: "Best Ball",
    };
    return labels[style] || style;
  };

  return (
    <div className="lb-page" data-testid="leaderboard-page">
      <NavBar />
      {/* Header */}
      <header className="lb-header">
        <div className="lb-header-left">
          <Link href="/tournaments" className="lb-back-btn" data-testid="button-back">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <h1 className="lb-game-title" data-testid="text-game-title">{currentGame?.name || "Game"}</h1>
          <span className="lb-game-badge">{currentGame ? getStyleLabel(currentGame.style) : ""}</span>
        </div>
        <div className="lb-header-right">
          <span className="lb-hole-indicator">
            Hole <strong>{currentHole}</strong> of {totalHoles}
          </span>
          <div className="lb-live-badge">
            <span className="lb-live-dot" />
            Live
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="lb-main">
        {/* Game Switcher */}
        <div className="lb-game-switcher">
          {games.filter(g => g.category === "side_game" || g.category === "game").map(game => (
            <button
              key={game.id}
              className={`lb-game-tab ${activeGameId === game.id ? "active" : ""}`}
              onClick={() => setActiveGameId(game.id)}
              data-testid={`tab-game-${game.id}`}
            >
              {game.name}
            </button>
          ))}
        </div>

        {/* Leaderboard */}
        <div className="lb-leaderboard">
          <div className="lb-leaderboard-header">
            <span>Pos</span>
            <span>Player</span>
            <span style={{ textAlign: "center" }}>Skins</span>
            <span style={{ textAlign: "right" }}>Winnings</span>
          </div>

          {leaderboardData.map((entry, index) => (
            <div
              key={entry.playerId}
              className={`lb-leaderboard-row ${index === 0 && entry.skins > 0 ? "leader" : ""}`}
              data-testid={`row-player-${entry.playerId}`}
            >
              <span className="lb-position">
                {entry.position > 0 ? entry.position : "—"}
              </span>
              <div className="lb-player">
                <div className="lb-player-avatar">{entry.initials}</div>
                <span className="lb-player-name">{entry.playerName}</span>
              </div>
              <span className={`lb-skins-count ${entry.skins === 0 ? "zero" : ""}`}>
                {entry.skins}
              </span>
              <span className={`lb-winnings ${entry.winnings === 0 ? "zero" : ""}`}>
                {entry.winnings > 0 ? `$${entry.winnings}` : "—"}
              </span>
            </div>
          ))}

          {/* Stats Footer */}
          <div className="lb-stats-footer">
            <div className="lb-stat">
              <span className="lb-stat-label">Carryover</span>
              <span className="lb-stat-value gold">${carryoverAmount} ({carryoverHoles} holes)</span>
            </div>
            <div className="lb-stat">
              <span className="lb-stat-label">Holes Played</span>
              <span className="lb-stat-value">{currentHole} of {totalHoles}</span>
            </div>
            <div className="lb-stat">
              <span className="lb-stat-label">Pot Remaining</span>
              <span className="lb-stat-value green">${potRemaining}</span>
            </div>
          </div>
        </div>

        {/* Hole-by-Hole Breakdown */}
        <div className="lb-hole-breakdown">
          <div className="lb-breakdown-title">Hole-by-Hole</div>
          <div className="lb-holes-grid">
            {holeResults.map(result => (
              <div key={result.hole} className="lb-hole-cell">
                <span className="lb-hole-number">#{result.hole}</span>
                <span className={`lb-hole-winner ${result.isCarry ? "carry" : ""}`}>
                  {result.isCarry ? "Carry" : result.winner}
                </span>
                <span className={`lb-hole-value ${result.value === null ? "pending" : ""}`}>
                  {result.value !== null ? `$${result.value}` : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Live Banner Container */}
      <div className="lb-banner-container">
        {activeBanner && (
          <div
            className={`lb-live-banner ${bannerVisible ? "visible" : ""} ${bannerExiting ? "exiting" : ""}`}
            onClick={dismissBanner}
            data-testid="live-banner"
          >
            <span className="lb-banner-icon">{getBannerIcon(activeBanner.icon)}</span>
            <div className="lb-banner-content">
              <div className="lb-banner-title">{activeBanner.title}</div>
              <div className="lb-banner-message">{activeBanner.message}</div>
            </div>
            <button className="lb-banner-dismiss" onClick={(e) => { e.stopPropagation(); dismissBanner(); }}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
