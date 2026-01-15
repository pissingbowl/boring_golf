import { useQuery } from "@tanstack/react-query";
import { GuestCommandApp } from "@/components/guest/now-next-later";
import { NavBar } from "@/components/navbar";
import { Skeleton } from "@/components/ui/skeleton";
import type { GravityWellState } from "@shared/domain";

const TRIP_ID = "trip-001";
const USER_ID = "user-001"; // TODO: Get from auth context when implemented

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

export default function GuestPage() {
  const { data: gravityState, isLoading, error } = useQuery<GravityWellState>({
    queryKey: ["/api/trips", TRIP_ID, `gravity?userId=${USER_ID}`],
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
          <h1 className="text-lg font-medium mb-2">Unable to load</h1>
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

  return (
    <>
      <NavBar />
      <GuestCommandApp 
        gravityState={gravityState} 
        onHelpClick={handleHelpClick}
      />
    </>
  );
}
