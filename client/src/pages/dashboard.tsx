import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { 
  AlertTriangle, 
  Calendar, 
  Users, 
  CheckCircle2,
  Clock,
  MapPin,
  ChevronRight,
  AlertCircle,
  Briefcase,
  Plus,
  UserPlus,
  CalendarPlus,
  ListChecks,
  DollarSign,
  Pencil
} from "lucide-react";
import { format, differenceInDays, isFuture } from "date-fns";
import type { TripWithDetails, RiskSummary, Issue } from "@shared/domain";
import { useTripContext } from "@/contexts/trip-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

function SeverityBadge({ severity }: { severity: Issue["severity"] }) {
  const variants: Record<Issue["severity"], { bg: string; text: string }> = {
    low: { bg: "rgba(107, 114, 128, 0.1)", text: "var(--bg-muted)" },
    medium: { bg: "rgba(201, 162, 39, 0.15)", text: "#B8860B" },
    high: { bg: "rgba(234, 88, 12, 0.15)", text: "#C65D07" },
    critical: { bg: "rgba(184, 55, 45, 0.15)", text: "var(--bg-alert)" }
  };

  return (
    <span 
      className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full capitalize"
      style={{ 
        background: variants[severity].bg, 
        color: variants[severity].text 
      }}
    >
      {severity}
    </span>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-8 lg:p-12 space-y-8" style={{ background: "var(--bg-background)" }}>
      <div className="space-y-3">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-5 w-96" />
      </div>
      <div className="flex gap-4">
        <Skeleton className="h-11 w-32" />
        <Skeleton className="h-11 w-32" />
        <Skeleton className="h-11 w-32" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
      <div className="grid lg:grid-cols-2 gap-8">
        <Skeleton className="h-80 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    </div>
  );
}

