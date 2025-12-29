import { Link } from "wouter";
import { Check } from "lucide-react";
import { VibeSwitcher } from "@/components/vibe-switcher";
import { TriplePhoneDemo } from "@/components/triple-phone/TriplePhoneDemo";
import mascotImage from "@assets/DISASTERBIRD_1766980970764.PNG";
import canvasTexture from "@assets/canvas_1766999306973.png";
import { useEffect, useRef, useState } from "react";

export default function Landing() {
  const patternRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoSectionRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [textOverlayOpacity, setTextOverlayOpacity] = useState(0);
  const [videoReady, setVideoReady] = useState(false);

  // Handle video metadata loaded
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setVideoReady(true);
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    // Check if already loaded
    if (video.readyState >= 1) {
      setVideoReady(true);
    }

    return () => video.removeEventListener('loadedmetadata', handleLoadedMetadata);
  }, []);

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

      // Scroll-linked video scrubbing
      if (videoRef.current && videoSectionRef.current && videoReady) {
        const rect = videoSectionRef.current.getBoundingClientRect();
        const sectionHeight = rect.height - window.innerHeight;
        const scrollProgress = Math.max(0, Math.min(1, -rect.top / sectionHeight));
        
        if (videoRef.current.duration && !isNaN(videoRef.current.duration)) {
          videoRef.current.currentTime = scrollProgress * videoRef.current.duration;
        }

        // Text overlay fade in early, stay visible until end, then fade out quickly
        let opacity = 0;
        if (scrollProgress > 0.15) {
          if (scrollProgress < 0.35) {
            // Fade in: 15% to 35%
            opacity = (scrollProgress - 0.15) / 0.2;
          } else if (scrollProgress < 0.85) {
            // Stay fully visible: 35% to 85%
            opacity = 1;
          } else {
            // Fade out quickly at end: 85% to 100%
            opacity = 1 - (scrollProgress - 0.85) / 0.15;
          }
        }
        setTextOverlayOpacity(opacity);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, [videoReady]);

  return (
    <div 
      className="min-h-screen" 
      style={{ background: "var(--bg-background)", position: 'relative' }}
    >
      {/* Canvas texture - very back layer */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `url(${canvasTexture})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'repeat',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      {/* Contour pattern - sits above canvas */}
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
          zIndex: 1,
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
      <section className="bg-hero pt-[0px] pb-[0px]" style={{ position: 'relative', zIndex: 2 }}>
        <div className="bg-hero-content">
          <h1 data-testid="text-hero-title">
            Golf trips so smooth,<br />they're <em>boring</em>
          </h1>
          <p data-testid="text-hero-subtitle">
            The logistics operating system that handles every detail—flights, tee times, 
            lodging, dinner reservations—so you can focus on the game.
          </p>
          <div className="bg-hero-buttons">
            <Link 
              href="/trip-designer"
              className="bg-btn bg-btn-primary text-[17px]" 
              data-testid="link-plan-trip"
            >
              Plan your first trip
            </Link>
          </div>
        </div>
        <div className="bg-hero-mascot">
          <img src={mascotImage} alt="Boring Golf Mascot" data-testid="img-mascot" />
        </div>
      </section>

      {/* Scroll-linked Video Section */}
      <div 
        ref={videoSectionRef}
        className="video-scroll-section"
        style={{ 
          position: 'relative', 
          zIndex: 2,
          height: '200vh',
          background: 'var(--bg-cream)',
        }}
        data-testid="video-scroll-section"
      >
        <div 
          style={{
            position: 'sticky',
            top: 0,
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px 20px',
          }}
        >
          <div style={{ position: 'relative', width: '100%', maxWidth: '1200px' }}>
            <video
              ref={videoRef}
              className="scroll-video"
              src="/videos/golf_aerial.mp4"
              muted
              playsInline
              preload="metadata"
              style={{
                width: '100%',
                height: 'auto',
                maxHeight: '80vh',
                objectFit: 'cover',
                borderRadius: '10px',
                border: '1px solid rgba(201, 162, 39, 0.2)',
                display: 'block',
              }}
              data-testid="video-scroll"
            />
            <div 
              className="scroll-text-overlay"
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontStyle: 'italic',
                fontSize: '4rem',
                color: 'white',
                textShadow: '0 2px 20px rgba(0,0,0,0.5)',
                opacity: textOverlayOpacity,
                transition: 'opacity 0.1s ease-out',
                pointerEvents: 'none',
                whiteSpace: 'nowrap',
              }}
              data-testid="text-scroll-overlay"
            >
              this is boring
            </div>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="w-full border-t border-[var(--bg-accent)]/20" style={{ position: 'relative', zIndex: 2 }} />
      {/* Triple Phone Demo */}
      <div 
        style={{ 
          position: 'relative', 
          zIndex: 2, 
          width: '100%',
          padding: '60px 20px',
          background: 'linear-gradient(180deg, var(--bg-cream) 0%, var(--bg-dark) 100%)',
        }}
        data-testid="iphone-mockups-container"
      >
        <TriplePhoneDemo />
      </div>
      {/* Divider */}
      <div className="w-full border-t border-[var(--bg-accent)]/30" style={{ position: 'relative', zIndex: 2 }} />
      <section className="bg-section-dark border border-[var(--bg-accent)]/20 rounded-lg mx-4" id="features" style={{ position: 'relative', zIndex: 2 }}>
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
      <footer className="bg-footer" style={{ position: 'relative', zIndex: 2 }}>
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
