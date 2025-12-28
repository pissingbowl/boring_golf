import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Plus, 
  Clock, 
  User, 
  AlertCircle,
  CheckCircle2,
  Circle,
  Loader2,
  MoreHorizontal
} from "lucide-react";
import type { Task, InsertTask } from "@shared/schema";
import { format, isPast, isToday, isTomorrow, differenceInDays } from "date-fns";

interface TaskBoardProps {
  tripId: string;
  tasks: Task[];
  onAddTask: (task: InsertTask) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
}

const statusConfig = {
  pending: { icon: Circle, label: "To Do", color: "text-muted-foreground" },
  in_progress: { icon: Loader2, label: "In Progress", color: "text-blue-600" },
  completed: { icon: CheckCircle2, label: "Done", color: "text-green-600" },
  blocked: { icon: AlertCircle, label: "Blocked", color: "text-red-600" }
};

function getDueDateLabel(date: Date | null): { label: string; urgent: boolean } {
  if (!date) return { label: "", urgent: false };
  
  const d = new Date(date);
  if (isPast(d) && !isToday(d)) return { label: "Overdue", urgent: true };
  if (isToday(d)) return { label: "Today", urgent: true };
  if (isTomorrow(d)) return { label: "Tomorrow", urgent: false };
  
  const days = differenceInDays(d, new Date());
  if (days <= 7) return { label: `${days} days`, urgent: false };
  return { label: format(d, "MMM d"), urgent: false };
}

interface TaskFormData {
  title: string;
  description: string;
  owner: string;
  dueDate: string;
  priority: number;
}

function TaskForm({
  initialData,
  onSubmit,
  onCancel
}: {
  initialData?: Partial<TaskFormData>;
  onSubmit: (data: TaskFormData) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<TaskFormData>({
    title: initialData?.title || "",
    description: initialData?.description || "",
    owner: initialData?.owner || "",
    dueDate: initialData?.dueDate || "",
    priority: initialData?.priority || 0
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Task</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData(d => ({ ...d, title: e.target.value }))}
          placeholder="What needs to be done?"
          required
          data-testid="input-task-title"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Details</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData(d => ({ ...d, description: e.target.value }))}
          placeholder="Additional context..."
          className="resize-none"
          data-testid="input-task-description"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="owner">Owner</Label>
          <Input
            id="owner"
            value={formData.owner}
            onChange={(e) => setFormData(d => ({ ...d, owner: e.target.value }))}
            placeholder="Who's responsible?"
            data-testid="input-task-owner"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dueDate">Due Date</Label>
          <Input
            id="dueDate"
            type="datetime-local"
            value={formData.dueDate}
            onChange={(e) => setFormData(d => ({ ...d, dueDate: e.target.value }))}
            data-testid="input-task-due"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="priority">Priority</Label>
        <Select 
          value={formData.priority.toString()} 
          onValueChange={(v) => setFormData(d => ({ ...d, priority: parseInt(v) }))}
        >
          <SelectTrigger data-testid="select-task-priority">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">Normal</SelectItem>
            <SelectItem value="1">High</SelectItem>
            <SelectItem value="2">Urgent</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="ghost" onClick={onCancel} data-testid="button-cancel-task">
          Cancel
        </Button>
        <Button type="submit" data-testid="button-save-task">
          Save Task
        </Button>
      </div>
    </form>
  );
}

