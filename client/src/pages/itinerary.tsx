import { useQuery } from "@tanstack/react-query";
import { useTripContext } from "@/contexts/trip-context";
import { useState, useMemo } from "react";
import { format, parseISO, addDays, isToday, isTomorrow, startOfDay, differenceInMinutes } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Flag,
  Utensils,
  Car,
  Plane,
  MapPin,
  Clock,
  Hotel,
  Coffee,
  Plus,
  Pencil,
  CheckCircle,
  Circle,
} from "lucide-react";
import type { 
  Trip, 
  ItineraryBuilderBlock, 
  ItineraryBlockType, 
  ItineraryBlockCategory, 
  ItineraryBlockStatus 
} from "@shared/domain";
import { BLOCK_DEFAULTS } from "@shared/domain";

function getCategoryIcon(category: ItineraryBlockCategory, blockType?: ItineraryBlockType) {
  if (blockType === 'tee_time' || blockType === 'range') return <Flag className="h-5 w-5" />;
  if (blockType === 'travel' || blockType === 'flight_arrival' || blockType === 'flight_departure') return <Plane className="h-5 w-5" />;
  if (blockType === 'shuttle' || blockType === 'rental_pickup' || blockType === 'rental_return') return <Car className="h-5 w-5" />;
  
  switch (category) {
    case 'golf': return <Flag className="h-5 w-5" />;
    case 'meal': return <Utensils className="h-5 w-5" />;
    case 'transport': return <Car className="h-5 w-5" />;
    case 'lodging': return <Hotel className="h-5 w-5" />;
    case 'activity': return <Coffee className="h-5 w-5" />;
    case 'logistics': return <Clock className="h-5 w-5" />;
    default: return <Circle className="h-5 w-5" />;
  }
}

function formatTime12Hour(time24: string): string {
  if (!time24) return '--:-- AM';
  const [hours, minutes] = time24.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
}

function getStatusBadge(status: ItineraryBlockStatus) {
  switch (status) {
    case 'locked':
      return (
        <Badge className="bg-[#C9A227]/20 text-[#C9A227] border-0 text-xs px-2 py-0.5">
          <CheckCircle className="h-3 w-3 mr-1" />
          Confirmed
        </Badge>
      );
    case 'soft':
      return (
        <Badge className="bg-[#2A4A3E] text-[#8A9A8F] border-0 text-xs px-2 py-0.5">
          Tentative
        </Badge>
      );
    default:
      return null;
  }
}

interface DayData {
  date: Date;
  dateString: string;
  label: string;
  dayName: string;
  dayNumber: number;
  events: ItineraryBuilderBlock[];
}

