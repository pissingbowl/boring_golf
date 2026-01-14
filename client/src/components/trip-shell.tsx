import { type ReactNode } from 'react';
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TripProvider } from "@/contexts/trip-context";
import { TripSidebar } from "@/components/trip-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { VibeSwitcher } from "@/components/vibe-switcher";

interface TripShellProps {
  children: ReactNode;
}

export function TripShell({ children }: TripShellProps) {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <TripProvider>
      <SidebarProvider style={style as React.CSSProperties}>
        <div
          className="flex h-screen w-full"
          style={{ background: "var(--bg-background)" }}
        >
          <TripSidebar />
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
              {children}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </TripProvider>
  );
}
