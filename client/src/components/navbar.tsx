import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { VibeSwitcher } from "@/components/vibe-switcher";
import { LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";

interface NavBarProps {
  showAuthLinks?: boolean;
}

export function NavBar({ showAuthLinks = true }: NavBarProps) {
  const [location, setLocation] = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const lastScrollY = useRef(0);

  const { data: user } = useQuery({
    queryKey: ['/api/auth/me'],
    retry: false,
    queryFn: async () => {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (res.status === 401) return null;
      if (!res.ok) throw new Error('Failed to check auth');
      return res.json();
    },
  });

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
      
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
        setNavVisible(false);
      } else if (currentScrollY < lastScrollY.current) {
        setNavVisible(true);
      }
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/signout', { 
        method: 'POST', 
        credentials: 'include' 
      });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      setLocation('/');
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  const isActive = (path: string) => location === path;

  return (
    <>
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: '15px',
          background: 'var(--accent)',
          opacity: 0.65,
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 100,
          transition: 'background 0.3s ease',
        }}
        data-testid="frosted-accent-bar"
      />
      <nav 
        className="bg-nav" 
        style={{ 
          position: 'sticky',
          top: 15,
          zIndex: 50,
          background: 'rgba(245, 243, 239, 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(26, 47, 35, 0.06)',
          boxShadow: isScrolled ? '0 2px 8px rgba(0, 0, 0, 0.04)' : 'none',
          transform: navVisible ? 'translateY(0)' : 'translateY(-100%)',
          transition: 'box-shadow 0.2s ease, transform 0.3s ease',
        }}
        data-testid="nav-main"
      >
        <Link href="/" className="bg-nav-logo" data-testid="link-home">
          <span style={{ fontSize: '1.5em', fontWeight: 700 }}>boring</span> golf<span className="accent">.</span>
        </Link>
        <ul className="bg-nav-links">
          <li>
            <Link 
              href="/" 
              data-testid="link-nav-home"
              style={{ opacity: isActive('/') ? 1 : 0.7 }}
            >
              Home
            </Link>
          </li>
          {user && (
            <li>
              <Link 
                href="/my-trips" 
                data-testid="link-nav-my-trips"
                style={{ opacity: isActive('/my-trips') ? 1 : 0.7 }}
              >
                My Trips
              </Link>
            </li>
          )}
          <li><a href="/#merch" data-testid="link-nav-merch">Merch</a></li>
          <li><a href="/#about" data-testid="link-nav-about">About</a></li>
          <li><a href="/#help" data-testid="link-nav-help">Help</a></li>
        </ul>
        <div className="bg-nav-actions">
          <VibeSwitcher />
          {showAuthLinks && (
            user ? (
              <>
                <Link href="/my-trips" className="bg-btn bg-btn-ghost" data-testid="link-my-trips">
                  <User style={{ width: 16, height: 16, marginRight: 6 }} />
                  My Trips
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  data-testid="button-signout"
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: "0.875rem",
                    fontWeight: 500,
                    color: "var(--bg-primary)",
                    opacity: 0.7,
                  }}
                >
                  <LogOut style={{ width: 16, height: 16, marginRight: 6 }} />
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Link href="/signin" className="bg-btn bg-btn-ghost" data-testid="link-signin">
                  Sign in
                </Link>
                <Link href="/trip-designer" className="bg-btn bg-btn-primary" data-testid="link-get-started">
                  Get started
                </Link>
              </>
            )
          )}
        </div>
      </nav>
    </>
  );
}
