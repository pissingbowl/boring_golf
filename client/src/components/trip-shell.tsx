import { type ReactNode } from 'react';
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TripProvider } from "@/contexts/trip-context";
import { TripSidebar } from "@/components/trip-sidebar";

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
        <div className="flex h-screen w-full bg-[#0A1612]">
          <TripSidebar />
          <div className="flex flex-col flex-1 overflow-hidden">
            <header className="flex items-center gap-4 px-4 py-2 border-b border-[#2A4A3E] bg-[#0A1612]">
              <SidebarTrigger data-testid="button-sidebar-toggle" className="text-[#8A9A8F] hover:text-white" />
            </header>
            <main className="flex-1 overflow-auto bg-[#0A1612]">
              {children}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </TripProvider>
  );
}
