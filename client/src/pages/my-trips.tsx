import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Calendar } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import type { Trip } from "@shared/domain";

function TripCard({ trip }: { trip: Trip }) {
  const startDate = new Date(trip.startDate);
  const endDate = new Date(trip.endDate);
  
  const statusVariant = trip.status === 'active' 
    ? 'default' 
    : trip.status === 'completed' 
      ? 'secondary' 
      : 'outline';

  return (
    <Link href={`/trip/${trip.id}`}>
      <Card 
        className="cursor-pointer hover-elevate active-elevate-2 transition-all"
        data-testid={`card-trip-${trip.id}`}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3 mb-3">
            <h3 
              className="font-semibold text-lg leading-tight"
              data-testid={`text-trip-name-${trip.id}`}
            >
              {trip.name}
            </h3>
            <Badge 
              variant={statusVariant}
              className="flex-shrink-0"
              data-testid={`badge-status-${trip.id}`}
            >
              {trip.status}
            </Badge>
          </div>
          
          <div className="space-y-2 text-sm text-muted-foreground">
            <p 
              className="flex items-center gap-2"
              data-testid={`text-location-${trip.id}`}
            >
              <MapPin className="h-4 w-4 flex-shrink-0" />
              <span>{trip.location}</span>
            </p>
            <p 
              className="flex items-center gap-2"
              data-testid={`text-dates-${trip.id}`}
            >
              <Calendar className="h-4 w-4 flex-shrink-0" />
              <span>
                {format(startDate, "MMM d")} - {format(endDate, "MMM d, yyyy")}
              </span>
            </p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-5 w-16" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-36" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function MyTripsPage() {
  const { data: trips, isLoading, error } = useQuery<Trip[]>({
    queryKey: ["/api/trips"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="px-4 pt-8 pb-6">
          <h1 className="text-2xl font-semibold">My Trips</h1>
        </header>
        <main className="px-4 pb-8 max-w-lg mx-auto">
          <LoadingSkeleton />
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center" data-testid="error-state">
          <h1 className="text-lg font-medium mb-2">Unable to load trips</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {error instanceof Error ? error.message : "Please try again"}
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="text-sm text-muted-foreground underline underline-offset-2"
            data-testid="button-retry"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const hasTrips = trips && trips.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="px-4 pt-8 pb-6">
        <h1 
          className="text-2xl font-semibold"
          data-testid="text-page-title"
        >
          My Trips
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {hasTrips ? `${trips.length} trip${trips.length !== 1 ? 's' : ''}` : 'No trips yet'}
        </p>
      </header>
      
      <main className="px-4 pb-8 max-w-lg mx-auto">
        {hasTrips ? (
          <div className="space-y-4" data-testid="trips-list">
            {trips.map((trip) => (
              <TripCard key={trip.id} trip={trip} />
            ))}
          </div>
        ) : (
          <div 
            className="flex flex-col items-center justify-center py-24 text-center"
            data-testid="empty-state"
          >
            <p className="text-muted-foreground">No trips found</p>
          </div>
        )}
      </main>
    </div>
  );
}
