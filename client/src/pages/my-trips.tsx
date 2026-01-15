import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { MapPin, Calendar, Plus } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { NavBar } from "@/components/navbar";

interface ApiTrip {
  id: string;
  name: string;
  location: string;
  startDate: string;
  endDate: string;
  theme?: string;
  status: string;
}

function StatusBadge({ status }: { status: string }) {
  const statusLower = status.toLowerCase();
  
  if (statusLower === "planning" || statusLower === "draft") {
    return (
      <Badge
        variant="outline"
        data-testid="badge-status-planning"
        style={{
          borderColor: "var(--bg-accent)",
          color: "var(--bg-accent)",
          background: "transparent",
          fontFamily: "var(--font-sans)",
          fontSize: "0.75rem",
          fontWeight: 500,
        }}
      >
        Planning
      </Badge>
    );
  }
  
  if (statusLower === "active" || statusLower === "ongoing") {
    return (
      <Badge
        data-testid="badge-status-active"
        style={{
          background: "var(--bg-secondary)",
          color: "var(--bg-white)",
          fontFamily: "var(--font-sans)",
          fontSize: "0.75rem",
          fontWeight: 500,
        }}
      >
        Active
      </Badge>
    );
  }
  
  if (statusLower === "completed" || statusLower === "past") {
    return (
      <Badge
        variant="secondary"
        data-testid="badge-status-completed"
        style={{
          background: "rgba(107, 114, 128, 0.12)",
          color: "var(--bg-muted)",
          fontFamily: "var(--font-sans)",
          fontSize: "0.75rem",
          fontWeight: 500,
        }}
      >
        Completed
      </Badge>
    );
  }
  
  return (
    <Badge
      variant="outline"
      data-testid="badge-status-default"
      style={{
        fontFamily: "var(--font-sans)",
        fontSize: "0.75rem",
      }}
    >
      {status}
    </Badge>
  );
}

