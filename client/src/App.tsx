import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { VibeProvider } from "@/lib/vibe-provider";
import { AuthProvider } from "@/lib/auth-context";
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
import AuthCallback from "@/pages/auth-callback";

function TripPage_Dashboard() {
  return <TripShell><Dashboard /></TripShell>;
}
function TripPage_Roster() {
  return <TripShell><Roster /></TripShell>;
}
function TripPage_Itinerary() {
  return <TripShell><Itinerary /></TripShell>;
}
function TripPage_Tournaments() {
  return <TripShell><Tournaments /></TripShell>;
}
function TripPage_Scorecard() {
  return <TripShell><Scorecard /></TripShell>;
}
function TripPage_Ledger() {
  return <TripShell><Ledger /></TripShell>;
}
function TripPage_Tasks() {
  return <TripShell><Tasks /></TripShell>;
}
function TripPage_Shipping() {
  return <TripShell><Shipping /></TripShell>;
}
function TripPage_Merch() {
  return <TripShell><Merch /></TripShell>;
}
function TripPage_Live() {
  return <TripShell><Live /></TripShell>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider>
          <VibeProvider>
            <NotificationProvider>
              <TooltipProvider>
                <Switch>
                <Route path="/" component={Landing} />
                <Route path="/signin" component={SignIn} />
                <Route path="/signup" component={SignUp} />
                <Route path="/auth/callback" component={AuthCallback} />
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

                <Route path="/trips/:tripId/tournaments/scorecard" component={TripPage_Scorecard} />
                <Route path="/trips/:tripId/dashboard" component={TripPage_Dashboard} />
                <Route path="/trips/:tripId/roster" component={TripPage_Roster} />
                <Route path="/trips/:tripId/itinerary" component={TripPage_Itinerary} />
                <Route path="/trips/:tripId/tournaments" component={TripPage_Tournaments} />
                <Route path="/trips/:tripId/scorecard" component={TripPage_Scorecard} />
                <Route path="/trips/:tripId/ledger" component={TripPage_Ledger} />
                <Route path="/trips/:tripId/tasks" component={TripPage_Tasks} />
                <Route path="/trips/:tripId/shipping" component={TripPage_Shipping} />
                <Route path="/trips/:tripId/merch" component={TripPage_Merch} />
                <Route path="/trips/:tripId/live" component={TripPage_Live} />
                
                  <Route component={NotFound} />
                </Switch>
                <Toaster />
              </TooltipProvider>
            </NotificationProvider>
          </VibeProvider>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
