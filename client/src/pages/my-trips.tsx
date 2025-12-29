import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Calendar, Users, Plus } from "lucide-react";
import { getTrips, setSelectedTrip, type LocalTrip } from "@/lib/trip-storage";

function TripCard({ trip, onSelect }: { trip: LocalTrip; onSelect: () => void }) {
  return (
    <div onClick={onSelect}>
      <Card 
        className="cursor-pointer hover-elevate active-elevate-2 transition-all"
        data-testid={`card-trip-${trip.id}`}
      >
        <CardContent style={{ padding: "20px" }}>
          <h3 
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "1.25rem",
              fontWeight: 500,
              color: "var(--bg-primary)",
              marginBottom: "12px",
            }}
            data-testid={`text-trip-name-${trip.id}`}
          >
            {trip.name}
          </h3>
          
          <div className="space-y-2">
            <p 
              className="flex items-center gap-2"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "0.875rem",
                color: "var(--bg-muted)",
              }}
              data-testid={`text-location-${trip.id}`}
            >
              <MapPin className="h-4 w-4 flex-shrink-0" />
              <span>{trip.location}</span>
            </p>
            <p 
              className="flex items-center gap-2"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "0.875rem",
                color: "var(--bg-muted)",
              }}
              data-testid={`text-dates-${trip.id}`}
            >
              <Calendar className="h-4 w-4 flex-shrink-0" />
              <span>{trip.month} {trip.startDay} ({trip.nights} nights)</span>
            </p>
            <p 
              className="flex items-center gap-2"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "0.875rem",
                color: "var(--bg-muted)",
              }}
              data-testid={`text-crew-${trip.id}`}
            >
              <Users className="h-4 w-4 flex-shrink-0" />
              <span>{trip.crewSize} guests</span>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function MyTripsPage() {
  const [, setLocation] = useLocation();
  const [trips, setTrips] = useState<LocalTrip[]>([]);

  useEffect(() => {
    setTrips(getTrips());
  }, []);

  const handleSelectTrip = (tripId: string) => {
    setSelectedTrip(tripId);
    setLocation("/dashboard");
  };

  const hasTrips = trips.length > 0;

  return (
    <div 
      style={{ 
        minHeight: "100vh", 
        background: "var(--bg-background)",
      }}
    >
      <header 
        style={{ 
          padding: "32px 24px 24px",
          borderBottom: "1px solid rgba(26, 47, 35, 0.08)",
          background: "var(--bg-white)",
        }}
      >
        <div style={{ maxWidth: "480px", margin: "0 auto" }}>
          <h1 
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "1.75rem",
              fontWeight: 500,
              color: "var(--bg-primary)",
            }}
            data-testid="text-page-title"
          >
            My Trips
          </h1>
          <p 
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "0.875rem",
              color: "var(--bg-muted)",
              marginTop: "4px",
            }}
          >
            {hasTrips ? `${trips.length} trip${trips.length !== 1 ? 's' : ''}` : 'No trips yet'}
          </p>
        </div>
      </header>
      
      <main style={{ padding: "24px", maxWidth: "480px", margin: "0 auto" }}>
        {hasTrips ? (
          <div className="space-y-4" data-testid="trips-list">
            {trips.map((trip) => (
              <TripCard 
                key={trip.id} 
                trip={trip} 
                onSelect={() => handleSelectTrip(trip.id)}
              />
            ))}
          </div>
        ) : (
          <div 
            className="flex flex-col items-center justify-center py-24 text-center"
            data-testid="empty-state"
          >
            <p 
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "1rem",
                color: "var(--bg-muted)",
                marginBottom: "24px",
              }}
            >
              You haven't created any trips yet
            </p>
          </div>
        )}

        <div style={{ marginTop: "24px" }}>
          <Link href="/trip-designer">
            <Button
              data-testid="button-create-trip"
              style={{
                width: "100%",
                background: "var(--bg-accent)",
                color: "var(--bg-primary)",
                fontFamily: "var(--font-sans)",
                fontWeight: 500,
                padding: "14px 24px",
                gap: "8px",
              }}
            >
              <Plus className="h-4 w-4" />
              Create new trip
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
