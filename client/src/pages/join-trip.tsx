import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { NavBar } from "@/components/navbar";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Calendar, Users, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";

const COLORS = {
  fairway: "#1A2F23",
  limestone: "#F5F3EF",
  brass: "#C9A227",
  fog: "#E8E6E1",
  rough: "#3D5A47",
  chalk: "#FFFFFF",
  dusk: "#6B7280",
  positive: "#22A55B",
};

const SHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];

interface Trip {
  id: string;
  name: string;
  location: string;
  startDate: string;
  endDate: string;
}

export default function JoinTrip() {
  const { tripId } = useParams<{ tripId: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [joined, setJoined] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    handicap: "",
    shirtSize: "",
  });

  const { data: trip, isLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", tripId],
    enabled: !!tripId,
  });

  const formatTripDates = (trip: Trip): string => {
    const startDate = new Date(trip.startDate);
    const endDate = new Date(trip.endDate);
    return `${format(startDate, "MMM d")} - ${format(endDate, "MMM d, yyyy")}`;
  };

  if (isLoading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: COLORS.limestone }}
      >
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: COLORS.fairway }} />
      </div>
    );
  }

  if (!trip) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: COLORS.limestone }}
      >
        <div className="text-center p-8">
          <h1
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: "24px",
              color: COLORS.fairway,
            }}
          >
            Trip Not Found
          </h1>
          <p
            className="mt-2"
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "14px",
              color: COLORS.dusk,
            }}
          >
            This invite link may have expired or the trip no longer exists.
          </p>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await apiRequest("POST", `/api/trips/${tripId}/join`, {
        email: formData.email,
        name: formData.name,
        handicap: formData.handicap,
        shirtSize: formData.shirtSize,
      });

      setJoined(true);
      toast({ title: "You're in!", description: `Welcome to ${trip.name}` });
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId] });

      setTimeout(() => {
        setLocation("/my-trips");
      }, 2000);
    } catch (error) {
      toast({
        title: "Couldn't join trip",
        description: "Please try again or contact the trip organizer.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (joined) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: COLORS.fairway }}
        data-testid="join-success"
      >
        <div className="text-center p-8">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
            style={{ backgroundColor: COLORS.positive }}
          >
            <Check className="w-8 h-8 text-white" />
          </div>
          <h1
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: "28px",
              color: COLORS.chalk,
            }}
          >
            You're In!
          </h1>
          <p
            className="mt-2"
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "14px",
              color: COLORS.dusk,
            }}
          >
            Redirecting to your trips...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: COLORS.limestone }}
      data-testid="join-trip-page"
    >
      <NavBar />
      <div
        className="px-4 py-8 text-center"
        style={{ backgroundColor: COLORS.fairway }}
      >
        <p
          className="mb-2"
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "11px",
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.15em",
            color: COLORS.brass,
          }}
        >
          You're Invited
        </p>
        <h1
          style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontSize: "32px",
            fontWeight: 500,
            color: COLORS.chalk,
          }}
          data-testid="text-trip-name"
        >
          {trip.name}
        </h1>

        <div className="flex items-center justify-center gap-4 mt-4">
          <div className="flex items-center gap-1" style={{ color: COLORS.dusk }}>
            <MapPin className="w-4 h-4" />
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "13px",
              }}
            >
              {trip.location}
            </span>
          </div>
          <div className="flex items-center gap-1" style={{ color: COLORS.dusk }}>
            <Calendar className="w-4 h-4" />
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "13px",
              }}
            >
              {formatTripDates(trip)}
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 max-w-md mx-auto">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div
            className="p-4 rounded-lg"
            style={{ backgroundColor: COLORS.fog }}
          >
            <h2
              className="mb-4"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "11px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                color: COLORS.dusk,
              }}
            >
              Your Info
            </h2>

            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="John Smith"
                  required
                  data-testid="input-name"
                />
              </div>

              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="john@example.com"
                  required
                  data-testid="input-email"
                />
              </div>

              <div>
                <Label htmlFor="handicap">Handicap</Label>
                <Input
                  id="handicap"
                  type="number"
                  step="0.1"
                  value={formData.handicap}
                  onChange={(e) => setFormData({ ...formData, handicap: e.target.value })}
                  placeholder="12.5"
                  data-testid="input-handicap"
                />
              </div>

              <div>
                <Label htmlFor="shirtSize">Shirt Size</Label>
                <Select
                  value={formData.shirtSize}
                  onValueChange={(value) => setFormData({ ...formData, shirtSize: value })}
                >
                  <SelectTrigger data-testid="select-shirt-size">
                    <SelectValue placeholder="Select size" />
                  </SelectTrigger>
                  <SelectContent>
                    {SHIRT_SIZES.map((size) => (
                      <SelectItem key={size} value={size}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting || !formData.name || !formData.email}
            style={{
              backgroundColor: COLORS.brass,
              color: COLORS.fairway,
            }}
            data-testid="button-join-trip"
          >
            {isSubmitting ? "Joining..." : "Join This Trip"}
          </Button>
        </form>
      </div>

      <div className="p-4 text-center">
        <p
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "12px",
            color: COLORS.dusk,
          }}
        >
          boringgolf.app
        </p>
      </div>
    </div>
  );
}
