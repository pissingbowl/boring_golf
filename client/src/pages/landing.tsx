import { Link, useLocation } from "wouter";
import { Check } from "lucide-react";
import { VibeSwitcher } from "@/components/vibe-switcher";
import { TriplePhoneDemo } from "@/components/triple-phone/TriplePhoneDemo";
import { SecondPhoneRowDemo } from "@/components/triple-phone/SecondPhoneRowDemo";
import mascotImage from "@assets/DISASTERBIRD_1766980970764.PNG";
import canvasTexture from "@assets/canvas_1766999306973.png";
import topoPattern from "@assets/4_1767013761580.png";
import { useEffect, useRef, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";

// Custom hook for fade-in on scroll
function useFadeInOnScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, []);

  return { ref, isVisible };
}

export default function Landing() {
  const [, setLocation] = useLocation();
  const patternRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoSectionRef = useRef<HTMLDivElement>(null);
  const video2Ref = useRef<HTMLVideoElement>(null);
  const videoSection2Ref = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const lastScrollY = useRef(0);
  const [textOverlayOpacity, setTextOverlayOpacity] = useState(0);
  const [textOverlay2Opacity, setTextOverlay2Opacity] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [video2Ready, setVideo2Ready] = useState(false);

  // Check if user is authenticated - redirect to /my-trips if so
  const { data: user, isLoading: authLoading } = useQuery({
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
    if (!authLoading && user) {
      console.log('User authenticated on landing page, redirecting to /my-trips');
      // Use window.location for a full page navigation to ensure cookies are sent
      window.location.href = '/my-trips';
    }
  }, [user, authLoading]);
  
  // Fade-in on scroll for key sections
  const phoneDemoFade = useFadeInOnScroll();
  const featuresFade = useFadeInOnScroll();
  const secondPhoneFade = useFadeInOnScroll();
  const formFade = useFadeInOnScroll();
  
  // Track video play counts - disable scroll effect after 2 plays
  const video1PlayCount = useRef(0);
  const video2PlayCount = useRef(0);
  const video1WasAtEnd = useRef(false);
  const video2WasAtEnd = useRef(false);
  const [video1Disabled, setVideo1Disabled] = useState(false);
  const [video2Disabled, setVideo2Disabled] = useState(false);

  // Sticky text state for video 1
  const [text1Phase, setText1Phase] = useState<'fadein' | 'sticky' | 'fadeout' | 'hidden'>('hidden');
  const text1StickyTimer = useRef<NodeJS.Timeout | null>(null);
  const text1ReachedFull = useRef(false);

  // Sticky text state for video 2
  const [text2Phase, setText2Phase] = useState<'fadein' | 'sticky' | 'fadeout' | 'hidden'>('hidden');
  const text2StickyTimer = useRef<NodeJS.Timeout | null>(null);
  const text2ReachedFull = useRef(false);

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
      
      // Hide nav on scroll down, show on scroll up
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
        // Scrolling down and past threshold
        setNavVisible(false);
      } else if (currentScrollY < lastScrollY.current) {
        // Scrolling up
        setNavVisible(true);
      }
      lastScrollY.current = currentScrollY;

      // Auto-play video when it reaches top 10% of viewport (first video)
      if (videoRef.current && videoSectionRef.current && videoReady && !video1Disabled) {
        const rect = videoSectionRef.current.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const triggerPoint = viewportHeight * 0.1; // Top 10% of viewport
        
        // Check if the video section top has passed the trigger point
        const shouldPlay = rect.top <= triggerPoint && rect.bottom > 0;
        
        if (shouldPlay && videoRef.current.paused) {
          videoRef.current.play().catch(() => {});
        } else if (!shouldPlay && !videoRef.current.paused) {
          videoRef.current.pause();
        }

        // Calculate scroll progress for text overlay
        const sectionHeight = rect.height - viewportHeight;
        const scrollProgress = Math.max(0, Math.min(1, -rect.top / sectionHeight));

        // Track play completions
        const isAtEnd = scrollProgress > 0.95;
        if (isAtEnd && !video1WasAtEnd.current) {
          video1PlayCount.current++;
          if (video1PlayCount.current >= 2) {
            setVideo1Disabled(true);
          }
        }
        video1WasAtEnd.current = isAtEnd;

        // Sticky text behavior for video 1
        // Fade in from 0.05 to 0.20, then become sticky, then fade out after 3s timer
        if (scrollProgress < 0.05) {
          // Before fade in zone
          setText1Phase('hidden');
          setTextOverlayOpacity(0);
          text1ReachedFull.current = false;
          if (text1StickyTimer.current) {
            clearTimeout(text1StickyTimer.current);
            text1StickyTimer.current = null;
          }
        } else if (scrollProgress >= 0.05 && scrollProgress < 0.20) {
          // Fade in phase
          const fadeProgress = (scrollProgress - 0.05) / 0.15;
          setTextOverlayOpacity(fadeProgress);
          setText1Phase('fadein');
          text1ReachedFull.current = false;
        } else if (scrollProgress >= 0.20 && !text1ReachedFull.current) {
          // Just reached full opacity - start sticky phase with timer
          text1ReachedFull.current = true;
          setTextOverlayOpacity(1);
          setText1Phase('sticky');
          
          // Start 3-second timer for fade out
          if (text1StickyTimer.current) {
            clearTimeout(text1StickyTimer.current);
          }
          text1StickyTimer.current = setTimeout(() => {
            setText1Phase('fadeout');
          }, 3000);
        }
      }

      // Auto-play video when it reaches top 10% of viewport (second video)
      if (video2Ref.current && videoSection2Ref.current && video2Ready && !video2Disabled) {
        const rect = videoSection2Ref.current.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const triggerPoint = viewportHeight * 0.1; // Top 10% of viewport
        
        // Check if the video section top has passed the trigger point
        const shouldPlay = rect.top <= triggerPoint && rect.bottom > 0;
        
        if (shouldPlay && video2Ref.current.paused) {
          video2Ref.current.play().catch(() => {});
        } else if (!shouldPlay && !video2Ref.current.paused) {
          video2Ref.current.pause();
        }

        // Calculate scroll progress for text overlay
        const sectionHeight = rect.height - viewportHeight;
        const scrollProgress = Math.max(0, Math.min(1, -rect.top / sectionHeight));

        // Track play completions
        const isAtEnd = scrollProgress > 0.95;
        if (isAtEnd && !video2WasAtEnd.current) {
          video2PlayCount.current++;
          if (video2PlayCount.current >= 2) {
            setVideo2Disabled(true);
          }
        }
        video2WasAtEnd.current = isAtEnd;

        // Sticky text behavior for video 2
        if (scrollProgress < 0.05) {
          setText2Phase('hidden');
          setTextOverlay2Opacity(0);
          text2ReachedFull.current = false;
          if (text2StickyTimer.current) {
            clearTimeout(text2StickyTimer.current);
            text2StickyTimer.current = null;
          }
        } else if (scrollProgress >= 0.05 && scrollProgress < 0.20) {
          const fadeProgress = (scrollProgress - 0.05) / 0.15;
          setTextOverlay2Opacity(fadeProgress);
          setText2Phase('fadein');
          text2ReachedFull.current = false;
        } else if (scrollProgress >= 0.20 && !text2ReachedFull.current) {
          text2ReachedFull.current = true;
          setTextOverlay2Opacity(1);
          setText2Phase('sticky');
          
          if (text2StickyTimer.current) {
            clearTimeout(text2StickyTimer.current);
          }
          text2StickyTimer.current = setTimeout(() => {
            setText2Phase('fadeout');
          }, 3000);
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      // Cleanup timers
      if (text1StickyTimer.current) {
        clearTimeout(text1StickyTimer.current);
      }
      if (text2StickyTimer.current) {
        clearTimeout(text2StickyTimer.current);
      }
    };
  }, [videoReady, video2Ready, video1Disabled, video2Disabled]);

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
      {/* Frosted Accent Bar */}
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
      >
        <Link href="/" className="bg-nav-logo" data-testid="link-home">
          <span style={{ fontSize: '1.5em', fontWeight: 700 }}>boring</span> golf<span className="accent">.</span>
        </Link>
        <ul className="bg-nav-links">
          <li><Link href="/" data-testid="link-nav-home">Home</Link></li>
          <li><a href="#merch" data-testid="link-nav-merch">Merch</a></li>
          <li><a href="#about" data-testid="link-nav-about">About</a></li>
          <li><a href="#help" data-testid="link-nav-help">Help</a></li>
        </ul>
        <div className="bg-nav-actions">
          <VibeSwitcher />
          <Link href="/dashboard" className="bg-btn bg-btn-ghost" data-testid="link-ops">
            Ops
          </Link>
          <a href="#plan-trip" className="bg-btn bg-btn-ghost" data-testid="link-signin">
            Sign in
          </a>
          <a href="#plan-trip" className="bg-btn bg-btn-primary" data-testid="link-get-started">
            Get started
          </a>
        </div>
      </nav>
      <section className="bg-hero pt-[0px] pb-[0px]" style={{ position: 'relative', zIndex: 2 }}>
        <div className="bg-hero-content">
          <h1 style={{ marginBottom: '1.5rem', whiteSpace: 'nowrap' }} data-testid="text-hero-title">
            Golf trips so smooth they're <em>boring</em>
          </h1>
          <p
            data-testid="text-hero-goal"
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontStyle: 'italic',
              fontWeight: 400,
              fontSize: '1.25rem',
              color: 'var(--text-secondary)',
              marginBottom: '1.5rem',
            }}
          >
            That is the goal.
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
        <div className="bg-hero-mascot" style={{ position: 'relative' }}>
          <img 
            src={mascotImage} 
            alt="Boring Golf Mascot" 
            data-testid="img-mascot"
            style={{
              filter: 'drop-shadow(0 8px 16px rgba(0, 0, 0, 0.25))',
              position: 'relative',
              zIndex: 1,
            }}
          />
          {/* Ground shadow under feet */}
          <div
            style={{
              position: 'absolute',
              bottom: '5%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '60%',
              height: '12px',
              background: 'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.1) 40%, transparent 70%)',
              borderRadius: '50%',
              zIndex: 0,
            }}
          />
        </div>
      </section>

      {/* Make Golf Fun Again tagline */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          padding: '24px 20px 16px 20px',
          backgroundColor: 'var(--bg-background)',
          textAlign: 'center',
        }}
        data-testid="make-golf-fun-container"
      >
        <p
          style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontStyle: 'italic',
            fontWeight: 400,
            fontSize: '1.5rem',
            color: 'var(--text-secondary)',
            margin: 0,
          }}
          data-testid="text-make-golf-fun"
        >
          make golf fun again
        </p>
      </div>

      {/* Three Labels - Clickable Navigation */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          padding: '0 20px 16px 20px',
          backgroundColor: 'var(--bg-background)',
          display: 'flex',
          justifyContent: 'center',
          gap: '24px',
          flexWrap: 'wrap',
        }}
        data-testid="three-labels-container"
      >
        <Link
          href="/trip-designer"
          className="landing-label-link"
          data-testid="label-plan-trip"
        >
          plan your golf trip
        </Link>
        <a
          href="#method"
          className="landing-label-link"
          data-testid="label-learn-method"
        >
          learn the method
        </a>
        <Link
          href="/charliescorecard"
          className="landing-label-link"
          data-testid="label-swing-charlie"
        >
          swing with charlie
        </Link>
      </div>

      {/* Triple Phone Demo */}
      <div 
        ref={phoneDemoFade.ref}
        className={`fade-in-section ${phoneDemoFade.isVisible ? 'is-visible' : ''}`}
        style={{ 
          position: 'relative', 
          zIndex: 2, 
          width: '100%',
          padding: '32px 20px',
          backgroundColor: 'var(--bg-background)',
          borderTop: '1px solid #9ca3af',
          borderBottom: '1px solid #9ca3af',
          borderLeft: '1px solid #9ca3af',
        }}
        data-testid="iphone-mockups-container"
      >
        <div 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: `url(${topoPattern})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.04,
            mixBlendMode: 'multiply',
            pointerEvents: 'none',
          }}
        />
        <TriplePhoneDemo />
      </div>
      <section 
        ref={featuresFade.ref as React.RefObject<HTMLElement>}
        className={`bg-section-dark fade-in-section ${featuresFade.isVisible ? 'is-visible' : ''}`} 
        id="features" 
        style={{ position: 'relative', zIndex: 2, overflow: 'hidden' }}
      >
        <div 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: `url(${topoPattern})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.08,
            filter: 'invert(1)',
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />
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
            <p 
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '2rem',
                fontWeight: 400,
                color: 'var(--text-cream)',
                lineHeight: 1.2,
              }}
              data-testid="text-tagline"
            >
              Built for the guy who always ends up planning the trip
            </p>
          </div>
        </div>
      </section>

      {/* Second Phone Row Demo */}
      <div 
        ref={secondPhoneFade.ref}
        className={`fade-in-section ${secondPhoneFade.isVisible ? 'is-visible' : ''}`}
        style={{ 
          position: 'relative', 
          zIndex: 2, 
          width: '100%',
          padding: '32px 20px',
          backgroundColor: 'var(--bg-background)',
          borderTop: '1px solid #9ca3af',
          borderBottom: '1px solid #9ca3af',
          borderLeft: '1px solid #9ca3af',
        }}
        data-testid="second-phone-mockups-container"
      >
        <div 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: `url(${topoPattern})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.04,
            mixBlendMode: 'multiply',
            pointerEvents: 'none',
          }}
        />
        <SecondPhoneRowDemo />
      </div>

      {/* Plan Your Trip Form Section */}
      <section
        id="plan-trip"
        ref={formFade.ref as React.RefObject<HTMLElement>}
        className={`fade-in-section ${formFade.isVisible ? 'is-visible' : ''}`}
        style={{
          position: 'relative',
          zIndex: 2,
          padding: '80px 20px',
          minHeight: '60vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        data-testid="section-plan-trip-form"
      >
        {/* Canvas texture background */}
        <div
          style={{
            position: 'absolute',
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
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            width: '100%',
            maxWidth: '500px',
          }}
        >
          <div 
            style={{
              textAlign: 'center',
              marginBottom: '40px',
            }}
          >
            <h2
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '2.5rem',
                fontWeight: 500,
                color: 'var(--text-primary)',
                marginBottom: '12px',
              }}
              data-testid="text-plan-form-title"
            >
              Ready to plan your trip?
            </h2>
            <p
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontStyle: 'italic',
                fontSize: '1.125rem',
                color: 'var(--text-muted)',
              }}
              data-testid="text-plan-form-subtitle"
            >
              Tell us a bit about yourself to get started
            </p>
          </div>

          <form
            data-testid="form-prefill"
            style={{
              background: 'var(--bg-surface)',
              borderRadius: '8px',
              padding: '32px',
              boxShadow: '0 4px 24px rgba(0, 0, 0, 0.08)',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ marginBottom: '20px' }}>
              <label
                htmlFor="prefill-name"
                style={{
                  display: 'block',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: 'var(--text-primary)',
                  marginBottom: '6px',
                }}
              >
                Your name
              </label>
              <input
                id="prefill-name"
                name="name"
                type="text"
                required
                placeholder="John Smith"
                data-testid="input-prefill-name"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  fontSize: '1rem',
                  fontFamily: 'Inter, sans-serif',
                  border: '1px solid var(--border)',
                  borderRadius: '6px',
                  background: 'var(--bg-background)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label
                htmlFor="prefill-email"
                style={{
                  display: 'block',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: 'var(--text-primary)',
                  marginBottom: '6px',
                }}
              >
                Email
              </label>
              <input
                id="prefill-email"
                name="email"
                type="email"
                required
                placeholder="john@example.com"
                data-testid="input-prefill-email"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  fontSize: '1rem',
                  fontFamily: 'Inter, sans-serif',
                  border: '1px solid var(--border)',
                  borderRadius: '6px',
                  background: 'var(--bg-background)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
              <div>
                <label
                  htmlFor="prefill-handicap"
                  style={{
                    display: 'block',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: 'var(--text-primary)',
                    marginBottom: '6px',
                  }}
                >
                  Handicap
                </label>
                <input
                  id="prefill-handicap"
                  name="handicap"
                  type="number"
                  min="0"
                  max="54"
                  placeholder="0-54"
                  data-testid="input-prefill-handicap"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    fontSize: '1rem',
                    fontFamily: 'Inter, sans-serif',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    background: 'var(--bg-background)',
                    color: 'var(--text-primary)',
                    outline: 'none',
                  }}
                />
              </div>
              <div>
                <label
                  htmlFor="prefill-airport"
                  style={{
                    display: 'block',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: 'var(--text-primary)',
                    marginBottom: '6px',
                  }}
                >
                  Home airport
                </label>
                <input
                  id="prefill-airport"
                  name="homeAirport"
                  type="text"
                  maxLength={4}
                  placeholder="ORD"
                  data-testid="input-prefill-airport"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    fontSize: '1rem',
                    fontFamily: 'Inter, sans-serif',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    background: 'var(--bg-background)',
                    color: 'var(--text-primary)',
                    outline: 'none',
                    textTransform: 'uppercase',
                  }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '28px' }}>
              <label
                htmlFor="prefill-shirt"
                style={{
                  display: 'block',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: 'var(--text-primary)',
                  marginBottom: '6px',
                }}
              >
                T-shirt size
              </label>
              <select
                id="prefill-shirt"
                name="shirtSize"
                data-testid="select-prefill-shirt"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  fontSize: '1rem',
                  fontFamily: 'Inter, sans-serif',
                  border: '1px solid var(--border)',
                  borderRadius: '6px',
                  background: 'var(--bg-background)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="">Select size</option>
                <option value="S">Small</option>
                <option value="M">Medium</option>
                <option value="L">Large</option>
                <option value="XL">X-Large</option>
                <option value="XXL">XX-Large</option>
                <option value="3XL">3X-Large</option>
              </select>
            </div>

            <button
              type="button"
              className="bg-btn bg-btn-primary"
              data-testid="button-prefill-submit"
              onClick={async () => {
                const form = document.querySelector('form[data-testid="form-prefill"]') as HTMLFormElement;
                const formData = new FormData(form);
                const email = formData.get('email') as string;

                if (!email) {
                  alert('Please enter your email');
                  return;
                }

                const data = {
                  name: formData.get('name') as string,
                  email: email,
                  handicap: formData.get('handicap') as string,
                  home_airport: (formData.get('homeAirport') as string || '').toUpperCase(),
                  shirt_size: formData.get('shirtSize') as string,
                };

                localStorage.setItem('pendingProfile', JSON.stringify(data));
                
                try {
                  const { supabase } = await import('@/lib/supabase');
                  // Use VITE_APP_URL if set, otherwise fall back to current origin
                  const appUrl = import.meta.env.VITE_APP_URL || window.location.origin;
                  const redirectUrl = `${appUrl}/auth/callback`;
                  console.log('=== MAGIC LINK DEBUG ===');
                  console.log('Sending magic link to:', email);
                  console.log('Redirect URL:', redirectUrl);
                  console.log('App URL from env:', import.meta.env.VITE_APP_URL);
                  console.log('Window origin:', window.location.origin);
                  
                  const { data, error } = await supabase.auth.signInWithOtp({
                    email,
                    options: {
                      emailRedirectTo: redirectUrl
                    }
                  });

                  console.log('signInWithOtp response:', { data, error });

                  if (error) {
                    console.error('Magic link error:', error);
                    alert('Error sending magic link: ' + error.message);
                    return;
                  }

                  console.log('Magic link sent successfully!');
                  alert('Check your email for your magic link! The link will redirect to: ' + redirectUrl);
                } catch (err) {
                  console.error('Auth error:', err);
                  alert('Something went wrong. Please try again.');
                }
              }}
              style={{
                width: '100%',
                fontSize: '1rem',
                padding: '14px 24px',
              }}
            >
              Get Started
            </button>
          </form>
        </div>
      </section>

      <footer className="bg-footer" style={{ position: 'relative', zIndex: 2, overflow: 'hidden' }}>
        <div 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: `url(${topoPattern})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.06,
            filter: 'invert(1)',
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />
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
