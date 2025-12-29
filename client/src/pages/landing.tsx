import { Link } from "wouter";
import { Check } from "lucide-react";
import { VibeSwitcher } from "@/components/vibe-switcher";
import mascotImage from "@assets/DISASTERBIRD_1766980970764.PNG";
import { useEffect, useRef } from "react";

export default function Landing() {
  const sectionRef = useRef<HTMLElement>(null);
  const patternRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (!sectionRef.current || !patternRef.current) return;
      
      const section = sectionRef.current;
      const pattern = patternRef.current;
      const rect = section.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      
      // Only animate when section is in view
      if (rect.bottom > 0 && rect.top < windowHeight) {
        // Calculate how far we've scrolled relative to the section
        const scrollProgress = (windowHeight - rect.top) / (windowHeight + rect.height);
        // Move pattern at 50% of scroll speed (parallax effect)
        const parallaxOffset = (scrollProgress - 0.5) * rect.height * 0.5;
        pattern.style.transform = `translateY(${parallaxOffset}px)`;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial call
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-background)" }}>
      {/* Navigation */}
      <nav className="bg-nav">
        <Link href="/" className="bg-nav-logo" data-testid="link-home">
          boring golf<span className="accent">.</span>
        </Link>
        <ul className="bg-nav-links">
          <li><a href="#how-it-works" data-testid="link-nav-how-it-works">How it works</a></li>
          <li><a href="#pricing" data-testid="link-nav-pricing">Pricing</a></li>
          <li><a href="#about" data-testid="link-nav-about">About</a></li>
        </ul>
        <div className="bg-nav-actions">
          <VibeSwitcher />
          <a href="/api/login" className="bg-btn bg-btn-ghost" data-testid="link-signin">
            Sign in
          </a>
          <a href="/api/login" className="bg-btn bg-btn-primary" data-testid="link-get-started">
            Get started
          </a>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="bg-hero">
        <div className="bg-hero-content">
          <h1 data-testid="text-hero-title">
            Golf trips so smooth,<br />they're <em>boring</em>
          </h1>
          <p data-testid="text-hero-subtitle">
            The logistics operating system that handles every detail—flights, tee times, 
            lodging, dinner reservations—so you can focus on the game.
          </p>
          <div className="bg-hero-buttons">
            <Link href="/trip-designer" className="bg-btn bg-btn-primary" data-testid="link-plan-trip">
              Plan your first trip
            </Link>
            <a href="#how-it-works" className="bg-btn bg-btn-secondary" data-testid="link-how-it-works">
              See how it works
            </a>
          </div>
        </div>
        <div className="bg-hero-mascot">
          <img src={mascotImage} alt="Boring Golf Mascot" data-testid="img-mascot" />
        </div>
      </section>

      {/* Trip Cards Section */}
      <section className="bg-section">
        <div className="bg-section-header">
          <h2>Your trips</h2>
          <Link href="/dashboard" className="bg-btn bg-btn-ghost" data-testid="link-view-all">
            View all →
          </Link>
        </div>

        <div className="bg-cards-grid">
          {/* Trip Card 1 */}
          <div className="bg-card bg-trip-card" data-testid="card-trip-bandon">
            <div className="bg-trip-card-header">
              <div>
                <h3>Bandon Dunes</h3>
                <span className="date">Oct 12–15, 2025</span>
              </div>
              <span className="bg-badge bg-badge-accent">8 Players</span>
            </div>
            <div className="bg-avatar-stack">
              <div className="bg-avatar">MK</div>
              <div className="bg-avatar">JT</div>
              <div className="bg-avatar">RB</div>
              <div className="bg-avatar">DL</div>
              <div className="bg-avatar" style={{ background: "var(--bg-muted)" }}>+4</div>
            </div>
            <div className="bg-trip-card-footer">
              <span>4 rounds booked</span>
              <Link href="/dashboard" className="bg-btn bg-btn-ghost" data-testid="link-manage-bandon">Manage →</Link>
            </div>
          </div>

          {/* Trip Card 2 */}
          <div className="bg-card bg-trip-card" data-testid="card-trip-pinehurst">
            <div className="bg-trip-card-header">
              <div>
                <h3>Pinehurst</h3>
                <span className="date">Mar 8–11, 2026</span>
              </div>
              <span className="bg-badge bg-badge-secondary">Planning</span>
            </div>
            <div className="bg-avatar-stack">
              <div className="bg-avatar">CH</div>
              <div className="bg-avatar">PW</div>
              <div className="bg-avatar">SM</div>
              <div className="bg-avatar" style={{ background: "var(--bg-muted)" }}>+5</div>
            </div>
            <div className="bg-trip-card-footer">
              <span>Awaiting 3 RSVPs</span>
              <Link href="/dashboard" className="bg-btn bg-btn-ghost" data-testid="link-manage-pinehurst">Manage →</Link>
            </div>
          </div>

          {/* Trip Card 3 */}
          <div className="bg-card bg-trip-card" data-testid="card-trip-pebble">
            <div className="bg-trip-card-header">
              <div>
                <h3>Pebble Beach</h3>
                <span className="date">Jun 20–23, 2026</span>
              </div>
              <span className="bg-badge bg-badge-muted">Draft</span>
            </div>
            <div className="bg-avatar-stack">
              <div className="bg-avatar">CH</div>
            </div>
            <div className="bg-trip-card-footer">
              <span>Just getting started</span>
              <Link href="/trip-designer" className="bg-btn bg-btn-ghost" data-testid="link-continue-pebble">Continue →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Dark Feature Section */}
      <section 
        ref={sectionRef}
        className="bg-section-dark" 
        id="how-it-works"
        style={{ position: 'relative', overflow: 'hidden' }}
      >
        {/* Topographic pattern overlay */}
        <div
          ref={patternRef}
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '-50%',
            left: '-10%',
            right: '-10%',
            bottom: '-50%',
            backgroundImage: 'url(/patterns/contour.svg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            opacity: 0.05,
            pointerEvents: 'none',
            willChange: 'transform',
          }}
        />
        <div className="bg-container" style={{ position: 'relative', zIndex: 1 }}>
          <div>
            <h2 data-testid="text-feature-title">
              The unseen concierge<br />for your crew
            </h2>
            <p>
              Every logistics nightmare—solved silently. No group texts. No spreadsheets. 
              No "who's got the tee times?"
            </p>
            <ul className="bg-feature-list">
              <li>
                <Check className="bg-feature-icon" />
                <span>Automated tee time coordination across multiple courses</span>
              </li>
              <li>
                <Check className="bg-feature-icon" />
                <span>Flight tracking with automatic shuttle adjustments</span>
              </li>
              <li>
                <Check className="bg-feature-icon" />
                <span>Lodging & roommate pairing without the drama</span>
              </li>
              <li>
                <Check className="bg-feature-icon" />
                <span>Split costs fairly—venmo requests sent automatically</span>
              </li>
            </ul>
          </div>

          <div className="bg-stats-grid">
            <div className="bg-stat">
              <span className="bg-stat-value">847</span>
              <span className="bg-stat-label">Trips planned</span>
            </div>
            <div className="bg-stat">
              <span className="bg-stat-value">6.2k</span>
              <span className="bg-stat-label">Golfers served</span>
            </div>
            <div className="bg-stat">
              <span className="bg-stat-value">94%</span>
              <span className="bg-stat-label">On-time arrivals</span>
            </div>
            <div className="bg-stat">
              <span className="bg-stat-value">0</span>
              <span className="bg-stat-label">Group texts needed</span>
            </div>
          </div>
        </div>
      </section>

      {/* Form Section */}
      <section className="bg-section">
        <div className="bg-card-white bg-container-sm" style={{ margin: "0 auto" }}>
          <h3 style={{ textAlign: "center", marginBottom: "var(--space-2)" }}>Plan a trip</h3>
          <p style={{ textAlign: "center", color: "var(--bg-muted)", marginBottom: "var(--space-8)" }}>
            Tell us where you're headed. We'll handle the rest.
          </p>

          <div className="bg-form-group">
            <label className="bg-form-label">Trip name</label>
            <input
              type="text"
              className="bg-form-input"
              placeholder="e.g., Annual Bandon Trip"
              data-testid="input-trip-name"
            />
          </div>

          <div className="bg-form-row">
            <div className="bg-form-group">
              <label className="bg-form-label">Destination</label>
              <input
                type="text"
                className="bg-form-input"
                placeholder="Course or region"
                data-testid="input-destination"
              />
            </div>
            <div className="bg-form-group">
              <label className="bg-form-label">Group size</label>
              <input
                type="number"
                className="bg-form-input"
                placeholder="8"
                min={2}
                max={24}
                data-testid="input-group-size"
              />
            </div>
          </div>

          <div className="bg-form-row">
            <div className="bg-form-group">
              <label className="bg-form-label">Start date</label>
              <input
                type="date"
                className="bg-form-input"
                data-testid="input-start-date"
              />
            </div>
            <div className="bg-form-group">
              <label className="bg-form-label">End date</label>
              <input
                type="date"
                className="bg-form-input"
                data-testid="input-end-date"
              />
            </div>
          </div>

          <Link
            href="/trip-designer"
            className="bg-btn bg-btn-primary"
            style={{ width: "100%", marginTop: "var(--space-4)", display: "flex", justifyContent: "center" }}
            data-testid="button-start-planning"
          >
            Start planning
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-footer">
        <div className="bg-footer-content">
          <div className="bg-footer-brand">
            <Link href="/" className="bg-nav-logo" data-testid="link-footer-home">
              boring golf<span className="accent">.</span>
            </Link>
            <p>
              The logistics operating system for golf trips. Built by golfers 
              who were tired of the chaos.
            </p>
          </div>

          <div className="bg-footer-links">
            <h4>Product</h4>
            <ul>
              <li><a href="#features" data-testid="link-footer-features">Features</a></li>
              <li><a href="#pricing" id="pricing" data-testid="link-footer-pricing">Pricing</a></li>
              <li><a href="#integrations" data-testid="link-footer-integrations">Integrations</a></li>
              <li><a href="#api" data-testid="link-footer-api">API</a></li>
            </ul>
          </div>

          <div className="bg-footer-links">
            <h4>Company</h4>
            <ul>
              <li><a href="#about" id="about" data-testid="link-footer-about">About</a></li>
              <li><a href="#blog" data-testid="link-footer-blog">Blog</a></li>
              <li><a href="#careers" data-testid="link-footer-careers">Careers</a></li>
              <li><a href="#contact" data-testid="link-footer-contact">Contact</a></li>
            </ul>
          </div>

          <div className="bg-footer-links">
            <h4>Legal</h4>
            <ul>
              <li><a href="#privacy" data-testid="link-footer-privacy">Privacy</a></li>
              <li><a href="#terms" data-testid="link-footer-terms">Terms</a></li>
              <li><a href="#security" data-testid="link-footer-security">Security</a></li>
            </ul>
          </div>
        </div>

        <div className="bg-footer-bottom">
          <span>2025 Boring Golf. All rights reserved.</span>
          <span>Made with care in Chicago</span>
        </div>
      </footer>
    </div>
  );
}
