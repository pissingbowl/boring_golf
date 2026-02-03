import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { http } from "@/lib/http";
import type { ItineraryBuilderBlock } from "@shared/domain";

// Category colors from the spec
const CATEGORY_COLORS: Record<string, string> = {
  meal: "#E67E22",
  golf: "#27AE60",
  transport: "#3498DB",
  lodging: "#9B59B6",
  activity: "#E91E63",
  logistics: "#607D8B",
};

// Category labels for display
const CATEGORY_LABELS: Record<string, string> = {
  meal: "Meal",
  golf: "Golf",
  transport: "Transport",
  lodging: "Lodging",
  activity: "Activity",
  logistics: "Logistics",
};

// Block type options for the create modal
const BLOCK_TYPE_OPTIONS: { value: string; label: string; category: string }[] = [
  // Meals
  { value: "breakfast", label: "Breakfast", category: "meal" },
  { value: "lunch", label: "Lunch", category: "meal" },
  { value: "dinner", label: "Dinner", category: "meal" },
  { value: "drinks", label: "Drinks", category: "meal" },
  // Golf
  { value: "tee_time", label: "Tee Time", category: "golf" },
  { value: "range", label: "Range / Practice", category: "golf" },
  // Transport
  { value: "travel", label: "Travel", category: "transport" },
  { value: "shuttle", label: "Shuttle", category: "transport" },
  // Lodging
  { value: "check_in", label: "Check In", category: "lodging" },
  { value: "check_out", label: "Check Out", category: "lodging" },
  // Activity
  { value: "spa", label: "Spa", category: "activity" },
  { value: "pool", label: "Pool", category: "activity" },
  // Logistics
  { value: "group_meeting", label: "Group Meeting", category: "logistics" },
  { value: "free_time", label: "Free Time", category: "logistics" },
  { value: "custom", label: "Custom", category: "logistics" },
];

// Status display
const STATUS_DISPLAY: Record<string, { label: string; color: string }> = {
  open: { label: "Open", color: "#6B7280" },
  soft: { label: "Soft", color: "#D97706" },
  locked: { label: "Locked", color: "#DC2626" },
};

