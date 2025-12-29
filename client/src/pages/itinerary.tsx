import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useCallback } from "react";
import { format, parseISO, addDays, startOfDay } from "date-fns";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  GripVertical,
  Pencil,
  Trash2,
  Plus,
  Calendar,
  Undo2,
} from "lucide-react";
import type { 
  Trip, 
  ItineraryBuilderBlock, 
  ItineraryBlockType, 
  ItineraryBlockCategory, 
  ItineraryBlockStatus 
} from "@shared/domain";
import { BLOCK_DEFAULTS, CATEGORY_COLORS, STATUS_CONFIG } from "@shared/domain";

const TRIP_ID = "trip-001";

// Simplified event pool - flat list of 7 core block types
const SIMPLIFIED_POOL: ItineraryBlockType[] = [
  'travel',      // Travel (blue)
  'breakfast',   // Breakfast  
  'lunch',       // Lunch
  'dinner',      // Dinner
  'tee_time',    // Tee Time (green)
  'range',       // Range (green)
  'custom',      // Custom
];

// Undo action types
type UndoAction = 
  | { type: 'delete'; block: ItineraryBuilderBlock }
  | { type: 'create'; blockId: string }
  | { type: 'update'; blockId: string; previousState: Partial<ItineraryBuilderBlock> }
  | { type: 'move'; blockId: string; previousDayDate: string; previousSortOrder: number };

function getCategoryStyle(category: ItineraryBlockCategory) {
  const colors = CATEGORY_COLORS[category];
  return {
    backgroundColor: colors.bg,
    borderColor: colors.border,
    color: colors.text,
  };
}

function formatTime12Hour(time24: string): { value: string; period: string } {
  if (!time24) return { value: '--:--', period: '' };
  const [hours, minutes] = time24.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;
  return { 
    value: `${hours12}:${minutes.toString().padStart(2, '0')}`, 
    period 
  };
}

function DraggablePoolBlock({ 
  blockType, 
  onDragStart 
}: { 
  blockType: ItineraryBlockType; 
  onDragStart: (e: React.DragEvent, blockType: ItineraryBlockType) => void;
}) {
  const defaults = BLOCK_DEFAULTS[blockType];
  const style = getCategoryStyle(defaults.category);
  const displayLabel = defaults.label;
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div
      draggable
      onDragStart={(e) => {
        setIsDragging(true);
        onDragStart(e, blockType);
      }}
      onDragEnd={() => setIsDragging(false)}
      className={`flex flex-col items-center justify-center gap-1 p-4 rounded-md cursor-grab active:cursor-grabbing border transition-all hover-elevate active:scale-95 ${isDragging ? 'opacity-50 scale-95' : ''}`}
      style={style}
      data-testid={`pool-block-${blockType}`}
    >
      <span className="text-2xl">{defaults.icon}</span>
      <span className="text-sm font-medium text-center">{displayLabel}</span>
    </div>
  );
}

