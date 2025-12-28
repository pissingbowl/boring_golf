import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Plus, 
  GripVertical, 
  Clock, 
  MapPin, 
  Edit2, 
  Trash2,
  ChevronDown,
  ChevronRight,
  Circle,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import type { ItineraryBlock, InsertItineraryBlock } from "@shared/schema";
import { format, isSameDay, addDays, startOfDay } from "date-fns";

interface ItineraryBuilderProps {
  tripId: string;
  blocks: ItineraryBlock[];
  startDate: Date;
  endDate: Date;
  onAddBlock: (block: InsertItineraryBlock) => void;
  onUpdateBlock: (id: string, block: Partial<ItineraryBlock>) => void;
  onDeleteBlock: (id: string) => void;
}

const blockTypeIcons: Record<string, string> = {
  tee_time: "golf",
  meal: "utensils",
  transport: "car",
  lodging: "bed",
  activity: "activity",
  free_time: "coffee"
};

const blockTypeColors: Record<string, string> = {
  tee_time: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  meal: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  transport: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  lodging: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  activity: "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400",
  free_time: "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400"
};

const statusIcons: Record<string, typeof Circle> = {
  upcoming: Circle,
  boarding: AlertCircle,
  in_progress: Circle,
  complete: CheckCircle2,
  changed: AlertCircle,
  cancelled: Circle
};

interface BlockFormData {
  type: string;
  title: string;
  description: string;
  location: string;
  mapLink: string;
  startTime: string;
  endTime: string;
  bufferBefore: number;
  bufferAfter: number;
  notes: string;
}

