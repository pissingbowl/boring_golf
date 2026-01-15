import { useLocation, Link } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter
} from "@/components/ui/sidebar";
import { 
  LayoutDashboard, 
  Calendar, 
  CheckSquare, 
  Package, 
  Trophy, 
  Shirt,
  Users,
  Wallet,
  ClipboardList,
  ArrowLeft,
  MapPin,
  Radio
} from "lucide-react";
import { useTripContext } from "@/contexts/trip-context";
import { format } from "date-fns";

export function TripSidebar() {
  const [location] = useLocation();
  const { trip, tripId } = useTripContext();

  const menuItems = [
    {
      title: "Dashboard",
      url: `/trips/${tripId}/dashboard`,
      icon: LayoutDashboard,
    },
    {
      title: "Roster",
      url: `/trips/${tripId}/roster`,
      icon: Users,
    },
    {
      title: "Itinerary",
      url: `/trips/${tripId}/itinerary`,
      icon: Calendar,
    },
    {
      title: "Tournaments",
      url: `/trips/${tripId}/tournaments`,
      icon: Trophy,
    },
    {
      title: "Scorecard",
      url: `/trips/${tripId}/tournaments/scorecard`,
      icon: ClipboardList,
    },
    {
      title: "Ledger",
      url: `/trips/${tripId}/ledger`,
      icon: Wallet,
    },
    {
      title: "Tasks",
      url: `/trips/${tripId}/tasks`,
      icon: CheckSquare,
    },
    {
      title: "Shipping",
      url: `/trips/${tripId}/shipping`,
      icon: Package,
    },
    {
      title: "Merchandise",
      url: `/trips/${tripId}/merch`,
      icon: Shirt,
    },
    {
      title: "Live",
      url: `/trips/${tripId}/live`,
      icon: Radio,
    },
  ];

  const startDate = trip.startDate ? new Date(trip.startDate) : null;
  const endDate = trip.endDate ? new Date(trip.endDate) : null;

  return (
    <Sidebar 
      className="border-r-0"
      style={{ 
        background: "var(--bg-primary)",
        "--sidebar-background": "var(--bg-primary)",
        "--sidebar-foreground": "#E8E6E1",
      } as React.CSSProperties}
    >
      <SidebarHeader className="p-5 border-b border-white/10">
        <Link 
          href="/my-trips" 
          className="flex items-center gap-2 text-sm mb-4 transition-colors"
          style={{ color: "rgba(201, 162, 39, 0.8)" }}
          data-testid="link-back-to-trips"
        >
          <ArrowLeft className="h-4 w-4" />
          <span style={{ fontFamily: "var(--font-sans)" }}>My Trips</span>
        </Link>
        
        <div>
          <h2 
            className="truncate"
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "1.25rem",
              fontWeight: 500,
              color: "#FFFFFF",
              lineHeight: 1.3,
            }}
            data-testid="text-trip-name"
          >
            {trip.name}
          </h2>
          <p 
            className="flex items-center gap-1.5 mt-1"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "0.8125rem",
              color: "rgba(232, 230, 225, 0.7)",
            }}
          >
            <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">{trip.location}</span>
          </p>
        </div>
      </SidebarHeader>
      
      <SidebarContent className="py-4">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => {
                const isActive = location === item.url || 
                  (item.url.includes('/tournaments') && location.includes('/tournaments') && item.title === 'Tournaments');
                
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={isActive}
                      className="mx-2 rounded-lg transition-all"
                      style={{
                        color: isActive ? "var(--bg-accent)" : "rgba(232, 230, 225, 0.85)",
                        background: isActive ? "rgba(201, 162, 39, 0.12)" : "transparent",
                        fontFamily: "var(--font-sans)",
                        fontSize: "0.875rem",
                        fontWeight: isActive ? 500 : 400,
                        padding: "10px 14px",
                      }}
                      data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <Link href={item.url}>
                        <item.icon 
                          className="h-4 w-4" 
                          style={{ 
                            color: isActive ? "var(--bg-accent)" : "rgba(232, 230, 225, 0.6)",
                          }} 
                        />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      
      <SidebarFooter className="p-5 border-t border-white/10">
        <div 
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: "0.75rem",
            color: "rgba(232, 230, 225, 0.5)",
          }}
        >
          {startDate && endDate && (
            <>
              {format(startDate, "MMM d")} – {format(endDate, "MMM d, yyyy")}
            </>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