function TripCard({ trip, onSelect }: { trip: ApiTrip; onSelect: () => void }) {
  const startDate = new Date(trip.startDate);
  const endDate = new Date(trip.endDate);
  const nights = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  
  return (
    <div onClick={onSelect}>
      <Card 
        className="cursor-pointer transition-all"
        data-testid={`card-trip-${trip.id}`}
        style={{
          background: "var(--bg-white)",
          borderRadius: "var(--radius-xl)",
          border: "1px solid rgba(26, 47, 35, 0.06)",
          boxShadow: "var(--shadow-sm)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.boxShadow = "var(--shadow-md)";
          e.currentTarget.style.transform = "translateY(-2px)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.boxShadow = "var(--shadow-sm)";
          e.currentTarget.style.transform = "translateY(0)";
        }}
      >
        <CardContent style={{ padding: "24px" }}>
          <div 
            style={{ 
              display: "flex", 
              justifyContent: "space-between", 
              alignItems: "flex-start",
              marginBottom: "16px",
              gap: "12px",
            }}
          >
            <h3 
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1.5rem",
                fontWeight: 500,
                color: "var(--bg-primary)",
                lineHeight: 1.2,
                flex: 1,
              }}
              data-testid={`text-trip-name-${trip.id}`}
            >
              {trip.name}
            </h3>
            <StatusBadge status={trip.status} />
          </div>
          
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div 
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontFamily: "var(--font-sans)",
                fontSize: "0.9rem",
                color: "var(--bg-muted)",
              }}
              data-testid={`text-location-${trip.id}`}
            >
              <MapPin 
                style={{ 
                  width: "18px", 
                  height: "18px", 
                  flexShrink: 0,
                  color: "var(--bg-secondary)",
                }} 
              />
              <span>{trip.location}</span>
            </div>
            
            <div 
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontFamily: "var(--font-sans)",
                fontSize: "0.9rem",
                color: "var(--bg-muted)",
              }}
              data-testid={`text-dates-${trip.id}`}
            >
              <Calendar 
                style={{ 
                  width: "18px", 
                  height: "18px", 
                  flexShrink: 0,
                  color: "var(--bg-secondary)",
                }} 
              />
              <span>
                {format(startDate, "MMM d")} – {format(endDate, "MMM d, yyyy")}
                <span style={{ opacity: 0.7, marginLeft: "8px" }}>
                  ({nights} {nights === 1 ? "night" : "nights"})
                </span>
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function MyTripsPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [hasShownError, setHasShownError] = useState(false);

  const { data: trips, isLoading, isError, error } = useQuery<ApiTrip[]>({
    queryKey: ["/api/my-trips"],
    retry: false,
  });

  useEffect(() => {
    if (isError && !hasShownError && error) {
      const is401 = (error as any)?.message?.includes('401');
      if (is401) {
        toast({
          title: "Sign in required",
          description: "Please sign in to view your trips.",
          variant: "destructive",
        });
        setLocation("/");
      } else {
        toast({
          title: "Couldn't load trips",
          description: "There was an issue loading your trips.",
          variant: "destructive",
        });
      }
      setHasShownError(true);
    }
  }, [isError, hasShownError, error, toast, setLocation]);

  const handleSelectTrip = (tripId: string) => {
    setLocation(`/trips/${tripId}/dashboard`);
  };

  const hasTrips = (trips?.length || 0) > 0;

  return (
    <div 
      style={{ 
        minHeight: "100vh", 
        background: "var(--bg-background)",
      }}
      data-testid="page-my-trips"
    >
      <NavBar />
      <header 
        style={{ 
          padding: "48px 24px 32px",
          borderBottom: "1px solid rgba(26, 47, 35, 0.08)",
          background: "var(--bg-white)",
        }}
      >
        <div style={{ maxWidth: "960px", margin: "0 auto" }}>
          <h1 
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "2.25rem",
              fontWeight: 500,
              color: "var(--bg-primary)",
              letterSpacing: "-0.02em",
            }}
            data-testid="text-page-title"
          >
            My Trips
          </h1>
          <p 
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "1rem",
              color: "var(--bg-muted)",
              marginTop: "8px",
            }}
            data-testid="text-page-subtitle"
          >
            {isLoading 
              ? "Loading your golf adventures..." 
              : hasTrips 
                ? `${trips!.length} ${trips!.length === 1 ? "trip" : "trips"} in your collection`
                : "Your golf adventures await"
            }
          </p>
        </div>
      </header>
      
      <main style={{ padding: "32px 24px 48px", maxWidth: "960px", margin: "0 auto" }}>
        {isLoading ? (
          <div 
            style={{ 
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
              gap: "24px",
            }}
          >
            <Skeleton style={{ height: "160px", borderRadius: "var(--radius-xl)" }} />
            <Skeleton style={{ height: "160px", borderRadius: "var(--radius-xl)" }} />
          </div>
        ) : hasTrips ? (
          <>
            <div 
              style={{ 
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
                gap: "24px",
              }}
              data-testid="trips-list"
            >
              {trips?.map((trip) => (
                <TripCard 
                  key={trip.id} 
                  trip={trip} 
                  onSelect={() => handleSelectTrip(trip.id)}
                />
              ))}
            </div>
            
            <div style={{ marginTop: "48px", textAlign: "center" }}>
              <Link href="/trip-designer">
                <Button
                  data-testid="button-create-trip"
                  style={{
                    background: "var(--bg-accent)",
                    color: "var(--bg-primary)",
                    fontFamily: "var(--font-sans)",
                    fontWeight: 600,
                    fontSize: "0.9375rem",
                    padding: "16px 32px",
                    borderRadius: "var(--radius-lg)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "10px",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <Plus style={{ width: "18px", height: "18px" }} />
                  Create New Trip
                </Button>
              </Link>
            </div>
          </>
        ) : (
          <div 
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "80px 24px",
              textAlign: "center",
            }}
            data-testid="empty-state"
          >
            <div
              style={{
                width: "80px",
                height: "80px",
                borderRadius: "50%",
                background: "var(--bg-surface)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "24px",
              }}
            >
              <MapPin 
                style={{ 
                  width: "32px", 
                  height: "32px", 
                  color: "var(--bg-secondary)",
                }} 
              />
            </div>
            
            <h2
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1.75rem",
                fontWeight: 500,
                color: "var(--bg-primary)",
                marginBottom: "12px",
              }}
              data-testid="text-empty-title"
            >
              No trips yet
            </h2>
            
            <p 
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "1rem",
                color: "var(--bg-muted)",
                marginBottom: "32px",
                maxWidth: "360px",
                lineHeight: 1.6,
              }}
              data-testid="text-empty-description"
            >
              Start planning your next golf adventure. Create your first trip to get started.
            </p>
            
            <Link href="/trip-designer">
              <Button
                data-testid="button-create-trip-empty"
                style={{
                  background: "var(--bg-accent)",
                  color: "var(--bg-primary)",
                  fontFamily: "var(--font-sans)",
                  fontWeight: 600,
                  fontSize: "0.9375rem",
                  padding: "16px 32px",
                  borderRadius: "var(--radius-lg)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "10px",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <Plus style={{ width: "18px", height: "18px" }} />
                Create Your First Trip
              </Button>
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
