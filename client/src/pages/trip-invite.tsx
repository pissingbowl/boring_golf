import { useState } from "react";
import { useParams, Link } from "wouter";
import { ArrowLeft, Copy, MessageCircle, Mail, Check, UserPlus, Clock, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { getTrip, getTripDates, getInvites, addInvite, type Invite } from "@/lib/trip-storage";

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
  warning: "#F59E0B",
};

export default function TripInvite() {
  const { tripId } = useParams<{ tripId: string }>();
  const { toast } = useToast();
  const [emailInput, setEmailInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [invites, setInvites] = useState<Invite[]>(() => getInvites(tripId || ""));

  const trip = getTrip(tripId || "");

  if (!trip) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: COLORS.limestone }}
      >
        <div className="text-center">
          <p style={{ color: COLORS.dusk }}>Trip not found</p>
          <Link href="/my-trips">
            <Button variant="outline" className="mt-4" data-testid="button-back-trips">
              Back to My Trips
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const shareUrl = `${window.location.origin}/join/${tripId}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast({ title: "Link copied", description: "Share it with your crew" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  const handleTextCrew = () => {
    const message = encodeURIComponent(
      `You're invited to ${trip.name}! Join us: ${shareUrl}`
    );
    window.open(`sms:?body=${message}`, "_blank");
  };

  const handleSendInvite = () => {
    if (!emailInput.trim() || !tripId) return;

    const newInvite = addInvite(tripId, emailInput.trim());
    setInvites([...invites, newInvite]);
    setEmailInput("");
    toast({ title: "Invite sent", description: `Sent to ${emailInput}` });
  };

  const pendingInvites = invites.filter((i) => i.status === "pending");
  const acceptedInvites = invites.filter((i) => i.status === "accepted");

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: COLORS.limestone }}
      data-testid="trip-invite-page"
    >
      {/* Header */}
      <div
        className="px-4 py-6"
        style={{ backgroundColor: COLORS.fairway }}
      >
        <Link href={`/dashboard`}>
          <a
            className="inline-flex items-center gap-1 mb-4"
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "13px",
              color: COLORS.dusk,
            }}
            data-testid="link-back-dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </a>
        </Link>

        <h1
          style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontSize: "28px",
            fontWeight: 500,
            color: COLORS.chalk,
          }}
          data-testid="text-invite-title"
        >
          Invite Your Crew
        </h1>

        <div className="mt-3 flex flex-col gap-1">
          <p
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontSize: "18px",
              color: COLORS.brass,
            }}
          >
            {trip.name}
          </p>
          <p
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "13px",
              color: COLORS.dusk,
            }}
          >
            {trip.location} • {getTripDates(trip)}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-6">
        {/* Share Link Section */}
        <section
          className="p-4 rounded-lg"
          style={{ backgroundColor: COLORS.fog }}
        >
          <h2
            className="mb-3"
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "11px",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: COLORS.dusk,
            }}
          >
            Shareable Link
          </h2>

          <div
            className="flex items-center gap-2 p-3 rounded-md mb-3"
            style={{
              backgroundColor: COLORS.chalk,
              border: `1px solid ${COLORS.brass}40`,
            }}
          >
            <span
              className="flex-1 truncate"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "12px",
                color: COLORS.fairway,
              }}
            >
              {shareUrl}
            </span>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handleCopyLink}
              variant="outline"
              className="flex-1"
              data-testid="button-copy-link"
            >
              {copied ? (
                <Check className="w-4 h-4 mr-2" />
              ) : (
                <Copy className="w-4 h-4 mr-2" />
              )}
              {copied ? "Copied" : "Copy Link"}
            </Button>
            <Button
              onClick={handleTextCrew}
              variant="outline"
              className="flex-1"
              data-testid="button-text-crew"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              Text My Crew
            </Button>
          </div>
        </section>

        {/* Email Invite Section */}
        <section
          className="p-4 rounded-lg"
          style={{ backgroundColor: COLORS.fog }}
        >
          <h2
            className="mb-3"
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "11px",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: COLORS.dusk,
            }}
          >
            Send Email Invite
          </h2>

          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="email@example.com"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendInvite()}
              className="flex-1"
              data-testid="input-email"
            />
            <Button
              onClick={handleSendInvite}
              disabled={!emailInput.trim()}
              data-testid="button-send-invite"
            >
              <Mail className="w-4 h-4 mr-2" />
              Send
            </Button>
          </div>
        </section>

        {/* Invites List */}
        <section>
          <h2
            className="mb-3"
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "11px",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: COLORS.dusk,
            }}
          >
            Invites ({invites.length})
          </h2>

          {invites.length === 0 ? (
            <div
              className="p-8 rounded-lg text-center"
              style={{ backgroundColor: COLORS.fog }}
            >
              <UserPlus className="w-8 h-8 mx-auto mb-2" style={{ color: COLORS.dusk }} />
              <p
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "14px",
                  color: COLORS.dusk,
                }}
              >
                No invites sent yet
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Accepted */}
              {acceptedInvites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex items-center gap-3 p-3 rounded-lg"
                  style={{ backgroundColor: `${COLORS.positive}15` }}
                  data-testid={`invite-${invite.id}`}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: COLORS.positive }}
                  >
                    <CheckCircle className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <p
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: "14px",
                        fontWeight: 500,
                        color: COLORS.fairway,
                      }}
                    >
                      {invite.name || invite.email}
                    </p>
                    {invite.name && (
                      <p
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontSize: "12px",
                          color: COLORS.dusk,
                        }}
                      >
                        {invite.email}
                      </p>
                    )}
                  </div>
                  <span
                    className="px-2 py-1 rounded text-xs font-medium"
                    style={{
                      backgroundColor: COLORS.positive,
                      color: COLORS.chalk,
                    }}
                  >
                    Joined
                  </span>
                </div>
              ))}

              {/* Pending */}
              {pendingInvites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex items-center gap-3 p-3 rounded-lg"
                  style={{ backgroundColor: COLORS.fog }}
                  data-testid={`invite-${invite.id}`}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${COLORS.warning}30` }}
                  >
                    <Clock className="w-4 h-4" style={{ color: COLORS.warning }} />
                  </div>
                  <div className="flex-1">
                    <p
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: "14px",
                        color: COLORS.fairway,
                      }}
                    >
                      {invite.email}
                    </p>
                  </div>
                  <span
                    className="px-2 py-1 rounded text-xs font-medium"
                    style={{
                      backgroundColor: `${COLORS.warning}20`,
                      color: COLORS.warning,
                    }}
                  >
                    Pending
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
