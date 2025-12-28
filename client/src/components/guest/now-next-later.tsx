import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  MapPin, 
  Clock, 
  Navigation,
  Circle,
  ChevronDown
} from "lucide-react";
import type { GravityWellState, GravityItem } from "@shared/domain";
import { format } from "date-fns";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useState } from "react";

interface GravityItemCardProps {
  item: GravityItem;
  variant: "now" | "next" | "later";
}

function GravityItemCard({ item, variant }: GravityItemCardProps) {
  const { block, displayTime, displayDate, timeUntil, urgency, actionRequired } = item;
  const isNow = variant === "now";
  const isActive = urgency === "immediate";
  const isSoon = urgency === "soon";

  return (
    <Card 
      className={`transition-all ${
        isNow 
          ? "border-foreground/20" 
          : variant === "next" 
            ? "border-muted-foreground/20" 
            : "border-transparent bg-muted/30"
      }`}
      data-testid={`gravity-card-${block.id}`}
    >
      <CardContent className={`${isNow ? "p-6" : variant === "next" ? "p-4" : "p-3"}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {isNow && (
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {isActive ? (
                  <Badge variant="secondary" data-testid={`badge-status-${block.id}`}>Happening Now</Badge>
                ) : isSoon ? (
                  <Badge variant="outline" data-testid={`badge-status-${block.id}`}>{timeUntil}</Badge>
                ) : null}
                {actionRequired && (
                  <Badge variant="destructive" data-testid={`badge-action-${block.id}`}>Action Required</Badge>
                )}
              </div>
            )}
            
            <div className={`flex items-baseline gap-3 flex-wrap ${isNow ? "mb-3" : "mb-1"}`}>
              <span 
                className={`font-semibold tabular-nums ${isNow ? "text-4xl" : variant === "next" ? "text-2xl" : "text-lg"}`}
                data-testid={`text-time-${block.id}`}
              >
                {displayTime.replace(/\s?(AM|PM)/i, '')}
              </span>
              <span className={`text-muted-foreground ${isNow ? "text-lg" : "text-sm"}`}>
                {displayTime.match(/AM|PM/i)?.[0] || ''}
              </span>
              {displayDate && (
                <span className="text-muted-foreground text-xs" data-testid={`text-date-${block.id}`}>
                  {displayDate}
                </span>
              )}
            </div>

            <h3 
              className={`font-medium ${isNow ? "text-xl mb-2" : variant === "next" ? "text-base" : "text-sm"}`}
              data-testid={`text-title-${block.id}`}
            >
              {block.title}
            </h3>

            {block.location && (
              <p 
                className={`flex items-center gap-1.5 text-muted-foreground ${isNow ? "text-base" : "text-sm"}`}
                data-testid={`text-location-${block.id}`}
              >
                <MapPin className={isNow ? "h-4 w-4" : "h-3 w-3"} />
                {block.location}
              </p>
            )}

            {isNow && block.description && (
              <p className="text-muted-foreground mt-2" data-testid={`text-description-${block.id}`}>
                {block.description}
              </p>
            )}
          </div>

          {isNow && block.mapLink && (
            <Button variant="secondary" size="sm" asChild data-testid={`button-map-${block.id}`}>
              <a href={block.mapLink} target="_blank" rel="noopener noreferrer">
                <Navigation className="h-4 w-4 mr-1" />
                Map
              </a>
            </Button>
          )}
        </div>

        {isNow && (
          <div className="flex items-center gap-2 mt-4 pt-4 border-t text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span data-testid={`text-end-time-${block.id}`}>
              Until {format(new Date(block.endTime), "h:mm a")}
            </span>
            {(block.bufferAfter || 0) > 0 && (
              <span className="ml-2">+ {block.bufferAfter}min buffer</span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface NowNextLaterProps {
  gravityState: GravityWellState;
}

export function NowNextLater({ gravityState }: NowNextLaterProps) {
  const { now, next, later } = gravityState;
  const [laterExpanded, setLaterExpanded] = useState(false);
  
  const hasItems = now || next || later.length > 0;

  if (!hasItems) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center" data-testid="empty-state">
        <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <Circle className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold mb-2">Nothing scheduled</h2>
        <p className="text-muted-foreground">Check back later for upcoming events</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {now && (
        <section data-testid="section-now">
          <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Now</h2>
          <GravityItemCard item={now} variant="now" />
        </section>
      )}

      {next && (
        <section data-testid="section-next">
          <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Next</h2>
          <GravityItemCard item={next} variant="next" />
        </section>
      )}

      {later.length > 0 && (
        <section data-testid="section-later">
          <Collapsible open={laterExpanded} onOpenChange={setLaterExpanded}>
            <CollapsibleTrigger asChild>
              <button 
                className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3 w-full"
                data-testid="button-toggle-later"
              >
                <span>Later ({later.length})</span>
                <ChevronDown className={`h-3 w-3 transition-transform ${laterExpanded ? "rotate-180" : ""}`} />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-2">
                {later.map(item => (
                  <GravityItemCard key={item.block.id} item={item} variant="later" />
                ))}
              </div>
            </CollapsibleContent>
            {!laterExpanded && later.length > 0 && (
              <div className="space-y-2">
                <GravityItemCard item={later[0]} variant="later" />
                {later.length > 1 && (
                  <p className="text-xs text-muted-foreground text-center py-2">
                    +{later.length - 1} more
                  </p>
                )}
              </div>
            )}
          </Collapsible>
        </section>
      )}
    </div>
  );
}

interface TripDayProgressProps {
  tripDay: number;
  totalDays: number;
}

export function TripDayProgress({ tripDay, totalDays }: TripDayProgressProps) {
  const progress = (tripDay / totalDays) * 100;
  
  return (
    <div className="space-y-1" data-testid="trip-day-progress">
      <div className="flex items-center justify-between gap-4 text-xs text-muted-foreground">
        <span data-testid="text-trip-day">Day {tripDay}</span>
        <span data-testid="text-total-days">of {totalDays}</span>
      </div>
      <Progress value={progress} className="h-1" data-testid="progress-trip-day" />
    </div>
  );
}

interface GuestCommandAppProps {
  gravityState: GravityWellState;
  guestName?: string;
  onHelpClick?: () => void;
}

export function GuestCommandApp({ gravityState, guestName, onHelpClick }: GuestCommandAppProps) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            {guestName && (
              <p className="text-sm text-muted-foreground" data-testid="text-guest-name">
                Welcome, {guestName}
              </p>
            )}
            <h1 
              className="text-lg font-semibold truncate" 
              data-testid="text-state-sentence"
            >
              {gravityState.stateSentence}
            </h1>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onHelpClick}
            data-testid="button-help"
          >
            Help
          </Button>
        </div>
        <div className="mt-3">
          <TripDayProgress 
            tripDay={gravityState.tripDay} 
            totalDays={gravityState.totalDays} 
          />
        </div>
      </header>
      
      <main className="p-4 max-w-lg mx-auto">
        <NowNextLater gravityState={gravityState} />
      </main>
    </div>
  );
}
