import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { VibeProvider } from "@/lib/vibe-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { VibeSwitcher } from "@/components/vibe-switcher";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuth } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Itinerary from "@/pages/itinerary";
import Roster from "@/pages/roster";
import Tasks from "@/pages/tasks";
import Shipping from "@/pages/shipping";
import Tournaments from "@/pages/tournaments";
import Merch from "@/pages/merch";
import Ledger from "@/pages/ledger";
import TripDesigner from "@/pages/trip-designer";
import Scorecard from "@/pages/scorecard";
import Live from "@/pages/live";
import GuestPage from "@/pages/guest";
import MyTripsPage from "@/pages/my-trips";
import TripPage from "@/pages/trip";
import Onboarding from "@/pages/onboarding";
import AdminLogin from "@/pages/admin/login";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminUsers from "@/pages/admin/users";
import AdminTrips from "@/pages/admin/trips";
import AdminGames from "@/pages/admin/games";
import AdminSystem from "@/pages/admin/system";
import AdminOpsBack from "@/pages/admin/ops-back";
import GameLeaderboard from "@/pages/game-leaderboard";
import CharlieScorecard from "@/pages/charlie-scorecard";
import LiveSchedule from "@/pages/live-schedule";
import TripInvite from "@/pages/trip-invite";
import JoinTrip from "@/pages/join-trip";
import { Loader2 } from "lucide-react";
import { NotificationProvider } from "@/hooks/use-notifications";
import SignIn from "@/pages/signin";
import SignUp from "@/pages/signup";

function RequireProfileComplete({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (user && user.profileComplete === false) {
    return <Redirect to="/onboarding" />;
  }

  return <>{children}</>;
}

function OperatorRouter() {
  return (
    <Switch>
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/itinerary" component={Itinerary} />
      <Route path="/roster" component={Roster} />
      <Route path="/tasks" component={Tasks} />
      <Route path="/shipping" component={Shipping} />
      <Route path="/tournaments" component={Tournaments} />
      <Route path="/live" component={Live} />
      <Route path="/ledger" component={Ledger} />
      <Route path="/trip-designer" component={TripDesigner} />
      <Route path="/scorecard" component={Scorecard} />
      <Route path="/merch" component={Merch} />
      <Route component={NotFound} />
    </Switch>
  );
}

function OperatorLayout() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div
        className="flex h-screen w-full"
        style={{ background: "var(--bg-background)" }}
      >
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header
            className="navbar flex items-center justify-between gap-4 px-4 py-2 border-b sticky top-0 z-40"
            style={{
              background: "var(--bg-white)",
              borderColor: "rgba(26, 47, 35, 0.08)",
            }}
          >
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-3">
              <VibeSwitcher />
              <ThemeToggle />
            </div>
          </header>
          <main
            className="flex-1 overflow-auto"
            style={{ background: "var(--bg-background)" }}
          >
            <OperatorRouter />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function ProtectedOperatorLayout() {
  // Dev mode: bypass auth for ops access
  return <OperatorLayout />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <VibeProvider>
          <NotificationProvider>
            <TooltipProvider>
              <Switch>
                <Route path="/" component={Landing} />
                <Route path="/signin" component={SignIn} />
                <Route path="/signup" component={SignUp} />
                <Route path="/onboarding" component={Onboarding} />
                <Route path="/guest" component={GuestPage} />
                <Route path="/my-trips" component={MyTripsPage} />
                <Route path="/trip/:tripId" component={TripPage} />
                <Route path="/charliescorecard" component={CharlieScorecard} />
                <Route path="/live-schedule" component={LiveSchedule} />
                <Route path="/trip/:tripId/invite" component={TripInvite} />
                <Route path="/join/:tripId" component={JoinTrip} />
                <Route
                  path="/trip/:tripId/games/:gameId/leaderboard"
                  component={GameLeaderboard}
                />

                <Route path="/admin" component={AdminLogin} />
                <Route path="/admin/dashboard" component={AdminDashboard} />
                <Route path="/admin/users" component={AdminUsers} />
                <Route path="/admin/trips" component={AdminTrips} />
                <Route path="/admin/games" component={AdminGames} />
                <Route path="/admin/system" component={AdminSystem} />
                <Route path="/admin/ops-back" component={AdminOpsBack} />

                <Route component={ProtectedOperatorLayout} />
              </Switch>
              <Toaster />
            </TooltipProvider>
          </NotificationProvider>
        </VibeProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
