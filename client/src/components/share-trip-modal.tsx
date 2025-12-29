import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Copy, Share2, Check } from "lucide-react";
import { TripShareCard } from "./trip-share-card";
import { useToast } from "@/hooks/use-toast";
import type { LocalTrip } from "@/lib/trip-storage";

interface ShareTripModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: LocalTrip;
  crewCount?: number;
  courses?: string[];
}

export function ShareTripModal({ open, onOpenChange, trip, crewCount, courses }: ShareTripModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopyImage = async () => {
    // Note: html2canvas would be needed for actual image export
    // For now, we'll just copy the share URL
    try {
      const shareUrl = `${window.location.origin}/join/${trip.id}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast({ title: "Link copied", description: "Screenshot the card to share as an image" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/join/${trip.id}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: trip.name,
          text: `Join me on ${trip.name}!`,
          url: shareUrl,
        });
      } catch {
        // User cancelled or error
      }
    } else {
      // Fallback to copy
      handleCopyImage();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-0">
          <DialogTitle>Share Trip</DialogTitle>
        </DialogHeader>
        
        <div className="p-4">
          {/* Card preview */}
          <div className="flex justify-center mb-4">
            <TripShareCard
              ref={cardRef}
              trip={trip}
              crewCount={crewCount}
              courses={courses}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleCopyImage}
              data-testid="button-copy-share"
            >
              {copied ? (
                <Check className="w-4 h-4 mr-2" />
              ) : (
                <Copy className="w-4 h-4 mr-2" />
              )}
              {copied ? "Copied" : "Copy Link"}
            </Button>
            <Button
              className="flex-1"
              onClick={handleShare}
              data-testid="button-share"
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>
          </div>

          <p
            className="text-center mt-3 text-xs"
            style={{ color: "var(--color-muted-foreground)" }}
          >
            Screenshot the card above to share as an image
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