function EditEventModal({
  block,
  open,
  onClose,
  onSave,
}: {
  block: ItineraryBuilderBlock | null;
  open: boolean;
  onClose: () => void;
  onSave: (blockId: string, updates: Partial<ItineraryBuilderBlock>) => void;
}) {
  const [title, setTitle] = useState(block?.title || '');
  const [location, setLocation] = useState(block?.location || '');
  const [startTime, setStartTime] = useState(block?.startTime || '');
  const [duration, setDuration] = useState(block?.duration?.toString() || '');
  const [notes, setNotes] = useState(block?.notes || '');
  const [confirmationNumber, setConfirmationNumber] = useState(block?.confirmationNumber || '');
  const [status, setStatus] = useState<ItineraryBlockStatus>(block?.status || 'open');

  const handleSave = () => {
    if (!block) return;
    onSave(block.id, {
      title,
      location: location || undefined,
      startTime: startTime || undefined,
      duration: duration ? parseInt(duration) : undefined,
      notes: notes || undefined,
      confirmationNumber: confirmationNumber || undefined,
      status,
    });
    onClose();
  };

  if (!block) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-[#1A3A2E] border-[#2A4A3E] text-white">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl text-white">Edit Event</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label className="text-[#8A9A8F]">Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-[#0A1612] border-[#2A4A3E] text-white"
              data-testid="input-edit-title"
            />
          </div>

          <div>
            <Label className="text-[#8A9A8F]">Location</Label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="bg-[#0A1612] border-[#2A4A3E] text-white"
              data-testid="input-edit-location"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-[#8A9A8F]">Time</Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="bg-[#0A1612] border-[#2A4A3E] text-white"
                data-testid="input-edit-time"
              />
            </div>
            <div>
              <Label className="text-[#8A9A8F]">Duration</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger className="bg-[#0A1612] border-[#2A4A3E] text-white" data-testid="select-edit-duration">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent className="bg-[#1A3A2E] border-[#2A4A3E]">
                  <SelectItem value="30" className="text-white hover:bg-[#2A4A3E]">30 min</SelectItem>
                  <SelectItem value="60" className="text-white hover:bg-[#2A4A3E]">1 hour</SelectItem>
                  <SelectItem value="120" className="text-white hover:bg-[#2A4A3E]">2 hours</SelectItem>
                  <SelectItem value="240" className="text-white hover:bg-[#2A4A3E]">4 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="text-[#8A9A8F]">Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="bg-[#0A1612] border-[#2A4A3E] text-white"
              rows={2}
              data-testid="input-edit-notes"
            />
          </div>

          <div>
            <Label className="text-[#8A9A8F]">Confirmation #</Label>
            <Input
              value={confirmationNumber}
              onChange={(e) => setConfirmationNumber(e.target.value)}
              className="bg-[#0A1612] border-[#2A4A3E] text-white"
              data-testid="input-edit-confirmation"
            />
          </div>

          <div>
            <Label className="text-[#8A9A8F]">Status</Label>
            <div className="flex gap-2 mt-2">
              {(['open', 'soft', 'locked'] as ItineraryBlockStatus[]).map((s) => (
                <Button
                  key={s}
                  type="button"
                  variant={status === s ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatus(s)}
                  className={`flex-1 ${status === s ? 'bg-[#C9A227] text-[#0A1612]' : 'border-[#2A4A3E] text-white hover:bg-[#2A4A3E]'}`}
                  data-testid={`button-status-${s}`}
                >
                  {s === 'locked' ? 'Confirmed' : s === 'soft' ? 'Tentative' : 'Open'}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="border-[#2A4A3E] text-white hover:bg-[#2A4A3E]" data-testid="button-cancel-edit">
            Cancel
          </Button>
          <Button onClick={handleSave} className="bg-[#C9A227] text-[#0A1612] hover:bg-[#B8911F]" data-testid="button-save-edit">
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TimelineEvent({ 
  block, 
  isNow,
  onEdit,
}: { 
  block: ItineraryBuilderBlock;
  isNow?: boolean;
  onEdit: (block: ItineraryBuilderBlock) => void;
}) {
  const timeDisplay = formatTime12Hour(block.startTime || '');
  
  return (
    <div 
      className="flex items-start gap-4 group"
      data-testid={`event-card-${block.id}`}
    >
      {/* Time Column */}
      <div className="w-20 flex-shrink-0 text-right">
        <span className={`text-sm font-medium ${isNow ? 'text-[#C9A227]' : 'text-[#8A9A8F]'}`}>
          {timeDisplay}
        </span>
      </div>

      {/* Timeline Dot */}
      <div className="relative flex flex-col items-center">
        <div className={`w-3 h-3 rounded-full ${isNow ? 'bg-[#C9A227]' : 'bg-[#2A4A3E]'} border-2 ${isNow ? 'border-[#C9A227]' : 'border-[#3A5A4E]'}`} />
        <div className="w-0.5 flex-1 bg-[#2A4A3E] min-h-[60px]" />
      </div>

      {/* Event Card */}
      <div 
        className="flex-1 bg-[#1A3A2E] rounded-xl p-4 mb-3 cursor-pointer hover:bg-[#1E4036] transition-colors"
        onClick={() => onEdit(block)}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-[#2A4A3E] flex items-center justify-center text-[#C9A227] flex-shrink-0">
            {getCategoryIcon(block.category, block.blockType)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-white font-medium">{block.title}</span>
              {isNow && (
                <Badge className="bg-[#C9A227]/20 text-[#C9A227] border-0 text-xs px-2 py-0.5">
                  Now
                </Badge>
              )}
              {getStatusBadge(block.status)}
            </div>
            {block.location && (
              <div className="flex items-center gap-1 mt-1 text-[#8A9A8F] text-sm">
                <MapPin className="h-3.5 w-3.5" />
                <span>{block.location}</span>
              </div>
            )}
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="opacity-0 group-hover:opacity-100 text-[#8A9A8F] hover:text-white hover:bg-[#2A4A3E] h-8 w-8"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(block);
            }}
            data-testid={`button-edit-${block.id}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function ItinerarySkeleton() {
  return (
    <div className="min-h-screen bg-[#0A1612] p-6">
      <div className="max-w-2xl mx-auto">
        <Skeleton className="h-16 w-full mb-4 bg-[#1A3A2E]" />
        <Skeleton className="h-14 w-full mb-6 bg-[#1A3A2E]" />
        <div className="space-y-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-24 w-full bg-[#1A3A2E]" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Itinerary() {
  const { tripId } = useTripContext();
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [editingBlock, setEditingBlock] = useState<ItineraryBuilderBlock | null>(null);

  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", tripId],
    enabled: !!tripId,
  });

  const { data: blocks = [], isLoading: blocksLoading } = useQuery<ItineraryBuilderBlock[]>({
    queryKey: ["/api/trips", tripId, "blocks"],
    enabled: !!tripId,
  });

  const days = useMemo<DayData[]>(() => {
    if (!trip) return [];
    
    const startDate = new Date(trip.startDate);
    const endDate = new Date(trip.endDate);
    const dayCount = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    const result: DayData[] = [];
    for (let i = 0; i < dayCount; i++) {
      const date = addDays(startDate, i);
      const dateString = format(date, 'yyyy-MM-dd');
      const dayEvents = blocks.filter(b => b.dayDate === dateString).sort((a, b) => {
        if (!a.startTime) return 1;
        if (!b.startTime) return -1;
        return a.startTime.localeCompare(b.startTime);
      });
      
      let label = '';
      if (i === 0) label = 'Arrival';
      else if (i === dayCount - 1) label = 'Departure';
      else label = `Day ${i + 1}`;
      
      result.push({
        date,
        dateString,
        label,
        dayName: format(date, 'EEE').toUpperCase(),
        dayNumber: parseInt(format(date, 'd')),
        events: dayEvents,
      });
    }
    return result;
  }, [trip, blocks]);

  const handleSaveBlock = (blockId: string, updates: Partial<ItineraryBuilderBlock>) => {
    console.log('Saving block:', blockId, updates);
  };

  if (tripLoading || blocksLoading) {
    return <ItinerarySkeleton />;
  }

  const selectedDay = days[selectedDayIndex];
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  return (
    <div className="min-h-screen bg-[#0A1612]" data-testid="itinerary-page">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#1A3A2E] to-[#0D1F18] p-6">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-white font-serif text-2xl font-medium mb-1">{trip?.name || 'Trip Itinerary'}</h1>
          {trip && (
            <p className="text-[#8A9A8F] text-sm">
              {format(new Date(trip.startDate), 'MMM d')} - {format(new Date(trip.endDate), 'MMM d, yyyy')}
            </p>
          )}
        </div>
      </div>

      {/* Day Selector */}
      <div className="max-w-2xl mx-auto px-4">
        <div className="flex gap-2 overflow-x-auto py-4 -mx-4 px-4 scrollbar-hide">
          {days.map((day, index) => (
            <button
              key={day.dateString}
              onClick={() => setSelectedDayIndex(index)}
              className={`flex-shrink-0 px-4 py-3 rounded-xl text-center min-w-[80px] transition-all ${
                selectedDayIndex === index
                  ? 'bg-[#1A3A2E] border border-[#C9A227]'
                  : 'bg-[#1A3A2E]/50 border border-transparent hover:border-[#2A4A3E]'
              }`}
              data-testid={`day-selector-${index}`}
            >
              <div className={`text-xs font-medium ${selectedDayIndex === index ? 'text-[#C9A227]' : 'text-[#8A9A8F]'}`}>
                {day.dayName}
              </div>
              <div className={`text-xl font-medium ${selectedDayIndex === index ? 'text-white' : 'text-[#8A9A8F]'}`}>
                {day.dayNumber}
              </div>
              <div className={`text-xs ${selectedDayIndex === index ? 'text-[#C9A227]' : 'text-[#6A7A6F]'}`}>
                {day.label}
              </div>
            </button>
          ))}
        </div>

        {/* Timeline */}
        <div className="pb-24">
          {selectedDay && selectedDay.events.length > 0 ? (
            <div className="mt-4">
              {selectedDay.events.map((block, index) => {
                const blockTime = block.startTime?.split(':').map(Number) || [0, 0];
                const isNow = isToday(selectedDay.date) && 
                  currentHour === blockTime[0] && 
                  Math.abs(currentMinute - blockTime[1]) < 30;
                
                return (
                  <TimelineEvent 
                    key={block.id} 
                    block={block} 
                    isNow={isNow}
                    onEdit={setEditingBlock}
                  />
                );
              })}
              
              {/* Current Time Indicator */}
              {isToday(selectedDay.date) && (
                <div className="flex items-center gap-4 mt-4">
                  <div className="w-20 flex-shrink-0 text-right">
                    <span className="text-sm font-medium text-[#C9A227]">
                      {format(now, 'h:mm a')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-[#C9A227] animate-pulse" />
                    <span className="text-[#C9A227] text-sm">On schedule</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-[#1A3A2E] rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="h-8 w-8 text-[#8A9A8F]" />
              </div>
              <p className="text-white font-medium mb-1">No events scheduled</p>
              <p className="text-[#8A9A8F] text-sm">Add events to this day</p>
            </div>
          )}
        </div>
      </div>

      {/* FAB */}
      <button
        onClick={() => {
          // Could open an add event modal
        }}
        className="fixed bottom-6 right-6 w-14 h-14 bg-[#C9A227] rounded-2xl flex items-center justify-center text-[#0A1612] shadow-lg shadow-[#C9A227]/30 hover:bg-[#B8911F] transition-colors z-50"
        data-testid="button-add-event"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Edit Modal */}
      <EditEventModal
        block={editingBlock}
        open={!!editingBlock}
        onClose={() => setEditingBlock(null)}
        onSave={handleSaveBlock}
      />
    </div>
  );
}
