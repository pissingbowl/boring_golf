import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  HelpCircle, 
  Clock, 
  Package,
  MapPin,
  AlertCircle,
  Send,
  Check
} from "lucide-react";
import type { InsertIssue } from "@shared/schema";

interface HelpButtonProps {
  tripId: string;
  guestId: string;
  onSubmitIssue: (issue: InsertIssue) => void;
}

const helpOptions = [
  {
    id: "late",
    icon: Clock,
    title: "I'm running late",
    description: "Let the team know you'll be delayed"
  },
  {
    id: "clubs",
    icon: Package,
    title: "My clubs aren't here",
    description: "Report missing or delayed equipment"
  },
  {
    id: "location",
    icon: MapPin,
    title: "Where do I go?",
    description: "Get directions to current location"
  },
  {
    id: "other",
    icon: AlertCircle,
    title: "Something else",
    description: "Report another issue"
  }
];

export function HelpButton({ tripId, guestId, onSubmitIssue }: HelpButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = () => {
    if (!selectedOption) return;

    const option = helpOptions.find(o => o.id === selectedOption);
    onSubmitIssue({
      tripId,
      guestId,
      title: option?.title || "Help Request",
      description: details || null,
      severity: selectedOption === "clubs" ? "high" : "medium",
      status: "open",
      owner: null,
      playbook: null,
      resolution: null
    });

    setIsSubmitted(true);
    setTimeout(() => {
      setIsOpen(false);
      setIsSubmitted(false);
      setSelectedOption(null);
      setDetails("");
    }, 2000);
  };

  const handleOptionSelect = (optionId: string) => {
    setSelectedOption(optionId);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg"
          size="icon"
          data-testid="button-help-fab"
        >
          <HelpCircle className="h-6 w-6" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>How can we help?</DialogTitle>
        </DialogHeader>
        
        {isSubmitted ? (
          <div className="flex flex-col items-center justify-center py-8">
            <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="font-semibold text-lg mb-1">Request Received</h3>
            <p className="text-muted-foreground text-center">
              Someone will be in touch shortly
            </p>
          </div>
        ) : selectedOption ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-muted rounded-md">
              {(() => {
                const option = helpOptions.find(o => o.id === selectedOption);
                const Icon = option?.icon || AlertCircle;
                return (
                  <>
                    <Icon className="h-5 w-5 text-muted-foreground" />
                    <span className="font-medium">{option?.title}</span>
                  </>
                );
              })()}
            </div>
            
            <div>
              <Textarea
                placeholder="Add any details that might help..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="resize-none"
                rows={3}
                data-testid="input-help-details"
              />
            </div>

            <div className="flex gap-3">
              <Button 
                variant="ghost" 
                className="flex-1"
                onClick={() => setSelectedOption(null)}
                data-testid="button-help-back"
              >
                Back
              </Button>
              <Button 
                className="flex-1"
                onClick={handleSubmit}
                data-testid="button-help-submit"
              >
                <Send className="h-4 w-4 mr-2" />
                Send
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {helpOptions.map(option => {
              const Icon = option.icon;
              return (
                <Card
                  key={option.id}
                  className="cursor-pointer hover-elevate transition-colors"
                  onClick={() => handleOptionSelect(option.id)}
                  data-testid={`help-option-${option.id}`}
                >
                  <CardContent className="flex items-center gap-4 py-4">
                    <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center">
                      <Icon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium">{option.title}</p>
                      <p className="text-sm text-muted-foreground">{option.description}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface AnnouncementsProps {
  announcements: Array<{
    id: string;
    message: string;
    createdAt: Date | null;
    sentBy: string | null;
  }>;
}

export function Announcements({ announcements }: AnnouncementsProps) {
  if (announcements.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Announcements</h3>
      <div className="space-y-2">
        {announcements.map(announcement => (
          <Card key={announcement.id} data-testid={`announcement-${announcement.id}`}>
            <CardContent className="py-3">
              <p className="text-sm">{announcement.message}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {announcement.sentBy && `${announcement.sentBy} - `}
                {announcement.createdAt && new Date(announcement.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
