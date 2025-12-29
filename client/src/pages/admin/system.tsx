import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Database, 
  Users, 
  MapPin, 
  Trophy, 
  Activity,
  RefreshCw,
  Clock,
  CheckCircle,
  XCircle,
  Loader2
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import AdminLayout from "./layout";
import { format } from "date-fns";

interface AdminStats {
  totalUsers: number;
  totalTrips: number;
  totalGames: number;
  recentSignups: number;
  recentTripsCreated: number;
  databaseConnected: boolean;
  environment: string;
}

interface AdminLog {
  id: string;
  timestamp: string;
  adminEmail: string;
  action: string;
  details: Record<string, unknown>;
}

export default function AdminSystem() {
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
  });

  const { data: logs, isLoading: logsLoading } = useQuery<AdminLog[]>({
    queryKey: ["/api/admin/logs"],
  });

  const triggerJobMutation = useMutation({
    mutationFn: async (jobName: string) => {
      const res = await apiRequest("POST", "/api/admin/trigger-job", { jobName });
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: "Job triggered", description: data.message });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to trigger job", variant: "destructive" });
    },
  });

  const backgroundJobs = [
    { id: "sync_users", name: "Sync Users", description: "Synchronize user data from auth provider" },
    { id: "cleanup_sessions", name: "Cleanup Sessions", description: "Remove expired sessions" },
    { id: "recalculate_scores", name: "Recalculate Scores", description: "Recalculate all game scores and leaderboards" },
    { id: "send_reminders", name: "Send Reminders", description: "Send upcoming trip reminders" },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            System
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Database stats, logs, and background jobs
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Total Users
              </CardTitle>
              <Users className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{stats?.totalUsers || 0}</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Total Trips
              </CardTitle>
              <MapPin className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{stats?.totalTrips || 0}</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Total Games
              </CardTitle>
              <Trophy className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{stats?.totalGames || 0}</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Recent Signups
              </CardTitle>
              <Activity className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">
                  {stats?.recentSignups || 0}
                  <span className="text-sm font-normal text-gray-500 ml-2">7d</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-4 h-4" />
                Environment Info
              </CardTitle>
              <CardDescription>Database and environment status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {statsLoading ? (
                <>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm text-gray-500">Database Status</span>
                    <div className="flex items-center gap-2">
                      {stats?.databaseConnected ? (
                        <>
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="text-sm font-medium text-green-600">Connected</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-red-600" />
                          <span className="text-sm font-medium text-red-600">Disconnected</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm text-gray-500">Environment</span>
                    <Badge variant="outline">{stats?.environment || "unknown"}</Badge>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-gray-500">Database Type</span>
                    <span className="text-sm font-medium">PostgreSQL</span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4" />
                Background Jobs
              </CardTitle>
              <CardDescription>Manually trigger background processes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {backgroundJobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <p className="text-sm font-medium">{job.name}</p>
                    <p className="text-xs text-gray-500">{job.description}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => triggerJobMutation.mutate(job.id)}
                    disabled={triggerJobMutation.isPending}
                    data-testid={`button-trigger-${job.id}`}
                  >
                    {triggerJobMutation.isPending ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      "Run"
                    )}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Recent Admin Activity
            </CardTitle>
            <CardDescription>Last 20 admin actions</CardDescription>
          </CardHeader>
          <CardContent>
            {logsLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : logs && logs.length > 0 ? (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {logs.slice(0, 20).map((log) => (
                  <div key={log.id} className="flex items-start gap-3 py-2 border-b last:border-0">
                    <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">{log.action.replace(/_/g, " ")}</span>
                        <Badge variant="outline" className="text-xs">
                          {log.adminEmail}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {format(new Date(log.timestamp), "MMM d, yyyy HH:mm:ss")}
                      </p>
                      {Object.keys(log.details).length > 0 && (
                        <p className="text-xs text-gray-400 mt-1 truncate">
                          {JSON.stringify(log.details)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">No admin activity yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
