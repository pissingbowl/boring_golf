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
  const video2Ref = useRef<HTMLVideoElement>(null);
  const videoSection2Ref = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [textOverlayOpacity, setTextOverlayOpacity] = useState(0);
  const [textOverlay2Opacity, setTextOverlay2Opacity] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [video2Ready, setVideo2Ready] = useState(false);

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

  // Handle second video metadata loaded
  useEffect(() => {
    const video = video2Ref.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setVideo2Ready(true);
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    if (video.readyState >= 1) {
      setVideo2Ready(true);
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

      // Scroll-linked video scrubbing (first video)
      if (videoRef.current && videoSectionRef.current && videoReady) {
        const rect = videoSectionRef.current.getBoundingClientRect();
        const sectionHeight = rect.height - window.innerHeight;
        const scrollProgress = Math.max(0, Math.min(1, -rect.top / sectionHeight));
        
        if (videoRef.current.duration && !isNaN(videoRef.current.duration)) {
          videoRef.current.currentTime = scrollProgress * videoRef.current.duration;
        }

        // Text overlay fade in/out (25% sooner: 0.05-0.45 instead of 0.3-0.7)
        let opacity = 0;
        if (scrollProgress > 0.05 && scrollProgress < 0.45) {
          if (scrollProgress < 0.25) {
            opacity = (scrollProgress - 0.05) / 0.2; // Fade in: 0 to 1
          } else {
            opacity = 1 - (scrollProgress - 0.25) / 0.2; // Fade out: 1 to 0
          }
        }
        setTextOverlayOpacity(opacity);
      }

      // Scroll-linked video scrubbing (second video)
      if (video2Ref.current && videoSection2Ref.current && video2Ready) {
        const rect = videoSection2Ref.current.getBoundingClientRect();
        const sectionHeight = rect.height - window.innerHeight;
        const scrollProgress = Math.max(0, Math.min(1, -rect.top / sectionHeight));
        
        if (video2Ref.current.duration && !isNaN(video2Ref.current.duration)) {
          video2Ref.current.currentTime = scrollProgress * video2Ref.current.duration;
        }

        // Text overlay fade in/out for second video (25% sooner: 0.05-0.45)
        let opacity2 = 0;
        if (scrollProgress > 0.05 && scrollProgress < 0.45) {
          if (scrollProgress < 0.25) {
            opacity2 = (scrollProgress - 0.05) / 0.2;
          } else {
            opacity2 = 1 - (scrollProgress - 0.25) / 0.2;
          }
        }
        setTextOverlay2Opacity(opacity2);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, [videoReady, video2Ready]);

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
          <p 
            data-testid="text-hero-subtitle"
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontStyle: 'italic',
              fontWeight: 400,
              color: 'var(--text-muted)',
            }}
          >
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
          background: '#EDEAE4',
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
            padding: 0,
          }}
        >
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <video
              ref={videoRef}
              className="scroll-video"
              src="/videos/golf_aerial.mp4"
              muted
              playsInline
              preload="metadata"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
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
                fontSize: '5rem',
                fontWeight: 500,
                letterSpacing: '0.08em',
                color: '#ffffff',
                textShadow: '0 0 30px rgba(255,255,255,0.9), 0 0 60px rgba(255,255,255,0.7), 0 0 90px rgba(255,255,255,0.5), 0 4px 20px rgba(0,0,0,0.95)',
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

      {/* Triple Phone Demo */}
      <div 
        style={{ 
          position: 'relative', 
          zIndex: 2, 
          width: '100%',
          padding: '32px 20px',
          backgroundColor: '#F5F3EF',
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 1200 800' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 400 Q300 350 600 400 T1200 400' fill='none' stroke='%231A2F23' stroke-width='1' opacity='0.04'/%3E%3Cpath d='M0 300 Q300 250 600 300 T1200 300' fill='none' stroke='%231A2F23' stroke-width='1' opacity='0.04'/%3E%3Cpath d='M0 500 Q300 450 600 500 T1200 500' fill='none' stroke='%231A2F23' stroke-width='1' opacity='0.04'/%3E%3Cpath d='M0 200 Q300 150 600 200 T1200 200' fill='none' stroke='%231A2F23' stroke-width='1' opacity='0.03'/%3E%3Cpath d='M0 600 Q300 550 600 600 T1200 600' fill='none' stroke='%231A2F23' stroke-width='1' opacity='0.03'/%3E%3Cpath d='M0 100 Q300 50 600 100 T1200 100' fill='none' stroke='%231A2F23' stroke-width='1' opacity='0.02'/%3E%3Cpath d='M0 700 Q300 650 600 700 T1200 700' fill='none' stroke='%231A2F23' stroke-width='1' opacity='0.02'/%3E%3C/svg%3E")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
        data-testid="iphone-mockups-container"
      >
        <TriplePhoneDemo />
      </div>
      <section className="bg-section-dark" id="features" style={{ position: 'relative', zIndex: 2 }}>
        <div className="bg-container">
          <div>
            <h2 data-testid="text-feature-title">
              You're not a travel agent.
            </h2>
            <p>
              Someone always ends up managing the trip. Spreadsheets, group texts, 'who owes what.' Not anymore.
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

          <div className="flex items-center justify-center p-4">
            <p className="text-lg font-bold text-[var(--text-cream)]" data-testid="text-tagline">
              Built for the guy who always ends up planning the trip
            </p>
          </div>
        </div>
      </section>

      {/* Second Scroll-Linked Video Section */}
      <div 
        style={{ 
          height: '200vh',
          position: 'relative',
          zIndex: 1,
          background: '#EDEAE4',
        }}
        ref={videoSection2Ref}
        data-testid="video-scroll-section-2"
      >
        <div 
          style={{
            position: 'sticky',
            top: 0,
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 0,
          }}
        >
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <video
              ref={video2Ref}
              src="/videos/2golf_aerial.mp4"
              muted
              playsInline
              preload="auto"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
              data-testid="video-scroll-2"
            />
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                fontFamily: "'Cormorant Garamond', serif",
                fontStyle: 'italic',
                fontSize: '6rem',
                fontWeight: 500,
                letterSpacing: '0.1em',
                color: '#ffffff',
                textShadow: '0 0 40px rgba(255,255,255,0.95), 0 0 80px rgba(255,255,255,0.8), 0 0 120px rgba(255,255,255,0.6), 0 6px 30px rgba(0,0,0,0.98)',
                opacity: textOverlay2Opacity,
                transition: 'opacity 0.15s ease-out',
                pointerEvents: 'none',
                whiteSpace: 'nowrap',
              }}
              data-testid="text-scroll-overlay-2"
            >
              boring is good
            </div>
          </div>
        </div>
      </div>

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
