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

export default function ItineraryBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const [blocks, setBlocks] = useState<ItineraryBuilderBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [formDayDate, setFormDayDate] = useState(getTodayDate());
  const [formTitle, setFormTitle] = useState("");
  const [formBlockType, setFormBlockType] = useState("custom");
  const [formCategory, setFormCategory] = useState("logistics");
  const [formStartTime, setFormStartTime] = useState("");
  const [formDuration, setFormDuration] = useState("");

  // Drag state
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [draggedFromDay, setDraggedFromDay] = useState<string | null>(null);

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

  // Open modal with reset form
  const openModal = () => {
    setFormDayDate(sortedDays[0] || getTodayDate());
    setFormTitle("");
    setFormBlockType("custom");
    setFormCategory("logistics");
    setFormStartTime("");
    setFormDuration("");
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

  // Handle form submit
  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !formTitle.trim()) return;

    setIsSubmitting(true);
    try {
      const payload = {
        dayDate: formDayDate,
        sortOrder: getSortOrderForDay(formDayDate),
        blockType: formBlockType,
        category: formCategory,
        title: formTitle.trim(),
        startTime: formStartTime || undefined,
        duration: formDuration ? parseInt(formDuration, 10) : undefined,
        status: "open" as const,
      };

      await http.post(`/api/trips/${id}/itinerary/builder`, payload);
      console.log("[BG] block created");

      // Refetch blocks
      await loadBlocks();

      // Close modal
      setIsModalOpen(false);
    } catch (err) {
      console.error("[BG] Failed to create block:", err);
      alert("Failed to create block");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Drag handlers
  const handleDragStart = (e: React.DragEvent, blockId: string, dayDate: string) => {
    setDraggedBlockId(blockId);
    setDraggedFromDay(dayDate);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (e: React.DragEvent, targetBlockId: string, targetDayDate: string) => {
    e.preventDefault();

    // Only allow reorder within the same day
    if (!draggedBlockId || !draggedFromDay || draggedFromDay !== targetDayDate) {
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

    // POST reorder to server
    try {
      await http.post(`/api/trips/${id}/itinerary/builder/reorder`, {
        dayDate: targetDayDate,
        blockIds,
      });
      console.log("[BG] blocks reordered");

      // Re-fetch to ensure consistency
      await loadBlocks();
    } catch (err) {
      console.error("[BG] Failed to reorder blocks:", err);
      // Re-fetch to restore server state
      await loadBlocks();
    }
  };

  const handleDragEnd = () => {
    setDraggedBlockId(null);
    setDraggedFromDay(null);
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
            <button
              type="button"
              onClick={openModal}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
            >
              + Add Block
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Loading */}
        {loading && (
          <div className="text-center py-12 text-gray-500">
            Loading itinerary...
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
              onClick={openModal}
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
              return (
                <div key={dayDate} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                  {/* Day Header */}
                  <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <h2 className="font-semibold text-gray-900">
                        {formatDate(dayDate)}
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
                          draggable
                          onDragStart={(e) => handleDragStart(e, block.id, dayDate)}
                          onDragOver={handleDragOver}
                          onDrop={(e) => handleDrop(e, block.id, dayDate)}
                          onDragEnd={handleDragEnd}
                          className={`flex items-center px-4 py-3 hover:bg-gray-50 transition-colors cursor-grab ${
                            draggedBlockId === block.id ? "opacity-50" : ""
                          }`}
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

      {/* Create Block Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black bg-opacity-50"
            onClick={() => setIsModalOpen(false)}
          />

          {/* Modal */}
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Add New Block
            </h2>

            <form onSubmit={handleCreateBlock}>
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

              {/* Block Type */}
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

              {/* Category (read-only, auto-set by block type) */}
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

              {/* Start Time (optional) */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Time <span className="text-gray-400">(optional)</span>
                </label>
                <input
                  type="time"
                  value={formStartTime}
                  onChange={(e) => setFormStartTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Duration (optional) */}
              <div className="mb-6">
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
                  {isSubmitting ? "Creating..." : "Create Block"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
