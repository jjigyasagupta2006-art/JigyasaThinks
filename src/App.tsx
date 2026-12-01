import { useState, useRef, useEffect } from 'react'
import type { ReactNode } from 'react'
import './App.css'
import CurvedLoop from './CurvedLoop'
import SplashScreen from './components/SplashScreen'
import HeroSection from './components/HeroSection'
import ProjectCarousel from './components/ProjectCarousel'
import ProjectsHeading from './components/ProjectsHeading'
import ProjectsShowcase from './components/ProjectsShowcase'
import AboutSection from './components/AboutSection'
import ContactSection from './components/ContactSection'
import ContactPopup from './components/ContactPopup'
import MobileLayout from './components/MobileLayout'
import PressableButton from './components/PressableButton'
import { useIsMobile } from './hooks/useIsMobile'

// ── Fade-in wrapper: fades + slides up when section enters viewport ──────────
const FadeInSection = ({ children }: { children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect(); } },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(40px)',
        transition: 'opacity 0.7s ease-out, transform 0.7s ease-out',
      }}
    >
      {children}
    </div>
  );
};

// Only preload above-the-fold hero images during splash.
// Everything else uses lazy loading — no need to block on 18+ images.
const PRELOAD_IMAGES = [
  '/Jigyasa character.png',
  '/Home page animation outlines grey .gif',
];

