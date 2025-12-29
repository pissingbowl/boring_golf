import { useState, useEffect, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  ChevronLeft, 
  ChevronRight, 
  Pause, 
  Play, 
  Circle, 
  Cloud, 
  Clock, 
  Truck, 
  CheckSquare,
  Trophy,
  Calendar,
  Newspaper,
  History,
  MapPin,
  ExternalLink
} from "lucide-react";
import type { 
  LiveCard,
  LiveCardPgaTour,
  LiveCardTourSchedule,
  LiveCardGolfNews,
  LiveCardHistory,
  LiveCardCourseSpotlight,
  CaddieRound,
  CourseData
} from "@shared/domain";
import { CaddieMode } from "@/components/operator/caddie-mode";
import { queryClient } from "@/lib/queryClient";

interface TripLiveCard {
  id: string;
  type: 'hole' | 'weather' | 'time' | 'logistics';
  hole?: number;
  par?: number;
  yards?: number;
  quote?: string;
  tip?: string;
  temp?: number;
  condition?: string;
  wind?: string;
  countdown?: string;
  event?: string;
  eventDetails?: string;
  status?: string;
  detail?: string;
}

type AnyLiveCard = TripLiveCard | LiveCard;

const mockTripCards: TripLiveCard[] = [
  {
    id: 'trip-hole-7',
    type: 'hole',
    hole: 7,
    par: 4,
    yards: 438,
    quote: "This is where Payne Stewart made his famous birdie putt in the '99 Open. The green slopes severely from back to front.",
    tip: "Favor the left side off the tee — right is dead."
  },
  {
    id: 'trip-weather',
    type: 'weather',
    temp: 62,
    condition: 'Partly Cloudy',
    wind: 'Wind 8mph NW'
  },
  {
    id: 'trip-time',
    type: 'time',
    countdown: '2h 14m',
    event: 'Tee Time',
    eventDetails: 'Pinehurst No. 2 • 2:45 PM • Hole 1'
  },
  {
    id: 'trip-logistics',
    type: 'logistics',
    status: 'All 8 bags confirmed',
    detail: 'Delivered to bag drop at 7:42 AM'
  }
];

