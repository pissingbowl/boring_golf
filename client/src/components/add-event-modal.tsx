import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Radio, Utensils, Coffee, Car, Clock } from "lucide-react";
import { addEvent, type ItineraryEvent } from "@/lib/trip-storage";
import { useToast } from "@/hooks/use-toast";

const COLORS = {
  fairway: "#1A2F23",
  brass: "#C9A227",
  dusk: "#6B7280",
  fog: "#E8E6E1",
};

type EventType = "round" | "meal" | "activity" | "travel" | "free";

interface AddEventModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
  onEventAdded?: (event: ItineraryEvent) => void;
}

const EVENT_TYPES: { type: EventType; label: string; icon: typeof Radio }[] = [
  { type: "round", label: "Golf Round", icon: Radio },
  { type: "meal", label: "Meal", icon: Utensils },
  { type: "activity", label: "Activity", icon: Coffee },
  { type: "travel", label: "Travel", icon: Car },
  { type: "free", label: "Free Time", icon: Clock },
];

const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner", "Drinks"];

export function AddEventModal({ open, onOpenChange, tripId, onEventAdded }: AddEventModalProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<1 | 2>(1);
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form fields
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  
  // Type-specific fields
  const [mealType, setMealType] = useState("");
  const [venue, setVenue] = useState("");
  const [carrier, setCarrier] = useState("");
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");

  const resetForm = () => {
    setStep(1);
    setEventType(null);
    setName("");
    setDate("");
    setStartTime("");
    setEndTime("");
    setLocation("");
    setDescription("");
    setMealType("");
    setVenue("");
    setCarrier("");
    setFromLocation("");
    setToLocation("");
  };

  const handleClose = () => {
    resetForm();
    onOpenChange(false);
  };

  const handleSelectType = (type: EventType) => {
    setEventType(type);
    setStep(2);
    
    // Pre-fill name based on type
    if (type === "meal" && mealType) {
      setName(mealType);
    } else if (type === "free") {
      setName("Free Time");
    }
  };

  const handleSubmit = async () => {
    if (!eventType || !date || !startTime) return;

    setIsSubmitting(true);

    try {
      const eventData: Omit<ItineraryEvent, "id" | "tripId"> = {
        type: eventType,
        name: name || (eventType === "meal" ? mealType : eventType),
        date,
        startTime,
        endTime: endTime || undefined,
        location: location || undefined,
        details: {},
      };

      // Add type-specific details
      if (eventType === "meal") {
        eventData.details = { venue };
      } else if (eventType === "travel") {
        eventData.details = { carrier, from: fromLocation, to: toLocation };
      } else if (eventType === "activity") {
        eventData.details = { description };
      }

      const newEvent = addEvent(tripId, eventData);
      
      toast({ title: "Event added", description: `${name || eventType} added to itinerary` });
      onEventAdded?.(newEvent);
      handleClose();
    } catch {
      toast({ title: "Failed to add event", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {step === 1 ? "Add Event" : `Add ${eventType ? EVENT_TYPES.find(t => t.type === eventType)?.label : "Event"}`}
          </DialogTitle>
        </DialogHeader>

        {step === 1 ? (
          // Step 1: Select event type
          <div className="grid grid-cols-2 gap-2">
            {EVENT_TYPES.map(({ type, label, icon: Icon }) => (
              <button
                key={type}
                onClick={() => handleSelectType(type)}
                className="flex items-center gap-3 p-4 rounded-lg text-left transition-all"
                style={{
                  backgroundColor: COLORS.fog,
                  border: `1px solid transparent`,
                }}
                data-testid={`button-type-${type}`}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: `${COLORS.brass}20` }}
                >
                  <Icon className="w-5 h-5" style={{ color: COLORS.brass }} />
                </div>
                <span
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontSize: "14px",
                    fontWeight: 500,
                    color: COLORS.fairway,
                  }}
                >
                  {label}
                </span>
              </button>
            ))}
          </div>
        ) : (
          // Step 2: Event details form
          <div className="space-y-4">
            {/* Name field (conditional based on type) */}
            {eventType === "meal" ? (
              <div>
                <Label>Meal Type</Label>
                <Select value={mealType} onValueChange={(v) => { setMealType(v); setName(v); }}>
                  <SelectTrigger data-testid="select-meal-type">
                    <SelectValue placeholder="Select meal" />
                  </SelectTrigger>
                  <SelectContent>
                    {MEAL_TYPES.map((meal) => (
                      <SelectItem key={meal} value={meal}>{meal}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : eventType !== "free" ? (
              <div>
                <Label>Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={eventType === "round" ? "Course name" : eventType === "travel" ? "Flight/Shuttle" : "Activity name"}
                  data-testid="input-event-name"
                />
              </div>
            ) : null}

            {/* Date & Time */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Date</Label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  data-testid="input-event-date"
                />
              </div>
              <div>
                <Label>Time</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  data-testid="input-event-time"
                />
              </div>
            </div>

            {/* Type-specific fields */}
            {eventType === "round" && (
              <div>
                <Label>Course Location</Label>
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Championship Course"
                  data-testid="input-course-location"
                />
              </div>
            )}

            {eventType === "meal" && (
              <div>
                <Label>Venue</Label>
                <Input
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="Restaurant name"
                  data-testid="input-venue"
                />
              </div>
            )}

            {eventType === "activity" && (
              <>
                <div>
                  <Label>Location</Label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Where"
                    data-testid="input-activity-location"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Details about the activity"
                    rows={2}
                    data-testid="input-activity-description"
                  />
                </div>
              </>
            )}

            {eventType === "travel" && (
              <>
                <div>
                  <Label>Carrier</Label>
                  <Input
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    placeholder="e.g., American Airlines, Private Shuttle"
                    data-testid="input-carrier"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>From</Label>
                    <Input
                      value={fromLocation}
                      onChange={(e) => setFromLocation(e.target.value)}
                      placeholder="Departure"
                      data-testid="input-from"
                    />
                  </div>
                  <div>
                    <Label>To</Label>
                    <Input
                      value={toLocation}
                      onChange={(e) => setToLocation(e.target.value)}
                      placeholder="Arrival"
                      data-testid="input-to"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setStep(1)}
                className="flex-1"
                data-testid="button-back"
              >
                Back
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting || !date || !startTime}
                className="flex-1"
                data-testid="button-add-event"
              >
                {isSubmitting ? "Adding..." : "Add Event"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
