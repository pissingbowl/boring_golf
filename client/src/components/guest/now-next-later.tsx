import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  MapPin, 
  Clock, 
  Navigation,
  ChevronDown,
  HelpCircle,
  ArrowLeft
} from "lucide-react";
import type { GravityWellState, GravityItem } from "@shared/domain";
import { format } from "date-fns";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useState } from "react";
import { Link } from "wouter";

interface GravityItemCardProps {
  item: GravityItem;
  variant: "now" | "next" | "later";
}

function GravityItemCard({ item, variant }: GravityItemCardProps) {
  const { block, displayTime, displayDate, timeUntil, urgency, actionRequired } = item;
  const isNow = variant === "now";
  const isNext = variant === "next";
  const isActive = urgency === "immediate";

  return (
    <Card 
      className={`transition-all ${
        isNow 
          ? "border-foreground/20" 
          : isNext
            ? "border-muted-foreground/10" 
            : "border-transparent bg-muted/20"
      }`}
      data-testid={`gravity-card-${block.id}`}
    >
      <CardContent className={`${isNow ? "p-6" : isNext ? "p-4" : "p-3"}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {isNow && (
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                {isActive && (
                  <Badge variant="secondary" className="text-xs" data-testid={`badge-status-${block.id}`}>
                    Now
                  </Badge>
                )}
                {actionRequired && (
                  <Badge variant="destructive" className="text-xs" data-testid={`badge-action-${block.id}`}>
                    Action
                  </Badge>
                )}
              </div>
            )}
            
            <div className={`flex items-baseline gap-2 flex-wrap ${isNow ? "mb-2" : "mb-1"}`}>
              <span 
                className={`font-semibold tabular-nums tracking-tight ${
                  isNow ? "text-4xl" : isNext ? "text-2xl" : "text-base"
                }`}
                data-testid={`text-time-${block.id}`}
              >
                {displayTime}
              </span>
              {displayDate && (
                <span className="text-muted-foreground text-sm" data-testid={`text-date-${block.id}`}>
                  {displayDate}
                </span>
              )}
            </div>

            <h3 
              className={`font-medium leading-snug ${
                isNow ? "text-lg" : isNext ? "text-base" : "text-sm text-muted-foreground"
              }`}
              data-testid={`text-title-${block.id}`}
            >
              {block.title}
            </h3>

            {block.location && (isNow || isNext) && (
              <p 
                className="flex items-center gap-1.5 text-muted-foreground text-sm mt-1"
                data-testid={`text-location-${block.id}`}
              >
                <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="truncate">{block.location}</span>
              </p>
            )}
          </div>

          {isNow && block.mapLink && (
            <Button variant="ghost" size="sm" asChild data-testid={`button-map-${block.id}`}>
              <a href={block.mapLink} target="_blank" rel="noopener noreferrer">
                <Navigation className="h-4 w-4" />
              </a>
            </Button>
          )}
        </div>

        {isNow && (
          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-muted text-sm text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span data-testid={`text-end-time-${block.id}`}>
              Until {format(new Date(block.endTime), "h:mm a")}
            </span>
          </div>
        )}

        {isNext && !isNow && (
          <p className="text-xs text-muted-foreground mt-2" data-testid={`text-timeuntil-${block.id}`}>
            {timeUntil}
          </p>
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
      <div className="flex flex-col items-center justify-center py-24 text-center" data-testid="empty-state">
        <p className="text-muted-foreground">Nothing scheduled</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {now && (
        <section data-testid="section-now">
          <GravityItemCard item={now} variant="now" />
        </section>
      )}

      {next && (
        <section data-testid="section-next">
          <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
            Next
          </h2>
          <GravityItemCard item={next} variant="next" />
        </section>
      )}

      {later.length > 0 && (
        <section data-testid="section-later">
          <Collapsible open={laterExpanded} onOpenChange={setLaterExpanded}>
            <CollapsibleTrigger asChild>
              <button 
                className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wider w-full py-2"
                data-testid="button-toggle-later"
              >
                <span>Later</span>
                <span className="text-muted-foreground/60">({later.length})</span>
                <ChevronDown className={`h-3 w-3 ml-auto transition-transform ${laterExpanded ? "rotate-180" : ""}`} />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-2 pt-2">
                {later.map(item => (
                  <GravityItemCard key={item.block.id} item={item} variant="later" />
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </section>
      )}
    </div>
  );
}

interface GuestCommandAppProps {
  gravityState: GravityWellState;
  onHelpClick?: () => void;
  switchTripHref?: string;
}

export function GuestCommandApp({ gravityState, onHelpClick, switchTripHref }: GuestCommandAppProps) {
  const hasAction = gravityState.now?.actionRequired || gravityState.next?.actionRequired;
  
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-4 pt-8 pb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2" data-testid="text-trip-day">
              Day {gravityState.tripDay} of {gravityState.totalDays}
            </p>
            <h1 
              className="text-2xl font-semibold leading-tight" 
              data-testid="text-state-sentence"
            >
              {gravityState.stateSentence}
            </h1>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {switchTripHref && (
              <Link href={switchTripHref}>
                <Button 
                  variant="ghost" 
                  size="icon"
                  data-testid="button-switch-trip"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
            )}
            <Button 
              variant="ghost" 
              size="icon"
              onClick={onHelpClick}
              data-testid="button-help"
            >
              <HelpCircle className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>
      
      <main className={`flex-1 px-4 pb-8 max-w-lg mx-auto w-full ${hasAction ? "" : ""}`}>
        <NowNextLater gravityState={gravityState} />
      </main>

      <footer className="px-4 py-4 border-t mt-auto">
        <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
          <span data-testid="trip-day-progress">
            {gravityState.tripDay} / {gravityState.totalDays}
          </span>
        </div>
      </footer>
    </div>
  );
}
