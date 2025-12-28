import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  AlertTriangle, 
  Calendar, 
  Users, 
  Package, 
  Trophy, 
  Shirt,
  CheckCircle2,
  Clock,
  MapPin,
  ChevronRight,
  Plus
} from "lucide-react";
import type { Trip, Guest, Task, Shipment, ItineraryBlock } from "@shared/schema";
import { format, differenceInDays, isPast, isFuture } from "date-fns";

interface RiskFlag {
  id: string;
  severity: "low" | "medium" | "high" | "critical";
  message: string;
  action: string;
}

interface TripDashboardProps {
  trip: Trip;
  guests: Guest[];
  tasks: Task[];
  shipments: Shipment[];
  blocks: ItineraryBlock[];
  onCreateTrip?: () => void;
  onViewTrip?: (id: string) => void;
}

function getRiskFlags(
  trip: Trip,
  guests: Guest[],
  tasks: Task[],
  shipments: Shipment[],
  blocks: ItineraryBlock[]
): RiskFlag[] {
  const flags: RiskFlag[] = [];
  
  const pendingRsvps = guests.filter(g => g.rsvpStatus === "pending").length;
  if (pendingRsvps > 0) {
    flags.push({
      id: "rsvp",
      severity: pendingRsvps > 3 ? "high" : "medium",
      message: `${pendingRsvps} guest${pendingRsvps > 1 ? 's' : ''} haven't RSVPed`,
      action: "Send reminder"
    });
  }

  const missingSizes = guests.filter(g => !g.tshirtSize).length;
  if (missingSizes > 0) {
    flags.push({
      id: "sizes",
      severity: missingSizes > 5 ? "high" : "medium",
      message: `${missingSizes} guest${missingSizes > 1 ? 's' : ''} missing merch sizes`,
      action: "Request sizes"
    });
  }

  const delayedShipments = shipments.filter(s => s.status === "issue").length;
  if (delayedShipments > 0) {
    flags.push({
      id: "shipping",
      severity: "critical",
      message: `${delayedShipments} shipment${delayedShipments > 1 ? 's' : ''} with issues`,
      action: "View issues"
    });
  }

  const unconfirmedBlocks = blocks.filter(b => !b.confirmation && b.type === "tee_time").length;
  if (unconfirmedBlocks > 0) {
    flags.push({
      id: "teetimes",
      severity: "high",
      message: `${unconfirmedBlocks} tee time${unconfirmedBlocks > 1 ? 's' : ''} not confirmed`,
      action: "Confirm"
    });
  }

  const overdueTasks = tasks.filter(t => t.dueDate && isPast(new Date(t.dueDate)) && t.status !== "completed").length;
  if (overdueTasks > 0) {
    flags.push({
      id: "tasks",
      severity: "high",
      message: `${overdueTasks} task${overdueTasks > 1 ? 's' : ''} overdue`,
      action: "View tasks"
    });
  }

  return flags;
}