function DesktopApp() {
  const [showSplash, setShowSplash] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  // ── Trail: use timestamps + RAF decay (fixes stuck-square bug) ──────────────
  const trailRef = useRef<{ x: number; y: number; id: number; born: number }[]>([]);
  const [trail, setTrail] = useState<{ x: number; y: number; id: number }[]>([]);
  const rafDecayRef = useRef<number>(0);
  const TRAIL_LIFETIME = 600; // ms each cell lives

  useEffect(() => {
    const decay = () => {
      const now = Date.now();
      const alive = trailRef.current.filter(t => now - t.born < TRAIL_LIFETIME);
      if (alive.length !== trailRef.current.length) {
        trailRef.current = alive;
        setTrail(alive.map(({ x, y, id }) => ({ x, y, id })));
      }
      rafDecayRef.current = requestAnimationFrame(decay);
    };
    rafDecayRef.current = requestAnimationFrame(decay);
    return () => cancelAnimationFrame(rafDecayRef.current);
  }, []);

  useEffect(() => {
    const gridSize = 40;
    const handleMouseMove = (e: MouseEvent) => {
      const snappedX = Math.floor(e.clientX / gridSize) * gridSize;
      const snappedY = Math.floor(e.clientY / gridSize) * gridSize;
      const last = trailRef.current[trailRef.current.length - 1];
      if (last && last.x === snappedX && last.y === snappedY) return;
      const entry = { x: snappedX, y: snappedY, id: Date.now(), born: Date.now() };
      const newTrail = [...trailRef.current, entry];
      trailRef.current = newTrail.length > 5 ? newTrail.slice(newTrail.length - 5) : newTrail;
      setTrail(trailRef.current.map(({ x, y, id }) => ({ x, y, id })));
    };
    const handleMouseLeave = () => {
      trailRef.current = [];
      setTrail([]);
    };
    window.addEventListener('mousemove', handleMouseMove);
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    // Also clear trail when window loses focus (tab switch, etc.)
    window.addEventListener('blur', handleMouseLeave);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('blur', handleMouseLeave);
    };
  }, []);

  // ── Scroll to top on every page load/refresh ────────────────────────────────
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }, []);

  const REFERENCE_WIDTH = 1405; // px — the screen width at which everything looks perfect

  const marqueeText = "STRATEGY → BRANDING → DIGITAL EXPERIENCE → MOTION → INTERACTION → VISION → MANAGEMENT → EXECUTION → ";
  const barHeight = 'clamp(28px, 3.8vh, 48px)';

  // Track viewport scale — zoom entire content together relative to reference width
  const [scale, setScale] = useState(() => (
    typeof window !== 'undefined' ? window.innerWidth / REFERENCE_WIDTH : 1
  ));
  useEffect(() => {
    const onResize = () => setScale(window.innerWidth / REFERENCE_WIDTH);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const [showContactPopup, setShowContactPopup] = useState(false);
  const openContact = () => setShowContactPopup(true);

  const [contentVisible, setContentVisible] = useState(false);
  const handleSplashComplete = () => {
    setShowSplash(false);
    setTimeout(() => setContentVisible(true), 100);
  };

  const [trailHidden, setTrailHidden] = useState(false);

  return (
    <>
      {/* Persistent Background — Grid + Cursor Trail */}
      <div
        ref={containerRef}
        className='fixed inset-0 overflow-visible grid-pattern pointer-events-none'
        style={{ zIndex: 0 }}
      >
        <div style={{ opacity: trailHidden ? 0 : 1, transition: 'opacity 0.2s ease' }}>
        {trail.map((pos, index) => {
          const gridSize = 40;
          const r = '8px';
          const neighbors = new Set(trail.map(t => `${t.x},${t.y}`));
          const hasTop = neighbors.has(`${pos.x},${pos.y - gridSize}`);
          const hasBottom = neighbors.has(`${pos.x},${pos.y + gridSize}`);
          const hasLeft = neighbors.has(`${pos.x - gridSize},${pos.y}`);
          const hasRight = neighbors.has(`${pos.x + gridSize},${pos.y}`);
          const tl = (!hasTop && !hasLeft) ? r : '0';
          const tr = (!hasTop && !hasRight) ? r : '0';
          const bl = (!hasBottom && !hasLeft) ? r : '0';
          const br = (!hasBottom && !hasRight) ? r : '0';
          return (
            <div
              key={pos.id}
              style={{
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                opacity: (index + 1) / trail.length,
                borderRadius: `${tl} ${tr} ${br} ${bl}`,
              }}
              className='absolute w-[40px] h-[40px] bg-[#ebb5cb] pointer-events-none transition-opacity duration-200'
            />
          );
        })}
        </div>
      </div>

      {/* Preload images while splash shows — eliminates carousel/showcase lag */}
      <div style={{ display: 'none' }} aria-hidden="true">
        {PRELOAD_IMAGES.map(src => (
          <img key={src} src={src} alt="" loading="eager" />
        ))}
      </div>

      {/* Splash Screen */}
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

      {/* Main Content */}
      <div
        style={{
          opacity: contentVisible ? 1 : 0,
          transition: 'opacity 0.8s ease-in-out',
          pointerEvents: contentVisible ? 'auto' : 'none',
        }}
      >
        {/* Top Marquee Bar */}
        <div
          className='fixed top-0 left-0 w-full bg-[#303030] z-50 overflow-hidden'
          style={{ height: barHeight }}
        >
          <CurvedLoop
            marqueeText={marqueeText}
            speed={1.25}
            curveAmount={0}
            direction="left"
            interactive
          />
        </div>

        {/* ===== PAGE CONTENT — scaled uniformly to match 1405px reference ===== */}
        <div style={{ marginTop: barHeight, position: 'relative', zIndex: 10, overflow: 'visible' }}>
          {/*
            Scale wrapper: fixed 1405px wide, centered, zoomed to fill viewport.
            zoom is a layout-affecting property — scroll height adjusts automatically.
            The 4 corner fixed elements and marquee bar are SIBLINGS of this div,
            so they stay at viewport edges completely unaffected.
          */}
          <div
            style={{
              width: `${REFERENCE_WIDTH}px`,
              margin: '0 auto',
              zoom: scale,
              transformOrigin: 'top center',
            }}
          >

            {/* Hero Section — full viewport */}
            <FadeInSection>
              <HeroSection onContactClick={openContact} startAnimation={contentVisible} onTaglineHoverChange={setTrailHidden} />
            </FadeInSection>

            {/* Projects Heading + Grid — scaled down 20% */}
            <div style={{ zoom: 0.8, transformOrigin: 'top center' }}>
              <FadeInSection>
                <ProjectsHeading />
              </FadeInSection>
              <ProjectsShowcase />
            </div>

            {/*
            Wrapper specifically for the sticky carousel effect.
            The carousel sticks to the top, while the About Section scrolls up over it.
          */}
            <div style={{ position: 'relative' }}>
              {/* Project Carousel — sticky so AboutSection slides over it */}
              <div style={{
                marginTop: '40px',
                position: 'sticky',
                // top is in the zoomed coordinate space — divide viewport-px values by scale
                top: `calc((clamp(28px, 3.8vh, 48px) + 5vh) / ${scale})`,
                zIndex: 1,
              }}>
                <FadeInSection>
                  <div style={{ zoom: 0.8, transformOrigin: 'top center' }}>
                    <ProjectCarousel />
                  </div>
                </FadeInSection>
              </div>

              {/* About + Skills Section — transparent so global grid bg shows through */}
              <div style={{ position: 'relative', zIndex: 2, paddingBottom: '60px' }}>
                <FadeInSection>
                  <AboutSection />
                </FadeInSection>

                {/* Contact CTA with DOM physics */}
                <FadeInSection>
                  <ContactSection onContactClick={openContact} />
                </FadeInSection>
              </div>
            </div>

          </div>{/* end scale wrapper */}
        </div>

        {/* ===== FIXED CORNER ELEMENTS (persist while scrolling) ===== */}

        {/* Top Left — Freelance availability */}
        <div
          className='fixed z-40'
          style={{
            top: `calc(${barHeight} + clamp(15px, 2.5vh, 30px))`,
            left: 'clamp(20px, 2.5vw, 40px)',
            pointerEvents: 'auto',
          }}
        >
          <p style={{
            fontFamily: '"SF Pro", -apple-system, sans-serif',
            fontWeight: 400,
            fontSize: 'clamp(14px, 0.9vw, 13px)',
            lineHeight: '22px',
            color: '#171717',
            margin: 0,
          }}>Freelance availability</p>
          <p style={{
            fontFamily: '"SF Pro", -apple-system, sans-serif',
            fontWeight: 400,
            fontSize: 'clamp(14px, 0.9vw, 13px)',
            lineHeight: '22px',
            color: '#A1A1A1',
            margin: 0,
          }}>March 2026</p>
        </div>

        {/* Top Right — Resume */}
        <div
          className='fixed z-40'
          style={{
            top: `calc(${barHeight} + clamp(15px, 2.5vh, 30px))`,
            right: 'clamp(20px, 2.5vw, 40px)',
            pointerEvents: 'auto',
            zoom: scale,
            transformOrigin: 'top right',
          }}
        >
          <PressableButton
            href="https://www.behance.net/jjigyasa"
            target="_blank"
            rel="noopener noreferrer"
            width={96}
            height={25}
            shadowOffset={4}
            borderRadius={40}
          >
            <div style={{
              width: '100%', height: '100%',
              display: 'flex', alignItems: 'center',
              paddingLeft: '17px', gap: '7px',
              boxSizing: 'border-box',
            }}>
              <span style={{
                fontFamily: '"SF Pro", -apple-system, sans-serif',
                fontWeight: 510, fontSize: '13px',
                lineHeight: '14px', color: '#901C39',
              }}>Resume</span>
              <svg width="5" height="9" viewBox="103 11 7 13" fill="none">
                <path d="M103.037 11C108.276 15.871 109.817 17.259 109.951 17.5675C110.02 17.7268 110.033 17.9118 109.874 18.1715C108.067 19.7896 104.752 22.2924 103.508 23.4871C103.335 23.6768 103.17 23.836 103 24" stroke="#901C39" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
          </PressableButton>
        </div>

        {/* Bottom Left — Social icons */}
        <div
          className='fixed z-40'
          style={{
            bottom: 'clamp(20px, 3vh, 40px)',
            left: 'clamp(20px, 2.5vw, 40px)',
            pointerEvents: 'auto',
            zoom: scale,
            transformOrigin: 'bottom left',
          }}
        >
          <PressableButton width={97} height={26} shadowOffset={5} borderRadius={40}>
            <div style={{
              width: '100%', height: '100%',
              display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: '11px',
              boxSizing: 'border-box',
            }}>
              <a href="https://www.behance.net/jjigyasa" target="_blank" rel="noopener noreferrer" style={{ display: 'flex', textDecoration: 'none' }}>
                <svg width="15" height="14" viewBox="23 8 21 20" fill="none">
                  <path d="M23.0866 17.7841C23.0866 16.2444 23.2021 14.5948 23.0866 13.0551C22.9711 12.0653 23.433 11.6254 24.4723 11.5155C26.2044 11.2955 27.9365 11.2955 29.6686 11.4055C32.44 11.7354 33.7103 13.9349 32.671 16.3544C32.3246 17.0142 32.2091 17.3442 32.7865 18.004C34.7495 20.2035 33.7103 23.2829 30.8234 24.0527C28.6294 24.6026 26.2044 24.1627 24.0104 24.2727C23.2021 24.2727 23.0866 23.6128 23.0866 22.9529C22.9711 21.3033 22.9711 19.5437 23.0866 17.7841ZM27.9365 19.5437C27.7056 19.5437 27.3592 19.5437 27.0127 19.5437C26.2044 19.5437 25.627 19.7636 25.7425 20.7534C25.858 21.5233 26.089 22.0731 27.0127 22.0731C27.8211 22.0731 28.6294 22.0731 29.4377 21.9632C30.246 21.8532 30.9389 21.6332 30.7079 20.6434C30.5925 19.8736 30.0151 19.4337 29.2068 19.4337C28.8603 19.4337 28.5139 19.4337 27.9365 19.5437ZM27.8211 16.4644C28.283 16.3544 28.7449 16.3544 29.2068 16.2444C29.7841 16.1344 30.1306 15.6945 30.1306 15.1447C30.1306 14.4848 29.5532 14.2649 28.9758 14.2649C28.1675 14.2649 27.3592 14.2649 26.5508 14.3748C25.9735 14.3748 25.7425 14.7048 25.7425 15.2546C25.7425 15.6945 25.7425 16.1344 26.3199 16.3544C26.7818 16.3544 27.3592 16.3544 27.8211 16.4644Z" fill="#901C39"/>
                  <path d="M43.4106 21.6327C42.3713 24.1621 40.5237 25.2619 38.2142 24.932C36.1357 24.602 34.75 22.8424 34.75 20.5329C34.75 18.3334 34.8655 16.2439 37.2904 15.1441C40.0618 13.8244 43.6415 15.584 43.988 18.5534C44.1034 19.6531 43.4106 20.5329 42.1404 20.6429C40.8701 20.7529 39.5999 20.7529 38.3297 20.7529C37.9833 20.7529 37.6369 20.9728 37.6369 21.4127C37.6369 21.6327 37.8678 21.9626 37.9833 22.0726C38.9071 22.7325 39.9463 22.9524 40.7547 22.1826C41.563 21.3028 42.3713 21.3028 43.4106 21.6327ZM39.4844 18.8833C40.0618 18.8833 40.6392 18.9933 40.7547 18.2235C40.7547 17.5636 40.2928 17.1237 39.5999 17.1237C38.9071 17.1237 38.3297 17.4536 38.2142 18.1135C37.9833 18.9933 39.0225 18.6633 39.4844 18.8833Z" fill="#901C39"/>
                  <path d="M39.1383 13.9346C38.561 13.9346 38.0991 13.9346 37.5217 13.9346C36.9443 13.9346 36.4824 13.7147 36.4824 12.9449C36.4824 12.285 36.8288 11.9551 37.5217 11.9551C38.6764 11.9551 39.8312 11.9551 41.1014 11.9551C41.6788 11.9551 41.9097 12.285 41.9097 12.7249C41.9097 13.2748 41.7942 13.7147 40.9859 13.8247C40.4085 13.9347 39.8312 13.8247 39.1383 13.9346C39.1383 13.8247 39.1383 13.8247 39.1383 13.9346Z" fill="#901C39"/>
                </svg>
              </a>
              <a href="https://www.linkedin.com/in/jjigyasa/" target="_blank" rel="noopener noreferrer" style={{ display: 'flex', textDecoration: 'none' }}>
                <svg width="14" height="14" viewBox="59 7 19 20" fill="none">
                  <path d="M65.9714 20.2763C65.9714 18.7691 65.9714 17.3696 65.9714 15.8624C66.0737 13.9245 67.0965 12.9556 68.7328 13.7092C69.551 14.0322 70.0624 14.1399 70.6761 13.8169C72.2102 12.9556 73.5397 13.6016 74.9716 14.1399C75.892 14.4628 76.4034 15.2164 76.7102 16.1853C77.5284 18.9844 77.5284 21.7835 77.4262 24.5826C77.4262 25.3362 77.1193 25.8745 76.3011 25.9822C76.0966 25.9822 75.9943 25.9822 75.7898 26.0898C72.9261 26.6281 72.6192 26.4128 72.9261 23.3984C73.0283 22.1065 73.2329 20.8146 72.9261 19.5227C72.7215 18.8768 72.517 18.1232 71.6988 18.0155C70.9829 17.9079 70.4715 18.4461 70.0624 18.9844C69.6533 19.5227 69.551 20.1687 69.551 20.9223C69.551 21.9988 69.551 22.9678 69.551 24.0443C69.551 26.1975 69.4488 26.3051 67.6078 26.1975C65.8692 26.1975 65.8691 26.1975 65.8691 24.3673C65.9714 23.0754 65.9714 21.6759 65.9714 20.2763Z" fill="#901C39"/>
                  <path d="M60.3445 20.061C60.3445 18.5538 60.3445 17.1543 60.3445 15.6471C60.3445 14.3552 61.0604 14.1399 62.0831 14.0322C63.2082 14.0322 63.4127 14.6782 63.4127 15.6471C63.6173 18.4462 63.6173 21.2453 63.515 24.0444C63.515 25.0133 63.515 26.1975 62.0831 26.1975C60.8559 26.3052 60.2422 25.7669 60.2422 24.475C60.2422 22.9678 60.2422 21.3529 60.2422 19.8457C60.2422 20.061 60.3445 20.061 60.3445 20.061Z" fill="#901C39"/>
                  <path d="M61.266 8.11108C62.8001 8.11108 63.6183 8.75703 63.6183 9.72594C63.6183 10.9102 62.2887 12.3097 61.266 12.3097C60.2432 12.3097 59.5273 11.4485 59.5273 10.2642C59.6296 8.86469 60.2432 8.11108 61.266 8.11108Z" fill="#901C39"/>
                </svg>
              </a>
              <a href="https://www.instagram.com/jjigyasa_gupta/" target="_blank" rel="noopener noreferrer" style={{ display: 'flex', textDecoration: 'none' }}>
                <svg width="13" height="13" viewBox="93 9 18 18" fill="none">
                  <path d="M101.628 26.372C100.117 26.372 98.6051 26.4625 97.1823 26.372C95.137 26.191 94.3367 25.4669 93.981 23.2947C93.5364 20.7605 93.3586 18.3168 93.6253 15.7826C93.7143 14.8775 93.8032 13.8819 93.981 12.9768C94.2478 11.0761 95.0481 10.2616 96.9155 9.80903C97.7158 9.62801 98.4272 9.53749 99.2275 9.628C100.917 9.71851 102.607 9.7185 104.296 9.53749C105.096 9.44698 105.808 9.53749 106.608 9.628C108.12 9.80902 109.187 10.6236 109.365 12.1622C109.898 15.9636 110.343 19.7649 109.632 23.5662C109.276 25.3764 108.476 26.1005 106.697 26.4625C105.096 26.553 103.407 26.4625 101.628 26.372ZM101.984 14.2439C99.9389 14.1534 98.1604 15.6921 97.9826 17.5927C97.8047 19.9459 99.2275 21.4846 101.628 21.6656C103.496 21.7561 105.274 20.127 105.452 18.0453C105.63 16.1446 104.029 14.3344 101.984 14.2439ZM107.497 12.7958C107.408 12.2527 107.142 11.8907 106.519 11.8907C105.808 11.8907 105.452 12.3433 105.452 12.9768C105.452 13.6104 105.808 14.0629 106.519 14.0629C107.231 13.9724 107.497 13.5198 107.497 12.7958Z" fill="#901C39"/>
                </svg>
              </a>
            </div>
          </PressableButton>
        </div>

        {/* Bottom Right — Email */}
        <div
          className='fixed z-40'
          style={{
            bottom: 'clamp(20px, 3vh, 40px)',
            right: 'clamp(20px, 2.5vw, 40px)',
            pointerEvents: 'auto',
            zoom: scale,
            transformOrigin: 'bottom right',
          }}
        >
          <PressableButton
            href="mailto:jigyasa.thinks@gmail.com"
            width={178}
            height={25}
            shadowOffset={5}
            borderRadius={60}
          >
            <div style={{
              width: '100%', height: '100%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxSizing: 'border-box',
            }}>
              <span style={{
                fontFamily: '"SF Compact Rounded", "SF Pro", -apple-system, sans-serif',
                fontWeight: 400, fontSize: '13px',
                lineHeight: '14px', color: '#000000',
              }}>jigyasa.thinks@gmail.com</span>
            </div>
          </PressableButton>
        </div>
      </div>

      {/* Contact Form Popup */}
      {showContactPopup && <ContactPopup onClose={() => setShowContactPopup(false)} />}
    </>
  )
}

function App() {
  const isMobile = useIsMobile();
  if (isMobile) return <MobileLayout />;
  return <DesktopApp />;
}

export default App
