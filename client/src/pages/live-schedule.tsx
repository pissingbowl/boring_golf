import { useState, useEffect } from "react";
import { Link } from "wouter";
import { ArrowLeft, MapPin, Radio, Users, Clock, Utensils, Car, Coffee } from "lucide-react";
import { NavBar } from "@/components/navbar";

// Design system colors
const COLORS = {
  fairway: "#1A2F23",
  limestone: "#F5F3EF",
  brass: "#C9A227",
  fog: "#E8E6E1",
  rough: "#3D5A47",
  chalk: "#FFFFFF",
  dusk: "#6B7280",
  positive: "#22A55B",
  warning: "#F59E0B",
  negative: "#DC2626",
};

// Event types
type EventType = "round" | "meal" | "activity" | "travel" | "free";

interface ScheduleEvent {
  id: string;
  type: EventType;
  name: string;
  location?: string;
  startTime: string;
  endTime?: string;
  date: string;
  details?: {
    courseTip?: string;
    holeProgress?: number;
    players?: { id: string; name: string; initials: string }[];
    venue?: string;
    carrier?: string;
    from?: string;
    to?: string;
  };
}

// Hardcoded Pinehurst trip data
const TRIP_DATA = {
  name: "Pinehurst Invitational",
  location: "Pinehurst, NC",
  dates: "May 5-10, 2025",
  currentDay: 2,
  totalDays: 5,
};

const PLAYERS = [
  { id: "1", name: "Marcus Johnson", initials: "MJ" },
  { id: "2", name: "Charlie Woods", initials: "CW" },
  { id: "3", name: "David Kim", initials: "DK" },
  { id: "4", name: "Ryan O'Brien", initials: "RO" },
  { id: "5", name: "James Wilson", initials: "JW" },
  { id: "6", name: "Mike Chen", initials: "MC" },
];

// Mock schedule data - simulate being mid-round
const SCHEDULE_EVENTS: ScheduleEvent[] = [
  {
    id: "1",
    type: "round",
    name: "Pinehurst No. 2",
    location: "Championship Course",
    startTime: "7:30 AM",
    endTime: "12:30 PM",
    date: "today",
    details: {
      courseTip: "Favor the left side. The right bunkers are round-killers.",
      holeProgress: 7,
      players: PLAYERS,
    },
  },
  {
    id: "2",
    type: "meal",
    name: "Lunch at the Deuce",
    location: "Pinehurst Clubhouse",
    startTime: "1:00 PM",
    date: "today",
    details: { venue: "The Deuce Bar & Grill" },
  },
  {
    id: "3",
    type: "activity",
    name: "Putting Contest",
    location: "Thistle Dhu",
    startTime: "3:00 PM",
    date: "today",
  },
  {
    id: "4",
    type: "meal",
    name: "Dinner",
    location: "Carolina Dining Room",
    startTime: "7:30 PM",
    date: "today",
    details: { venue: "Carolina Dining Room" },
  },
  {
    id: "5",
    type: "round",
    name: "Pinehurst No. 4",
    location: "Gil Hanse Design",
    startTime: "8:00 AM",
    endTime: "1:00 PM",
    date: "tomorrow",
    details: {
      courseTip: "The greens break toward Pinehurst village. Trust your reads.",
      players: PLAYERS,
    },
  },
  {
    id: "6",
    type: "meal",
    name: "Lunch",
    location: "The Tavern",
    startTime: "1:30 PM",
    date: "tomorrow",
  },
  {
    id: "7",
    type: "activity",
    name: "Spa & Recovery",
    location: "The Spa at Pinehurst",
    startTime: "3:00 PM",
    date: "tomorrow",
  },
  {
    id: "8",
    type: "travel",
    name: "Airport Shuttle",
    location: "RDU Airport",
    startTime: "6:00 PM",
    date: "day3",
    details: { carrier: "Private Shuttle", from: "Pinehurst Resort", to: "RDU Airport" },
  },
];

// Get event icon
const getEventIcon = (type: EventType) => {
  switch (type) {
    case "round":
      return <Radio className="w-4 h-4" />;
    case "meal":
      return <Utensils className="w-4 h-4" />;
    case "activity":
      return <Coffee className="w-4 h-4" />;
    case "travel":
      return <Car className="w-4 h-4" />;
    default:
      return <Clock className="w-4 h-4" />;
  }
};