export default function Live() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationClass, setAnimationClass] = useState('live-card-enter');
  const [currentTime, setCurrentTime] = useState('');

  const { data: activeRound } = useQuery<CaddieRound | null>({
    queryKey: ["/api/rounds/active?tripId=trip-001"],
  });

  const { data: courseData } = useQuery<CourseData | null>({
    queryKey: [`/api/courses/${activeRound?.courseId}/holes`],
    enabled: !!activeRound?.courseId,
  });

  const { data: allLiveCards = [] } = useQuery<LiveCard[]>({
    queryKey: ["/api/live/all"],
  });

  const allCards: AnyLiveCard[] = useMemo(() => {
    const tripActive = mockTripCards.length > 0;
    
    if (tripActive) {
      const worldCards = allLiveCards;
      const merged: AnyLiveCard[] = [];
      let tripIdx = 0;
      let worldIdx = 0;
      
      while (tripIdx < mockTripCards.length || worldIdx < worldCards.length) {
        if (tripIdx < mockTripCards.length) {
          merged.push(mockTripCards[tripIdx]);
          tripIdx++;
        }
        if (tripIdx < mockTripCards.length) {
          merged.push(mockTripCards[tripIdx]);
          tripIdx++;
        }
        if (worldIdx < worldCards.length) {
          merged.push(worldCards[worldIdx]);
          worldIdx++;
        }
      }
      
      return merged;
    }
    
    const orderedTypes = ['weather', 'pga-tour', 'golf-news', 'course-spotlight', 'history', 'tour-schedule'];
    const orderedCards: AnyLiveCard[] = [];
    
    for (const cardType of orderedTypes) {
      const card = allLiveCards.find(c => c.type === cardType);
      if (card) orderedCards.push(card);
    }
    
    allLiveCards.forEach(card => {
      if (!orderedCards.find(c => c.id === card.id)) {
        orderedCards.push(card);
      }
    });
    
    return orderedCards.length > 0 ? orderedCards : mockTripCards;
  }, [allLiveCards]);

  const updateTime = useCallback(() => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
    setCurrentTime(timeStr);
  }, []);

  useEffect(() => {
    if (allCards.length > 0 && currentIndex >= allCards.length) {
      setCurrentIndex(0);
    }
  }, [allCards.length, currentIndex]);

  useEffect(() => {
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [updateTime]);

  const goToCard = useCallback((index: number) => {
    if (isAnimating || index === currentIndex || allCards.length === 0) return;
    
    setIsAnimating(true);
    setAnimationClass('live-card-exit');
    
    setTimeout(() => {
      setCurrentIndex(index);
      setAnimationClass('live-card-enter');
      setTimeout(() => setIsAnimating(false), 500);
    }, 400);
  }, [isAnimating, currentIndex, allCards.length]);

  const nextCard = useCallback(() => {
    const next = (currentIndex + 1) % allCards.length;
    goToCard(next);
  }, [currentIndex, allCards.length, goToCard]);

  const prevCard = useCallback(() => {
    const prev = (currentIndex - 1 + allCards.length) % allCards.length;
    goToCard(prev);
  }, [currentIndex, allCards.length, goToCard]);

  useEffect(() => {
    if (isPaused || allCards.length === 0) return;
    
    const timer = setInterval(() => {
      if (!isPaused) {
        nextCard();
      }
    }, 10000);
    
    return () => clearInterval(timer);
  }, [isPaused, nextCard, allCards.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        prevCard();
      } else if (e.key === 'ArrowRight') {
        nextCard();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused(p => !p);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [prevCard, nextCard]);

  const card = allCards[currentIndex];

  const renderTripCard = (tripCard: TripLiveCard) => {
    switch (tripCard.type) {
      case 'hole':
        return (
          <div className={`live-card ${animationClass}`} data-testid="live-card-hole">
            <div className="live-card-badge">
              <Circle className="w-3.5 h-3.5" />
              On Course
            </div>
            <div className="live-card-hole-number">Hole {tripCard.hole}</div>
            <div className="live-card-hole-details">
              Par {tripCard.par} <span className="live-card-dot">•</span> {tripCard.yards} yards
            </div>
            <p className="live-card-quote">"{tripCard.quote}"</p>
            <p className="live-card-tip">{tripCard.tip}</p>
          </div>
        );
      
      case 'weather':
        return (
          <div className={`live-card ${animationClass}`} data-testid="live-card-weather">
            <div className="live-card-badge">
              <Cloud className="w-3.5 h-3.5" />
              Weather
            </div>
            <div className="live-card-weather-icon">
              <Cloud className="w-12 h-12 text-muted-foreground" />
            </div>
            <div className="live-card-temp">{tripCard.temp}°F</div>
            <div className="live-card-condition">{tripCard.condition}</div>
            <p className="live-card-weather-detail">{tripCard.wind}</p>
          </div>
        );
      
      case 'time':
        return (
          <div className={`live-card ${animationClass}`} data-testid="live-card-time">
            <div className="live-card-badge">
              <Clock className="w-3.5 h-3.5" />
              Coming Up
            </div>
            <div className="live-card-countdown">{tripCard.countdown}</div>
            <div className="live-card-event">{tripCard.event}</div>
            <p className="live-card-event-details">{tripCard.eventDetails}</p>
          </div>
        );
      
      case 'logistics':
        return (
          <div className={`live-card ${animationClass}`} data-testid="live-card-logistics">
            <div className="live-card-badge">
              <Truck className="w-3.5 h-3.5" />
              Logistics
            </div>
            <div className="live-card-logistics-icon">
              <CheckSquare className="w-6 h-6" />
            </div>
            <div className="live-card-status">{tripCard.status}</div>
            <p className="live-card-detail">{tripCard.detail}</p>
          </div>
        );
      
      default:
        return null;
    }
  };

  const renderPgaTourCard = (pgaCard: LiveCardPgaTour) => (
    <div className={`live-card ${animationClass}`} data-testid="live-card-pga-tour">
      <div className="live-card-badge live-card-badge-pga">
        <Trophy className="w-3.5 h-3.5" />
        PGA TOUR
      </div>
      <div className="live-card-tournament-name">{pgaCard.tournamentName}</div>
      <div className="live-card-tournament-location">
        <MapPin className="w-3.5 h-3.5 inline-block mr-1" />
        {pgaCard.location}
      </div>
      <div className="live-card-leader-row">
        <span className="live-card-leader-name">{pgaCard.currentLeader}</span>
        <span className="live-card-leader-score">{pgaCard.leaderScore}</span>
      </div>
      <div className="live-card-round-status">{pgaCard.roundStatus}</div>
      {pgaCard.leaderboardUrl && (
        <a 
          href={pgaCard.leaderboardUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          className="live-card-link"
          data-testid="link-pga-leaderboard"
        >
          View leaderboard <ExternalLink className="w-3 h-3 inline-block ml-1" />
        </a>
      )}
    </div>
  );

  const renderTourScheduleCard = (scheduleCard: LiveCardTourSchedule) => (
    <div className={`live-card ${animationClass}`} data-testid="live-card-tour-schedule">
      <div className="live-card-badge live-card-badge-upcoming">
        <Calendar className="w-3.5 h-3.5" />
        UPCOMING
      </div>
      <div className="live-card-tournament-name">{scheduleCard.tournamentName}</div>
      <div className="live-card-schedule-dates">{scheduleCard.dates}</div>
      <div className="live-card-tournament-location">
        <MapPin className="w-3.5 h-3.5 inline-block mr-1" />
        {scheduleCard.location}
      </div>
      <div className="live-card-course-name">{scheduleCard.courseName}</div>
    </div>
  );

  const renderGolfNewsCard = (newsCard: LiveCardGolfNews) => (
    <div className={`live-card ${animationClass}`} data-testid="live-card-golf-news">
      <div className="live-card-badge live-card-badge-news">
        <Newspaper className="w-3.5 h-3.5" />
        NEWS
      </div>
      <div className="live-card-news-headline">{newsCard.headline}</div>
      <div className="live-card-news-meta">
        <span className="live-card-news-source">{newsCard.source}</span>
        <span className="live-card-dot">•</span>
        <span className="live-card-news-time">{newsCard.timeAgo}</span>
      </div>
    </div>
  );

  const renderHistoryCard = (historyCard: LiveCardHistory) => (
    <div className={`live-card ${animationClass}`} data-testid="live-card-history">
      <div className="live-card-badge live-card-badge-history">
        <History className="w-3.5 h-3.5" />
        ON THIS DAY
      </div>
      <div className="live-card-history-year">{historyCard.year}</div>
      <p className="live-card-history-description">{historyCard.description}</p>
      {historyCard.playerName && (
        <div className="live-card-history-player">{historyCard.playerName}</div>
      )}
    </div>
  );

  const renderCourseSpotlightCard = (courseCard: LiveCardCourseSpotlight) => (
    <div className={`live-card ${animationClass}`} data-testid="live-card-course-spotlight">
      <div className="live-card-badge live-card-badge-course">
        <MapPin className="w-3.5 h-3.5" />
        COURSE SPOTLIGHT
      </div>
      <div className="live-card-course-title">{courseCard.courseName}</div>
      <div className="live-card-course-location">{courseCard.location}</div>
      <div className="live-card-course-stats">
        Par {courseCard.par} <span className="live-card-dot">•</span> {courseCard.yardage.toLocaleString()} yards
      </div>
      <div className="live-card-course-designer">
        Designed by {courseCard.designer} ({courseCard.yearBuilt})
      </div>
      <p className="live-card-course-fact">{courseCard.funFact}</p>
    </div>
  );

  const renderCard = () => {
    if (!card) return null;

    if ('hole' in card || 'temp' in card || 'countdown' in card || 'status' in card) {
      if (card.type === 'hole' || card.type === 'weather' || card.type === 'time' || card.type === 'logistics') {
        return renderTripCard(card as TripLiveCard);
      }
    }

    switch (card.type) {
      case 'pga-tour':
        return renderPgaTourCard(card as LiveCardPgaTour);
      case 'tour-schedule':
        return renderTourScheduleCard(card as LiveCardTourSchedule);
      case 'golf-news':
        return renderGolfNewsCard(card as LiveCardGolfNews);
      case 'history':
        return renderHistoryCard(card as LiveCardHistory);
      case 'course-spotlight':
        return renderCourseSpotlightCard(card as LiveCardCourseSpotlight);
      default:
        return null;
    }
  };

  const handleRoundEnd = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/rounds/active?tripId=trip-001"] });
  };

  if (activeRound && activeRound.status === 'in_progress' && courseData) {
    return (
      <CaddieMode 
        round={activeRound} 
        courseData={courseData} 
        onRoundEnd={handleRoundEnd}
      />
    );
  }

  return (
    <div className="live-container" data-testid="live-page">
      <div className="live-header">
        <div className="live-header-left">
          <div className="live-header-dot" />
          <span className="live-header-text">Live</span>
        </div>
        <span className="live-header-time" data-testid="live-current-time">{currentTime}</span>
      </div>

      <div className="live-card-wrapper">
        {renderCard()}
      </div>

      <div className="live-dots">
        {allCards.map((_, i) => (
          <button
            key={i}
            className={`live-dot-indicator ${i === currentIndex ? 'active' : ''}`}
            onClick={() => goToCard(i)}
            data-testid={`live-dot-${i}`}
            aria-label={`Go to card ${i + 1}`}
          />
        ))}
      </div>

      <div className="live-controls">
        <button 
          className="live-control-btn" 
          onClick={prevCard}
          data-testid="button-live-prev"
          aria-label="Previous card"
        >
          <ChevronLeft className="w-4.5 h-4.5" />
        </button>
        <button 
          className="live-control-btn" 
          onClick={() => setIsPaused(p => !p)}
          data-testid="button-live-pause"
          aria-label={isPaused ? "Play" : "Pause"}
        >
          {isPaused ? <Play className="w-4.5 h-4.5" /> : <Pause className="w-4.5 h-4.5" />}
        </button>
        <button 
          className="live-control-btn" 
          onClick={nextCard}
          data-testid="button-live-next"
          aria-label="Next card"
        >
          <ChevronRight className="w-4.5 h-4.5" />
        </button>
      </div>
    </div>
  );
}
