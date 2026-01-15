import { useQuery, useMutation } from "@tanstack/react-query";
import { useTripContext } from "@/contexts/trip-context";
import { useState, useCallback } from "react";
import { format, parseISO, addDays, startOfDay } from "date-fns";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import {
  ChevronDown,
  ChevronRight,
  Flag,
  Utensils,
  Car,
  Plane,
  MapPin,
  Clock,
  Coffee,
  Wine,
  Hotel,
  Activity,
  Calendar,
  Plus,
  Pencil,
  Trash2,
  GripVertical,
  Undo2,
  CheckCircle,
  Circle,
  PlayCircle,
} from "lucide-react";
import type { 
  Trip, 
  ItineraryBuilderBlock, 
  ItineraryBlockType, 
  ItineraryBlockCategory, 
  ItineraryBlockStatus 
} from "@shared/domain";
import { BLOCK_DEFAULTS, CATEGORY_COLORS, STATUS_CONFIG } from "@shared/domain";

const SIMPLIFIED_POOL: ItineraryBlockType[] = [
  'travel',
  'breakfast',
  'lunch',
  'dinner',
  'tee_time',
  'range',
  'custom',
];

type UndoAction = 
  | { type: 'delete'; block: ItineraryBuilderBlock }
  | { type: 'create'; blockId: string }
  | { type: 'update'; blockId: string; previousState: Partial<ItineraryBuilderBlock> }
  | { type: 'move'; blockId: string; previousDayDate: string; previousSortOrder: number };

function getCategoryIcon(category: ItineraryBlockCategory, blockType?: ItineraryBlockType) {
  if (blockType === 'tee_time' || blockType === 'range') return <Flag className="h-5 w-5" />;
  if (blockType === 'travel' || blockType === 'flight_arrival' || blockType === 'flight_departure') return <Plane className="h-5 w-5" />;
  if (blockType === 'shuttle' || blockType === 'rental_pickup' || blockType === 'rental_return') return <Car className="h-5 w-5" />;
  
  switch (category) {
    case 'golf': return <Flag className="h-5 w-5" />;
    case 'meal': return <Utensils className="h-5 w-5" />;
    case 'transport': return <Car className="h-5 w-5" />;
    case 'lodging': return <Hotel className="h-5 w-5" />;
    case 'activity': return <Activity className="h-5 w-5" />;
    case 'logistics': return <Clock className="h-5 w-5" />;
    default: return <Circle className="h-5 w-5" />;
  }
}

function getCategoryLabel(category: ItineraryBlockCategory): string {
  switch (category) {
    case 'golf': return 'Round';
    case 'meal': return 'Meal';
    case 'transport': return 'Travel';
    case 'lodging': return 'Lodging';
    case 'activity': return 'Activity';
    case 'logistics': return 'Free Time';
    default: return category;
  }
}

function getCategoryBgTint(category: ItineraryBlockCategory): string {
  switch (category) {
    case 'golf': return 'bg-emerald-50/50 dark:bg-emerald-950/20';
    case 'meal': return 'bg-amber-50/50 dark:bg-amber-950/20';
    case 'transport': return 'bg-blue-50/50 dark:bg-blue-950/20';
    case 'lodging': return 'bg-violet-50/50 dark:bg-violet-950/20';
    case 'activity': return 'bg-rose-50/50 dark:bg-rose-950/20';
    case 'logistics': return 'bg-slate-50/50 dark:bg-slate-950/20';
    default: return 'bg-white dark:bg-card';
  }
}

function getCategoryAccentColor(category: ItineraryBlockCategory): string {
  switch (category) {
    case 'golf': return 'text-emerald-700 dark:text-emerald-400';
    case 'meal': return 'text-amber-700 dark:text-amber-400';
    case 'transport': return 'text-blue-700 dark:text-blue-400';
    case 'lodging': return 'text-violet-700 dark:text-violet-400';
    case 'activity': return 'text-rose-700 dark:text-rose-400';
    case 'logistics': return 'text-slate-600 dark:text-slate-400';
    default: return 'text-muted-foreground';
  }
}

