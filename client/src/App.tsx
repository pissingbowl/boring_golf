import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { VibeProvider } from "@/lib/vibe-provider";
import { TripShell } from "@/components/trip-shell";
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
import TripDesigner from "@/pages/trip-designer";
import { NotificationProvider } from "@/hooks/use-notifications";
import SignIn from "@/pages/signin";
import SignUp from "@/pages/signup";

function TripRouter() {
  return (
    <Switch>
      <Route path="/trips/:tripId/dashboard" component={Dashboard} />
      <Route path="/trips/:tripId/roster" component={Roster} />
      <Route path="/trips/:tripId/itinerary" component={Itinerary} />
      <Route path="/trips/:tripId/tournaments" component={Tournaments} />
      <Route path="/trips/:tripId/tournaments/scorecard" component={Scorecard} />
      <Route path="/trips/:tripId/scorecard" component={Scorecard} />
      <Route path="/trips/:tripId/ledger" component={Ledger} />
      <Route path="/trips/:tripId/tasks" component={Tasks} />
      <Route path="/trips/:tripId/shipping" component={Shipping} />
      <Route path="/trips/:tripId/merch" component={Merch} />
      <Route path="/trips/:tripId/live" component={Live} />
      <Route component={Dashboard} />
    </Switch>
  );
}

function TripLayout() {
  return (
    <TripShell>
      <TripRouter />
    </TripShell>
  );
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
                <Route path="/my-trips" component={MyTripsPage} />
                <Route path="/trip-designer" component={TripDesigner} />
                
                <Route path="/guest" component={GuestPage} />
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

                <Route path="/trips/:tripId/:rest*" component={TripLayout} />
                
                <Route component={NotFound} />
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
