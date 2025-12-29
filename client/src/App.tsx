import { Switch, Route } from "wouter";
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
import GuestPage from "@/pages/guest";
import MyTripsPage from "@/pages/my-trips";
import TripPage from "@/pages/trip";

function OperatorRouter() {
  return (
    <Switch>
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/itinerary" component={Itinerary} />
      <Route path="/roster" component={Roster} />
      <Route path="/tasks" component={Tasks} />
      <Route path="/shipping" component={Shipping} />
      <Route path="/tournaments" component={Tournaments} />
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
      <div className="flex h-screen w-full" style={{ background: "var(--bg-background)" }}>
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between gap-4 px-4 py-2 border-b sticky top-0 z-40" style={{ background: "var(--bg-white)", borderColor: "rgba(26, 47, 35, 0.08)" }}>
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-3">
              <VibeSwitcher />
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 overflow-auto" style={{ background: "var(--bg-background)" }}>
            <OperatorRouter />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <VibeProvider>
          <TooltipProvider>
            <Switch>
              <Route path="/" component={Landing} />
              <Route path="/guest" component={GuestPage} />
              <Route path="/my-trips" component={MyTripsPage} />
              <Route path="/trip/:tripId" component={TripPage} />
              <Route component={OperatorLayout} />
            </Switch>
            <Toaster />
          </TooltipProvider>
        </VibeProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
