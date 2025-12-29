import { Link } from "wouter";
import { Check } from "lucide-react";
import { VibeSwitcher } from "@/components/vibe-switcher";
import mascotImage from "@assets/DISASTERBIRD_1766980970764.PNG";
import { useEffect, useRef, useState } from "react";

export default function Landing() {
  const patternRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Parallax pattern
      if (patternRef.current) {
        const scrollY = window.scrollY;
        const parallaxOffset = scrollY * 0.5;
        patternRef.current.style.transform = `translateY(${-parallaxOffset}px)`;
      }
      
      // Nav shadow on scroll
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToForm = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const formSection = document.getElementById('plan-trip');
    if (formSection) {
      formSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div 
      className="min-h-screen" 
      style={{ background: "var(--bg-background)", position: 'relative', overflow: 'hidden' }}
    >
      <div
        ref={patternRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: '-20%',
          left: '-10%',
          right: '-10%',
          bottom: '-20%',
          backgroundImage: 'url(/patterns/contour.svg)',
          backgroundSize: '120% auto',
          backgroundPosition: 'center',
          backgroundRepeat: 'repeat-y',
          opacity: 0.04,
          pointerEvents: 'none',
          willChange: 'transform',
          zIndex: 0,
        }}
      />

      <nav 
        className="bg-nav" 
        style={{ 
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'rgba(245, 243, 239, 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(26, 47, 35, 0.06)',
          boxShadow: isScrolled ? '0 2px 8px rgba(0, 0, 0, 0.04)' : 'none',
          transition: 'box-shadow 0.2s ease',
        }}
      >
        <Link href="/" className="bg-nav-logo" data-testid="link-home">
          boring golf<span className="accent">.</span>
        </Link>
        <ul className="bg-nav-links">
          <li><a href="#pricing" data-testid="link-nav-pricing">Pricing</a></li>
          <li><a href="#about" data-testid="link-nav-about">About</a></li>
        </ul>
        <div className="bg-nav-actions">
          <VibeSwitcher />
          <Link href="/dashboard" className="bg-btn bg-btn-ghost" data-testid="link-ops">
            Ops
          </Link>
          <a href="/api/login" className="bg-btn bg-btn-ghost" data-testid="link-signin">
            Sign in
          </a>
          <a href="/api/login" className="bg-btn bg-btn-primary" data-testid="link-get-started">
            Get started
          </a>
        </div>
      </nav>

      <section className="bg-hero" style={{ position: 'relative', zIndex: 1 }}>
        <div className="bg-hero-content">
          <h1 data-testid="text-hero-title">
            Golf trips so smooth,<br />they're <em>boring</em>
          </h1>
          <p data-testid="text-hero-subtitle">
            The logistics operating system that handles every detail—flights, tee times, 
            lodging, dinner reservations—so you can focus on the game.
          </p>
          <div className="bg-hero-buttons">
            <a 
              href="#plan-trip" 
              onClick={scrollToForm}
              className="bg-btn bg-btn-primary" 
              data-testid="link-plan-trip"
            >
              Plan your first trip
            </a>
          </div>
        </div>
        <div className="bg-hero-mascot">
          <img src={mascotImage} alt="Boring Golf Mascot" data-testid="img-mascot" />
        </div>
      </section>

      <section className="bg-section" id="plan-trip" style={{ position: 'relative', zIndex: 1 }}>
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

      {/* Aerial Golf Video Divider */}
      <div 
        style={{ 
          position: 'relative', 
          zIndex: 1, 
          width: '100%', 
          height: '300px', 
          overflow: 'hidden' 
        }}
      >
        <video
          autoPlay
          muted
          loop
          playsInline
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
          data-testid="video-aerial-divider"
        >
          <source src="/videos/aerial-golf.mov" type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      </div>

      <section className="bg-section-dark" id="features" style={{ position: 'relative', zIndex: 1 }}>
        <div className="bg-container">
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

      <footer className="bg-footer" style={{ position: 'relative', zIndex: 1 }}>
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
