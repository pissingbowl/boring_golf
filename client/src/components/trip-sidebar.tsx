import { useLocation, Link } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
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
  Flag,
  Wallet,
  ClipboardList,
  ArrowLeft,
  MapPin
} from "lucide-react";
import { useTripContext } from "@/contexts/trip-context";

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
  ];

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <Link 
          href="/my-trips" 
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-3"
          data-testid="link-back-to-trips"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>My Trips</span>
        </Link>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-md bg-primary flex items-center justify-center">
            <Flag className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-sm truncate" data-testid="text-trip-name">
              {trip.name}
            </h2>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              <span className="truncate">{trip.location}</span>
            </p>
          </div>
        </div>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Trip Management</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.url}
                    data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      
      <SidebarFooter className="p-4">
        <div className="text-xs text-muted-foreground">
          {new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