function SeverityBadge({ severity }: { severity: RiskFlag["severity"] }) {
  const variants: Record<RiskFlag["severity"], string> = {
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

export function TripDashboard({ trip, guests, tasks, shipments, blocks, onViewTrip }: TripDashboardProps) {
  const daysUntilTrip = trip.startDate ? differenceInDays(new Date(trip.startDate), new Date()) : 0;
  const isActive = trip.status === "active";
  const riskFlags = getRiskFlags(trip, guests, tasks, shipments, blocks);
  
  const confirmedGuests = guests.filter(g => g.rsvpStatus === "confirmed").length;
  const completedTasks = tasks.filter(t => t.status === "completed").length;
  const receivedShipments = shipments.filter(s => s.status === "received" || s.status === "delivered").length;

  return (
    <div className="space-y-6">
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
            <Badge variant="default" className="bg-green-600">Live</Badge>
          ) : daysUntilTrip > 0 ? (
            <div>
              <span className="text-3xl font-semibold tabular-nums">{daysUntilTrip}</span>
              <span className="text-muted-foreground ml-1">days to go</span>
            </div>
          ) : (
            <Badge variant="secondary">Completed</Badge>
          )}
        </div>
      </div>

      {riskFlags.length > 0 && (
        <Card className="border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Risk Radar
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {riskFlags.map((flag) => (
              <div key={flag.id} className="flex items-center justify-between gap-4 py-2 border-b border-amber-200/50 dark:border-amber-800/30 last:border-0">
                <div className="flex items-center gap-3">
                  <SeverityBadge severity={flag.severity} />
                  <span className="text-sm">{flag.message}</span>
                </div>
                <Button variant="ghost" size="sm" className="text-xs" data-testid={`button-risk-action-${flag.id}`}>
                  {flag.action}
                  <ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold tabular-nums" data-testid="text-guest-count">{confirmedGuests}/{guests.length}</p>
                <p className="text-xs text-muted-foreground">Guests confirmed</p>
              </div>
            </div>
            <Progress value={(confirmedGuests / Math.max(guests.length, 1)) * 100} className="mt-3 h-1.5" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-primary/10">
                <CheckCircle2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold tabular-nums" data-testid="text-task-count">{completedTasks}/{tasks.length}</p>
                <p className="text-xs text-muted-foreground">Tasks complete</p>
              </div>
            </div>
            <Progress value={(completedTasks / Math.max(tasks.length, 1)) * 100} className="mt-3 h-1.5" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-primary/10">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold tabular-nums" data-testid="text-shipment-count">{receivedShipments}/{shipments.length}</p>
                <p className="text-xs text-muted-foreground">Shipments received</p>
              </div>
            </div>
            <Progress value={(receivedShipments / Math.max(shipments.length, 1)) * 100} className="mt-3 h-1.5" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-primary/10">
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold tabular-nums" data-testid="text-block-count">{blocks.length}</p>
                <p className="text-xs text-muted-foreground">Itinerary blocks</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <CardTitle className="text-base font-medium">Upcoming</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => onViewTrip?.(trip.id)} data-testid="button-view-itinerary">
              View all
              <ChevronRight className="h-3 w-3 ml-1" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {blocks
              .filter(b => isFuture(new Date(b.startTime)))
              .slice(0, 4)
              .map((block) => (
                <div key={block.id} className="flex items-center gap-3 py-2 border-b last:border-0">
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
            {blocks.filter(b => isFuture(new Date(b.startTime))).length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No upcoming events</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <CardTitle className="text-base font-medium">Guest Roster</CardTitle>
            <Button variant="ghost" size="sm" data-testid="button-view-guests">
              Manage
              <ChevronRight className="h-3 w-3 ml-1" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {guests.slice(0, 6).map((guest) => (
              <div key={guest.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                    {guest.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{guest.name}</p>
                    {guest.role === "captain" && (
                      <p className="text-xs text-muted-foreground">Captain</p>
                    )}
                  </div>
                </div>
                <Badge 
                  variant={guest.rsvpStatus === "confirmed" ? "default" : guest.rsvpStatus === "declined" ? "destructive" : "secondary"}
                  className="text-xs capitalize"
                >
                  {guest.rsvpStatus}
                </Badge>
              </div>
            ))}
            {guests.length === 0 && (
              <div className="text-center py-6">
                <p className="text-sm text-muted-foreground mb-3">No guests yet</p>
                <Button size="sm" data-testid="button-add-guest">
                  <Plus className="h-3 w-3 mr-1" />
                  Add Guest
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

interface TripListProps {
  trips: Trip[];
  onSelectTrip: (trip: Trip) => void;
  onCreateTrip: () => void;
}

export function TripList({ trips, onSelectTrip, onCreateTrip }: TripListProps) {
  const activeTrips = trips.filter(t => t.status === "active" || t.status === "confirmed" || t.status === "planning");
  const pastTrips = trips.filter(t => t.status === "completed");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Trips</h1>
          <p className="text-muted-foreground mt-1">Manage your golf trip operations</p>
        </div>
        <Button onClick={onCreateTrip} data-testid="button-create-trip">
          <Plus className="h-4 w-4 mr-2" />
          New Trip
        </Button>
      </div>

      {activeTrips.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Upcoming</h2>
          <div className="grid gap-4">
            {activeTrips.map((trip) => {
              const daysUntil = trip.startDate ? differenceInDays(new Date(trip.startDate), new Date()) : 0;
              return (
                <Card 
                  key={trip.id} 
                  className="hover-elevate cursor-pointer transition-colors"
                  onClick={() => onSelectTrip(trip)}
                  data-testid={`card-trip-${trip.id}`}
                >
                  <CardContent className="flex items-center justify-between gap-4 py-4">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center">
                        <Trophy className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{trip.name}</h3>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          {trip.location}
                          <span className="mx-1">-</span>
                          {trip.startDate && format(new Date(trip.startDate), "MMM d")}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      {trip.status === "active" ? (
                        <Badge className="bg-green-600">Live</Badge>
                      ) : daysUntil > 0 ? (
                        <div>
                          <span className="text-xl font-semibold tabular-nums">{daysUntil}</span>
                          <span className="text-muted-foreground text-sm ml-1">days</span>
                        </div>
                      ) : (
                        <Badge variant="secondary" className="capitalize">{trip.status}</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {pastTrips.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Past</h2>
          <div className="grid gap-3">
            {pastTrips.map((trip) => (
              <Card 
                key={trip.id} 
                className="hover-elevate cursor-pointer opacity-75"
                onClick={() => onSelectTrip(trip)}
                data-testid={`card-trip-past-${trip.id}`}
              >
                <CardContent className="flex items-center justify-between gap-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center">
                      <Trophy className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <h3 className="font-medium">{trip.name}</h3>
                      <p className="text-sm text-muted-foreground">{trip.location}</p>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {trip.endDate && format(new Date(trip.endDate), "MMM yyyy")}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {trips.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Trophy className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-lg mb-1">No trips yet</h3>
            <p className="text-muted-foreground text-center mb-6 max-w-sm">
              Create your first golf trip and start coordinating the perfect weekend
            </p>
            <Button onClick={onCreateTrip} data-testid="button-create-first-trip">
              <Plus className="h-4 w-4 mr-2" />
              Create Trip
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