function NoTripSelected() {
  return (
    <div className="p-8 lg:p-12" style={{ background: "var(--bg-background)", minHeight: "100vh" }}>
      <div 
        className="rounded-xl p-12 text-center"
        style={{ 
          background: "white", 
          boxShadow: "0 4px 24px rgba(0, 0, 0, 0.06)" 
        }}
      >
        <div 
          className="w-16 h-16 rounded-full mx-auto mb-6 flex items-center justify-center"
          style={{ background: "var(--bg-surface)" }}
        >
          <Briefcase className="h-8 w-8" style={{ color: "var(--bg-muted)" }} />
        </div>
        <h3 
          className="text-2xl mb-2"
          style={{ fontFamily: "var(--font-serif)", color: "var(--bg-primary)" }}
        >
          No trip selected
        </h3>
        <p className="text-sm mb-8" style={{ color: "var(--bg-muted)" }}>
          Create a new trip or select an existing one to get started
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/trip-designer">
            <Button
              data-testid="button-create-trip"
              className="gap-2"
              style={{
                background: "var(--bg-accent)",
                color: "var(--bg-primary)",
                fontWeight: 500,
              }}
            >
              <Plus className="h-4 w-4" />
              Create Trip
            </Button>
          </Link>
          <Link href="/my-trips">
            <Button variant="outline" data-testid="button-view-trips">
              View My Trips
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

interface EditTripDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: TripWithDetails;
  tripId: string;
}

function EditTripDialog({ open, onOpenChange, trip, tripId }: EditTripDialogProps) {
  const { toast } = useToast();
  const [name, setName] = useState(trip.name || "");
  const [location, setLocation] = useState(trip.location || "");
  const [startDate, setStartDate] = useState(
    trip.startDate ? format(new Date(trip.startDate), "yyyy-MM-dd") : ""
  );
  const [endDate, setEndDate] = useState(
    trip.endDate ? format(new Date(trip.endDate), "yyyy-MM-dd") : ""
  );

  const updateMutation = useMutation({
    mutationFn: async (data: { name: string; location: string; startDate: string; endDate: string }) => {
      return apiRequest("PATCH", `/api/trips/${tripId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId] });
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "full"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-trips"] });
      toast({ title: "Trip updated", description: "Your trip details have been saved." });
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update trip. Please try again.", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({ title: "Error", description: "Trip name is required.", variant: "destructive" });
      return;
    }
    updateMutation.mutate({ name, location, startDate, endDate });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle style={{ fontFamily: "var(--font-serif)" }}>Edit Trip</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="trip-name">Trip Name</Label>
            <Input
              id="trip-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Pinehurst Pilgrimage"
              data-testid="input-edit-trip-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="trip-location">Location</Label>
            <Input
              id="trip-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Pinehurst, NC"
              data-testid="input-edit-trip-location"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="trip-start">Start Date</Label>
              <Input
                id="trip-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                data-testid="input-edit-trip-start"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="trip-end">End Date</Label>
              <Input
                id="trip-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                data-testid="input-edit-trip-end"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              data-testid="button-cancel-edit-trip"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updateMutation.isPending}
              data-testid="button-save-trip"
              style={{
                background: "var(--bg-accent)",
                color: "var(--bg-primary)",
              }}
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Dashboard() {
  const { tripId, trip: contextTrip } = useTripContext();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  
  const { data: tripData, isLoading: tripLoading } = useQuery<TripWithDetails>({
    queryKey: ["/api/trips", tripId, "full"],
    enabled: !!tripId,
  });

  const { data: riskData, isLoading: riskLoading } = useQuery<RiskSummary>({
    queryKey: ["/api/trips", tripId, "risk"],
    enabled: !!tripId,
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
  const upcomingEvents = itinerary.filter(b => isFuture(new Date(b.startTime))).length;

  return (
    <div 
      className="min-h-screen p-8 lg:p-12 space-y-10" 
      style={{ background: "var(--bg-background)" }}
      data-testid="dashboard-container"
    >
      {/* Hero Section */}
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3">
            <h1 
              className="text-4xl lg:text-5xl tracking-tight"
              style={{ fontFamily: "var(--font-serif)", color: "var(--bg-primary)" }}
              data-testid="text-trip-name"
            >
              {trip.name}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-sm" style={{ color: "var(--bg-muted)" }}>
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4" style={{ color: "var(--bg-accent)" }} />
                {trip.location}
              </span>
              <span className="w-1 h-1 rounded-full" style={{ background: "var(--bg-muted)" }} />
              <span className="flex items-center gap-2">
                <Calendar className="h-4 w-4" style={{ color: "var(--bg-accent)" }} />
                {trip.startDate && format(new Date(trip.startDate), "MMMM d")} – {trip.endDate && format(new Date(trip.endDate), "d, yyyy")}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {isActive ? (
              <Badge 
                className="px-4 py-1.5 text-sm font-medium"
                style={{ background: "#22C55E", color: "white" }}
                data-testid="badge-status-live"
              >
                Live Now
              </Badge>
            ) : daysUntilTrip > 0 ? (
              <div 
                className="px-6 py-3 rounded-xl text-center"
                style={{ background: "white", boxShadow: "0 2px 12px rgba(0, 0, 0, 0.06)" }}
                data-testid="text-days-countdown"
              >
                <span 
                  className="text-4xl font-semibold tabular-nums block"
                  style={{ color: "var(--bg-primary)", fontFamily: "var(--font-serif)" }}
                >
                  {daysUntilTrip}
                </span>
                <span className="text-xs uppercase tracking-wider" style={{ color: "var(--bg-muted)" }}>
                  days to go
                </span>
              </div>
            ) : (
              <Badge variant="secondary" data-testid="badge-status-completed">Completed</Badge>
            )}
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <Button
            data-testid="button-invite-crew"
            className="gap-2"
            style={{
              background: "var(--bg-accent)",
              color: "var(--bg-primary)",
              fontWeight: 500,
            }}
          >
            <UserPlus className="h-4 w-4" />
            Invite Crew
          </Button>
          <Button
            data-testid="button-add-event"
            className="gap-2"
            style={{
              background: "var(--bg-accent)",
              color: "var(--bg-primary)",
              fontWeight: 500,
            }}
          >
            <CalendarPlus className="h-4 w-4" />
            Add Event
          </Button>
          <Link href={`/trips/${tripId}/itinerary`}>
            <Button
              data-testid="button-view-itinerary"
              className="gap-2"
              style={{
                background: "var(--bg-accent)",
                color: "var(--bg-primary)",
                fontWeight: 500,
              }}
            >
              <ListChecks className="h-4 w-4" />
              View Itinerary
            </Button>
          </Link>
          <Button
            data-testid="button-edit-trip"
            variant="outline"
            className="gap-2"
            onClick={() => setEditDialogOpen(true)}
          >
            <Pencil className="h-4 w-4" />
            Edit Trip
          </Button>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div 
          className="rounded-xl p-6"
          style={{ background: "white", boxShadow: "0 4px 24px rgba(0, 0, 0, 0.06)" }}
          data-testid="card-stat-members"
        >
          <div className="flex items-start justify-between mb-4">
            <div 
              className="w-12 h-12 rounded-lg flex items-center justify-center"
              style={{ background: "rgba(201, 162, 39, 0.12)" }}
            >
              <Users className="h-6 w-6" style={{ color: "var(--bg-accent)" }} />
            </div>
          </div>
          <p 
            className="text-3xl font-semibold tabular-nums"
            style={{ color: "var(--bg-primary)", fontFamily: "var(--font-serif)" }}
            data-testid="text-member-count"
          >
            {confirmedMembers}<span style={{ color: "var(--bg-muted)" }}>/{members.length}</span>
          </p>
          <p className="text-sm mt-1" style={{ color: "var(--bg-muted)" }}>Confirmed Guests</p>
          <Progress 
            value={(confirmedMembers / Math.max(members.length, 1)) * 100} 
            className="mt-3 h-1.5" 
          />
        </div>

        <div 
          className="rounded-xl p-6"
          style={{ background: "white", boxShadow: "0 4px 24px rgba(0, 0, 0, 0.06)" }}
          data-testid="card-stat-events"
        >
          <div className="flex items-start justify-between mb-4">
            <div 
              className="w-12 h-12 rounded-lg flex items-center justify-center"
              style={{ background: "rgba(201, 162, 39, 0.12)" }}
            >
              <Calendar className="h-6 w-6" style={{ color: "var(--bg-accent)" }} />
            </div>
          </div>
          <p 
            className="text-3xl font-semibold tabular-nums"
            style={{ color: "var(--bg-primary)", fontFamily: "var(--font-serif)" }}
            data-testid="text-event-count"
          >
            {upcomingEvents}
          </p>
          <p className="text-sm mt-1" style={{ color: "var(--bg-muted)" }}>Upcoming Events</p>
        </div>

        <div 
          className="rounded-xl p-6"
          style={{ background: "white", boxShadow: "0 4px 24px rgba(0, 0, 0, 0.06)" }}
          data-testid="card-stat-days"
        >
          <div className="flex items-start justify-between mb-4">
            <div 
              className="w-12 h-12 rounded-lg flex items-center justify-center"
              style={{ background: "rgba(201, 162, 39, 0.12)" }}
            >
              <Clock className="h-6 w-6" style={{ color: "var(--bg-accent)" }} />
            </div>
          </div>
          <p 
            className="text-3xl font-semibold tabular-nums"
            style={{ color: "var(--bg-primary)", fontFamily: "var(--font-serif)" }}
            data-testid="text-days-to-go"
          >
            {daysUntilTrip > 0 ? daysUntilTrip : isActive ? "Live" : "Done"}
          </p>
          <p className="text-sm mt-1" style={{ color: "var(--bg-muted)" }}>Days to Go</p>
        </div>

        <div 
          className="rounded-xl p-6"
          style={{ background: "white", boxShadow: "0 4px 24px rgba(0, 0, 0, 0.06)" }}
          data-testid="card-stat-budget"
        >
          <div className="flex items-start justify-between mb-4">
            <div 
              className="w-12 h-12 rounded-lg flex items-center justify-center"
              style={{ background: "rgba(201, 162, 39, 0.12)" }}
            >
              <DollarSign className="h-6 w-6" style={{ color: "var(--bg-accent)" }} />
            </div>
          </div>
          <p 
            className="text-3xl font-semibold tabular-nums"
            style={{ color: "var(--bg-primary)", fontFamily: "var(--font-serif)" }}
            data-testid="text-budget"
          >
            On Track
          </p>
          <p className="text-sm mt-1" style={{ color: "var(--bg-muted)" }}>Budget Status</p>
        </div>
      </div>

      {/* Risk Radar Section */}
      {risk && risk.totalRisks > 0 && (
        <div 
          className="rounded-xl p-6 lg:p-8"
          style={{ 
            background: "linear-gradient(135deg, rgba(201, 162, 39, 0.08) 0%, rgba(201, 162, 39, 0.03) 100%)",
            border: "1px solid rgba(201, 162, 39, 0.2)"
          }}
          data-testid="card-risk-radar"
        >
          <div className="flex items-center gap-3 mb-6">
            <AlertTriangle className="h-5 w-5" style={{ color: "var(--bg-accent)" }} />
            <h2 
              className="text-xl"
              style={{ fontFamily: "var(--font-serif)", color: "var(--bg-primary)" }}
            >
              Risk Radar
            </h2>
            <Badge 
              className="ml-2"
              style={{ 
                background: "rgba(201, 162, 39, 0.15)", 
                color: "#B8860B" 
              }}
            >
              {risk.totalRisks} issues
            </Badge>
          </div>
          
          <div className="space-y-3">
            {risk.criticalCount > 0 && (
              <div 
                className="flex items-center justify-between gap-4 p-4 rounded-lg"
                style={{ background: "white" }}
              >
                <div className="flex items-center gap-4">
                  <SeverityBadge severity="critical" />
                  <span className="text-sm" style={{ color: "var(--bg-primary)" }}>
                    {risk.criticalCount} critical issue{risk.criticalCount > 1 ? 's' : ''} require immediate attention
                  </span>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-xs gap-1"
                  data-testid="button-view-critical"
                  style={{ color: "var(--bg-accent)" }}
                >
                  View
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            )}
            {risk.highCount > 0 && (
              <div 
                className="flex items-center justify-between gap-4 p-4 rounded-lg"
                style={{ background: "white" }}
              >
                <div className="flex items-center gap-4">
                  <SeverityBadge severity="high" />
                  <span className="text-sm" style={{ color: "var(--bg-primary)" }}>
                    {risk.highCount} high priority issue{risk.highCount > 1 ? 's' : ''}
                  </span>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-xs gap-1"
                  data-testid="button-view-high"
                  style={{ color: "var(--bg-accent)" }}
                >
                  View
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            )}
            {risk.shipmentIssues > 0 && (
              <div 
                className="flex items-center justify-between gap-4 p-4 rounded-lg"
                style={{ background: "white" }}
              >
                <div className="flex items-center gap-4">
                  <SeverityBadge severity="high" />
                  <span className="text-sm" style={{ color: "var(--bg-primary)" }}>
                    {risk.shipmentIssues} shipment{risk.shipmentIssues > 1 ? 's' : ''} with issues
                  </span>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-xs gap-1"
                  data-testid="button-view-shipments"
                  style={{ color: "var(--bg-accent)" }}
                >
                  View issues
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            )}
            {risk.pendingTasks > 0 && (
              <div 
                className="flex items-center justify-between gap-4 p-4 rounded-lg"
                style={{ background: "white" }}
              >
                <div className="flex items-center gap-4">
                  <SeverityBadge severity="medium" />
                  <span className="text-sm" style={{ color: "var(--bg-primary)" }}>
                    {pendingTasks} task{pendingTasks > 1 ? 's' : ''} pending
                  </span>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-xs gap-1"
                  data-testid="button-view-tasks"
                  style={{ color: "var(--bg-accent)" }}
                >
                  View tasks
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Content Grid */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Upcoming Events Timeline */}
        <div 
          className="rounded-xl p-6 lg:p-8"
          style={{ background: "white", boxShadow: "0 4px 24px rgba(0, 0, 0, 0.06)" }}
          data-testid="card-upcoming"
        >
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 
              className="text-xl"
              style={{ fontFamily: "var(--font-serif)", color: "var(--bg-primary)" }}
            >
              Upcoming Events
            </h2>
            <Link href={`/trips/${tripId}/itinerary`}>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-xs gap-1"
                data-testid="button-view-all-events"
                style={{ color: "var(--bg-accent)" }}
              >
                View all
                <ChevronRight className="h-3 w-3" />
              </Button>
            </Link>
          </div>
          
          <div className="space-y-1">
            {itinerary
              .filter(b => isFuture(new Date(b.startTime)))
              .slice(0, 5)
              .map((block, index, arr) => (
                <div 
                  key={block.id} 
                  className="flex items-start gap-4 py-4"
                  style={{ 
                    borderBottom: index < arr.length - 1 ? "1px solid var(--bg-surface)" : "none" 
                  }}
                  data-testid={`block-preview-${block.id}`}
                >
                  {/* Date Column */}
                  <div 
                    className="flex-shrink-0 w-14 text-center py-2 px-3 rounded-lg"
                    style={{ background: "var(--bg-surface)" }}
                  >
                    <p className="text-xs uppercase tracking-wider" style={{ color: "var(--bg-muted)" }}>
                      {format(new Date(block.startTime), "EEE")}
                    </p>
                    <p 
                      className="text-xl font-semibold tabular-nums"
                      style={{ color: "var(--bg-primary)", fontFamily: "var(--font-serif)" }}
                    >
                      {format(new Date(block.startTime), "d")}
                    </p>
                  </div>
                  
                  {/* Event Details */}
                  <div className="flex-1 min-w-0">
                    <p 
                      className="font-medium truncate"
                      style={{ color: "var(--bg-primary)" }}
                    >
                      {block.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Clock className="h-3 w-3" style={{ color: "var(--bg-muted)" }} />
                      <span className="text-xs" style={{ color: "var(--bg-muted)" }}>
                        {format(new Date(block.startTime), "h:mm a")}
                      </span>
                      <span style={{ color: "var(--bg-muted)" }}>•</span>
                      <MapPin className="h-3 w-3" style={{ color: "var(--bg-muted)" }} />
                      <span className="text-xs truncate" style={{ color: "var(--bg-muted)" }}>
                        {block.location}
                      </span>
                    </div>
                  </div>
                  
                  {/* Type Badge */}
                  <Badge 
                    className="text-xs capitalize flex-shrink-0"
                    style={{ 
                      background: "rgba(201, 162, 39, 0.12)", 
                      color: "#B8860B" 
                    }}
                  >
                    {block.type.replace("_", " ")}
                  </Badge>
                </div>
              ))}
            {itinerary.filter(b => isFuture(new Date(b.startTime))).length === 0 && (
              <div className="text-center py-12">
                <Calendar className="h-10 w-10 mx-auto mb-3" style={{ color: "var(--bg-muted)" }} />
                <p className="text-sm" style={{ color: "var(--bg-muted)" }}>No upcoming events</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Issues */}
        <div 
          className="rounded-xl p-6 lg:p-8"
          style={{ background: "white", boxShadow: "0 4px 24px rgba(0, 0, 0, 0.06)" }}
          data-testid="card-recent-issues"
        >
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 
              className="text-xl"
              style={{ fontFamily: "var(--font-serif)", color: "var(--bg-primary)" }}
            >
              Recent Issues
            </h2>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs gap-1"
              data-testid="button-view-all-issues"
              style={{ color: "var(--bg-accent)" }}
            >
              View all
              <ChevronRight className="h-3 w-3" />
            </Button>
          </div>
          
          <div className="space-y-1">
            {risk?.recentIssues && risk.recentIssues.length > 0 ? (
              risk.recentIssues.slice(0, 5).map((issue, index, arr) => (
                <div 
                  key={issue.id} 
                  className="flex items-center justify-between gap-4 py-4"
                  style={{ 
                    borderBottom: index < arr.length - 1 ? "1px solid var(--bg-surface)" : "none" 
                  }}
                  data-testid={`issue-${issue.id}`}
                >
                  <div className="flex items-center gap-4">
                    <AlertCircle 
                      className="h-5 w-5 flex-shrink-0" 
                      style={{ 
                        color: issue.severity === 'critical' ? 'var(--bg-alert)' : 
                               issue.severity === 'high' ? '#EA580C' : 'var(--bg-muted)' 
                      }} 
                    />
                    <div>
                      <p 
                        className="font-medium text-sm"
                        style={{ color: "var(--bg-primary)" }}
                      >
                        {issue.title}
                      </p>
                      <p className="text-xs capitalize" style={{ color: "var(--bg-muted)" }}>
                        {issue.status.replace("_", " ")}
                      </p>
                    </div>
                  </div>
                  <SeverityBadge severity={issue.severity} />
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <div 
                  className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center"
                  style={{ background: "rgba(34, 197, 94, 0.1)" }}
                >
                  <CheckCircle2 className="h-8 w-8" style={{ color: "#22C55E" }} />
                </div>
                <p 
                  className="font-medium"
                  style={{ color: "var(--bg-primary)", fontFamily: "var(--font-serif)" }}
                >
                  All Clear
                </p>
                <p className="text-sm mt-1" style={{ color: "var(--bg-muted)" }}>
                  No active issues to report
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Trip Dialog */}
      {tripId && tripData && (
        <EditTripDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          trip={tripData}
          tripId={tripId}
        />
      )}
    </div>
  );
}
