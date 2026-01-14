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
  Plus
} from "lucide-react";
import { format, differenceInDays, isFuture } from "date-fns";
import type { TripWithDetails, RiskSummary, Issue } from "@shared/domain";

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
  const { data: tripData, isLoading: tripLoading } = useQuery<TripWithDetails>({
    queryKey: ["/api/trips", TRIP_ID, "full"],
  });

  const { data: riskData, isLoading: riskLoading } = useQuery<RiskSummary>({
    queryKey: ["/api/trips", TRIP_ID, "risk"],
  });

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
