import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  AlertTriangle, 
  Calendar, 
  Users, 
  Package, 
  CheckCircle2,
  Clock,
  MapPin,
  ChevronRight,
  AlertCircle,
  Briefcase,
  Plus,
  UserPlus,
  Share2,
  Radio,
  Utensils,
  Coffee,
  Car
} from "lucide-react";
import { format, differenceInDays, isFuture } from "date-fns";
import type { TripWithDetails, RiskSummary, Issue } from "@shared/domain";
import { getSelectedTrip, getTrips, getInvites, getEvents, type LocalTrip, type ItineraryEvent } from "@/lib/trip-storage";
import { ShareTripModal } from "@/components/share-trip-modal";
import { AddEventModal } from "@/components/add-event-modal";

const TRIP_ID = "trip-001";

function SeverityBadge({ severity }: { severity: Issue["severity"] }) {
  const variants: Record<Issue["severity"], string> = {
    low: "bg-muted text-muted-foreground",
    medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
    high: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
    critical: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded ${variants[severity]}`}>
      {severity}
    </span>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-12 w-24" />
      </div>
      <Skeleton className="h-32 w-full" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

function NoTripSelected() {
  return (
    <div className="p-6">
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <Briefcase className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="font-medium mb-2">No trip selected</h3>
          <p className="text-sm text-muted-foreground mb-6">Create a new trip or select an existing one</p>
          <div className="flex gap-3">
            <Link href="/trip-designer">
              <Button
                data-testid="button-create-trip"
                style={{
                  background: "var(--bg-accent)",
                  color: "var(--bg-primary)",
                  gap: "6px",
                }}
              >
                <Plus className="h-4 w-4" />
                Create trip
              </Button>
            </Link>
            <Link href="/my-trips">
              <Button variant="outline" data-testid="button-view-trips">
                View my trips
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Get event icon based on type
function getEventIcon(type: ItineraryEvent['type']) {
  switch (type) {
    case 'round': return <Radio className="h-4 w-4" />;
    case 'meal': return <Utensils className="h-4 w-4" />;
    case 'activity': return <Coffee className="h-4 w-4" />;
    case 'travel': return <Car className="h-4 w-4" />;
    default: return <Clock className="h-4 w-4" />;
  }
}

function LocalTripDashboard({ localTrip }: { localTrip: LocalTrip }) {
  const [showShareModal, setShowShareModal] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [events, setEvents] = useState<ItineraryEvent[]>([]);
  
  const invites = getInvites(localTrip.id);
  const acceptedCount = invites.filter(i => i.status === 'accepted').length;
  const pendingCount = invites.filter(i => i.status === 'pending').length;
  
  // Load events on mount
  useEffect(() => {
    setEvents(getEvents(localTrip.id));
  }, [localTrip.id]);

  const upcomingEvents = events.slice(0, 4);

  return (
    <div className="p-6 space-y-6" data-testid="dashboard-container">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link href="/my-trips">
            <a className="text-xs text-muted-foreground mb-1 inline-block" data-testid="link-my-trips">
              My Trips
            </a>
          </Link>
          <h1 
            className="text-2xl font-semibold tracking-tight" 
            style={{ fontFamily: "var(--font-serif)" }}
            data-testid="text-trip-name"
          >
            {localTrip.name}
          </h1>
          <div className="flex items-center gap-3 mt-1 text-muted-foreground">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {localTrip.location}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {localTrip.month} {localTrip.startDay} ({localTrip.nights} nights)
            </span>
          </div>
        </div>
        <Badge variant="outline" data-testid="badge-status-planning">Planning</Badge>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        <Link href={`/trip/${localTrip.id}/invite`}>
          <Button variant="outline" size="sm" data-testid="button-invite-crew">
            <UserPlus className="h-4 w-4 mr-2" />
            Invite Crew
          </Button>
        </Link>
        <Button variant="outline" size="sm" onClick={() => setShowAddEventModal(true)} data-testid="button-add-event">
          <Plus className="h-4 w-4 mr-2" />
          Add Event
        </Button>
        <Button variant="outline" size="sm" onClick={() => setShowShareModal(true)} data-testid="button-share-trip">
          <Share2 className="h-4 w-4 mr-2" />
          Share Trip
        </Button>
        <Link href="/live-schedule">
          <Button variant="outline" size="sm" data-testid="button-live-schedule">
            <Radio className="h-4 w-4 mr-2" />
            Live Schedule
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold">{acceptedCount}/{localTrip.crewSize}</p>
                <p className="text-xs text-muted-foreground">Confirmed</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <MapPin className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium truncate">{localTrip.lodging || "TBD"}</p>
                <p className="text-xs text-muted-foreground">Lodging</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Calendar className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold">{events.length}</p>
                <p className="text-xs text-muted-foreground">Events</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm font-medium">{pendingCount > 0 ? `${pendingCount} pending` : 'Ready'}</p>
                <p className="text-xs text-muted-foreground">Invites</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Events */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-base">Upcoming Events</CardTitle>
          <Link href="/itinerary">
            <Button variant="ghost" size="sm" data-testid="button-view-all-events">
              View all
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {upcomingEvents.length === 0 ? (
            <div className="text-center py-6">
              <Calendar className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">No events scheduled yet</p>
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-3"
                onClick={() => setShowAddEventModal(true)}
                data-testid="button-add-first-event"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add your first event
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {upcomingEvents.map((event) => (
                <div 
                  key={event.id} 
                  className="flex items-center gap-3 p-2 rounded-lg bg-muted/50"
                  data-testid={`event-${event.id}`}
                >
                  <div className="p-2 rounded-full bg-primary/10">
                    {getEventIcon(event.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{event.name}</p>
                    {event.location && (
                      <p className="text-xs text-muted-foreground truncate">{event.location}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-mono text-muted-foreground">{event.startTime}</p>
                    <p className="text-xs text-muted-foreground">{event.date}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {localTrip.rounds && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Rounds Booked</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{localTrip.rounds}</p>
          </CardContent>
        </Card>
      )}

      {localTrip.notes && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{localTrip.notes}</p>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-3">
        <Link href="/my-trips">
          <Button variant="outline" data-testid="button-switch-trip">
            Switch trip
          </Button>
        </Link>
      </div>

      {/* Modals */}
      <ShareTripModal
        open={showShareModal}
        onOpenChange={setShowShareModal}
        trip={localTrip}
        crewCount={acceptedCount || parseInt(localTrip.crewSize) || 6}
      />
      <AddEventModal
        open={showAddEventModal}
        onOpenChange={setShowAddEventModal}
        tripId={localTrip.id}
        onEventAdded={(event) => setEvents([...events, event])}
      />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="p-6">
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <Briefcase className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="font-medium mb-1">No trip data available</h3>
          <p className="text-sm text-muted-foreground">Trip data could not be loaded</p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Dashboard() {
  const [localTrip, setLocalTrip] = useState<LocalTrip | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const selected = getSelectedTrip();
    setLocalTrip(selected);
    setChecked(true);
  }, []);

  const { data: tripData, isLoading: tripLoading } = useQuery<TripWithDetails>({
    queryKey: ["/api/trips", TRIP_ID, "full"],
    enabled: checked && !localTrip, // Only fetch API trip if no local trip
  });

  const { data: riskData, isLoading: riskLoading } = useQuery<RiskSummary>({
    queryKey: ["/api/trips", TRIP_ID, "risk"],
    enabled: checked && !localTrip,
  });

  if (!checked) {
    return <DashboardSkeleton />;
  }

  // If we have a local trip selected, show that
  if (localTrip) {
    return <LocalTripDashboard localTrip={localTrip} />;
  }

  // Check if there are any local trips at all
  const allTrips = getTrips();
  if (allTrips.length === 0 && !tripData && !tripLoading) {
    return <NoTripSelected />;
  }

  if (tripLoading || riskLoading) {
    return <DashboardSkeleton />;
  }

  if (!tripData) {
    return <NoTripSelected />;
  }

  const trip = tripData;
  const members = tripData.members || [];
  const itinerary = tripData.itinerary || [];
  const risk = riskData || tripData.riskSummary;

  const daysUntilTrip = trip.startDate ? differenceInDays(new Date(trip.startDate), new Date()) : 0;
  const isActive = trip.status === "active";
  
  const confirmedMembers = members.filter(m => m.rsvpStatus === "confirmed").length;
  const pendingTasks = risk?.pendingTasks || 0;
  const shipmentIssues = risk?.shipmentIssues || 0;

  return (
    <div className="p-6 space-y-6" data-testid="dashboard-container">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-trip-name">{trip.name}</h1>
          <div className="flex items-center gap-3 mt-1 text-muted-foreground">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {trip.location}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {trip.startDate && format(new Date(trip.startDate), "MMM d")} - {trip.endDate && format(new Date(trip.endDate), "MMM d, yyyy")}
            </span>
          </div>
        </div>
        <div className="text-right">
          {isActive ? (
            <Badge variant="default" className="bg-green-600" data-testid="badge-status-live">Live</Badge>
          ) : daysUntilTrip > 0 ? (
            <div data-testid="text-days-countdown">
              <span className="text-3xl font-semibold tabular-nums">{daysUntilTrip}</span>
              <span className="text-muted-foreground ml-1">days to go</span>
            </div>
          ) : (
            <Badge variant="secondary" data-testid="badge-status-completed">Completed</Badge>
          )}
        </div>
      </div>

      {risk && risk.totalRisks > 0 && (
        <Card className="border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20" data-testid="card-risk-radar">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Risk Radar
              <Badge variant="secondary" className="ml-2">{risk.totalRisks} issues</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {risk.criticalCount > 0 && (
              <div className="flex items-center justify-between gap-4 py-2 border-b border-amber-200/50 dark:border-amber-800/30">
                <div className="flex items-center gap-3">
                  <SeverityBadge severity="critical" />
                  <span className="text-sm">{risk.criticalCount} critical issue{risk.criticalCount > 1 ? 's' : ''} require immediate attention</span>
                </div>
                <Button variant="ghost" size="sm" className="text-xs" data-testid="button-view-critical">
                  View
                  <ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
            )}
            {risk.highCount > 0 && (
              <div className="flex items-center justify-between gap-4 py-2 border-b border-amber-200/50 dark:border-amber-800/30">
                <div className="flex items-center gap-3">
                  <SeverityBadge severity="high" />
                  <span className="text-sm">{risk.highCount} high priority issue{risk.highCount > 1 ? 's' : ''}</span>
                </div>
                <Button variant="ghost" size="sm" className="text-xs" data-testid="button-view-high">
                  View
                  <ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
            )}
            {risk.shipmentIssues > 0 && (
              <div className="flex items-center justify-between gap-4 py-2 border-b border-amber-200/50 dark:border-amber-800/30 last:border-0">
                <div className="flex items-center gap-3">
                  <SeverityBadge severity="high" />
                  <span className="text-sm">{risk.shipmentIssues} shipment{risk.shipmentIssues > 1 ? 's' : ''} with issues</span>
                </div>
                <Button variant="ghost" size="sm" className="text-xs" data-testid="button-view-shipments">
                  View issues
                  <ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
            )}
            {risk.pendingTasks > 0 && (
              <div className="flex items-center justify-between gap-4 py-2 last:border-0">
                <div className="flex items-center gap-3">
                  <SeverityBadge severity="medium" />
                  <span className="text-sm">{risk.pendingTasks} task{risk.pendingTasks > 1 ? 's' : ''} pending</span>
                </div>
                <Button variant="ghost" size="sm" className="text-xs" data-testid="button-view-tasks">
                  View tasks
                  <ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card data-testid="card-stat-members">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold tabular-nums" data-testid="text-member-count">{confirmedMembers}/{members.length}</p>
                <p className="text-xs text-muted-foreground">Members confirmed</p>
              </div>
            </div>
            <Progress value={(confirmedMembers / Math.max(members.length, 1)) * 100} className="mt-3 h-1.5" />
          </CardContent>
        </Card>

        <Card data-testid="card-stat-tasks">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-primary/10">
                <CheckCircle2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold tabular-nums" data-testid="text-task-pending">{pendingTasks}</p>
                <p className="text-xs text-muted-foreground">Tasks pending</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-shipments">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-primary/10">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold tabular-nums" data-testid="text-shipment-issues">{shipmentIssues}</p>
                <p className="text-xs text-muted-foreground">Shipment issues</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-blocks">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-primary/10">
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold tabular-nums" data-testid="text-block-count">{itinerary.length}</p>
                <p className="text-xs text-muted-foreground">Itinerary blocks</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card data-testid="card-upcoming">
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <CardTitle className="text-base font-medium">Upcoming Events</CardTitle>
            <Button variant="ghost" size="sm" data-testid="button-view-itinerary">
              View all
              <ChevronRight className="h-3 w-3 ml-1" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {itinerary
              .filter(b => isFuture(new Date(b.startTime)))
              .slice(0, 4)
              .map((block) => (
                <div key={block.id} className="flex items-center gap-3 py-2 border-b last:border-0" data-testid={`block-preview-${block.id}`}>
                  <div className="flex-shrink-0 w-12 text-center">
                    <p className="text-xs text-muted-foreground">{format(new Date(block.startTime), "EEE")}</p>
                    <p className="text-lg font-semibold tabular-nums">{format(new Date(block.startTime), "d")}</p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{block.title}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(block.startTime), "h:mm a")} - {block.location}</p>
                  </div>
                  <Badge variant="secondary" className="text-xs capitalize">{block.type.replace("_", " ")}</Badge>
                </div>
              ))}
            {itinerary.filter(b => isFuture(new Date(b.startTime))).length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No upcoming events</p>
            )}
          </CardContent>
        </Card>

        <Card data-testid="card-recent-issues">
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <CardTitle className="text-base font-medium">Recent Issues</CardTitle>
            <Button variant="ghost" size="sm" data-testid="button-view-all-issues">
              View all
              <ChevronRight className="h-3 w-3 ml-1" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {risk?.recentIssues && risk.recentIssues.length > 0 ? (
              risk.recentIssues.slice(0, 5).map((issue) => (
                <div key={issue.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0" data-testid={`issue-${issue.id}`}>
                  <div className="flex items-center gap-3">
                    <AlertCircle className={`h-4 w-4 ${issue.severity === 'critical' ? 'text-red-600' : issue.severity === 'high' ? 'text-orange-600' : 'text-muted-foreground'}`} />
                    <div>
                      <p className="font-medium text-sm">{issue.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">{issue.status.replace("_", " ")}</p>
                    </div>
                  </div>
                  <SeverityBadge severity={issue.severity} />
                </div>
              ))
            ) : (
              <div className="text-center py-6">
                <CheckCircle2 className="h-8 w-8 text-green-600 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No active issues</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
