import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Lock, 
  Unlock,
  Circle,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronRight
} from "lucide-react";
import { format, isSameDay, addDays, startOfDay } from "date-fns";
import { useState } from "react";
import type { ItineraryBlock, Trip, BlockFirmness } from "@shared/domain";

const TRIP_ID = "trip-001";

const blockTypeColors: Record<string, string> = {
  tee_time: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  meal: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  transport: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  lodging: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  activity: "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400",
  free_time: "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400"
};

const firmnessConfig: Record<BlockFirmness, { label: string; icon: typeof Lock; color: string }> = {
  locked: { label: "LOCKED", icon: Lock, color: "text-green-600 bg-green-100 dark:bg-green-900/30" },
  soft: { label: "SOFT", icon: Circle, color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30" },
  open: { label: "OPEN", icon: Unlock, color: "text-muted-foreground bg-muted" }
};

function FirmnessBadge({ firmness }: { firmness: BlockFirmness }) {
  const config = firmnessConfig[firmness];
  const Icon = config.icon;
  
  return (
    <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${config.color}`} data-testid={`badge-firmness-${firmness}`}>
      <Icon className="h-3 w-3" />
      {config.label}
    </div>
  );
}

function BlockCard({ block }: { block: ItineraryBlock }) {
  const isComplete = block.status === "complete";
  const isCancelled = block.status === "cancelled";
  const StatusIcon = isComplete ? CheckCircle2 : block.status === "changed" ? AlertCircle : Circle;

  return (
    <div 
      className={`flex items-start gap-3 p-3 rounded-md border bg-card ${isCancelled ? "opacity-50" : ""}`}
      data-testid={`block-${block.id}`}
    >
      <div className="flex-shrink-0 w-16 text-center pt-0.5">
        <p className="text-lg font-semibold tabular-nums">{format(new Date(block.startTime), "h:mm")}</p>
        <p className="text-xs text-muted-foreground">{format(new Date(block.startTime), "a")}</p>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <StatusIcon className={`h-3.5 w-3.5 flex-shrink-0 ${isComplete ? "text-green-600" : "text-muted-foreground"}`} />
          <h4 className={`font-medium truncate ${isComplete ? "line-through text-muted-foreground" : ""}`}>
            {block.title}
          </h4>
          <Badge className={`text-xs ${blockTypeColors[block.type]}`}>
            {block.type.replace("_", " ")}
          </Badge>
          <FirmnessBadge firmness={block.firmness} />
        </div>
        
        {block.location && (
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {block.location}
          </p>
        )}
        
        {block.description && (
          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{block.description}</p>
        )}

        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {format(new Date(block.startTime), "h:mm a")} - {format(new Date(block.endTime), "h:mm a")}
          </span>
          {block.confirmation && (
            <span className="text-green-600">Confirmed: {block.confirmation}</span>
          )}
        </div>
      </div>
    </div>
  );
}

function ItinerarySkeleton() {
  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  );
}

export default function Itinerary() {
  // Start with all days expanded by default
  const [expandedDays, setExpandedDays] = useState<Set<string> | null>(null);

  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", TRIP_ID]
  });

  const { data: blocks = [], isLoading: blocksLoading } = useQuery<ItineraryBlock[]>({
    queryKey: ["/api/trips", TRIP_ID, "blocks"]
  });

  if (tripLoading || blocksLoading) {
    return <ItinerarySkeleton />;
  }

  if (!trip) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Calendar className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium mb-1">No trip data</h3>
            <p className="text-sm text-muted-foreground">Could not load itinerary</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const days: Date[] = [];
  let currentDay = startOfDay(new Date(trip.startDate));
  const end = startOfDay(new Date(trip.endDate));
  while (currentDay <= end) {
    days.push(currentDay);
    currentDay = addDays(currentDay, 1);
  }

  const blocksByDay = days.map(day => ({
    date: day,
    blocks: blocks
      .filter(b => isSameDay(new Date(b.startTime), day))
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
  }));

  const toggleDay = (dateStr: string) => {
    setExpandedDays(prev => {
      // Initialize with all days expanded if null
      const current = prev ?? new Set(blocksByDay.map(d => format(d.date, "yyyy-MM-dd")));
      const newExpanded = new Set(current);
      if (newExpanded.has(dateStr)) {
        newExpanded.delete(dateStr);
      } else {
        newExpanded.add(dateStr);
      }
      return newExpanded;
    });
  };

  const expandAll = () => {
    setExpandedDays(new Set(blocksByDay.map(d => format(d.date, "yyyy-MM-dd"))));
  };

  const collapseAll = () => {
    setExpandedDays(new Set());
  };

  // Check if a day is expanded (null means all are expanded by default)
  const isDayExpanded = (dateStr: string) => {
    if (expandedDays === null) return true;
    return expandedDays.has(dateStr);
  };

  const lockedCount = blocks.filter(b => b.firmness === "locked").length;
  const softCount = blocks.filter(b => b.firmness === "soft").length;
  const openCount = blocks.filter(b => b.firmness === "open").length;

  return (
    <div className="p-6" data-testid="itinerary-container">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Itinerary</h1>
          <p className="text-muted-foreground">{trip.name} - {format(new Date(trip.startDate), "MMM d")} to {format(new Date(trip.endDate), "MMM d, yyyy")}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={expandAll}
            data-testid="button-expand-all"
          >
            <ChevronDown className="h-3 w-3 mr-1" />
            Expand all
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={collapseAll}
            data-testid="button-collapse-all"
          >
            <ChevronRight className="h-3 w-3 mr-1" />
            Collapse all
          </Button>
          <Badge variant="secondary" className="text-xs" data-testid="stat-locked">
            <Lock className="h-3 w-3 mr-1" />
            {lockedCount} locked
          </Badge>
          <Badge variant="secondary" className="text-xs" data-testid="stat-soft">
            <Circle className="h-3 w-3 mr-1" />
            {softCount} soft
          </Badge>
          <Badge variant="secondary" className="text-xs" data-testid="stat-open">
            <Unlock className="h-3 w-3 mr-1" />
            {openCount} open
          </Badge>
        </div>
      </div>

      <div className="space-y-3">
        {blocksByDay.map(({ date, blocks: dayBlocks }) => {
          const dateStr = format(date, "yyyy-MM-dd");
          const isExpanded = isDayExpanded(dateStr);

          return (
            <Card key={dateStr} data-testid={`day-${dateStr}`}>
              <CardHeader 
                className="py-3 cursor-pointer hover-elevate"
                onClick={() => toggleDay(dateStr)}
                data-testid={`button-toggle-${dateStr}`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                    <div>
                      <CardTitle className="text-base font-medium">
                        {format(date, "EEEE, MMMM d")}
                      </CardTitle>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {dayBlocks.some(b => b.firmness === "locked") && (
                      <Lock className="h-3.5 w-3.5 text-green-600" />
                    )}
                    <Badge variant="secondary">
                      {dayBlocks.length} block{dayBlocks.length !== 1 ? "s" : ""}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              {isExpanded && (
                <CardContent className="pt-0 space-y-2">
                  {dayBlocks.map(block => (
                    <BlockCard key={block.id} block={block} />
                  ))}
                  {dayBlocks.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No events scheduled
                    </p>
                  )}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {blocks.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Calendar className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium mb-1">No itinerary blocks</h3>
            <p className="text-sm text-muted-foreground">This trip has no scheduled events yet</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
