import { Link, useLocation } from "wouter";
import { Home, Calendar, Radio, Users, Menu } from "lucide-react";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

const COLORS = {
  fairway: "#1A2F23",
  brass: "#C9A227",
  dusk: "#6B7280",
};

interface NavItem {
  path: string;
  icon: typeof Home;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { path: "/dashboard", icon: Home, label: "Dashboard" },
  { path: "/itinerary", icon: Calendar, label: "Itinerary" },
  { path: "/live-schedule", icon: Radio, label: "Live" },
  { path: "/roster", icon: Users, label: "Roster" },
];

const MORE_ITEMS: NavItem[] = [
  { path: "/charliescorecard", icon: Radio, label: "Scorecard" },
  { path: "/ledger", icon: Calendar, label: "Ledger" },
];

export function MobileBottomNav() {
  const [location] = useLocation();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 flex items-center justify-around py-2 border-t md:hidden z-50"
      style={{
        backgroundColor: "var(--bg-white)",
        borderColor: "rgba(26, 47, 35, 0.1)",
      }}
      data-testid="mobile-bottom-nav"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = location === item.path || (item.path === "/live-schedule" && location.startsWith("/live"));
        const Icon = item.icon;
        
        return (
          <Link key={item.path} href={item.path}>
            <a
              className="flex flex-col items-center gap-0.5 px-3 py-1 transition-colors"
              data-testid={`nav-${item.label.toLowerCase()}`}
            >
              <Icon
                className="w-5 h-5"
                style={{ color: isActive ? COLORS.brass : COLORS.dusk }}
              />
              <span
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "10px",
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? COLORS.brass : COLORS.dusk,
                }}
              >
                {item.label}
              </span>
              {/* Live indicator dot */}
              {item.path === "/live-schedule" && (
                <div
                  className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: "#DC2626" }}
                />
              )}
            </a>
          </Link>
        );
      })}

      {/* More menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="flex flex-col items-center gap-0.5 px-3 py-1 h-auto"
            data-testid="nav-more"
          >
            <Menu className="w-5 h-5" style={{ color: COLORS.dusk }} />
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "10px",
                color: COLORS.dusk,
              }}
            >
              More
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="mb-2">
          {MORE_ITEMS.map((item) => (
            <DropdownMenuItem key={item.path} asChild>
              <Link href={item.path}>
                <a className="flex items-center gap-2 w-full" data-testid={`nav-more-${item.label.toLowerCase()}`}>
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </a>
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}
