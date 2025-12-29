import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { 
  LayoutDashboard, 
  Users, 
  MapPin, 
  Trophy, 
  Settings,
  LogOut,
  Loader2,
  Menu,
  X,
  Terminal
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface AdminLayoutProps {
  children: React.ReactNode;
}

interface AdminSession {
  authenticated: boolean;
  email?: string;
  loginTime?: string;
}

const navItems = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/trips", label: "Trips", icon: MapPin },
  { href: "/admin/games", label: "Games", icon: Trophy },
  { href: "/admin/system", label: "System", icon: Settings },
  { href: "/admin/ops-back", label: "OPS_BACK", icon: Terminal, special: true },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [location, setLocation] = useLocation();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const response = await fetch("/api/admin/session", { credentials: "include" });
      const data: AdminSession = await response.json();
      setSession(data);
      
      if (!data.authenticated) {
        setLocation("/admin");
      }
    } catch {
      setLocation("/admin");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/admin/logout", {});
      setLocation("/admin");
    } catch {
      setLocation("/admin");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <Loader2 className="w-8 h-8 animate-spin text-gray-500" />
      </div>
    );
  }

  if (!session?.authenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white dark:bg-gray-800 rounded-md shadow-md"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        data-testid="button-mobile-menu"
      >
        {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-gray-900 dark:bg-gray-950 transform transition-transform duration-200 ease-in-out
        lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-gray-800">
            <h1 className="text-xl font-bold text-white">Admin Panel</h1>
            <p className="text-xs text-gray-400 mt-1 truncate">{session.email}</p>
          </div>
          
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => {
              const isActive = location === item.href;
              const isSpecial = 'special' in item && item.special;
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? isSpecial 
                          ? "bg-green-900/50 text-green-400 border border-green-500/50"
                          : "bg-gray-800 text-white"
                        : isSpecial
                          ? "text-green-500 hover:bg-green-900/30 hover:text-green-400 border border-transparent hover:border-green-500/30"
                          : "text-gray-400 hover:bg-gray-800 hover:text-white"
                    }`}
                    onClick={() => setSidebarOpen(false)}
                    data-testid={`nav-admin-${item.label.toLowerCase().replace('_', '-')}`}
                  >
                    <item.icon className={`w-4 h-4 ${isSpecial ? "text-green-500" : ""}`} />
                    <span className={isSpecial ? "font-mono" : ""}>{item.label}</span>
                    {isSpecial && (
                      <span className="ml-auto w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-gray-800">
            <Button
              variant="ghost"
              className="w-full justify-start text-gray-400 hover:text-white hover:bg-gray-800"
              onClick={handleLogout}
              data-testid="button-admin-logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="lg:ml-64 min-h-screen">
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