function EventCard({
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
  const categoryColors = CATEGORY_COLORS[block.category];
  const statusConfig = STATUS_CONFIG[block.status];
  const time = formatTime12Hour(block.startTime || '');
  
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
      <div 
        className="flex items-center justify-center h-16 bg-destructive/10 rounded-md border border-destructive/30 text-destructive text-sm animate-pulse"
      >
        <Trash2 className="h-4 w-4 mr-2" />
        Removing...
      </div>
    );
  }

  return (
    <div className="relative overflow-visible">
      {showDeleteHint && (
        <div 
          className={`absolute inset-0 flex items-center px-4 rounded-md ${swipeX > 0 ? 'justify-start bg-destructive/20' : 'justify-end bg-destructive/20'}`}
        >
          <Trash2 className="h-5 w-5 text-destructive" />
        </div>
      )}
      <div
        draggable
        onDragStart={(e) => onDragStart(e, block)}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="flex items-stretch bg-card rounded-md border overflow-hidden group hover-elevate active:scale-[0.99] transition-all"
        style={{ 
          transform: `translateX(${swipeX}px)`,
          opacity: swipeOpacity,
          transition: startX === null ? 'transform 0.2s, opacity 0.2s' : 'none'
        }}
        data-testid={`event-card-${block.id}`}
      >
      <div 
        className="w-10 flex items-center justify-center cursor-grab active:cursor-grabbing text-muted-foreground"
        data-testid={`drag-handle-${block.id}`}
      >
        <GripVertical className="h-4 w-4" />
      </div>

      <div 
        className="w-1 flex-shrink-0" 
        style={{ backgroundColor: categoryColors.text }}
      />

      <div className="flex-1 flex items-center gap-4 p-3">
        <div className="w-16 text-center flex-shrink-0">
          <div className="text-xl font-semibold tabular-nums">{time.value}</div>
          <div className="text-xs text-muted-foreground">{time.period}</div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-base">{defaults.icon}</span>
            <span className="font-medium truncate">{block.title}</span>
            <Badge 
              variant="secondary" 
              className="text-xs"
              style={getCategoryStyle(block.category)}
            >
              {block.category}
            </Badge>
            <Badge 
              variant="outline" 
              className="text-xs"
              data-testid={`status-${block.id}`}
            >
              {statusConfig.icon} {statusConfig.label.toLowerCase()}
            </Badge>
          </div>
          {block.location && (
            <div className="text-sm text-muted-foreground mt-0.5">{block.location}</div>
          )}
          {block.confirmationNumber && (
            <div className="text-xs text-green-600 mt-0.5">
              Confirmed: {block.confirmationNumber}
            </div>
          )}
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
      className={`transition-all ${
        isActive || isHovered
          ? 'h-12 py-2' 
          : 'h-2 py-0'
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
            ? 'border-primary bg-primary/5 text-primary opacity-100' 
            : 'border-transparent opacity-0'
        }`}
      >
        {(isActive || isHovered) && (
          <>
            <Plus className="h-3 w-3" />
            <span className="text-xs">{showLabel ? 'Drop to add event' : 'Insert here'}</span>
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
          <DialogTitle className="flex items-center gap-2">
            <span>{defaults.icon}</span>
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
              {(['open', 'soft', 'locked'] as ItineraryBlockStatus[]).map((s) => (
                <Button
                  key={s}
                  type="button"
                  variant={status === s ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatus(s)}
                  className="flex-1"
                  data-testid={`button-status-${s}`}
                >
                  <span className="mr-1">{STATUS_CONFIG[s].icon}</span>
                  {STATUS_CONFIG[s].label}
                </Button>
              ))}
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
    <div className="p-6 space-y-6">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

export default function Itinerary() {
  const { toast } = useToast();
  const [poolExpanded, setPoolExpanded] = useState(true);
  // null means "all expanded by default", Set contains collapsed day dates
  const [collapsedDays, setCollapsedDays] = useState<Set<string>>(new Set());
  const [editingBlock, setEditingBlock] = useState<ItineraryBuilderBlock | null>(null);
  const [draggedBlockType, setDraggedBlockType] = useState<ItineraryBlockType | null>(null);
  const [draggedBlock, setDraggedBlock] = useState<ItineraryBuilderBlock | null>(null);
  const [dropTargetDay, setDropTargetDay] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);

  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", TRIP_ID],
  });

  const { data: blocks = [], isLoading: blocksLoading } = useQuery<ItineraryBuilderBlock[]>({
    queryKey: ["/api/trips", TRIP_ID, "itinerary", "builder"],
  });

  const createBlockMutation = useMutation({
    mutationFn: async (block: Partial<ItineraryBuilderBlock>) => {
      const res = await apiRequest("POST", `/api/trips/${TRIP_ID}/itinerary/builder`, block);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "itinerary", "builder"] });
      toast({ title: "Event added" });
    },
  });

  const updateBlockMutation = useMutation({
    mutationFn: async ({ blockId, updates }: { blockId: string; updates: Partial<ItineraryBuilderBlock> }) => {
      const res = await apiRequest("PATCH", `/api/itinerary/builder/${blockId}`, updates);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "itinerary", "builder"] });
      toast({ title: "Event updated" });
    },
  });

  const deleteBlockMutation = useMutation({
    mutationFn: async (blockId: string) => {
      await apiRequest("DELETE", `/api/itinerary/builder/${blockId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "itinerary", "builder"] });
      toast({ title: "Event deleted" });
    },
  });

  const reorderBlocksMutation = useMutation({
    mutationFn: async ({ dayDate, blockIds }: { dayDate: string; blockIds: string[] }) => {
      const res = await apiRequest("POST", `/api/trips/${TRIP_ID}/itinerary/builder/reorder`, {
        dayDate,
        blockIds,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "itinerary", "builder"] });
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
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "itinerary", "builder"] });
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
    // Use provided position, or default to end of day
    const insertPosition = position !== undefined ? position : dayBlocks.length;
    
    if (draggedBlockType) {
      // Creating new block from pool - insert at position, push others down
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
      // Backend handles pushing existing blocks down automatically
    } else if (draggedBlock) {
      // Moving existing block - save previous position for undo
      setUndoStack(prev => [...prev, { 
        type: 'move', 
        blockId: draggedBlock.id, 
        previousDayDate: draggedBlock.dayDate,
        previousSortOrder: draggedBlock.sortOrder 
      }]);
      
      // Calculate actual insert position (account for moving within same day)
      let actualPosition = insertPosition;
      if (draggedBlock.dayDate === dayDate && draggedBlock.sortOrder < insertPosition) {
        actualPosition = insertPosition - 1; // Adjust for the item being removed
      }
      
      // Move to the specified position
      moveBlockMutation.mutate({
        blockId: draggedBlock.id,
        newDayDate: dayDate,
        newSortOrder: actualPosition,
      });
    }
    handleDragEnd();
  }, [draggedBlockType, draggedBlock, blocks, createBlockMutation, moveBlockMutation, handleDragEnd]);

  const handleEdit = useCallback((block: ItineraryBuilderBlock) => {
    setEditingBlock(block);
  }, []);

  const handleSaveEdit = useCallback((blockId: string, updates: Partial<ItineraryBuilderBlock>) => {
    // Save previous state for undo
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
    // Save block for undo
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
        // Recreate the deleted block
        const { id, ...blockData } = lastAction.block;
        createBlockMutation.mutate(blockData, {
          onSuccess: () => {
            toast({ title: "Undo: Event restored" });
          }
        });
        break;
      case 'create':
        // Delete the created block
        deleteBlockMutation.mutate(lastAction.blockId, {
          onSuccess: () => {
            toast({ title: "Undo: Event removed" });
          }
        });
        break;
      case 'update':
        // Revert to previous state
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
        // Move back to previous day/position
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
        newSet.delete(dateStr); // expand it
      } else {
        newSet.add(dateStr); // collapse it
      }
      return newSet;
    });
  }, []);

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

  // A day is expanded if it's NOT in the collapsedDays set
  const isDayExpanded = (dayDate: string) => !collapsedDays.has(dayDate);

  const lockedCount = blocks.filter(b => b.status === 'locked').length;
  const softCount = blocks.filter(b => b.status === 'soft').length;
  const openCount = blocks.filter(b => b.status === 'open').length;

  return (
    <div 
      className="p-6 space-y-6" 
      onDragEnd={handleDragEnd}
      data-testid="itinerary-builder"
    >
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Itinerary Builder</h1>
          <p className="text-muted-foreground">
            {trip.name} - {format(new Date(trip.startDate), "MMM d")} to {format(new Date(trip.endDate), "MMM d, yyyy")}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-xs" data-testid="stat-locked">
            {STATUS_CONFIG.locked.icon} {lockedCount} locked
          </Badge>
          <Badge variant="secondary" className="text-xs" data-testid="stat-soft">
            {STATUS_CONFIG.soft.icon} {softCount} soft
          </Badge>
          <Badge variant="secondary" className="text-xs" data-testid="stat-open">
            {STATUS_CONFIG.open.icon} {openCount} open
          </Badge>
        </div>
      </div>

      <Card data-testid="event-pool">
        <CardHeader 
          className="py-3 cursor-pointer" 
          onClick={() => setPoolExpanded(!poolExpanded)}
        >
          <div className="flex items-center justify-between gap-4">
            <CardTitle className="text-base">Event Block Pool</CardTitle>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleUndo();
                }}
                disabled={undoStack.length === 0}
                className={undoStack.length === 0 ? 'opacity-50' : ''}
                data-testid="button-undo"
              >
                <Undo2 className="h-4 w-4 mr-1" />
                Undo
                {undoStack.length > 0 && (
                  <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs">
                    {undoStack.length}
                  </Badge>
                )}
              </Button>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setPoolExpanded(!poolExpanded);
                }}
                data-testid="button-toggle-pool"
              >
                {poolExpanded ? (
                  <>
                    <ChevronDown className="h-4 w-4 mr-1" />
                    Collapse
                  </>
                ) : (
                  <>
                    <ChevronRight className="h-4 w-4 mr-1" />
                    Expand
                  </>
                )}
              </Button>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Drag blocks from here to add events to your schedule
          </p>
        </CardHeader>
        {poolExpanded && (
          <CardContent className="pt-0">
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
              {SIMPLIFIED_POOL.map(blockType => (
                <DraggablePoolBlock
                  key={blockType}
                  blockType={blockType}
                  onDragStart={handlePoolDragStart}
                />
              ))}
            </div>
          </CardContent>
        )}
      </Card>

      <div className="space-y-4">
        {blocksByDay.map(({ dayDate, displayDate, blocks: dayBlocks }) => {
          const isExpanded = isDayExpanded(dayDate);
          const dayMeta = dayBlocks.length === 0 
            ? 'No events' 
            : `${dayBlocks.length} event${dayBlocks.length !== 1 ? 's' : ''}`;

          return (
            <Card 
              key={dayDate}
              className={`transition-all ${dropTargetDay === dayDate ? 'ring-2 ring-primary ring-offset-2 animate-pulse' : ''}`}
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
              <CardHeader 
                className="py-3 cursor-pointer hover-elevate" 
                onClick={() => toggleDay(dayDate)}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                    <div>
                      <CardTitle className="text-lg">{displayDate}</CardTitle>
                      <p className="text-sm text-muted-foreground">{dayMeta}</p>
                    </div>
                  </div>
                </div>
              </CardHeader>
              {isExpanded && (
                <CardContent className="pt-0">
                  {/* Insertion zone at top (position 0) */}
                  <InsertionZone
                    dayDate={dayDate}
                    position={0}
                    isActive={dropTargetDay === dayDate && (!!draggedBlockType || !!draggedBlock)}
                    onDrop={handleDrop}
                    showLabel={dayBlocks.length === 0}
                  />
                  {dayBlocks.map((block, index) => (
                    <div key={block.id}>
                      <EventCard
                        block={block}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onDragStart={handleEventDragStart}
                      />
                      {/* Insertion zone after each event */}
                      <InsertionZone
                        dayDate={dayDate}
                        position={index + 1}
                        isActive={dropTargetDay === dayDate && (!!draggedBlockType || !!draggedBlock)}
                        onDrop={handleDrop}
                      />
                    </div>
                  ))}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      <EditEventModal
        block={editingBlock}
        open={!!editingBlock}
        onClose={() => setEditingBlock(null)}
        onSave={handleSaveEdit}
      />
    </div>
  );
}
