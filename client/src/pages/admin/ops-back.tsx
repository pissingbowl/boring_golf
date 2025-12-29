import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import AdminLayout from "./layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Terminal, 
  Plus, 
  MapPin, 
  Building2, 
  BookOpen, 
  Sparkles, 
  Lightbulb, 
  Quote,
  Trash2,
  Edit3,
  Power,
  Database,
  Activity,
  Clock,
  Check,
  X
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface KnowledgeEntry {
  id: string;
  category: "course" | "city" | "history" | "easter_egg" | "tip" | "quote";
  title: string;
  content: string;
  relatedEntityId?: string;
  tags?: string[];
  isActive: boolean;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

interface OpsBackStats {
  totalEntries: number;
  byCategory: {
    course: number;
    city: number;
    history: number;
    easter_egg: number;
    tip: number;
    quote: number;
  };
  activeEntries: number;
  inactiveEntries: number;
}

const categoryIcons = {
  course: MapPin,
  city: Building2,
  history: BookOpen,
  easter_egg: Sparkles,
  tip: Lightbulb,
  quote: Quote,
};

const categoryColors = {
  course: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  city: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  history: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  easter_egg: "bg-purple-500/10 text-purple-400 border-purple-500/30",
  tip: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
  quote: "bg-rose-500/10 text-rose-400 border-rose-500/30",
};

function CategoryCard({ 
  category, 
  count, 
  isSelected,
  onClick 
}: { 
  category: keyof typeof categoryIcons; 
  count: number;
  isSelected: boolean;
  onClick: () => void;
}) {
  const Icon = categoryIcons[category];
  const displayName = category === "easter_egg" ? "Easter Eggs" : 
    category.charAt(0).toUpperCase() + category.slice(1) + "s";
  
  return (
    <button
      onClick={onClick}
      className={`relative p-4 rounded-lg border transition-all ${
        isSelected 
          ? "bg-gray-800 border-green-500 ring-1 ring-green-500/50" 
          : "bg-gray-900 border-gray-700 hover:border-gray-600"
      }`}
      data-testid={`button-category-${category}`}
    >
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-md ${categoryColors[category]}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="text-left">
          <p className="text-sm font-medium text-gray-200">{displayName}</p>
          <p className="text-xs text-gray-500">{count} entries</p>
        </div>
      </div>
      {isSelected && (
        <div className="absolute top-2 right-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        </div>
      )}
    </button>
  );
}

function EntryCard({ 
  entry, 
  onEdit, 
  onDelete, 
  onToggleActive 
}: { 
  entry: KnowledgeEntry; 
  onEdit: () => void;
  onDelete: () => void;
  onToggleActive: () => void;
}) {
  const Icon = categoryIcons[entry.category];
  
  return (
    <div className={`p-4 rounded-lg border bg-gray-900 border-gray-800 ${!entry.isActive ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className={`p-2 rounded-md shrink-0 ${categoryColors[entry.category]}`}>
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-medium text-gray-100 truncate">{entry.title}</h4>
              {!entry.isActive && (
                <Badge variant="outline" className="text-xs border-yellow-500/50 text-yellow-500">
                  Inactive
                </Badge>
              )}
            </div>
            <p className="text-sm text-gray-400 mt-1 line-clamp-2">{entry.content}</p>
            {entry.tags && entry.tags.length > 0 && (
              <div className="flex gap-1 mt-2 flex-wrap">
                {entry.tags.map((tag) => (
                  <span 
                    key={tag} 
                    className="text-xs px-2 py-0.5 rounded-full bg-gray-800 text-gray-400"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-1 shrink-0">
          <Button 
            size="icon" 
            variant="ghost" 
            onClick={onToggleActive}
            data-testid={`button-toggle-entry-${entry.id}`}
          >
            <Power className="w-4 h-4" />
          </Button>
          <Button 
            size="icon" 
            variant="ghost" 
            onClick={onEdit}
            data-testid={`button-edit-entry-${entry.id}`}
          >
            <Edit3 className="w-4 h-4" />
          </Button>
          <Button 
            size="icon" 
            variant="ghost" 
            onClick={onDelete}
            data-testid={`button-delete-entry-${entry.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function EntryForm({ 
  entry, 
  onSave, 
  onCancel,
  isPending 
}: { 
  entry?: KnowledgeEntry; 
  onSave: (data: Partial<KnowledgeEntry>) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [formData, setFormData] = useState({
    category: entry?.category || "course" as const,
    title: entry?.title || "",
    content: entry?.content || "",
    relatedEntityId: entry?.relatedEntityId || "",
    tags: entry?.tags?.join(", ") || "",
    isActive: entry?.isActive ?? true,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      category: formData.category,
      title: formData.title,
      content: formData.content,
      relatedEntityId: formData.relatedEntityId || undefined,
      tags: formData.tags ? formData.tags.split(",").map(t => t.trim()).filter(Boolean) : undefined,
      isActive: formData.isActive,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Category</Label>
        <Select 
          value={formData.category} 
          onValueChange={(v) => setFormData(p => ({ ...p, category: v as typeof formData.category }))}
        >
          <SelectTrigger data-testid="select-category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="course">Course</SelectItem>
            <SelectItem value="city">City</SelectItem>
            <SelectItem value="history">History</SelectItem>
            <SelectItem value="easter_egg">Easter Egg</SelectItem>
            <SelectItem value="tip">Tip</SelectItem>
            <SelectItem value="quote">Quote</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Title</Label>
        <Input
          value={formData.title}
          onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))}
          placeholder="Entry title..."
          className="bg-gray-800 border-gray-700"
          data-testid="input-entry-title"
        />
      </div>

      <div className="space-y-2">
        <Label>Content</Label>
        <Textarea
          value={formData.content}
          onChange={(e) => setFormData(p => ({ ...p, content: e.target.value }))}
          placeholder="Entry content..."
          className="bg-gray-800 border-gray-700 min-h-[120px]"
          data-testid="input-entry-content"
        />
      </div>

      <div className="space-y-2">
        <Label>Related Entity ID (optional)</Label>
        <Input
          value={formData.relatedEntityId}
          onChange={(e) => setFormData(p => ({ ...p, relatedEntityId: e.target.value }))}
          placeholder="e.g., course-pinehurst-2"
          className="bg-gray-800 border-gray-700 font-mono text-sm"
          data-testid="input-entity-id"
        />
      </div>

      <div className="space-y-2">
        <Label>Tags (comma-separated)</Label>
        <Input
          value={formData.tags}
          onChange={(e) => setFormData(p => ({ ...p, tags: e.target.value }))}
          placeholder="tag1, tag2, tag3"
          className="bg-gray-800 border-gray-700"
          data-testid="input-tags"
        />
      </div>

      <div className="flex items-center gap-2">
        <Switch
          checked={formData.isActive}
          onCheckedChange={(v) => setFormData(p => ({ ...p, isActive: v }))}
          data-testid="switch-active"
        />
        <Label>Active</Label>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} data-testid="button-cancel-entry">
          Cancel
        </Button>
        <Button type="submit" disabled={isPending || !formData.title || !formData.content} data-testid="button-save-entry">
          {isPending ? "Saving..." : (entry ? "Update Entry" : "Create Entry")}
        </Button>
      </div>
    </form>
  );
}

export default function OpsBack() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<KnowledgeEntry | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const { data: stats, isLoading: statsLoading } = useQuery<OpsBackStats>({
    queryKey: ["/api/admin/ops-back/stats"],
  });

  const { data: entries, isLoading: entriesLoading } = useQuery<KnowledgeEntry[]>({
    queryKey: ["/api/admin/ops-back/entries"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: Partial<KnowledgeEntry>) => {
      return apiRequest("POST", "/api/admin/ops-back/entries", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ops-back/entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ops-back/stats"] });
      setIsCreateDialogOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<KnowledgeEntry> & { id: string }) => {
      return apiRequest("PATCH", `/api/admin/ops-back/entries/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ops-back/entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ops-back/stats"] });
      setIsEditDialogOpen(false);
      setEditingEntry(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/admin/ops-back/entries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ops-back/entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/ops-back/stats"] });
    },
  });

  const filteredEntries = selectedCategory 
    ? entries?.filter(e => e.category === selectedCategory)
    : entries;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/10 border border-green-500/30">
              <Terminal className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white font-mono" data-testid="text-ops-back-title">
                OPS_BACK
              </h1>
              <p className="text-gray-500 text-sm font-mono">
                Control Room // Knowledge Base Management
              </p>
            </div>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-green-600" data-testid="button-create-entry">
                <Plus className="w-4 h-4 mr-2" />
                New Entry
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-gray-900 border-gray-800 max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-white">Create Knowledge Entry</DialogTitle>
              </DialogHeader>
              <EntryForm 
                onSave={(data) => createMutation.mutate(data)}
                onCancel={() => setIsCreateDialogOpen(false)}
                isPending={createMutation.isPending}
              />
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 rounded-lg bg-gray-950 border border-gray-800">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-900">
            <Database className="w-5 h-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500 font-mono">TOTAL ENTRIES</p>
              {statsLoading ? (
                <Skeleton className="h-6 w-10 mt-1" />
              ) : (
                <p className="text-xl font-bold text-white font-mono" data-testid="text-total-entries">
                  {stats?.totalEntries || 0}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-900">
            <Activity className="w-5 h-5 text-green-400" />
            <div>
              <p className="text-xs text-gray-500 font-mono">ACTIVE</p>
              {statsLoading ? (
                <Skeleton className="h-6 w-10 mt-1" />
              ) : (
                <p className="text-xl font-bold text-green-400 font-mono" data-testid="text-active-entries">
                  {stats?.activeEntries || 0}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-900">
            <Clock className="w-5 h-5 text-yellow-400" />
            <div>
              <p className="text-xs text-gray-500 font-mono">INACTIVE</p>
              {statsLoading ? (
                <Skeleton className="h-6 w-10 mt-1" />
              ) : (
                <p className="text-xl font-bold text-yellow-400 font-mono" data-testid="text-inactive-entries">
                  {stats?.inactiveEntries || 0}
                </p>
              )}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-gray-400 mb-3 font-mono uppercase tracking-wider">
            Categories
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`p-4 rounded-lg border transition-all ${
                selectedCategory === null 
                  ? "bg-gray-800 border-green-500 ring-1 ring-green-500/50" 
                  : "bg-gray-900 border-gray-700 hover:border-gray-600"
              }`}
              data-testid="button-category-all"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-gray-700">
                  <Database className="w-4 h-4 text-gray-300" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-gray-200">All</p>
                  <p className="text-xs text-gray-500">{stats?.totalEntries || 0} entries</p>
                </div>
              </div>
              {selectedCategory === null && (
                <div className="absolute top-2 right-2">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                </div>
              )}
            </button>
            
            {(["course", "city", "history", "easter_egg", "tip", "quote"] as const).map((cat) => (
              <CategoryCard
                key={cat}
                category={cat}
                count={stats?.byCategory[cat] || 0}
                isSelected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
              />
            ))}
          </div>
        </div>

        <Card className="bg-gray-950 border-gray-800">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4">
            <CardTitle className="text-white font-mono text-lg">
              {selectedCategory 
                ? `${selectedCategory === "easter_egg" ? "Easter Eggs" : selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1) + "s"}`
                : "All Entries"
              }
            </CardTitle>
            {selectedCategory && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setSelectedCategory(null)}
                className="text-gray-400"
                data-testid="button-clear-filter"
              >
                <X className="w-4 h-4 mr-1" />
                Clear filter
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {entriesLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            ) : filteredEntries && filteredEntries.length > 0 ? (
              <div className="space-y-3">
                {filteredEntries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    onEdit={() => {
                      setEditingEntry(entry);
                      setIsEditDialogOpen(true);
                    }}
                    onDelete={() => {
                      if (confirm("Delete this entry?")) {
                        deleteMutation.mutate(entry.id);
                      }
                    }}
                    onToggleActive={() => {
                      updateMutation.mutate({ 
                        id: entry.id, 
                        isActive: !entry.isActive 
                      });
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="p-4 rounded-full bg-gray-900 inline-block mb-4">
                  <Database className="w-8 h-8 text-gray-600" />
                </div>
                <p className="text-gray-500 font-mono">No entries found</p>
                <p className="text-gray-600 text-sm mt-1">
                  {selectedCategory 
                    ? `No ${selectedCategory} entries yet.` 
                    : "Create your first knowledge entry."
                  }
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="bg-gray-900 border-gray-800 max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-white">Edit Knowledge Entry</DialogTitle>
            </DialogHeader>
            {editingEntry && (
              <EntryForm 
                entry={editingEntry}
                onSave={(data) => updateMutation.mutate({ id: editingEntry.id, ...data })}
                onCancel={() => {
                  setIsEditDialogOpen(false);
                  setEditingEntry(null);
                }}
                isPending={updateMutation.isPending}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
