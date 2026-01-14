import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Calendar, Users, Plus } from "lucide-react";
import { getTrips, setSelectedTrip, type LocalTrip } from "@/lib/trip-storage";
import { format } from "date-fns";
import type { Trip } from "@shared/domain";
import { useToast } from "@/hooks/use-toast";

interface ApiTrip {
  id: string;
  name: string;
  location: string;
  startDate: string;
  endDate: string;
  theme?: string;
  status: string;
}

function ApiTripCard({ trip, onSelect }: { trip: ApiTrip; onSelect: () => void }) {
  const startDate = new Date(trip.startDate);
  const endDate = new Date(trip.endDate);
  const nights = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  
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
              <span>{format(startDate, "MMM d")} - {format(endDate, "MMM d, yyyy")} ({nights} nights)</span>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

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
  const [localTrips, setLocalTrips] = useState<LocalTrip[]>([]);
  const { toast } = useToast();
  const [hasShownError, setHasShownError] = useState(false);

  // Fetch trips from the API (real database)
  // Note: This will return 401 if user is not authenticated - that's expected
  const { data: apiTrips, isLoading, isError, error } = useQuery<ApiTrip[]>({
    queryKey: ["/api/my-trips"],
    retry: false, // Don't retry on auth errors
  });

  useEffect(() => {
    setLocalTrips(getTrips());
  }, []);
  
  // Show toast on error (but only once and not for 401 auth errors)
  useEffect(() => {
    if (isError && !hasShownError && error) {
      // Don't show toast for 401 errors - that's expected for unauthenticated users
      const is401 = (error as any)?.message?.includes('401');
      if (!is401) {
        toast({
          title: "Couldn't load trips",
          description: "There was an issue loading your trips. Showing local trips only.",
          variant: "destructive",
        });
      }
      setHasShownError(true);
    }
  }, [isError, hasShownError, error, toast]);

  const handleSelectLocalTrip = (tripId: string) => {
    setSelectedTrip(tripId);
    setLocation("/dashboard");
  };
  
  const handleSelectApiTrip = (tripId: string) => {
    // Navigate to the trip's dashboard using the API trip ID
    setLocation(`/trip/${tripId}`);
  };

  const hasLocalTrips = localTrips.length > 0;
  const hasApiTrips = !isError && (apiTrips?.length || 0) > 0;
  const hasAnyTrips = hasLocalTrips || hasApiTrips;
  
  // Use effective loading state - don't show loading if we already have local trips
  const showLoading = isLoading && !hasLocalTrips;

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
            {showLoading ? 'Loading...' : hasAnyTrips ? `${(hasApiTrips ? apiTrips!.length : 0) + localTrips.length} trip${(hasApiTrips ? apiTrips!.length : 0) + localTrips.length !== 1 ? 's' : ''}` : 'No trips yet'}
          </p>
        </div>
      </header>
      
      <main style={{ padding: "24px", maxWidth: "480px", margin: "0 auto" }}>
        {showLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : hasAnyTrips ? (
          <div className="space-y-4" data-testid="trips-list">
            {apiTrips?.map((trip) => (
              <ApiTripCard 
                key={trip.id} 
                trip={trip} 
                onSelect={() => handleSelectApiTrip(trip.id)}
              />
            ))}
            {localTrips.map((trip) => (
              <TripCard 
                key={trip.id} 
                trip={trip} 
                onSelect={() => handleSelectLocalTrip(trip.id)}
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