// Player avatar component
function PlayerAvatar({ initials, size = "sm" }: { initials: string; size?: "sm" | "md" }) {
  const sizeClasses = size === "sm" ? "w-6 h-6 text-xs" : "w-8 h-8 text-sm";
  return (
    <div
      className={`${sizeClasses} rounded-full flex items-center justify-center font-medium`}
      style={{
        backgroundColor: COLORS.rough,
        color: COLORS.chalk,
        fontFamily: "Inter, sans-serif",
      }}
    >
      {initials}
    </div>
  );
}

// Pulsing live badge
function LiveBadge() {
  return (
    <div className="flex items-center gap-1.5">
      <div className="relative">
        <div
          className="w-2 h-2 rounded-full animate-pulse"
          style={{ backgroundColor: COLORS.positive }}
        />
        <div
          className="absolute inset-0 w-2 h-2 rounded-full animate-ping opacity-75"
          style={{ backgroundColor: COLORS.positive }}
        />
      </div>
      <span
        style={{
          fontFamily: "Inter, sans-serif",
          fontSize: "10px",
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.1em",
          color: COLORS.positive,
        }}
      >
        On Course
      </span>
    </div>
  );
}

// Current event card (NOW section)
function CurrentEventCard({ event }: { event: ScheduleEvent }) {
  return (
    <div
      className="rounded-lg p-4 relative overflow-hidden"
      style={{
        backgroundColor: COLORS.chalk,
        boxShadow: `0 0 20px ${COLORS.brass}20`,
      }}
      data-testid="current-event-card"
    >
      {/* Gold left border */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ backgroundColor: COLORS.brass }}
      />

      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {event.type === "round" && <LiveBadge />}
          </div>
          <h3
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: "22px",
              fontWeight: 600,
              color: COLORS.fairway,
            }}
          >
            {event.name}
          </h3>
          {event.location && (
            <p
              className="flex items-center gap-1 mt-1"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "13px",
                color: COLORS.dusk,
              }}
            >
              <MapPin className="w-3 h-3" />
              {event.location}
            </p>
          )}
        </div>
        <div
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "14px",
            fontWeight: 500,
            color: COLORS.brass,
          }}
        >
          {event.startTime}
        </div>
      </div>

      {/* Hole progress for rounds */}
      {event.type === "round" && event.details?.holeProgress && (
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "12px",
                fontWeight: 600,
                color: COLORS.fairway,
              }}
            >
              Hole {event.details.holeProgress} of 18
            </span>
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "11px",
                color: COLORS.dusk,
              }}
            >
              {Math.round((event.details.holeProgress / 18) * 100)}%
            </span>
          </div>
          <div
            className="h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: COLORS.fog }}
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${(event.details.holeProgress / 18) * 100}%`,
                backgroundColor: COLORS.positive,
              }}
            />
          </div>
        </div>
      )}

      {/* Course tip */}
      {event.details?.courseTip && (
        <p
          className="mb-3 italic"
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "13px",
            color: COLORS.dusk,
            borderLeft: `2px solid ${COLORS.brass}40`,
            paddingLeft: "12px",
          }}
        >
          {event.details.courseTip}
        </p>
      )}

      {/* Player avatars */}
      {event.details?.players && (
        <div className="flex items-center gap-1 pt-2 border-t border-gray-100">
          <Users className="w-4 h-4 mr-1" style={{ color: COLORS.dusk }} />
          <div className="flex -space-x-2">
            {event.details.players.slice(0, 6).map((player) => (
              <PlayerAvatar key={player.id} initials={player.initials} />
            ))}
          </div>
          {event.details.players.length > 6 && (
            <span
              className="ml-2"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "12px",
                color: COLORS.dusk,
              }}
            >
              +{event.details.players.length - 6}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// Upcoming event row
function EventRow({ event, showDate = false }: { event: ScheduleEvent; showDate?: boolean }) {
  return (
    <div
      className="flex items-center gap-3 py-3 border-b border-white/10 last:border-0"
      data-testid={`event-row-${event.id}`}
    >
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center"
        style={{ backgroundColor: COLORS.rough }}
      >
        {getEventIcon(event.type)}
      </div>
      <div className="flex-1 min-w-0">
        <p
          className="truncate"
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "14px",
            fontWeight: 500,
            color: COLORS.chalk,
          }}
        >
          {event.name}
        </p>
        {event.location && (
          <p
            className="truncate"
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "12px",
              color: COLORS.dusk,
            }}
          >
            {event.location}
          </p>
        )}
      </div>
      <div className="text-right">
        <p
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "13px",
            fontWeight: 500,
            color: COLORS.brass,
          }}
        >
          {event.startTime}
        </p>
        {showDate && (
          <p
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "11px",
              color: COLORS.dusk,
            }}
          >
            Tomorrow
          </p>
        )}
      </div>
    </div>
  );
}

export default function LiveSchedule() {
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update time every minute
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  // Filter events by date
  const todayEvents = SCHEDULE_EVENTS.filter((e) => e.date === "today");
  const tomorrowEvents = SCHEDULE_EVENTS.filter((e) => e.date === "tomorrow");

  // Current event is the first one (simulating mid-round)
  const currentEvent = todayEvents[0];
  const upcomingEvents = todayEvents.slice(1);

  // Calculate day progress (0-100)
  const dayProgress = (TRIP_DATA.currentDay / TRIP_DATA.totalDays) * 100;

  return (
    <div
      className="min-h-screen relative"
      style={{ backgroundColor: COLORS.fairway }}
      data-testid="live-schedule-page"
    >
      <NavBar />
      {/* Topographic pattern overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: 0.03,
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M50 10 Q70 30 50 50 T50 90' stroke='%23fff' fill='none' stroke-width='0.5'/%3E%3Cpath d='M20 20 Q40 40 20 60 T20 100' stroke='%23fff' fill='none' stroke-width='0.5'/%3E%3Cpath d='M80 0 Q100 20 80 40 T80 80' stroke='%23fff' fill='none' stroke-width='0.5'/%3E%3C/svg%3E")`,
          backgroundSize: "200px 200px",
        }}
      />

      {/* Header */}
      <div className="relative px-4 pt-4 pb-6">
        <Link href="/dashboard">
          <a
            className="inline-flex items-center gap-1 mb-4 transition-opacity"
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "13px",
              color: COLORS.dusk,
            }}
            data-testid="link-back-dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </a>
        </Link>

        <h1
          className="text-center"
          style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontSize: "28px",
            fontWeight: 500,
            color: COLORS.chalk,
          }}
          data-testid="text-trip-name"
        >
          {TRIP_DATA.name}
        </h1>

        <p
          className="text-center mt-1 flex items-center justify-center gap-1"
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "13px",
            color: COLORS.dusk,
          }}
        >
          <MapPin className="w-3 h-3" />
          {TRIP_DATA.location}
        </p>

        {/* Day progress bar */}
        <div className="mt-4 px-8">
          <div className="flex items-center justify-between mb-1">
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "11px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                color: COLORS.dusk,
              }}
            >
              Day {TRIP_DATA.currentDay}
            </span>
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "11px",
                color: COLORS.dusk,
              }}
            >
              of {TRIP_DATA.totalDays}
            </span>
          </div>
          <div className="relative">
            <div
              className="h-0.5 rounded-full"
              style={{ backgroundColor: `${COLORS.brass}30` }}
            />
            <div
              className="absolute top-0 left-0 h-0.5 rounded-full transition-all duration-500"
              style={{
                width: `${dayProgress}%`,
                backgroundColor: COLORS.brass,
              }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full transition-all duration-500"
              style={{
                left: `${dayProgress}%`,
                transform: `translateX(-50%) translateY(-50%)`,
                backgroundColor: COLORS.brass,
                boxShadow: `0 0 8px ${COLORS.brass}`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="relative px-4 pb-8">
        {/* NOW Section */}
        {currentEvent && (
          <section className="mb-6">
            <h2
              className="mb-3"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "11px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.15em",
                color: COLORS.brass,
              }}
              data-testid="section-now"
            >
              Now
            </h2>
            <CurrentEventCard event={currentEvent} />
          </section>
        )}

        {/* NEXT Section */}
        {upcomingEvents.length > 0 && (
          <section className="mb-6">
            <h2
              className="mb-2"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "11px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.15em",
                color: COLORS.dusk,
              }}
              data-testid="section-next"
            >
              Next
            </h2>
            <div
              className="rounded-lg px-4"
              style={{ backgroundColor: `${COLORS.rough}50` }}
            >
              {upcomingEvents.map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
            </div>
          </section>
        )}

        {/* TOMORROW Section */}
        {tomorrowEvents.length > 0 && (
          <section>
            <h2
              className="mb-2"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "11px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.15em",
                color: COLORS.dusk,
              }}
              data-testid="section-tomorrow"
            >
              Tomorrow
            </h2>
            <div
              className="rounded-lg px-4"
              style={{ backgroundColor: `${COLORS.rough}30` }}
            >
              {tomorrowEvents.map((event) => (
                <EventRow key={event.id} event={event} showDate />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
