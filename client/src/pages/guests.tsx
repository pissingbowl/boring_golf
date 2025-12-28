import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Users, 
  Mail,
  Phone,
  Plane,
  Briefcase,
  Calendar,
  User,
  Crown
} from "lucide-react";
import { format } from "date-fns";
import type { TripMember, Trip, GuestArchetype } from "@shared/domain";

const TRIP_ID = "trip-001";

const archetypeLabels: Record<GuestArchetype, { label: string; description: string }> = {
  the_planner: { label: "Planner", description: "Wants details in advance" },
  the_golfer: { label: "Golfer", description: "Here for the golf" },
  the_socializer: { label: "Socializer", description: "Here for the hang" },
  the_competitor: { label: "Competitor", description: "Wants to win" },
  the_explorer: { label: "Explorer", description: "Interested in local experiences" },
  the_easy_going: { label: "Easy Going", description: "Whatever the group wants" }
};

function ArchetypeBadge({ archetype }: { archetype?: GuestArchetype }) {
  if (!archetype) return null;
  
  const config = archetypeLabels[archetype];
  return (
    <Badge variant="secondary" className="text-xs" data-testid={`badge-archetype-${archetype}`}>
      {config.label}
    </Badge>
  );
}

function MemberCard({ member }: { member: TripMember }) {
  const profile = member.profile;
  const hasTravel = member.travelItems && member.travelItems.length > 0;
  const hasBags = member.bags && member.bags.length > 0;
  const inboundFlight = member.travelItems?.find(t => t.direction === "inbound" && t.type === "flight");
  
  return (
    <Card data-testid={`member-card-${member.id}`}>
      <CardContent className="py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              {profile.avatarUrl && <AvatarImage src={profile.avatarUrl} alt={profile.name} />}
              <AvatarFallback className="text-lg font-medium">
                {profile.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-medium">{profile.name}</h4>
                {member.role === "captain" && (
                  <Badge className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                    <Crown className="h-3 w-3 mr-1" />
                    Captain
                  </Badge>
                )}
                {member.role === "vip" && (
                  <Badge className="text-xs">VIP</Badge>
                )}
                <ArchetypeBadge archetype={profile.archetype} />
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground flex-wrap">
                {profile.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    {profile.email}
                  </span>
                )}
                {profile.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {profile.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
          <Badge 
            variant={member.rsvpStatus === "confirmed" ? "default" : member.rsvpStatus === "declined" ? "destructive" : "secondary"}
            className="capitalize"
            data-testid={`badge-rsvp-${member.id}`}
          >
            {member.rsvpStatus}
          </Badge>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
          <div>
            <p className="text-muted-foreground text-xs">Handicap</p>
            <p className="font-medium">{profile.preferences?.handicap ?? "-"}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">T-Shirt</p>
            <p className="font-medium">{profile.preferences?.tshirtSize || "-"}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Dietary</p>
            <p className="font-medium truncate">{profile.preferences?.dietaryRestrictions || "-"}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Room</p>
            <p className="font-medium">{member.roomAssignment || "-"}</p>
          </div>
        </div>

        {(hasTravel || hasBags) && (
          <div className="mt-4 pt-4 border-t space-y-2">
            {inboundFlight && (
              <div className="flex items-center gap-2 text-sm" data-testid={`travel-${member.id}`}>
                <Plane className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Arriving:</span>
                <span className="font-medium">
                  {inboundFlight.carrier} {inboundFlight.flightNumber} - {format(new Date(inboundFlight.arrivalTime), "MMM d, h:mm a")}
                </span>
                {inboundFlight.needsPickup && (
                  <Badge variant="secondary" className="text-xs">Needs pickup</Badge>
                )}
              </div>
            )}
            {hasBags && (
              <div className="flex items-center gap-2 text-sm" data-testid={`bags-${member.id}`}>
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Bags:</span>
                {member.bags?.map(bag => (
                  <Badge key={bag.id} variant="secondary" className="text-xs capitalize">
                    {bag.type} - {bag.status.replace("_", " ")}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function GuestsSkeleton() {
  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  );
}

export default function Guests() {
  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", TRIP_ID]
  });

  const { data: members = [], isLoading: membersLoading } = useQuery<TripMember[]>({
    queryKey: ["/api/trips", TRIP_ID, "members"]
  });

  if (tripLoading || membersLoading) {
    return <GuestsSkeleton />;
  }

  const confirmedCount = members.filter(m => m.rsvpStatus === "confirmed").length;
  const pendingCount = members.filter(m => m.rsvpStatus === "pending").length;
  const captains = members.filter(m => m.role === "captain");

  return (
    <div className="p-6" data-testid="guests-container">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Trip Members</h1>
          <p className="text-muted-foreground">
            {trip?.name} - {confirmedCount} confirmed, {pendingCount} pending
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" data-testid="stat-total">
            <Users className="h-3 w-3 mr-1" />
            {members.length} total
          </Badge>
        </div>
      </div>

      {members.length > 0 ? (
        <div className="space-y-4">
          {captains.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Trip Captains</h2>
              {captains.map(member => (
                <MemberCard key={member.id} member={member} />
              ))}
            </div>
          )}
          
          <div className="space-y-3">
            <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">All Members</h2>
            {members.filter(m => m.role !== "captain").map(member => (
              <MemberCard key={member.id} member={member} />
            ))}
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Users className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium mb-1">No members yet</h3>
            <p className="text-sm text-muted-foreground">This trip has no confirmed members</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