function BlockForm({ 
  initialData, 
  onSubmit, 
  onCancel 
}: { 
  initialData?: Partial<BlockFormData>;
  onSubmit: (data: BlockFormData) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<BlockFormData>({
    type: initialData?.type || "tee_time",
    title: initialData?.title || "",
    description: initialData?.description || "",
    location: initialData?.location || "",
    mapLink: initialData?.mapLink || "",
    startTime: initialData?.startTime || "",
    endTime: initialData?.endTime || "",
    bufferBefore: initialData?.bufferBefore || 30,
    bufferAfter: initialData?.bufferAfter || 30,
    notes: initialData?.notes || ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="type">Block Type</Label>
          <Select value={formData.type} onValueChange={(v) => setFormData(d => ({ ...d, type: v }))}>
            <SelectTrigger data-testid="select-block-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tee_time">Tee Time</SelectItem>
              <SelectItem value="meal">Meal</SelectItem>
              <SelectItem value="transport">Transport</SelectItem>
              <SelectItem value="lodging">Lodging</SelectItem>
              <SelectItem value="activity">Activity</SelectItem>
              <SelectItem value="free_time">Free Time</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input 
            id="title"
            value={formData.title}
            onChange={(e) => setFormData(d => ({ ...d, title: e.target.value }))}
            placeholder="e.g., Morning round at Pebble"
            required
            data-testid="input-block-title"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea 
          id="description"
          value={formData.description}
          onChange={(e) => setFormData(d => ({ ...d, description: e.target.value }))}
          placeholder="Optional details..."
          className="resize-none"
          data-testid="input-block-description"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <Input 
            id="location"
            value={formData.location}
            onChange={(e) => setFormData(d => ({ ...d, location: e.target.value }))}
            placeholder="e.g., Pebble Beach Golf Links"
            data-testid="input-block-location"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="mapLink">Map Link</Label>
          <Input 
            id="mapLink"
            value={formData.mapLink}
            onChange={(e) => setFormData(d => ({ ...d, mapLink: e.target.value }))}
            placeholder="https://maps.google.com/..."
            data-testid="input-block-map"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="startTime">Start Time</Label>
          <Input 
            id="startTime"
            type="datetime-local"
            value={formData.startTime}
            onChange={(e) => setFormData(d => ({ ...d, startTime: e.target.value }))}
            required
            data-testid="input-block-start"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endTime">End Time</Label>
          <Input 
            id="endTime"
            type="datetime-local"
            value={formData.endTime}
            onChange={(e) => setFormData(d => ({ ...d, endTime: e.target.value }))}
            required
            data-testid="input-block-end"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="bufferBefore">Buffer Before (min)</Label>
          <Input 
            id="bufferBefore"
            type="number"
            value={formData.bufferBefore}
            onChange={(e) => setFormData(d => ({ ...d, bufferBefore: parseInt(e.target.value) || 0 }))}
            min={0}
            data-testid="input-block-buffer-before"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bufferAfter">Buffer After (min)</Label>
          <Input 
            id="bufferAfter"
            type="number"
            value={formData.bufferAfter}
            onChange={(e) => setFormData(d => ({ ...d, bufferAfter: parseInt(e.target.value) || 0 }))}
            min={0}
            data-testid="input-block-buffer-after"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea 
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData(d => ({ ...d, notes: e.target.value }))}
          placeholder="Internal notes..."
          className="resize-none"
          data-testid="input-block-notes"
        />
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="ghost" onClick={onCancel} data-testid="button-cancel-block">
          Cancel
        </Button>
        <Button type="submit" data-testid="button-save-block">
          Save Block
        </Button>
      </div>
    </form>
  );
}

function BlockCard({ 
  block, 
  onEdit, 
  onDelete 
}: { 
  block: ItineraryBlock;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const StatusIcon = statusIcons[block.status || "upcoming"] || Circle;
  const isComplete = block.status === "complete";
  const isCancelled = block.status === "cancelled";

  return (
    <div 
      className={`group flex items-start gap-3 p-3 rounded-md border bg-card transition-colors ${
        isCancelled ? "opacity-50" : ""
      }`}
      data-testid={`block-${block.id}`}
    >
      <div className="flex-shrink-0 cursor-grab opacity-0 group-hover:opacity-100 transition-opacity">
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
      
      <div className="flex-shrink-0 w-16 text-center pt-0.5">
        <p className="text-lg font-semibold tabular-nums">{format(new Date(block.startTime), "h:mm")}</p>
        <p className="text-xs text-muted-foreground">{format(new Date(block.startTime), "a")}</p>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <StatusIcon className={`h-3.5 w-3.5 ${isComplete ? "text-green-600" : "text-muted-foreground"}`} />
          <h4 className={`font-medium truncate ${isComplete ? "line-through text-muted-foreground" : ""}`}>
            {block.title}
          </h4>
          <Badge className={`text-xs ${blockTypeColors[block.type]}`}>
            {block.type.replace("_", " ")}
          </Badge>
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

        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {format(new Date(block.startTime), "h:mm a")} - {format(new Date(block.endTime), "h:mm a")}
          </span>
          {(block.bufferBefore || 0) > 0 && (
            <span>{block.bufferBefore}min buffer before</span>
          )}
        </div>
      </div>

      <div className="flex-shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={onEdit}
          data-testid={`button-edit-block-${block.id}`}
        >
          <Edit2 className="h-3.5 w-3.5" />
        </Button>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={onDelete}
          data-testid={`button-delete-block-${block.id}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function ItineraryBuilder({
  tripId,
  blocks,
  startDate,
  endDate,
  onAddBlock,
  onUpdateBlock,
  onDeleteBlock
}: ItineraryBuilderProps) {
  const [isAddingBlock, setIsAddingBlock] = useState(false);
  const [editingBlock, setEditingBlock] = useState<ItineraryBlock | null>(null);
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set());

  const days: Date[] = [];
  let currentDay = startOfDay(new Date(startDate));
  const end = startOfDay(new Date(endDate));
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
    const newExpanded = new Set(expandedDays);
    if (newExpanded.has(dateStr)) {
      newExpanded.delete(dateStr);
    } else {
      newExpanded.add(dateStr);
    }
    setExpandedDays(newExpanded);
  };

  const handleAddBlock = (data: BlockFormData) => {
    onAddBlock({
      tripId,
      type: data.type as any,
      title: data.title,
      description: data.description || null,
      location: data.location || null,
      mapLink: data.mapLink || null,
      startTime: new Date(data.startTime),
      endTime: new Date(data.endTime),
      bufferBefore: data.bufferBefore,
      bufferAfter: data.bufferAfter,
      notes: data.notes || null,
      status: "upcoming",
      vendorId: null,
      confirmation: null,
      cost: null,
      participants: null,
      dependsOn: null
    });
    setIsAddingBlock(false);
  };

  const handleUpdateBlock = (data: BlockFormData) => {
    if (!editingBlock) return;
    onUpdateBlock(editingBlock.id, {
      type: data.type as any,
      title: data.title,
      description: data.description || null,
      location: data.location || null,
      mapLink: data.mapLink || null,
      startTime: new Date(data.startTime),
      endTime: new Date(data.endTime),
      bufferBefore: data.bufferBefore,
      bufferAfter: data.bufferAfter,
      notes: data.notes || null
    });
    setEditingBlock(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Itinerary</h2>
          <p className="text-sm text-muted-foreground">Build the schedule for your trip</p>
        </div>
        <Dialog open={isAddingBlock} onOpenChange={setIsAddingBlock}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-block">
              <Plus className="h-4 w-4 mr-2" />
              Add Block
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add Itinerary Block</DialogTitle>
            </DialogHeader>
            <BlockForm 
              onSubmit={handleAddBlock} 
              onCancel={() => setIsAddingBlock(false)} 
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {blocksByDay.map(({ date, blocks: dayBlocks }) => {
          const dateStr = format(date, "yyyy-MM-dd");
          const isExpanded = expandedDays.has(dateStr) || dayBlocks.length > 0;

          return (
            <Card key={dateStr}>
              <CardHeader 
                className="py-3 cursor-pointer"
                onClick={() => toggleDay(dateStr)}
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
                  <Badge variant="secondary">
                    {dayBlocks.length} block{dayBlocks.length !== 1 ? "s" : ""}
                  </Badge>
                </div>
              </CardHeader>
              {isExpanded && (
                <CardContent className="pt-0 space-y-2">
                  {dayBlocks.map(block => (
                    <BlockCard
                      key={block.id}
                      block={block}
                      onEdit={() => setEditingBlock(block)}
                      onDelete={() => onDeleteBlock(block.id)}
                    />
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

      <Dialog open={!!editingBlock} onOpenChange={(open) => !open && setEditingBlock(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Block</DialogTitle>
          </DialogHeader>
          {editingBlock && (
            <BlockForm
              initialData={{
                type: editingBlock.type,
                title: editingBlock.title,
                description: editingBlock.description || "",
                location: editingBlock.location || "",
                mapLink: editingBlock.mapLink || "",
                startTime: editingBlock.startTime ? format(new Date(editingBlock.startTime), "yyyy-MM-dd'T'HH:mm") : "",
                endTime: editingBlock.endTime ? format(new Date(editingBlock.endTime), "yyyy-MM-dd'T'HH:mm") : "",
                bufferBefore: editingBlock.bufferBefore || 0,
                bufferAfter: editingBlock.bufferAfter || 0,
                notes: editingBlock.notes || ""
              }}
              onSubmit={handleUpdateBlock}
              onCancel={() => setEditingBlock(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
