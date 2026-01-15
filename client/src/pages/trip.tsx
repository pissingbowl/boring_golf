import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { NavBar } from "@/components/navbar";
import { GuestCommandApp } from "@/components/guest/now-next-later";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { GravityWellState } from "@shared/domain";

const USER_ID = "user-001";

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <header className="px-4 pt-8 pb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-3">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-7 w-48" />
          </div>
          <Skeleton className="h-9 w-9 rounded-md" />
        </div>
      </header>
      <main className="px-4 max-w-lg mx-auto">
        <div className="space-y-8">
          <Skeleton className="h-32 w-full rounded-lg" />
          <div className="space-y-3">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        </div>
      </main>
    </div>
  );
}

export default function TripPage() {
  const { tripId } = useParams<{ tripId: string }>();

  const { data: gravityState, isLoading, error } = useQuery<GravityWellState>({
    queryKey: ["/api/trips", tripId, `gravity?userId=${USER_ID}`],
    enabled: !!tripId,
    refetchInterval: 60000,
  });

  const handleHelpClick = () => {
    console.log("Help clicked - would open help dialog");
  };

  if (isLoading) {
    return <LoadingSkeleton />;
  }

  if (error || !gravityState) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center" data-testid="error-state">
          <h1 className="text-lg font-medium mb-2">Unable to load trip</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {error instanceof Error ? error.message : "Please try again"}
          </p>
          <div className="flex flex-col gap-3 items-center">
            <button 
              onClick={() => window.location.reload()}
              className="text-sm text-muted-foreground underline underline-offset-2"
              data-testid="button-retry"
            >
              Retry
            </button>
            <Link href="/my-trips">
              <Button variant="outline" size="sm" data-testid="button-back-to-trips">
                Back to My Trips
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <NavBar />
      <GuestCommandApp 
        gravityState={gravityState} 
        onHelpClick={handleHelpClick}
        switchTripHref="/my-trips"
      />
    </>
  );
}