function formatTime(time: string | undefined): string {
  if (!time) return "—";
  const [hours, minutes] = time.split(":");
  const h = parseInt(hours, 10);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${minutes} ${ampm}`;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// Get today's date in YYYY-MM-DD format
function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

// Truncate title for display
function truncateTitle(title: string, maxLen = 20): string {
  if (title.length <= maxLen) return title;
  return title.slice(0, maxLen - 1) + "…";
}

// Generate undo description text
function getUndoDescription(entry: UndoEntry | null, blocks: ItineraryBuilderBlock[]): string | null {
  if (!entry) return null;
  switch (entry.type) {
    case "reorder":
      return `reordered ${formatDate(entry.dayDate)}`;
    case "move": {
      const block = blocks.find((b) => b.id === entry.blockId);
      const title = block ? truncateTitle(block.title) : "block";
      return `moved "${title}" from ${formatDate(entry.previousDayDate)}`;
    }
    case "create": {
      const block = blocks.find((b) => b.id === entry.blockId);
      const title = block ? truncateTitle(block.title) : "block";
      return `created "${title}"`;
    }
    case "edit": {
      const title = truncateTitle(entry.previousData.title || "block");
      return `edited "${title}"`;
    }
    case "delete":
      return `deleted "${truncateTitle(entry.deletedBlock.title)}"`;
    default:
      return null;
  }
}

// Scroll to element by id (smooth scroll)
function scrollToElement(id: string): void {
  // Small delay to allow DOM to update after state change
  setTimeout(() => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, 100);
}

// Undo entry types
type UndoEntry =
  | {
      type: "reorder";
      dayDate: string;
      previousBlockIds: string[];
    }
  | {
      type: "move";
      blockId: string;
      previousDayDate: string;
      previousSortOrder: number;
    }
  | {
      type: "create";
      blockId: string;
    }
  | {
      type: "edit";
      blockId: string;
      previousData: Partial<ItineraryBuilderBlock>;
    }
  | {
      type: "delete";
      deletedBlock: ItineraryBuilderBlock;
    };

export default function ItineraryBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const [blocks, setBlocks] = useState<ItineraryBuilderBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingBlock, setEditingBlock] = useState<ItineraryBuilderBlock | null>(null);

  // Form state
  const [formDayDate, setFormDayDate] = useState(getTodayDate());
  const [formTitle, setFormTitle] = useState("");
  const [formBlockType, setFormBlockType] = useState("custom");
  const [formCategory, setFormCategory] = useState("logistics");
  const [formStartTime, setFormStartTime] = useState("");
  const [formDuration, setFormDuration] = useState("");
  const [formLocation, setFormLocation] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formStatus, setFormStatus] = useState<"open" | "soft" | "locked">("open");

  // Drag state
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [draggedFromDay, setDraggedFromDay] = useState<string | null>(null);
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);

  // Delete state
  const [deletingBlockId, setDeletingBlockId] = useState<string | null>(null);

  // Undo state
  const [lastUndo, setLastUndo] = useState<UndoEntry | null>(null);
  const [isUndoing, setIsUndoing] = useState(false);
  const [undoMessage, setUndoMessage] = useState<string | null>(null);

  const loadBlocks = async () => {
    if (!id) return;
    try {
      const data = await http.get<ItineraryBuilderBlock[]>(
        `/api/trips/${id}/itinerary/builder`
      );
      // Sort by dayDate asc, then sortOrder asc
      const sorted = [...data].sort((a, b) => {
        if (a.dayDate !== b.dayDate) {
          return a.dayDate.localeCompare(b.dayDate);
        }
        return a.sortOrder - b.sortOrder;
      });
      setBlocks(sorted);
      setError(null);
      console.log("[BG] builder blocks loaded", sorted.length);
    } catch (err) {
      console.error("[BG] Failed to load itinerary blocks:", err);
      setError(err instanceof Error ? err.message : "Failed to load itinerary");
      setBlocks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    loadBlocks();
  }, [id]);

  // Group blocks by dayDate
  const blocksByDay = blocks.reduce((acc, block) => {
    const day = block.dayDate;
    if (!acc[day]) {
      acc[day] = [];
    }
    acc[day].push(block);
    return acc;
  }, {} as Record<string, ItineraryBuilderBlock[]>);

  // Sort days chronologically
  const sortedDays = Object.keys(blocksByDay).sort();

  // Open modal for creating a new block
  const openCreateModal = () => {
    setEditingBlock(null);
    setFormDayDate(sortedDays[0] || getTodayDate());
    setFormTitle("");
    setFormBlockType("custom");
    setFormCategory("logistics");
    setFormStartTime("");
    setFormDuration("");
    setFormLocation("");
    setFormNotes("");
    setFormStatus("open");
    setIsModalOpen(true);
  };

  // Open modal for editing an existing block
  const openEditModal = (block: ItineraryBuilderBlock) => {
    setEditingBlock(block);
    setFormDayDate(block.dayDate);
    setFormTitle(block.title);
    setFormBlockType(block.blockType);
    setFormCategory(block.category);
    setFormStartTime(block.startTime || "");
    setFormDuration(block.duration ? String(block.duration) : "");
    setFormLocation(block.location || "");
    setFormNotes(block.notes || "");
    setFormStatus(block.status as "open" | "soft" | "locked");
    setIsModalOpen(true);
  };

  // Handle block type change - auto-set category
  const handleBlockTypeChange = (value: string) => {
    setFormBlockType(value);
    const option = BLOCK_TYPE_OPTIONS.find((o) => o.value === value);
    if (option) {
      setFormCategory(option.category);
    }
  };

  // Calculate sortOrder for new block (last in day)
  const getSortOrderForDay = (dayDate: string): number => {
    const dayBlocks = blocksByDay[dayDate] || [];
    if (dayBlocks.length === 0) return 0;
    return Math.max(...dayBlocks.map((b) => b.sortOrder)) + 1;
  };

  // Handle form submit (create or edit)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !formTitle.trim()) return;

    setIsSubmitting(true);
    setActionError(null);
    try {
      if (editingBlock) {
        // Store previous data for undo
        const previousData: Partial<ItineraryBuilderBlock> = {
          dayDate: editingBlock.dayDate,
          title: editingBlock.title,
          startTime: editingBlock.startTime,
          duration: editingBlock.duration,
          location: editingBlock.location,
          notes: editingBlock.notes,
          status: editingBlock.status,
        };

        // Edit mode - PATCH existing block
        const payload: Record<string, unknown> = {
          dayDate: formDayDate,
          title: formTitle.trim(),
          startTime: formStartTime || undefined,
          duration: formDuration ? parseInt(formDuration, 10) : undefined,
          location: formLocation || undefined,
          notes: formNotes || undefined,
          status: formStatus,
        };

        await http.patch(`/api/itinerary/builder/${editingBlock.id}`, payload);
        console.log("[BG] block updated");

        // Store undo entry on success
        setLastUndo({
          type: "edit",
          blockId: editingBlock.id,
          previousData,
        });

        // Refetch blocks and scroll to edited block
        await loadBlocks();
        scrollToElement(`block-${editingBlock.id}`);
      } else {
        // Create mode - POST new block
        const payload = {
          dayDate: formDayDate,
          sortOrder: getSortOrderForDay(formDayDate),
          blockType: formBlockType,
          category: formCategory,
          title: formTitle.trim(),
          startTime: formStartTime || undefined,
          duration: formDuration ? parseInt(formDuration, 10) : undefined,
          location: formLocation || undefined,
          notes: formNotes || undefined,
          status: "open" as const,
        };

        const created = await http.post<ItineraryBuilderBlock>(`/api/trips/${id}/itinerary/builder`, payload);
        console.log("[BG] block created");

        // Store undo entry on success
        setLastUndo({
          type: "create",
          blockId: created.id,
        });

        // Refetch blocks and scroll to new block
        await loadBlocks();
        scrollToElement(`block-${created.id}`);
      }

      // Close modal
      setIsModalOpen(false);
    } catch (err) {
      console.error(editingBlock ? "[BG] Failed to update block:" : "[BG] Failed to create block:", err);
      const message = err instanceof Error ? err.message : "Unknown error";
      setActionError(editingBlock ? `Failed to update block: ${message}` : `Failed to create block: ${message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Drag handlers - disabled when modal is open
  const handleDragStart = (e: React.DragEvent, blockId: string, dayDate: string) => {
    if (isModalOpen) {
      e.preventDefault();
      return;
    }
    setDraggedBlockId(blockId);
    setDraggedFromDay(dayDate);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (isModalOpen) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (e: React.DragEvent, targetBlockId: string | null, targetDayDate: string) => {
    e.preventDefault();
    setDragOverDay(null);

    // Disable drag when modal is open
    if (isModalOpen) {
      setDraggedBlockId(null);
      setDraggedFromDay(null);
      return;
    }

    if (!draggedBlockId || !draggedFromDay) {
      setDraggedBlockId(null);
      setDraggedFromDay(null);
      return;
    }

    // Don't do anything if dropping on itself
    if (draggedBlockId === targetBlockId) {
      setDraggedBlockId(null);
      setDraggedFromDay(null);
      return;
    }

    // Cross-day move
    if (draggedFromDay !== targetDayDate) {
      // Calculate target sort order
      const targetDayBlocks = blocksByDay[targetDayDate] || [];
      let targetSortOrder: number;

      if (targetBlockId) {
        // Dropping on a specific block - insert at that position
        const targetIndex = targetDayBlocks.findIndex((b) => b.id === targetBlockId);
        targetSortOrder = targetIndex >= 0 ? targetIndex : targetDayBlocks.length;
      } else {
        // Dropping on day header/empty area - append to end
        targetSortOrder = targetDayBlocks.length;
      }

      // Find the dragged block for optimistic update
      const draggedBlock = blocks.find((b) => b.id === draggedBlockId);
      if (!draggedBlock) {
        setDraggedBlockId(null);
        setDraggedFromDay(null);
        return;
      }

      // Optimistic update: move block to new day
      const previousBlocks = [...blocks];
      const updatedBlocks = blocks
        .map((block) => {
          if (block.id === draggedBlockId) {
            return { ...block, dayDate: targetDayDate, sortOrder: targetSortOrder };
          }
          // Adjust sort orders in source day
          if (block.dayDate === draggedFromDay && block.sortOrder > draggedBlock.sortOrder) {
            return { ...block, sortOrder: block.sortOrder - 1 };
          }
          // Adjust sort orders in target day
          if (block.dayDate === targetDayDate && block.sortOrder >= targetSortOrder) {
            return { ...block, sortOrder: block.sortOrder + 1 };
          }
          return block;
        })
        .sort((a, b) => {
          if (a.dayDate !== b.dayDate) return a.dayDate.localeCompare(b.dayDate);
          return a.sortOrder - b.sortOrder;
        });
      setBlocks(updatedBlocks);

      // Clear drag state
      setDraggedBlockId(null);
      setDraggedFromDay(null);

      // Store previous position for undo
      const previousDayDate = draggedBlock.dayDate;
      const previousSortOrder = draggedBlock.sortOrder;

      // POST move to server
      try {
        await http.post(`/api/itinerary/builder/${draggedBlockId}/move`, {
          newDayDate: targetDayDate,
          newSortOrder: targetSortOrder,
        });
        console.log("[BG] block moved to different day");

        // Store undo entry on success
        setLastUndo({
          type: "move",
          blockId: draggedBlockId,
          previousDayDate,
          previousSortOrder,
        });

        // Re-fetch to ensure consistency and scroll to new day
        await loadBlocks();
        scrollToElement(`day-${targetDayDate}`);
      } catch (err) {
        console.error("[BG] Failed to move block:", err);
        const message = err instanceof Error ? err.message : "Unknown error";
        setActionError(`Failed to move block: ${message}`);
        // Rollback optimistic update
        setBlocks(previousBlocks);
      }
      return;
    }

    // Same-day reorder (existing logic)
    if (!targetBlockId) {
      setDraggedBlockId(null);
      setDraggedFromDay(null);
      return;
    }

    // Get current day's blocks
    const dayBlocks = blocksByDay[targetDayDate] || [];
    const draggedIndex = dayBlocks.findIndex((b) => b.id === draggedBlockId);
    const targetIndex = dayBlocks.findIndex((b) => b.id === targetBlockId);

    if (draggedIndex === -1 || targetIndex === -1) {
      setDraggedBlockId(null);
      setDraggedFromDay(null);
      return;
    }

    // Reorder blocks locally
    const reordered = [...dayBlocks];
    const [removed] = reordered.splice(draggedIndex, 1);
    reordered.splice(targetIndex, 0, removed);

    // Get new block order (ids only)
    const blockIds = reordered.map((b) => b.id);

    // Update local state immediately for responsive UI
    const updatedBlocks = blocks.map((block) => {
      if (block.dayDate !== targetDayDate) return block;
      const newIndex = blockIds.indexOf(block.id);
      return { ...block, sortOrder: newIndex };
    });
    setBlocks(updatedBlocks.sort((a, b) => {
      if (a.dayDate !== b.dayDate) return a.dayDate.localeCompare(b.dayDate);
      return a.sortOrder - b.sortOrder;
    }));

    // Clear drag state
    setDraggedBlockId(null);
    setDraggedFromDay(null);

    // Store undo entry before reorder (use original order)
    const previousBlockIds = dayBlocks.map((b) => b.id);

    // POST reorder to server
    try {
      await http.post(`/api/trips/${id}/itinerary/builder/reorder`, {
        dayDate: targetDayDate,
        blockIds,
      });
      console.log("[BG] blocks reordered");

      // Store undo entry on success
      setLastUndo({
        type: "reorder",
        dayDate: targetDayDate,
        previousBlockIds,
      });

      // Re-fetch to ensure consistency
      await loadBlocks();
    } catch (err) {
      console.error("[BG] Failed to reorder blocks:", err);
      const message = err instanceof Error ? err.message : "Unknown error";
      setActionError(`Failed to reorder blocks: ${message}`);
      // Re-fetch to restore server state (rollback optimistic update)
      await loadBlocks();
    }
  };

  const handleDragEnd = () => {
    setDraggedBlockId(null);
    setDraggedFromDay(null);
    setDragOverDay(null);
  };

  // Day-level drag handlers for cross-day drops
  const handleDayDragOver = (e: React.DragEvent, dayDate: string) => {
    if (isModalOpen || !draggedBlockId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverDay !== dayDate) {
      setDragOverDay(dayDate);
    }
  };

  const handleDayDragLeave = (e: React.DragEvent) => {
    // Only clear if leaving the day container entirely
    const relatedTarget = e.relatedTarget as HTMLElement;
    if (!relatedTarget || !e.currentTarget.contains(relatedTarget)) {
      setDragOverDay(null);
    }
  };

  const handleDayDrop = (e: React.DragEvent, dayDate: string) => {
    // Drop on day header or empty area - append to end
    handleDrop(e, null, dayDate);
  };

  // Delete block handler
  const handleDelete = async (block: ItineraryBuilderBlock) => {
    // Confirmation dialog
    const confirmed = window.confirm(
      `Are you sure you want to delete "${block.title}"?\n\nThis action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingBlockId(block.id);
    setActionError(null);

    // Optimistic removal
    const previousBlocks = [...blocks];
    const updatedBlocks = blocks
      .filter((b) => b.id !== block.id)
      .map((b) => {
        // Adjust sort orders for blocks in the same day after the deleted block
        if (b.dayDate === block.dayDate && b.sortOrder > block.sortOrder) {
          return { ...b, sortOrder: b.sortOrder - 1 };
        }
        return b;
      });
    setBlocks(updatedBlocks);

    try {
      await http.delete(`/api/itinerary/builder/${block.id}`);
      console.log("[BG] block deleted:", block.id);

      // Store undo entry on success (with full block data to recreate)
      setLastUndo({
        type: "delete",
        deletedBlock: block,
      });
    } catch (err) {
      console.error("[BG] Failed to delete block:", err);
      const message = err instanceof Error ? err.message : "Unknown error";
      setActionError(`Failed to delete block: ${message}`);
      // Rollback
      setBlocks(previousBlocks);
    } finally {
      setDeletingBlockId(null);
    }
  };

  // Undo handler
  const handleUndo = async () => {
    if (!lastUndo || isUndoing || isModalOpen) return;

    setIsUndoing(true);
    setActionError(null);

    try {
      switch (lastUndo.type) {
        case "reorder": {
          // Restore previous block order by calling reorder endpoint
          await http.post(`/api/trips/${id}/itinerary/builder/reorder`, {
            dayDate: lastUndo.dayDate,
            blockIds: lastUndo.previousBlockIds,
          });
          console.log("[BG] undo reorder");
          break;
        }
        case "move": {
          // Move block back to previous day/position
          await http.post(`/api/itinerary/builder/${lastUndo.blockId}/move`, {
            newDayDate: lastUndo.previousDayDate,
            newSortOrder: lastUndo.previousSortOrder,
          });
          console.log("[BG] undo move");
          break;
        }
        case "create": {
          // Delete the created block
          await http.delete(`/api/itinerary/builder/${lastUndo.blockId}`);
          console.log("[BG] undo create (deleted block)");
          break;
        }
        case "edit": {
          // PATCH back the old fields
          await http.patch(`/api/itinerary/builder/${lastUndo.blockId}`, lastUndo.previousData);
          console.log("[BG] undo edit");
          break;
        }
        case "delete": {
          // Re-create the deleted block
          const { deletedBlock } = lastUndo;
          const payload = {
            dayDate: deletedBlock.dayDate,
            sortOrder: deletedBlock.sortOrder,
            blockType: deletedBlock.blockType,
            category: deletedBlock.category,
            title: deletedBlock.title,
            startTime: deletedBlock.startTime || undefined,
            duration: deletedBlock.duration || undefined,
            location: deletedBlock.location || undefined,
            notes: deletedBlock.notes || undefined,
            status: deletedBlock.status,
          };
          await http.post(`/api/trips/${id}/itinerary/builder`, payload);
          console.log("[BG] undo delete (recreated block)");
          break;
        }
      }

      // Reload blocks to get current server state
      await loadBlocks();

      // Clear undo entry and show success message
      setLastUndo(null);
      setUndoMessage("Undid last change.");
      setTimeout(() => setUndoMessage(null), 2000);
    } catch (err) {
      console.error("[BG] Failed to undo:", err);
      const message = err instanceof Error ? err.message : "Unknown error";
      setActionError(`Failed to undo: ${message}`);
      // Reload to restore server state
      await loadBlocks();
    } finally {
      setIsUndoing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <Link
              to={`/trip/${id}`}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              ← Back to Trip
            </Link>
            <h1 className="text-2xl font-bold text-gray-900 mt-1">
              Itinerary Builder
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">
              {blocks.length} block{blocks.length !== 1 ? "s" : ""}
            </span>
            <div className="flex flex-col items-end">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!lastUndo || isUndoing || isModalOpen}
                className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUndoing ? "Undoing..." : "Undo"}
              </button>
              {lastUndo && !isUndoing && (
                <span className="text-xs text-gray-400 mt-1">
                  {getUndoDescription(lastUndo, blocks)}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
            >
              + Add Block
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Action Error Banner */}
        {actionError && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center justify-between">
            <span className="text-red-700">{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-red-500 hover:text-red-700 font-medium text-sm"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Undo Success Banner */}
        {undoMessage && (
          <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center justify-between">
            <span className="text-green-700">{undoMessage}</span>
            <button
              type="button"
              onClick={() => setUndoMessage(null)}
              className="text-green-500 hover:text-green-700 font-medium text-sm"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mb-3" />
            <p className="text-gray-500">Loading itinerary...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            {error}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && blocks.length === 0 && (
          <div className="text-center py-16 bg-white rounded-lg border border-gray-200">
            <div className="text-gray-400 text-5xl mb-4">📅</div>
            <p className="text-gray-700 font-medium text-lg">No itinerary blocks yet</p>
            <p className="text-gray-500 text-sm mt-2 mb-6">
              Start building your trip schedule by adding events.
            </p>
            <button
              type="button"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              onClick={openCreateModal}
            >
              + Create first block
            </button>
          </div>
        )}

        {/* Day groups */}
        {!loading && !error && sortedDays.length > 0 && (
          <div className="space-y-6">
            {sortedDays.map((dayDate) => {
              const dayBlocks = blocksByDay[dayDate];
              const isDragOver = dragOverDay === dayDate && draggedFromDay !== dayDate;
              return (
                <div
                  key={dayDate}
                  id={`day-${dayDate}`}
                  className={`bg-white rounded-lg shadow-sm border overflow-hidden transition-colors ${
                    isDragOver
                      ? "border-blue-400 ring-2 ring-blue-200"
                      : "border-gray-200"
                  }`}
                  onDragOver={(e) => handleDayDragOver(e, dayDate)}
                  onDragLeave={handleDayDragLeave}
                  onDrop={(e) => handleDayDrop(e, dayDate)}
                >
                  {/* Day Header */}
                  <div className={`px-4 py-3 border-b transition-colors ${
                    isDragOver ? "bg-blue-50 border-blue-200" : "bg-gray-50 border-gray-200"
                  }`}>
                    <div className="flex items-center justify-between">
                      <h2 className="font-semibold text-gray-900">
                        {formatDate(dayDate)}
                        {isDragOver && (
                          <span className="ml-2 text-sm font-normal text-blue-600">
                            Drop here to move
                          </span>
                        )}
                      </h2>
                      <span className="text-sm text-gray-500">
                        {dayBlocks.length} event{dayBlocks.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>

                  {/* Block rows */}
                  <div className="divide-y divide-gray-100">
                    {dayBlocks.map((block) => {
                      const categoryColor = CATEGORY_COLORS[block.category] || "#6B7280";
                      const categoryLabel = CATEGORY_LABELS[block.category] || block.category;
                      const statusInfo = STATUS_DISPLAY[block.status] || STATUS_DISPLAY.open;

                      return (
                        <div
                          key={block.id}
                          id={`block-${block.id}`}
                          draggable={!isModalOpen}
                          onDragStart={(e) => handleDragStart(e, block.id, dayDate)}
                          onDragOver={handleDragOver}
                          onDrop={(e) => handleDrop(e, block.id, dayDate)}
                          onDragEnd={handleDragEnd}
                          className={`flex items-center px-4 py-3 hover:bg-gray-50 transition-colors ${
                            isModalOpen ? "cursor-default" : "cursor-grab"
                          } ${draggedBlockId === block.id ? "opacity-50" : ""}`}
                        >
                          {/* Time (left) */}
                          <div className="w-20 flex-shrink-0 text-sm font-medium text-gray-600">
                            {formatTime(block.startTime)}
                          </div>

                          {/* Title (middle) */}
                          <div className="flex-1 min-w-0 px-3">
                            <span className="font-medium text-gray-900">
                              {block.title}
                            </span>
                          </div>

                          {/* Pills (category + status) */}
                          <div className="flex items-center gap-2 flex-shrink-0 px-3">
                            <span
                              className="text-xs px-2 py-0.5 rounded-full font-medium"
                              style={{
                                backgroundColor: categoryColor + "20",
                                color: categoryColor,
                              }}
                            >
                              {categoryLabel}
                            </span>
                            <span
                              className="text-xs px-2 py-0.5 rounded-full font-medium"
                              style={{
                                backgroundColor: statusInfo.color + "20",
                                color: statusInfo.color,
                              }}
                            >
                              {statusInfo.label}
                            </span>
                          </div>

                          {/* Location (right) */}
                          <div className="w-40 flex-shrink-0 text-right text-sm text-gray-500 truncate">
                            {block.location || ""}
                          </div>

                          {/* Edit button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(block);
                            }}
                            disabled={deletingBlockId === block.id}
                            className="ml-3 px-2 py-1 text-xs text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Edit
                          </button>

                          {/* Delete button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(block);
                            }}
                            disabled={deletingBlockId === block.id}
                            className="ml-1 px-2 py-1 text-xs text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {deletingBlockId === block.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create/Edit Block Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black bg-opacity-50"
            onClick={() => setIsModalOpen(false)}
          />

          {/* Modal */}
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {editingBlock ? "Edit Block" : "Add New Block"}
            </h2>

            <form onSubmit={handleSubmit}>
              {/* Day */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Day
                </label>
                <input
                  type="date"
                  value={formDayDate}
                  onChange={(e) => setFormDayDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              {/* Title */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g., Morning Tee Time"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              {/* Block Type - only show in create mode */}
              {!editingBlock && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Block Type
                  </label>
                  <select
                    value={formBlockType}
                    onChange={(e) => handleBlockTypeChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {BLOCK_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Category - only show in create mode */}
              {!editingBlock && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="meal">Meal</option>
                    <option value="golf">Golf</option>
                    <option value="transport">Transport</option>
                    <option value="lodging">Lodging</option>
                    <option value="activity">Activity</option>
                    <option value="logistics">Logistics</option>
                  </select>
                </div>
              )}

              {/* Start Time (optional) */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Time <span className="text-gray-400">(optional)</span>
                </label>
                <input
                  type="text"
                  value={formStartTime}
                  onChange={(e) => setFormStartTime(e.target.value)}
                  placeholder="e.g., 8:30 AM or 14:00"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Duration (optional) */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Duration (minutes) <span className="text-gray-400">(optional)</span>
                </label>
                <input
                  type="number"
                  value={formDuration}
                  onChange={(e) => setFormDuration(e.target.value)}
                  placeholder="e.g., 60"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Location (optional) */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Location <span className="text-gray-400">(optional)</span>
                </label>
                <input
                  type="text"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  placeholder="e.g., Pinehurst Resort"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Notes (optional) */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes <span className="text-gray-400">(optional)</span>
                </label>
                <textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Additional notes..."
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Status - show in edit mode */}
              {editingBlock && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as "open" | "soft" | "locked")}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="open">Open</option>
                    <option value="soft">Soft</option>
                    <option value="locked">Locked</option>
                  </select>
                </div>
              )}

              {/* Buttons */}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? (editingBlock ? "Saving..." : "Creating...")
                    : (editingBlock ? "Save Changes" : "Create Block")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
