import { forwardRef } from "react";
import { MapPin, Calendar, Users } from "lucide-react";
import type { LocalTrip } from "@/lib/trip-storage";
import { getTripDates } from "@/lib/trip-storage";

// Design system colors
const COLORS = {
  fairway: "#1A2F23",
  limestone: "#F5F3EF",
  brass: "#C9A227",
  fog: "#E8E6E1",
  rough: "#3D5A47",
  chalk: "#FFFFFF",
  dusk: "#6B7280",
};

interface TripShareCardProps {
  trip: LocalTrip;
  crewCount?: number;
  courses?: string[];
}

// Shareable trip card component (Instagram-ready 1080x1350 aspect ratio)
export const TripShareCard = forwardRef<HTMLDivElement, TripShareCardProps>(
  ({ trip, crewCount = 6, courses = [] }, ref) => {
    const dates = getTripDates(trip);

    return (
      <div
        ref={ref}
        className="relative overflow-hidden"
        style={{
          width: "100%",
          maxWidth: "360px",
          aspectRatio: "1080 / 1350",
          backgroundColor: COLORS.fairway,
        }}
        data-testid="trip-share-card"
      >
        {/* Topographic pattern */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: 0.05,
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M50 10 Q70 30 50 50 T50 90' stroke='%23C9A227' fill='none' stroke-width='0.5'/%3E%3Cpath d='M20 20 Q40 40 20 60 T20 100' stroke='%23C9A227' fill='none' stroke-width='0.5'/%3E%3Cpath d='M80 0 Q100 20 80 40 T80 80' stroke='%23C9A227' fill='none' stroke-width='0.5'/%3E%3C/svg%3E")`,
            backgroundSize: "150px 150px",
          }}
        />

        {/* Content */}
        <div className="relative h-full flex flex-col justify-between p-8">
          {/* Top section - Trip name */}
          <div className="text-center pt-12">
            <p
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "10px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.25em",
                color: COLORS.brass,
                marginBottom: "16px",
              }}
            >
              Golf Trip
            </p>
            <h1
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "36px",
                fontWeight: 500,
                color: COLORS.chalk,
                lineHeight: 1.2,
              }}
            >
              {trip.name}
            </h1>
          </div>

          {/* Middle section - Details */}
          <div className="space-y-6">
            {/* Location */}
            <div className="flex items-center justify-center gap-2">
              <MapPin className="w-4 h-4" style={{ color: COLORS.brass }} />
              <span
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "16px",
                  color: COLORS.chalk,
                }}
              >
                {trip.location}
              </span>
            </div>

            {/* Dates */}
            <div className="flex items-center justify-center gap-2">
              <Calendar className="w-4 h-4" style={{ color: COLORS.brass }} />
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "14px",
                  color: COLORS.dusk,
                }}
              >
                {dates}
              </span>
            </div>

            {/* Crew count */}
            <div className="flex items-center justify-center gap-2">
              <Users className="w-4 h-4" style={{ color: COLORS.brass }} />
              <span
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "14px",
                  color: COLORS.dusk,
                }}
              >
                {crewCount} {crewCount === 1 ? "player" : "players"}
              </span>
            </div>

            {/* Courses */}
            {courses.length > 0 && (
              <div className="pt-4 border-t border-white/10">
                <p
                  className="text-center mb-3"
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontSize: "10px",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.15em",
                    color: COLORS.dusk,
                  }}
                >
                  Courses
                </p>
                <div className="space-y-1.5">
                  {courses.slice(0, 3).map((course, i) => (
                    <p
                      key={i}
                      className="text-center"
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        fontSize: "18px",
                        color: COLORS.chalk,
                      }}
                    >
                      {course}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom section - Watermark */}
          <div className="text-center pb-8">
            <div
              className="inline-block px-4 py-2 rounded-full"
              style={{
                backgroundColor: `${COLORS.rough}40`,
                border: `1px solid ${COLORS.brass}30`,
              }}
            >
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "11px",
                  color: COLORS.brass,
                  letterSpacing: "0.1em",
                }}
              >
                boringgolf.app
              </span>
            </div>
          </div>
        </div>

        {/* Decorative corner accents */}
        <div
          className="absolute top-4 left-4 w-8 h-8"
          style={{
            borderLeft: `1px solid ${COLORS.brass}40`,
            borderTop: `1px solid ${COLORS.brass}40`,
          }}
        />
        <div
          className="absolute top-4 right-4 w-8 h-8"
          style={{
            borderRight: `1px solid ${COLORS.brass}40`,
            borderTop: `1px solid ${COLORS.brass}40`,
          }}
        />
        <div
          className="absolute bottom-4 left-4 w-8 h-8"
          style={{
            borderLeft: `1px solid ${COLORS.brass}40`,
            borderBottom: `1px solid ${COLORS.brass}40`,
          }}
        />
        <div
          className="absolute bottom-4 right-4 w-8 h-8"
          style={{
            borderRight: `1px solid ${COLORS.brass}40`,
            borderBottom: `1px solid ${COLORS.brass}40`,
          }}
        />
      </div>
    );
  }
);

TripShareCard.displayName = "TripShareCard";
