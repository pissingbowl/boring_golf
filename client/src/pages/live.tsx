import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Circle, Cloud, Clock, Truck, CheckSquare } from "lucide-react";

interface LiveCard {
  type: 'hole' | 'weather' | 'time' | 'logistics';
  hole?: number;
  par?: number;
  yards?: number;
  quote?: string;
  tip?: string;
  temp?: number;
  condition?: string;
  icon?: string;
  wind?: string;
  countdown?: string;
  event?: string;
  eventDetails?: string;
  status?: string;
  detail?: string;
}

const mockCards: LiveCard[] = [
  {
    type: 'hole',
    hole: 7,
    par: 4,
    yards: 438,
    quote: "This is where Payne Stewart made his famous birdie putt in the '99 Open. The green slopes severely from back to front.",
    tip: "Favor the left side off the tee — right is dead."
  },
  {
    type: 'weather',
    temp: 62,
    condition: 'Partly Cloudy',
    wind: 'Wind 8mph NW • Perfect conditions for scoring'
  },
  {
    type: 'time',
    countdown: '2h 14m',
    event: 'Tee Time',
    eventDetails: 'Pinehurst No. 2 • 2:45 PM • Hole 1'
  },
  {
    type: 'logistics',
    status: 'All 8 bags confirmed',
    detail: 'Delivered to bag drop at 7:42 AM'
  },
  {
    type: 'hole',
    hole: 8,
    par: 5,
    yards: 588,
    quote: "The longest hole on the course. Donald Ross designed this as a true three-shotter, but modern players can get home in two with a good drive.",
    tip: "Lay up to 100 yards if the wind is against you."
  }
];

export default function Live() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationClass, setAnimationClass] = useState('live-card-enter');
  const [currentTime, setCurrentTime] = useState('');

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
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [updateTime]);

  const goToCard = useCallback((index: number) => {
    if (isAnimating || index === currentIndex) return;
    
    setIsAnimating(true);
    setAnimationClass('live-card-exit');
    
    setTimeout(() => {
      setCurrentIndex(index);
      setAnimationClass('live-card-enter');
      setTimeout(() => setIsAnimating(false), 500);
    }, 400);
  }, [isAnimating, currentIndex]);

  const nextCard = useCallback(() => {
    const next = (currentIndex + 1) % mockCards.length;
    goToCard(next);
  }, [currentIndex, goToCard]);

  const prevCard = useCallback(() => {
    const prev = (currentIndex - 1 + mockCards.length) % mockCards.length;
    goToCard(prev);
  }, [currentIndex, goToCard]);

  useEffect(() => {
    if (isPaused) return;
    
    const timer = setInterval(() => {
      if (!isPaused) {
        nextCard();
      }
    }, 8000);
    
    return () => clearInterval(timer);
  }, [isPaused, nextCard]);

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

  const card = mockCards[currentIndex];

  const renderCard = () => {
    switch (card.type) {
      case 'hole':
        return (
          <div className={`live-card ${animationClass}`} data-testid="live-card-hole">
            <div className="live-card-badge">
              <Circle className="w-3.5 h-3.5" />
              On Course
            </div>
            <div className="live-card-hole-number">Hole {card.hole}</div>
            <div className="live-card-hole-details">
              Par {card.par} <span className="live-card-dot">•</span> {card.yards} yards
            </div>
            <p className="live-card-quote">"{card.quote}"</p>
            <p className="live-card-tip">{card.tip}</p>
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
            <div className="live-card-temp">{card.temp}°F</div>
            <div className="live-card-condition">{card.condition}</div>
            <p className="live-card-weather-detail">{card.wind}</p>
          </div>
        );
      
      case 'time':
        return (
          <div className={`live-card ${animationClass}`} data-testid="live-card-time">
            <div className="live-card-badge">
              <Clock className="w-3.5 h-3.5" />
              Coming Up
            </div>
            <div className="live-card-countdown">{card.countdown}</div>
            <div className="live-card-event">{card.event}</div>
            <p className="live-card-event-details">{card.eventDetails}</p>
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
            <div className="live-card-status">{card.status}</div>
            <p className="live-card-detail">{card.detail}</p>
          </div>
        );
      
      default:
        return null;
    }
  };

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
        {mockCards.map((_, i) => (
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
