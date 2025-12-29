import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { MapPin, Calendar, Users, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { getTrip, getTripDates, acceptInvite, getInvites } from "@/lib/trip-storage";

// Design system colors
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

  const trip = getTrip(tripId || "");
  const invites = getInvites(tripId || "");
  const acceptedCount = invites.filter((i) => i.status === "accepted").length;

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

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Accept invite with full player data
    if (tripId) {
      acceptInvite(tripId, formData.email, formData.name, formData.handicap, formData.shirtSize);
    }

    setJoined(true);
    toast({ title: "You're in!", description: `Welcome to ${trip.name}` });

    // Redirect to dashboard after a moment
    setTimeout(() => {
      setLocation("/dashboard");
    }, 2000);

    setIsSubmitting(false);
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
            Redirecting to your trip...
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
      {/* Header */}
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
              {getTripDates(trip)}
            </span>
          </div>
        </div>

        {acceptedCount > 0 && (
          <div
            className="flex items-center justify-center gap-1 mt-3"
            style={{ color: COLORS.brass }}
          >
            <Users className="w-4 h-4" />
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "12px",
              }}
            >
              {acceptedCount} {acceptedCount === 1 ? "player" : "players"} already joined
            </span>
          </div>
        )}
      </div>

      {/* Form */}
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

      {/* Footer */}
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
