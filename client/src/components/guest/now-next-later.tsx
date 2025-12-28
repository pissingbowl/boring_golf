import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  MapPin, 
  Clock, 
  ChevronRight,
  Navigation,
  Circle
} from "lucide-react";
import type { ItineraryBlock } from "@shared/schema";
import { format, isToday, isTomorrow, differenceInMinutes } from "date-fns";

interface NowNextLaterProps {
  blocks: ItineraryBlock[];
  guestId?: string;
}

function getBlocksForGuest(blocks: ItineraryBlock[], guestId?: string): ItineraryBlock[] {
  const now = new Date();
  return blocks
    .filter(b => {
      if (b.status === "cancelled") return false;
      if (guestId && b.participants && !b.participants.includes(guestId)) return false;
      return new Date(b.endTime) >= now;
    })
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

function formatTimeUntil(date: Date): string {
  const now = new Date();
  const minutes = differenceInMinutes(date, now);
  
  if (minutes < 0) return "Now";
  if (minutes < 60) return `in ${minutes}m`;
  if (minutes < 120) return `in ${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  return `in ${Math.floor(minutes / 60)}h`;
}

function formatDayLabel(date: Date): string {
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  return format(date, "EEEE");
}

interface BlockCardProps {
  block: ItineraryBlock;
  variant: "now" | "next" | "later";
}

function BlockCard({ block, variant }: BlockCardProps) {
  const isNow = variant === "now";
  const isActive = block.status === "in_progress" || block.status === "boarding";
  const startTime = new Date(block.startTime);
  const timeUntil = formatTimeUntil(startTime);
  const isStartingSoon = differenceInMinutes(startTime, new Date()) <= 30 && differenceInMinutes(startTime, new Date()) >= 0;

  return (
    <Card 
      className={`transition-all ${
        isNow 
          ? "border-primary/30 bg-primary/5 dark:bg-primary/10" 
          : variant === "next" 
            ? "border-muted-foreground/20" 
            : "border-transparent bg-muted/30"
      }`}
      data-testid={`block-card-${block.id}`}
    >
      <CardContent className={`${isNow ? "p-6" : variant === "next" ? "p-4" : "p-3"}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {isNow && (
              <div className="flex items-center gap-2 mb-2">
                {isActive ? (
                  <Badge className="bg-green-600 text-white">Happening Now</Badge>
                ) : isStartingSoon ? (
                  <Badge variant="secondary">{timeUntil}</Badge>
                ) : null}
              </div>
            )}
            
            <div className={`flex items-baseline gap-3 ${isNow ? "mb-3" : "mb-1"}`}>
              <span className={`font-semibold tabular-nums ${isNow ? "text-4xl" : variant === "next" ? "text-2xl" : "text-lg"}`}>
                {format(startTime, "h:mm")}
              </span>
              <span className={`text-muted-foreground ${isNow ? "text-lg" : "text-sm"}`}>
                {format(startTime, "a")}
              </span>
              {!isNow && (
                <span className="text-muted-foreground text-xs">
                  {formatDayLabel(startTime)}
                </span>
              )}
            </div>

            <h3 className={`font-medium ${isNow ? "text-xl mb-2" : variant === "next" ? "text-base" : "text-sm"}`}>
              {block.title}
            </h3>

            {block.location && (
              <p className={`flex items-center gap-1.5 text-muted-foreground ${isNow ? "text-base" : "text-sm"}`}>
                <MapPin className={isNow ? "h-4 w-4" : "h-3 w-3"} />
                {block.location}
              </p>
            )}

            {isNow && block.description && (
              <p className="text-muted-foreground mt-2">{block.description}</p>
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
            <span>Until {format(new Date(block.endTime), "h:mm a")}</span>
            {(block.bufferAfter || 0) > 0 && (
              <span className="ml-2">+ {block.bufferAfter}min buffer</span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function NowNextLater({ blocks, guestId }: NowNextLaterProps) {
  const upcomingBlocks = getBlocksForGuest(blocks, guestId);
  
  const nowBlock = upcomingBlocks[0];
  const nextBlock = upcomingBlocks[1];
  const laterBlocks = upcomingBlocks.slice(2, 5);

  if (upcomingBlocks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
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
      {nowBlock && (
        <section>
          <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Now</h2>
          <BlockCard block={nowBlock} variant="now" />
        </section>
      )}

      {nextBlock && (
        <section>
          <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Next</h2>
          <BlockCard block={nextBlock} variant="next" />
        </section>
      )}

      {laterBlocks.length > 0 && (
        <section>
          <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Later</h2>
          <div className="space-y-2">
            {laterBlocks.map(block => (
              <BlockCard key={block.id} block={block} variant="later" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function GuestCommandApp({ blocks, guestId, guestName }: NowNextLaterProps & { guestName?: string }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            {guestName && (
              <p className="text-sm text-muted-foreground">Welcome, {guestName}</p>
            )}
            <h1 className="text-lg font-semibold">Your Schedule</h1>
          </div>
          <Button variant="ghost" size="sm" data-testid="button-help">
            Help
          </Button>
        </div>
      </header>
      
      <main className="p-4 max-w-lg mx-auto">
        <NowNextLater blocks={blocks} guestId={guestId} />
      </main>
    </div>
  );
}