function getStatusConfig(status: ItineraryBlockStatus) {
  switch (status) {
    case 'locked':
      return { icon: <CheckCircle className="h-3.5 w-3.5" />, label: 'Confirmed', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' };
    case 'soft':
      return { icon: <PlayCircle className="h-3.5 w-3.5" />, label: 'Tentative', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' };
    case 'open':
      return { icon: <Circle className="h-3.5 w-3.5" />, label: 'Open', className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400' };
    default:
      return { icon: <Circle className="h-3.5 w-3.5" />, label: 'Open', className: 'bg-slate-100 text-slate-600' };
  }
}

function formatTime12Hour(time24: string): string {
  if (!time24) return '--:-- AM';
  const [hours, minutes] = time24.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
}

function DraggablePoolBlock({ 
  blockType, 
  onDragStart 
}: { 
  blockType: ItineraryBlockType; 
  onDragStart: (e: React.DragEvent, blockType: ItineraryBlockType) => void;
}) {
  const defaults = BLOCK_DEFAULTS[blockType];
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div
      draggable
      onDragStart={(e) => {
        setIsDragging(true);
        onDragStart(e, blockType);
      }}
      onDragEnd={() => setIsDragging(false)}
      className={`flex flex-col items-center justify-center gap-2 p-4 rounded-md cursor-grab active:cursor-grabbing border border-border/50 bg-white dark:bg-card transition-all hover-elevate shadow-sm ${isDragging ? 'opacity-50 scale-95' : ''}`}
      data-testid={`pool-block-${blockType}`}
    >
      <div className={getCategoryAccentColor(defaults.category)}>
        {getCategoryIcon(defaults.category, blockType)}
      </div>
      <span className="text-xs font-medium text-center text-foreground">{defaults.label}</span>
    </div>
  );
}

function TimelineEventCard({
  block,
  onEdit,
  onDelete,
  onDragStart,
}: {
  block: ItineraryBuilderBlock;
  onEdit: (block: ItineraryBuilderBlock) => void;
  onDelete: (blockId: string) => void;
  onDragStart: (e: React.DragEvent, block: ItineraryBuilderBlock) => void;
}) {
  const defaults = BLOCK_DEFAULTS[block.blockType];
  const statusConfig = getStatusConfig(block.status);
  const timeDisplay = formatTime12Hour(block.startTime || '');
  const categoryBg = getCategoryBgTint(block.category);
  const categoryAccent = getCategoryAccentColor(block.category);
  
  const [swipeX, setSwipeX] = useState(0);
  const [startX, setStartX] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const swipeThreshold = 100;

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartX(e.touches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startX === null) return;
    const currentX = e.touches[0].clientX;
    const diff = currentX - startX;
    setSwipeX(diff);
  };

  const handleTouchEnd = () => {
    if (Math.abs(swipeX) > swipeThreshold) {
      setIsDeleting(true);
      setTimeout(() => onDelete(block.id), 200);
    } else {
      setSwipeX(0);
    }
    setStartX(null);
  };

  const swipeOpacity = Math.max(0, 1 - Math.abs(swipeX) / 150);
  const showDeleteHint = Math.abs(swipeX) > 30;

  if (isDeleting) {
    return (
      <div className="ml-8 flex items-center justify-center h-20 bg-destructive/10 rounded-md border border-destructive/30 text-destructive text-sm animate-pulse">
        <Trash2 className="h-4 w-4 mr-2" />
        Removing...
      </div>
    );
  }

  return (
    <div className="relative flex items-stretch" data-testid={`event-card-${block.id}`}>
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-[var(--bg-accent)] bg-white dark:bg-card z-10" />
      
      <div className="ml-8 flex-1 relative">
        {showDeleteHint && (
          <div className={`absolute inset-0 flex items-center px-4 rounded-md ${swipeX > 0 ? 'justify-start bg-destructive/20' : 'justify-end bg-destructive/20'}`}>
            <Trash2 className="h-5 w-5 text-destructive" />
          </div>
        )}
        
        <div
          draggable
          onDragStart={(e) => onDragStart(e, block)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className={`flex items-stretch bg-white dark:bg-card rounded-md border border-border/50 overflow-visible shadow-sm group hover-elevate transition-all ${categoryBg}`}
          style={{ 
            transform: `translateX(${swipeX}px)`,
            opacity: swipeOpacity,
            transition: startX === null ? 'transform 0.2s, opacity 0.2s' : 'none'
          }}
        >
          <div 
            className="w-10 flex items-center justify-center cursor-grab active:cursor-grabbing text-muted-foreground/50 hover:text-muted-foreground"
            data-testid={`drag-handle-${block.id}`}
          >
            <GripVertical className="h-4 w-4" />
          </div>

          <div className="flex-1 flex items-start gap-4 p-4">
            <div className="flex-shrink-0 pt-0.5">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${categoryBg} border border-border/30`}>
                <div className={categoryAccent}>
                  {getCategoryIcon(block.category, block.blockType)}
                </div>
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-lg font-medium" style={{ fontFamily: 'var(--font-sans)' }}>
                      {block.title}
                    </span>
                    <Badge 
                      variant="outline"
                      className={`text-xs font-normal ${statusConfig.className}`}
                      data-testid={`status-${block.id}`}
                    >
                      {statusConfig.icon}
                      <span className="ml-1">{statusConfig.label}</span>
                    </Badge>
                  </div>
                  
                  <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground tabular-nums">{timeDisplay}</span>
                    {block.location && (
                      <>
                        <span className="text-border">·</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {block.location}
                        </span>
                      </>
                    )}
                  </div>

                  {block.confirmationNumber && (
                    <div className="flex items-center gap-1 mt-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                      <CheckCircle className="h-3 w-3" />
                      Confirmation: {block.confirmationNumber}
                    </div>
                  )}
                </div>

                <Badge 
                  variant="secondary"
                  className="text-xs font-normal flex-shrink-0"
                >
                  {getCategoryLabel(block.category)}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onEdit(block)}
              data-testid={`button-edit-${block.id}`}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onDelete(block.id)}
              data-testid={`button-delete-${block.id}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InsertionZone({ 
  dayDate,
  position,
  isActive,
  onDrop,
  showLabel = false,
}: { 
  dayDate: string;
  position: number;
  isActive: boolean;
  onDrop: (dayDate: string, position: number) => void;
  showLabel?: boolean;
}) {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <div
      className={`ml-8 transition-all ${
        isActive || isHovered
          ? 'h-12 py-2' 
          : 'h-3 py-0'
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        setIsHovered(true);
      }}
      onDragLeave={() => setIsHovered(false)}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsHovered(false);
        onDrop(dayDate, position);
      }}
      data-testid={`insertzone-${dayDate}-${position}`}
    >
      <div
        className={`h-full flex items-center justify-center gap-2 border-2 border-dashed rounded-md transition-all ${
          isActive || isHovered
            ? 'border-[var(--bg-accent)] bg-[var(--bg-accent)]/5 text-[var(--bg-accent)]' 
            : 'border-transparent opacity-0'
        }`}
      >
        {(isActive || isHovered) && (
          <>
            <Plus className="h-3 w-3" />
            <span className="text-xs font-medium">{showLabel ? 'Drop to add event' : 'Insert here'}</span>
          </>
        )}
      </div>
    </div>
  );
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

  const defaults = BLOCK_DEFAULTS[block.blockType];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2" style={{ fontFamily: 'var(--font-serif)' }}>
            <div className={getCategoryAccentColor(block.category)}>
              {getCategoryIcon(block.category, block.blockType)}
            </div>
            <span>Edit {defaults.label}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label htmlFor="edit-title">Title</Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={defaults.label}
              data-testid="input-edit-title"
            />
          </div>

          <div>
            <Label htmlFor="edit-location">Location</Label>
            <Input
              id="edit-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Enter location"
              data-testid="input-edit-location"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="edit-time">Time</Label>
              <Input
                id="edit-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                data-testid="input-edit-time"
              />
            </div>
            <div>
              <Label htmlFor="edit-duration">Duration (minutes)</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger data-testid="select-edit-duration">
                  <SelectValue placeholder="Select duration" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 min</SelectItem>
                  <SelectItem value="60">1 hour</SelectItem>
                  <SelectItem value="90">1.5 hours</SelectItem>
                  <SelectItem value="120">2 hours</SelectItem>
                  <SelectItem value="180">3 hours</SelectItem>
                  <SelectItem value="240">4 hours</SelectItem>
                  <SelectItem value="300">5 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="edit-notes">Notes</Label>
            <Textarea
              id="edit-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes..."
              rows={2}
              data-testid="input-edit-notes"
            />
          </div>

          <div>
            <Label htmlFor="edit-confirmation">Confirmation #</Label>
            <Input
              id="edit-confirmation"
              value={confirmationNumber}
              onChange={(e) => setConfirmationNumber(e.target.value)}
              placeholder="Enter confirmation number"
              data-testid="input-edit-confirmation"
            />
          </div>

          <div>
            <Label>Status</Label>
            <div className="flex gap-2 mt-2">
              {(['open', 'soft', 'locked'] as ItineraryBlockStatus[]).map((s) => {
                const config = getStatusConfig(s);
                return (
                  <Button
                    key={s}
                    type="button"
                    variant={status === s ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatus(s)}
                    className="flex-1"
                    data-testid={`button-status-${s}`}
                  >
                    {config.icon}
                    <span className="ml-1">{config.label}</span>
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} data-testid="button-cancel-edit">
            Cancel
          </Button>
          <Button onClick={handleSave} data-testid="button-save-edit">
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ItinerarySkeleton() {
  return (
    <div className="p-6 md:p-8 space-y-8" style={{ background: 'var(--bg-background)' }}>
      <div className="flex items-center justify-between">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-9 w-32" />
      </div>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

function AddEventModal({
  open,
  onClose,
  onAdd,
  dayDate,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (dayDate: string, blockType: ItineraryBlockType) => void;
  dayDate: string | null;
}) {
  if (!dayDate) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle style={{ fontFamily: 'var(--font-serif)' }}>Add Event</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 py-4">
          {SIMPLIFIED_POOL.map((blockType) => {
            const defaults = BLOCK_DEFAULTS[blockType];
            return (
              <button
                key={blockType}
                onClick={() => {
                  onAdd(dayDate, blockType);
                  onClose();
                }}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-md border border-border/50 bg-white dark:bg-card hover-elevate transition-all"
                data-testid={`add-event-${blockType}`}
              >
                <div className={getCategoryAccentColor(defaults.category)}>
                  {getCategoryIcon(defaults.category, blockType)}
                </div>
                <span className="text-xs font-medium text-center">{defaults.label}</span>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Itinerary() {
  const { tripId } = useTripContext();
  const { toast } = useToast();
  const [poolExpanded, setPoolExpanded] = useState(false);
  const [collapsedDays, setCollapsedDays] = useState<Set<string>>(new Set());
  const [editingBlock, setEditingBlock] = useState<ItineraryBuilderBlock | null>(null);
  const [draggedBlockType, setDraggedBlockType] = useState<ItineraryBlockType | null>(null);
  const [draggedBlock, setDraggedBlock] = useState<ItineraryBuilderBlock | null>(null);
  const [dropTargetDay, setDropTargetDay] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [addEventDay, setAddEventDay] = useState<string | null>(null);

  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", tripId],
    enabled: !!tripId,
  });

  const { data: blocks = [], isLoading: blocksLoading } = useQuery<ItineraryBuilderBlock[]>({
    queryKey: ["/api/trips", tripId, "itinerary", "builder"],
    enabled: !!tripId,
  });

  const createBlockMutation = useMutation({
    mutationFn: async (block: Partial<ItineraryBuilderBlock>) => {
      const res = await apiRequest("POST", `/api/trips/${tripId}/itinerary/builder`, block);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "itinerary", "builder"] });
      toast({ title: "Event added" });
    },
  });

  const updateBlockMutation = useMutation({
    mutationFn: async ({ blockId, updates }: { blockId: string; updates: Partial<ItineraryBuilderBlock> }) => {
      const res = await apiRequest("PATCH", `/api/itinerary/builder/${blockId}`, updates);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "itinerary", "builder"] });
      toast({ title: "Event updated" });
    },
  });

  const deleteBlockMutation = useMutation({
    mutationFn: async (blockId: string) => {
      await apiRequest("DELETE", `/api/itinerary/builder/${blockId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "itinerary", "builder"] });
      toast({ title: "Event deleted" });
    },
  });

  const moveBlockMutation = useMutation({
    mutationFn: async ({ blockId, newDayDate, newSortOrder }: { blockId: string; newDayDate: string; newSortOrder: number }) => {
      const res = await apiRequest("POST", `/api/itinerary/builder/${blockId}/move`, {
        newDayDate,
        newSortOrder,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "itinerary", "builder"] });
    },
  });

  const handlePoolDragStart = useCallback((e: React.DragEvent, blockType: ItineraryBlockType) => {
    setDraggedBlockType(blockType);
    setDraggedBlock(null);
    e.dataTransfer.effectAllowed = 'copy';
  }, []);

  const handleEventDragStart = useCallback((e: React.DragEvent, block: ItineraryBuilderBlock) => {
    setDraggedBlock(block);
    setDraggedBlockType(null);
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragEnd = useCallback(() => {
    setDraggedBlockType(null);
    setDraggedBlock(null);
    setDropTargetDay(null);
  }, []);

  const handleDrop = useCallback((dayDate: string, position?: number) => {
    const dayBlocks = blocks.filter(b => b.dayDate === dayDate).sort((a, b) => a.sortOrder - b.sortOrder);
    const insertPosition = position !== undefined ? position : dayBlocks.length;
    
    if (draggedBlockType) {
      const defaults = BLOCK_DEFAULTS[draggedBlockType];
      const newBlock = {
        dayDate,
        sortOrder: insertPosition,
        blockType: draggedBlockType,
        category: defaults.category,
        title: defaults.label,
        startTime: defaults.time || undefined,
        duration: defaults.duration || undefined,
        status: 'open' as ItineraryBlockStatus,
      };
      createBlockMutation.mutate(newBlock);
    } else if (draggedBlock) {
      setUndoStack(prev => [...prev, { 
        type: 'move', 
        blockId: draggedBlock.id, 
        previousDayDate: draggedBlock.dayDate,
        previousSortOrder: draggedBlock.sortOrder 
      }]);
      
      let actualPosition = insertPosition;
      if (draggedBlock.dayDate === dayDate && draggedBlock.sortOrder < insertPosition) {
        actualPosition = insertPosition - 1;
      }
      
      moveBlockMutation.mutate({
        blockId: draggedBlock.id,
        newDayDate: dayDate,
        newSortOrder: actualPosition,
      });
    }
    handleDragEnd();
  }, [draggedBlockType, draggedBlock, blocks, createBlockMutation, moveBlockMutation, handleDragEnd]);

  const handleAddEvent = useCallback((dayDate: string, blockType: ItineraryBlockType) => {
    const dayBlocks = blocks.filter(b => b.dayDate === dayDate).sort((a, b) => a.sortOrder - b.sortOrder);
    const defaults = BLOCK_DEFAULTS[blockType];
    const newBlock = {
      dayDate,
      sortOrder: dayBlocks.length,
      blockType,
      category: defaults.category,
      title: defaults.label,
      startTime: defaults.time || undefined,
      duration: defaults.duration || undefined,
      status: 'open' as ItineraryBlockStatus,
    };
    createBlockMutation.mutate(newBlock);
  }, [blocks, createBlockMutation]);

  const handleEdit = useCallback((block: ItineraryBuilderBlock) => {
    setEditingBlock(block);
  }, []);

  const handleSaveEdit = useCallback((blockId: string, updates: Partial<ItineraryBuilderBlock>) => {
    const block = blocks.find(b => b.id === blockId);
    if (block) {
      const previousState: Partial<ItineraryBuilderBlock> = {};
      Object.keys(updates).forEach(key => {
        previousState[key as keyof ItineraryBuilderBlock] = block[key as keyof ItineraryBuilderBlock] as any;
      });
      setUndoStack(prev => [...prev, { type: 'update', blockId, previousState }]);
    }
    updateBlockMutation.mutate({ blockId, updates });
  }, [updateBlockMutation, blocks]);

  const handleDelete = useCallback((blockId: string) => {
    const block = blocks.find(b => b.id === blockId);
    if (block) {
      setUndoStack(prev => [...prev, { type: 'delete', block }]);
    }
    deleteBlockMutation.mutate(blockId);
  }, [deleteBlockMutation, blocks]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    
    const lastAction = undoStack[undoStack.length - 1];
    setUndoStack(prev => prev.slice(0, -1));

    switch (lastAction.type) {
      case 'delete':
        const { id, ...blockData } = lastAction.block;
        createBlockMutation.mutate(blockData, {
          onSuccess: () => {
            toast({ title: "Undo: Event restored" });
          }
        });
        break;
      case 'create':
        deleteBlockMutation.mutate(lastAction.blockId, {
          onSuccess: () => {
            toast({ title: "Undo: Event removed" });
          }
        });
        break;
      case 'update':
        updateBlockMutation.mutate({ 
          blockId: lastAction.blockId, 
          updates: lastAction.previousState 
        }, {
          onSuccess: () => {
            toast({ title: "Undo: Changes reverted" });
          }
        });
        break;
      case 'move':
        moveBlockMutation.mutate({
          blockId: lastAction.blockId,
          newDayDate: lastAction.previousDayDate,
          newSortOrder: lastAction.previousSortOrder,
        }, {
          onSuccess: () => {
            toast({ title: "Undo: Event moved back" });
          }
        });
        break;
    }
  }, [undoStack, createBlockMutation, deleteBlockMutation, updateBlockMutation, moveBlockMutation, toast]);

  const toggleDay = useCallback((dateStr: string) => {
    setCollapsedDays(prev => {
      const newSet = new Set(prev);
      if (newSet.has(dateStr)) {
        newSet.delete(dateStr);
      } else {
        newSet.add(dateStr);
      }
      return newSet;
    });
  }, []);

  if (tripLoading || blocksLoading) {
    return <ItinerarySkeleton />;
  }

  if (!trip) {
    return (
      <div className="p-6 md:p-8" style={{ background: 'var(--bg-background)', minHeight: '100vh' }}>
        <div className="bg-white dark:bg-card rounded-lg border border-border/50 shadow-sm p-12 text-center">
          <Calendar className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="font-medium mb-1" style={{ fontFamily: 'var(--font-serif)', fontSize: '1.25rem' }}>No trip data</h3>
          <p className="text-sm text-muted-foreground">Could not load itinerary</p>
        </div>
      </div>
    );
  }

  const days: string[] = [];
  let currentDay = startOfDay(new Date(trip.startDate));
  const end = startOfDay(new Date(trip.endDate));
  while (currentDay <= end) {
    days.push(format(currentDay, 'yyyy-MM-dd'));
    currentDay = addDays(currentDay, 1);
  }

  const blocksByDay = days.map(dayDate => ({
    dayDate,
    displayDate: format(parseISO(dayDate), 'EEEE, MMMM d'),
    blocks: blocks
      .filter(b => b.dayDate === dayDate)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  }));

  const isDayExpanded = (dayDate: string) => !collapsedDays.has(dayDate);

  const lockedCount = blocks.filter(b => b.status === 'locked').length;
  const softCount = blocks.filter(b => b.status === 'soft').length;
  const openCount = blocks.filter(b => b.status === 'open').length;

  return (
    <div 
      className="min-h-screen p-6 md:p-8 pb-24" 
      style={{ background: 'var(--bg-background)' }}
      onDragEnd={handleDragEnd}
      data-testid="itinerary-page"
    >
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 
              className="text-3xl md:text-4xl font-medium tracking-tight"
              style={{ fontFamily: 'var(--font-serif)', color: 'var(--bg-primary)' }}
              data-testid="text-page-title"
            >
              Itinerary
            </h1>
            <p className="text-muted-foreground mt-1">
              {trip.name} · {format(new Date(trip.startDate), "MMM d")} – {format(new Date(trip.endDate), "MMM d, yyyy")}
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {undoStack.length > 0 && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleUndo}
                data-testid="button-undo"
              >
                <Undo2 className="h-4 w-4 mr-1.5" />
                Undo
              </Button>
            )}
            <Button 
              onClick={() => setAddEventDay(days[0])}
              className="shadow-sm"
              style={{ 
                background: 'var(--bg-accent)', 
                color: 'var(--bg-primary)',
                borderColor: 'var(--bg-accent)'
              }}
              data-testid="button-add-event"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Add Event
            </Button>
          </div>
        </header>

        <div className="flex items-center gap-3 flex-wrap text-sm">
          <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" data-testid="stat-locked">
            <CheckCircle className="h-3.5 w-3.5 mr-1" />
            {lockedCount} confirmed
          </Badge>
          <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" data-testid="stat-soft">
            <PlayCircle className="h-3.5 w-3.5 mr-1" />
            {softCount} tentative
          </Badge>
          <Badge variant="secondary" className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400" data-testid="stat-open">
            <Circle className="h-3.5 w-3.5 mr-1" />
            {openCount} open
          </Badge>
        </div>

        <div 
          className="bg-white dark:bg-card rounded-lg border border-border/50 shadow-sm overflow-hidden"
          data-testid="event-pool"
        >
          <button
            onClick={() => setPoolExpanded(!poolExpanded)}
            className="w-full flex items-center justify-between gap-4 p-4 text-left hover-elevate"
          >
            <div>
              <h2 className="text-base font-medium" style={{ fontFamily: 'var(--font-serif)' }}>Event Templates</h2>
              <p className="text-sm text-muted-foreground">Drag to add events to your schedule</p>
            </div>
            {poolExpanded ? (
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            )}
          </button>
          
          {poolExpanded && (
            <div className="px-4 pb-4">
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-3">
                {SIMPLIFIED_POOL.map(blockType => (
                  <DraggablePoolBlock
                    key={blockType}
                    blockType={blockType}
                    onDragStart={handlePoolDragStart}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {blocksByDay.map(({ dayDate, displayDate, blocks: dayBlocks }) => {
            const isExpanded = isDayExpanded(dayDate);
            const dayMeta = dayBlocks.length === 0 
              ? 'No events scheduled' 
              : `${dayBlocks.length} event${dayBlocks.length !== 1 ? 's' : ''}`;

            return (
              <div 
                key={dayDate}
                className={`bg-white dark:bg-card rounded-lg border border-border/50 shadow-sm overflow-hidden transition-all ${dropTargetDay === dayDate ? 'ring-2 ring-[var(--bg-accent)] ring-offset-2' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetDay(dayDate);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDropTargetDay(null);
                  }
                }}
                onDrop={(e) => { e.preventDefault(); handleDrop(dayDate); }}
                data-testid={`day-schedule-${dayDate}`}
              >
                <button
                  onClick={() => toggleDay(dayDate)}
                  className="w-full flex items-center justify-between gap-4 p-4 text-left hover-elevate"
                >
                  <div className="flex items-center gap-3">
                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    )}
                    <div>
                      <h2 
                        className="text-xl font-medium"
                        style={{ fontFamily: 'var(--font-serif)', color: 'var(--bg-primary)' }}
                        data-testid={`text-day-header-${dayDate}`}
                      >
                        {displayDate}
                      </h2>
                      <p className="text-sm text-muted-foreground">{dayMeta}</p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      setAddEventDay(dayDate);
                    }}
                    className="text-muted-foreground hover:text-foreground"
                    data-testid={`button-add-to-${dayDate}`}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add
                  </Button>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4">
                    <div className="relative pl-1.5 border-l-2 border-border/50 ml-2">
                      <InsertionZone
                        dayDate={dayDate}
                        position={0}
                        isActive={dropTargetDay === dayDate && (!!draggedBlockType || !!draggedBlock)}
                        onDrop={handleDrop}
                        showLabel={dayBlocks.length === 0}
                      />
                      
                      {dayBlocks.map((block, index) => (
                        <div key={block.id}>
                          <TimelineEventCard
                            block={block}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                            onDragStart={handleEventDragStart}
                          />
                          <InsertionZone
                            dayDate={dayDate}
                            position={index + 1}
                            isActive={dropTargetDay === dayDate && (!!draggedBlockType || !!draggedBlock)}
                            onDrop={handleDrop}
                          />
                        </div>
                      ))}

                      {dayBlocks.length === 0 && (
                        <div className="ml-8 py-8 text-center text-muted-foreground text-sm">
                          <p>No events scheduled for this day.</p>
                          <p className="mt-1">Drag an event template here or click Add above.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <Button
        size="lg"
        className="fixed bottom-6 right-6 shadow-lg rounded-full w-14 h-14"
        style={{ 
          background: 'var(--bg-accent)', 
          color: 'var(--bg-primary)',
        }}
        onClick={() => setAddEventDay(days[0])}
        data-testid="button-floating-add"
      >
        <Plus className="h-6 w-6" />
      </Button>

      <EditEventModal
        block={editingBlock}
        open={!!editingBlock}
        onClose={() => setEditingBlock(null)}
        onSave={handleSaveEdit}
      />

      <AddEventModal
        open={!!addEventDay}
        onClose={() => setAddEventDay(null)}
        onAdd={handleAddEvent}
        dayDate={addEventDay}
      />
    </div>
  );
}
