import { useQuery } from "@tanstack/react-query";
import { GuestCommandApp } from "@/components/guest/now-next-later";
import { Skeleton } from "@/components/ui/skeleton";
import type { GravityWellState } from "@shared/domain";

const TRIP_ID = "trip-001";

export default function GuestPage() {
  const { data: gravityState, isLoading, error } = useQuery<GravityWellState>({
    queryKey: ["/api/trips", TRIP_ID, "gravity"],
    refetchInterval: 60000,
  });

  const handleHelpClick = () => {
    console.log("Help clicked - would open help dialog");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0 space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-48" />
            </div>
            <Skeleton className="h-8 w-16" />
          </div>
          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between gap-4">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="h-1 w-full" />
          </div>
        </header>
        <main className="p-4 max-w-lg mx-auto space-y-6">
          <div className="space-y-3">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-40 w-full" />
          </div>
          <div className="space-y-3">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-24 w-full" />
          </div>
        </main>
      </div>
    );
  }

  if (error || !gravityState) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center" data-testid="error-state">
          <h1 className="text-xl font-semibold mb-2">Unable to load schedule</h1>
          <p className="text-muted-foreground mb-4">
            {error instanceof Error ? error.message : "Please try again later"}
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="text-sm underline"
            data-testid="button-retry"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <GuestCommandApp 
      gravityState={gravityState} 
      guestName="Guest"
      onHelpClick={handleHelpClick}
    />
  );
}