function TaskCard({
  task,
  onToggle,
  onEdit,
  onStatusChange
}: {
  task: Task;
  onToggle: () => void;
  onEdit: () => void;
  onStatusChange: (status: Task["status"]) => void;
}) {
  const status = statusConfig[task.status || "pending"];
  const StatusIcon = status.icon;
  const dueInfo = getDueDateLabel(task.dueDate);
  const isComplete = task.status === "completed";

  return (
    <div 
      className={`group flex items-start gap-3 p-3 rounded-md border bg-card ${
        isComplete ? "opacity-60" : ""
      }`}
      data-testid={`task-${task.id}`}
    >
      <Checkbox
        checked={isComplete}
        onCheckedChange={onToggle}
        className="mt-0.5"
        data-testid={`checkbox-task-${task.id}`}
      />
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h4 className={`font-medium truncate ${isComplete ? "line-through text-muted-foreground" : ""}`}>
            {task.title}
          </h4>
          {task.priority === 2 && (
            <Badge variant="destructive" className="text-xs">Urgent</Badge>
          )}
          {task.priority === 1 && (
            <Badge variant="secondary" className="text-xs">High</Badge>
          )}
        </div>
        
        {task.description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{task.description}</p>
        )}

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          {task.owner && (
            <span className="flex items-center gap-1">
              <User className="h-3 w-3" />
              {task.owner}
            </span>
          )}
          {dueInfo.label && (
            <span className={`flex items-center gap-1 ${dueInfo.urgent ? "text-red-600 font-medium" : ""}`}>
              <Clock className="h-3 w-3" />
              {dueInfo.label}
            </span>
          )}
          <span className={`flex items-center gap-1 ${status.color}`}>
            <StatusIcon className="h-3 w-3" />
            {status.label}
          </span>
        </div>
      </div>

      <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <Select value={task.status || "pending"} onValueChange={(v) => onStatusChange(v as Task["status"])}>
          <SelectTrigger className="h-8 w-8 p-0" data-testid={`button-task-status-${task.id}`}>
            <MoreHorizontal className="h-4 w-4" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">To Do</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Done</SelectItem>
            <SelectItem value="blocked">Blocked</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

export function TaskBoard({
  tripId,
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask
}: TaskBoardProps) {
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [filter, setFilter] = useState<"all" | "pending" | "in_progress" | "completed">("all");

  const filteredTasks = tasks.filter(t => {
    if (filter === "all") return true;
    return t.status === filter;
  }).sort((a, b) => {
    if (a.status === "completed" && b.status !== "completed") return 1;
    if (a.status !== "completed" && b.status === "completed") return -1;
    if ((b.priority || 0) !== (a.priority || 0)) return (b.priority || 0) - (a.priority || 0);
    if (a.dueDate && b.dueDate) {
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }
    return 0;
  });

  const handleAddTask = (data: TaskFormData) => {
    onAddTask({
      tripId,
      title: data.title,
      description: data.description || null,
      owner: data.owner || null,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      priority: data.priority,
      status: "pending",
      checklist: null,
      dependsOn: null
    });
    setIsAddingTask(false);
  };

  const handleToggle = (task: Task) => {
    onUpdateTask(task.id, {
      status: task.status === "completed" ? "pending" : "completed"
    });
  };

  const pendingCount = tasks.filter(t => t.status === "pending").length;
  const inProgressCount = tasks.filter(t => t.status === "in_progress").length;
  const completedCount = tasks.filter(t => t.status === "completed").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Tasks</h2>
          <p className="text-sm text-muted-foreground">
            {pendingCount} pending, {inProgressCount} in progress, {completedCount} done
          </p>
        </div>
        <Dialog open={isAddingTask} onOpenChange={setIsAddingTask}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-task">
              <Plus className="h-4 w-4 mr-2" />
              Add Task
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Task</DialogTitle>
            </DialogHeader>
            <TaskForm 
              onSubmit={handleAddTask} 
              onCancel={() => setIsAddingTask(false)} 
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-2">
        <Button 
          variant={filter === "all" ? "secondary" : "ghost"} 
          size="sm"
          onClick={() => setFilter("all")}
          data-testid="button-filter-all"
        >
          All ({tasks.length})
        </Button>
        <Button 
          variant={filter === "pending" ? "secondary" : "ghost"} 
          size="sm"
          onClick={() => setFilter("pending")}
          data-testid="button-filter-pending"
        >
          To Do ({pendingCount})
        </Button>
        <Button 
          variant={filter === "in_progress" ? "secondary" : "ghost"} 
          size="sm"
          onClick={() => setFilter("in_progress")}
          data-testid="button-filter-progress"
        >
          In Progress ({inProgressCount})
        </Button>
        <Button 
          variant={filter === "completed" ? "secondary" : "ghost"} 
          size="sm"
          onClick={() => setFilter("completed")}
          data-testid="button-filter-done"
        >
          Done ({completedCount})
        </Button>
      </div>

      <Card>
        <CardContent className="p-4 space-y-2">
          {filteredTasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              onToggle={() => handleToggle(task)}
              onEdit={() => {}}
              onStatusChange={(status) => onUpdateTask(task.id, { status })}
            />
          ))}
          {filteredTasks.length === 0 && (
            <div className="text-center py-8">
              <CheckCircle2 className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-muted-foreground">
                {filter === "all" ? "No tasks yet" : `No ${filter.replace("_", " ")} tasks`}
              </p>
              {filter === "all" && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="mt-3"
                  onClick={() => setIsAddingTask(true)}
                  data-testid="button-add-first-task"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add your first task
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
