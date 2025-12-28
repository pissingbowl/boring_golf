import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  CheckSquare, 
  Clock, 
  User, 
  AlertCircle,
  CheckCircle2,
  Circle,
  Loader2,
  MoreHorizontal
} from "lucide-react";
import { format, isPast, isToday, isTomorrow, differenceInDays } from "date-fns";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Task, TaskStatus, Trip } from "@shared/domain";

const TRIP_ID = "trip-001";

const statusConfig: Record<TaskStatus, { icon: typeof Circle; label: string; color: string }> = {
  pending: { icon: Circle, label: "To Do", color: "text-muted-foreground" },
  in_progress: { icon: Loader2, label: "In Progress", color: "text-blue-600" },
  completed: { icon: CheckCircle2, label: "Done", color: "text-green-600" },
  blocked: { icon: AlertCircle, label: "Blocked", color: "text-red-600" }
};

function getDueDateLabel(date: Date | null | undefined): { label: string; urgent: boolean } {
  if (!date) return { label: "", urgent: false };
  
  const d = new Date(date);
  if (isPast(d) && !isToday(d)) return { label: "Overdue", urgent: true };
  if (isToday(d)) return { label: "Today", urgent: true };
  if (isTomorrow(d)) return { label: "Tomorrow", urgent: false };
  
  const days = differenceInDays(d, new Date());
  if (days <= 7) return { label: `${days} days`, urgent: false };
  return { label: format(d, "MMM d"), urgent: false };
}

function TaskCard({
  task,
  onToggle,
  onStatusChange
}: {
  task: Task;
  onToggle: () => void;
  onStatusChange: (status: TaskStatus) => void;
}) {
  const status = statusConfig[task.status];
  const StatusIcon = status.icon;
  const dueInfo = getDueDateLabel(task.dueDate);
  const isComplete = task.status === "completed";

  return (
    <div 
      className={`group flex items-start gap-3 p-3 rounded-md border bg-card ${isComplete ? "opacity-60" : ""}`}
      data-testid={`task-${task.id}`}
    >
      <Checkbox
        checked={isComplete}
        onCheckedChange={onToggle}
        className="mt-0.5"
        data-testid={`checkbox-task-${task.id}`}
      />
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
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

        <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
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

      <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity visibility-visible">
        <Select value={task.status} onValueChange={(v) => onStatusChange(v as TaskStatus)}>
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

function TasksSkeleton() {
  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <div className="flex gap-2 mb-4">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-20" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function Tasks() {
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");

  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", TRIP_ID]
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ["/api/trips", TRIP_ID, "tasks"]
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Task> }) => {
      return apiRequest("PATCH", `/api/tasks/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", TRIP_ID, "tasks"] });
    }
  });

  if (tripLoading || tasksLoading) {
    return <TasksSkeleton />;
  }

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

  const handleToggle = (task: Task) => {
    updateTaskMutation.mutate({
      id: task.id,
      updates: { status: task.status === "completed" ? "pending" : "completed" }
    });
  };

  const handleStatusChange = (taskId: string, status: TaskStatus) => {
    updateTaskMutation.mutate({ id: taskId, updates: { status } });
  };

  const pendingCount = tasks.filter(t => t.status === "pending").length;
  const inProgressCount = tasks.filter(t => t.status === "in_progress").length;
  const completedCount = tasks.filter(t => t.status === "completed").length;
  const blockedCount = tasks.filter(t => t.status === "blocked").length;

  return (
    <div className="p-6" data-testid="tasks-container">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
          <p className="text-muted-foreground">
            {trip?.name} - {pendingCount} pending, {inProgressCount} in progress, {completedCount} done
          </p>
        </div>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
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
        {blockedCount > 0 && (
          <Button 
            variant={filter === "blocked" ? "secondary" : "ghost"} 
            size="sm"
            onClick={() => setFilter("blocked")}
            data-testid="button-filter-blocked"
          >
            Blocked ({blockedCount})
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-4 space-y-2">
          {filteredTasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              onToggle={() => handleToggle(task)}
              onStatusChange={(status) => handleStatusChange(task.id, status)}
            />
          ))}
          {filteredTasks.length === 0 && (
            <div className="text-center py-8">
              <CheckCircle2 className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-muted-foreground">
                {filter === "all" ? "No tasks yet" : `No ${filter.replace("_", " ")} tasks`}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
