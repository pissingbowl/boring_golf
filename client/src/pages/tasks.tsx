import { useQuery, useMutation } from "@tanstack/react-query";
import { useTripContext } from "@/contexts/trip-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Plus,
  Clock, 
  AlertCircle,
  CheckCircle2,
  Circle,
  Loader2,
  CalendarDays,
  ListTodo
} from "lucide-react";
import { format, isPast, isToday, isTomorrow, differenceInDays } from "date-fns";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Task, TaskStatus, Trip } from "@shared/domain";

const statusConfig: Record<TaskStatus, { icon: typeof Circle; label: string }> = {
  pending: { icon: Circle, label: "To Do" },
  in_progress: { icon: Loader2, label: "In Progress" },
  completed: { icon: CheckCircle2, label: "Done" },
  blocked: { icon: AlertCircle, label: "Blocked" }
};

function getDueDateInfo(date: Date | null | undefined): { 
  label: string; 
  urgency: "overdue" | "soon" | "later" | "none" 
} {
  if (!date) return { label: "", urgency: "none" };
  
  const d = new Date(date);
  if (isPast(d) && !isToday(d)) return { label: "Overdue", urgency: "overdue" };
  if (isToday(d)) return { label: "Today", urgency: "soon" };
  if (isTomorrow(d)) return { label: "Tomorrow", urgency: "soon" };
  
  const days = differenceInDays(d, new Date());
  if (days <= 3) return { label: `${days} days`, urgency: "soon" };
  if (days <= 7) return { label: `${days} days`, urgency: "later" };
  return { label: format(d, "MMM d"), urgency: "later" };
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map(n => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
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
  const dueInfo = getDueDateInfo(task.dueDate);
  const isComplete = task.status === "completed";

  const urgencyStyles = {
    overdue: "text-red-600",
    soon: "text-[var(--bg-accent)]",
    later: "text-muted-foreground",
    none: "text-muted-foreground"
  };

  const priorityConfig: Record<number, { label: string; variant: "destructive" | "default" | "secondary" }> = {
    2: { label: "High", variant: "destructive" },
    1: { label: "Medium", variant: "default" },
    0: { label: "Low", variant: "secondary" }
  };

  const priority = priorityConfig[task.priority || 0] || priorityConfig[0];

  return (
    <div 
      className={`group bg-white rounded-lg p-5 shadow-sm border border-border/50 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${isComplete ? "opacity-60" : ""}`}
      data-testid={`task-card-${task.id}`}
    >
      <div className="flex items-start gap-4">
        <Checkbox
          checked={isComplete}
          onCheckedChange={onToggle}
          className="mt-1 h-5 w-5 rounded-full border-2 data-[state=checked]:bg-[var(--bg-accent)] data-[state=checked]:border-[var(--bg-accent)]"
          data-testid={`checkbox-task-${task.id}`}
        />
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex-1">
              <h4 
                className={`font-medium text-base ${isComplete ? "line-through text-muted-foreground" : "text-foreground"}`}
                data-testid={`task-title-${task.id}`}
              >
                {task.title}
              </h4>
              {task.description && (
                <p 
                  className="text-sm text-muted-foreground line-clamp-2 mt-1"
                  data-testid={`task-description-${task.id}`}
                >
                  {task.description}
                </p>
              )}
            </div>
            
            <Badge 
              variant={priority.variant}
              className={`shrink-0 text-xs ${priority.variant === "default" ? "bg-[var(--bg-accent)] hover:bg-[var(--bg-accent)]/90 text-white" : ""}`}
              data-testid={`task-priority-${task.id}`}
            >
              {priority.label}
            </Badge>
          </div>

          <div className="flex items-center justify-between mt-4">
            <div className="flex items-center gap-4">
              {task.owner && (
                <div className="flex items-center gap-2" data-testid={`task-assignee-${task.id}`}>
                  <Avatar className="h-6 w-6 border border-border">
                    <AvatarFallback className="text-xs bg-[var(--bg-primary)] text-white">
                      {getInitials(task.owner)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm text-muted-foreground">{task.owner}</span>
                </div>
              )}
              
              {dueInfo.label && (
                <div 
                  className={`flex items-center gap-1.5 text-sm ${urgencyStyles[dueInfo.urgency]}`}
                  data-testid={`task-due-${task.id}`}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  <span className="font-medium">{dueInfo.label}</span>
                </div>
              )}
            </div>

            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <Select value={task.status} onValueChange={(v) => onStatusChange(v as TaskStatus)}>
                <SelectTrigger 
                  className="h-8 text-xs border-border/50 bg-transparent"
                  data-testid={`select-status-${task.id}`}
                >
                  <SelectValue />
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
        </div>
      </div>
    </div>
  );
}

function TasksSkeleton() {
  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-10 w-28" />
      </div>
      <Skeleton className="h-2 w-full mb-8" />
      <Skeleton className="h-12 w-full mb-6" />
      <div className="space-y-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    </div>
  );
}

function EmptyState({ status }: { status: string }) {
  const messages: Record<string, { title: string; description: string }> = {
    all: { 
      title: "No tasks yet", 
      description: "Create your first task to get started with trip planning." 
    },
    pending: { 
      title: "All caught up", 
      description: "No pending tasks at the moment. Enjoy the calm." 
    },
    in_progress: { 
      title: "Nothing in progress", 
      description: "Move a task to 'In Progress' to track active work." 
    },
    completed: { 
      title: "No completed tasks", 
      description: "Completed tasks will appear here for your records." 
    },
    blocked: { 
      title: "No blocked tasks", 
      description: "That's a good sign—nothing is held up." 
    }
  };

  const message = messages[status] || messages.all;

  return (
    <div className="text-center py-16" data-testid="empty-state">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[var(--bg-surface)] mb-6">
        <ListTodo className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="font-serif text-xl text-foreground mb-2" data-testid="empty-state-title">
        {message.title}
      </h3>
      <p className="text-muted-foreground max-w-sm mx-auto" data-testid="empty-state-description">
        {message.description}
      </p>
    </div>
  );
}

export default function Tasks() {
  const { tripId } = useTripContext();
  const [activeTab, setActiveTab] = useState<string>("all");

  const { data: trip, isLoading: tripLoading } = useQuery<Trip>({
    queryKey: ["/api/trips", tripId],
    enabled: !!tripId,
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ["/api/trips", tripId, "tasks"],
    enabled: !!tripId,
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Task> }) => {
      return apiRequest("PATCH", `/api/tasks/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", tripId, "tasks"] });
    }
  });

  if (tripLoading || tasksLoading) {
    return <TasksSkeleton />;
  }

  const getFilteredTasks = (filter: string) => {
    return tasks.filter(t => {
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
  };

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
  const totalTasks = tasks.length;
  const completionPercentage = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  return (
    <div className="p-8 max-w-5xl mx-auto" data-testid="tasks-page">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div>
          <h1 
            className="font-serif text-3xl font-medium text-foreground tracking-tight"
            data-testid="page-title"
          >
            Tasks
          </h1>
          {trip?.name && (
            <p className="text-muted-foreground mt-1" data-testid="trip-name">
              {trip.name}
            </p>
          )}
        </div>
        <Button 
          className="bg-[var(--bg-accent)] hover:bg-[var(--bg-accent)]/90 text-white gap-2"
          data-testid="button-add-task"
        >
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      <Card className="mb-8 bg-white border-border/50" data-testid="progress-card">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-foreground">Overall Progress</span>
            <span className="text-sm font-medium text-[var(--bg-accent)]" data-testid="progress-percentage">
              {completionPercentage}%
            </span>
          </div>
          <Progress 
            value={completionPercentage} 
            className="h-2 bg-[var(--bg-surface)]"
            data-testid="progress-bar"
          />
          <div className="flex items-center gap-6 mt-4 text-sm text-muted-foreground">
            <span data-testid="count-total">{totalTasks} total</span>
            <span data-testid="count-completed">{completedCount} completed</span>
            <span data-testid="count-remaining">{pendingCount + inProgressCount} remaining</span>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full justify-start bg-[var(--bg-surface)] p-1 mb-6" data-testid="tabs-list">
          <TabsTrigger 
            value="all" 
            className="gap-2 data-[state=active]:bg-white"
            data-testid="tab-all"
          >
            All
            <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
              {totalTasks}
            </Badge>
          </TabsTrigger>
          <TabsTrigger 
            value="pending" 
            className="gap-2 data-[state=active]:bg-white"
            data-testid="tab-todo"
          >
            To Do
            <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
              {pendingCount}
            </Badge>
          </TabsTrigger>
          <TabsTrigger 
            value="in_progress" 
            className="gap-2 data-[state=active]:bg-white"
            data-testid="tab-in-progress"
          >
            In Progress
            <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
              {inProgressCount}
            </Badge>
          </TabsTrigger>
          <TabsTrigger 
            value="completed" 
            className="gap-2 data-[state=active]:bg-white"
            data-testid="tab-done"
          >
            Done
            <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
              {completedCount}
            </Badge>
          </TabsTrigger>
          {blockedCount > 0 && (
            <TabsTrigger 
              value="blocked" 
              className="gap-2 data-[state=active]:bg-white"
              data-testid="tab-blocked"
            >
              Blocked
              <Badge variant="destructive" className="ml-1 h-5 px-1.5 text-xs">
                {blockedCount}
              </Badge>
            </TabsTrigger>
          )}
        </TabsList>

        {["all", "pending", "in_progress", "completed", "blocked"].map((tab) => (
          <TabsContent key={tab} value={tab} className="mt-0">
            <div className="space-y-3" data-testid={`task-list-${tab}`}>
              {getFilteredTasks(tab).map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggle={() => handleToggle(task)}
                  onStatusChange={(status) => handleStatusChange(task.id, status)}
                />
              ))}
              {getFilteredTasks(tab).length === 0 && <EmptyState status={tab} />}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
