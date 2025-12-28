import { useQuery, useMutation } from "@tanstack/react-query";
import { TaskBoard } from "@/components/operator/task-board";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckSquare } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import type { Trip, Task, InsertTask } from "@shared/schema";

export default function Tasks() {
  const [selectedTripId, setSelectedTripId] = useState<string>("");

  const { data: trips = [], isLoading: tripsLoading } = useQuery<Trip[]>({
    queryKey: ["/api/trips"]
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ["/api/trips", selectedTripId, "tasks"],
    enabled: !!selectedTripId
  });

  const addTaskMutation = useMutation({
    mutationFn: async (task: InsertTask) => {
      return apiRequest("POST", `/api/trips/${selectedTripId}/tasks`, task);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "tasks"] });
    }
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Task> }) => {
      return apiRequest("PATCH", `/api/tasks/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "tasks"] });
    }
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/tasks/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", selectedTripId, "tasks"] });
    }
  });

  if (tripsLoading) {
    return (
      <div className="p-6">
        <Skeleton className="h-8 w-48 mb-6" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
          <p className="text-muted-foreground">Track and manage trip checklists</p>
        </div>
        <Select value={selectedTripId} onValueChange={setSelectedTripId}>
          <SelectTrigger className="w-64" data-testid="select-trip-tasks">
            <SelectValue placeholder="Select a trip" />
          </SelectTrigger>
          <SelectContent>
            {trips.map(trip => (
              <SelectItem key={trip.id} value={trip.id}>{trip.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!selectedTripId ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <CheckSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-medium mb-1">Select a trip</h3>
            <p className="text-sm text-muted-foreground">Choose a trip to manage its tasks</p>
          </CardContent>
        </Card>
      ) : tasksLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <TaskBoard
          tripId={selectedTripId}
          tasks={tasks}
          onAddTask={(task) => addTaskMutation.mutate(task)}
          onUpdateTask={(id, updates) => updateTaskMutation.mutate({ id, updates })}
          onDeleteTask={(id) => deleteTaskMutation.mutate(id)}
        />
      )}
    </div>
  );
}
