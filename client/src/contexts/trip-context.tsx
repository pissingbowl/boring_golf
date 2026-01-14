import { createContext, useContext, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'wouter';
import { Loader2 } from 'lucide-react';

interface Trip {
  id: string;
  name: string;
  location: string;
  startDate: string;
  endDate: string;
  theme?: string;
  tier?: string;
  budget?: number;
}

interface TripContextValue {
  trip: Trip;
  tripId: string;
  isLoading: boolean;
}

const TripContext = createContext<TripContextValue | null>(null);

export function useTripContext() {
  const context = useContext(TripContext);
  if (!context) {
    throw new Error('useTripContext must be used within a TripProvider');
  }
  return context;
}

export function TripProvider({ children }: { children: ReactNode }) {
  const params = useParams<{ tripId: string }>();
  const tripId = params.tripId || '';

  const { data: trip, isLoading, error } = useQuery<Trip>({
    queryKey: ['/api/trips', tripId],
    queryFn: async () => {
      const res = await fetch(`/api/trips/${tripId}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch trip');
      return res.json();
    },
    enabled: !!tripId,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Trip not found</h1>
          <p className="text-muted-foreground mb-4">The trip you're looking for doesn't exist.</p>
          <a href="/my-trips" className="text-primary hover:underline">
            Back to My Trips
          </a>
        </div>
      </div>
    );
  }

  return (
    <TripContext.Provider value={{ trip, tripId, isLoading }}>
      {children}
    </TripContext.Provider>
  );
}
