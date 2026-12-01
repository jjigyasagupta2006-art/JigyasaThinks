/**
 * MobileLayout — Complete mobile version of the portfolio.
 * Matches the Figma mobile spec (402px reference width).
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import { useForm, ValidationError } from '@formspree/react';
import AutoPointerHighlight from './AutoPointerHighlight';
import SplashScreen from './SplashScreen';

// ── Fade-in on scroll ───────────────────────────────────────────────────────
const FadeInSection = ({ children }: { children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.08 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} style={{
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(30px)',
      transition: 'opacity 1s ease-out, transform 1s ease-out',
    }}>
      {children}
    </div>
  );
};

// ── Mobile project card ─────────────────────────────────────────────────────
interface ProjectCardProps {
  title: string;
  category: string;
  description: string;
  mainImage: string;
  mainImageH?: number;
  smallImages?: { src: string; h: number }[];
  href: string;
  isVideo?: boolean;
}

const MobileProjectCard = ({
  title, category, description, mainImage, mainImageH = 227,
  smallImages, href, isVideo,
}: ProjectCardProps) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    style={{ display: 'block', textDecoration: 'none', color: 'inherit', padding: '0 16px' }}
  >
    <div style={{
      width: '100%', height: `${mainImageH}px`,
      background: '#FFFFFF',
      boxShadow: '0 4px 5px rgba(0,0,0,0.05)',
      borderRadius: '8px',
      padding: '10px', boxSizing: 'border-box',
    }}>
      {isVideo ? (
        <video
          src={mainImage} autoPlay loop muted playsInline preload="metadata"
          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }}
        />
      ) : (
        <img src={mainImage} alt={title} loading="lazy"
          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }}
        />
      )}
    </div>

    {smallImages && smallImages.length > 0 && (
      <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
        {smallImages.map((img, i) => (
          <div key={i} style={{
            flex: 1, height: `${img.h}px`,
            background: '#FFFFFF',
            boxShadow: '0 4px 5px rgba(0,0,0,0.05)',
            borderRadius: '8px',
            padding: '9px', boxSizing: 'border-box',
          }}>
            <img src={img.src} alt="" loading="lazy"
              style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px' }}
            />
          </div>
        ))}
      </div>
    )}

    <div style={{ marginTop: '8px' }}>
      <h3 style={{
        fontFamily: '"Inter", sans-serif', fontWeight: 400,
        fontSize: '14px', lineHeight: '22px', color: '#000', margin: '0 0 10px 0',
      }}>{title}</h3>
      <p style={{
        fontFamily: '"Inter", sans-serif', fontWeight: 400,
        fontSize: '12px', lineHeight: '17px', color: 'rgba(0,0,0,0.5)',
        margin: 0, maxWidth: '301px',
      }}>
        <span style={{ fontSize: '10px', lineHeight: '20px', letterSpacing: '0.4px', textTransform: 'uppercase' }}>{category}</span>
        <br />
        {description}
      </p>
    </div>
  </a>
);

// ── Skill pill ──────────────────────────────────────────────────────────────
const SkillPill = ({ label, rotate }: { label: string; rotate: number }) => (
  <div style={{
    position: 'relative', display: 'inline-flex', flexShrink: 0,
    transform: `rotate(${rotate}deg)`, margin: '4px 6px',
  }}>
    <div style={{
      position: 'absolute', left: '3px', top: '4px',
      width: '100%', height: '36px',
      background: '#B83757', border: '0.5px solid #000',
      borderRadius: '100px', boxSizing: 'border-box',
    }} />
    <div style={{
      position: 'relative', height: '36px',
      padding: '0 16px',
      background: '#F4E4E2', border: '0.5px solid #000',
      borderRadius: '100px', boxSizing: 'border-box',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      whiteSpace: 'nowrap',
    }}>
      <span style={{
        fontFamily: '"SF Pro", -apple-system, sans-serif',
        fontWeight: 510, fontSize: '14px', lineHeight: '14px',
        color: '#B83757', textAlign: 'center',
      }}>{label}</span>
    </div>
  </div>
);

// ── Auto-scrolling image carousel ───────────────────────────────────────────
const CAROUSEL_IMAGES = [
  { src: '/c1.jpg', w: 229 },
  { src: '/c9.jpg', w: 188 },
  { src: '/c2.gif', w: 302 },
  { src: '/c5.jpg', w: 187 },
  { src: '/c7.gif', w: 304 },
  { src: '/c4.jpg', w: 229 },
  { src: '/c8.jpg', w: 188 },
  { src: '/c6.gif', w: 250 },
];

const MobileCarousel = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const posRef = useRef(0);
  const rafRef = useRef(0);
  const dragging = useRef(false);
  const dragStartX = useRef(0);
  const dragStartPos = useRef(0);

  const GAP = 10;
  const H = 226;
  const totalW = CAROUSEL_IMAGES.reduce((s, c) => s + c.w + GAP, 0);

  const animate = useCallback(() => {
    if (!dragging.current) {
      posRef.current -= 0.5;
      if (Math.abs(posRef.current) >= totalW) posRef.current += totalW;
    }
    if (trackRef.current) {
      trackRef.current.style.transform = `translateX(${posRef.current}px)`;
    }
    rafRef.current = requestAnimationFrame(animate);
  }, [totalW]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [animate]);

  const onDragStart = (clientX: number) => {
    dragging.current = true;
    dragStartX.current = clientX;
    dragStartPos.current = posRef.current;
  };
  const onDragMove = (clientX: number) => {
    if (!dragging.current) return;
    const delta = clientX - dragStartX.current;
    posRef.current = dragStartPos.current + delta;
  };
  const onDragEnd = () => {
    dragging.current = false;
    // Normalize position so auto-scroll loop continues seamlessly
    if (totalW > 0) {
      while (posRef.current > 0) posRef.current -= totalW;
      while (posRef.current < -totalW) posRef.current += totalW;
    }
  };

  return (
    <div style={{ width: '100%', overflow: 'hidden', padding: '0 0 8px 0', cursor: 'grab' }}
      onTouchStart={(e) => onDragStart(e.touches[0].clientX)}
      onTouchMove={(e) => onDragMove(e.touches[0].clientX)}
      onTouchEnd={onDragEnd}
      onMouseDown={(e) => { onDragStart(e.clientX); e.preventDefault(); }}
      onMouseMove={(e) => onDragMove(e.clientX)}
      onMouseUp={onDragEnd}
      onMouseLeave={onDragEnd}
    >
      <div ref={trackRef} style={{ display: 'flex', willChange: 'transform' }}>
        {[0, 1, 2].flatMap(s =>
          CAROUSEL_IMAGES.map((c, i) => (
            <div key={`${s}-${i}`} style={{
              flexShrink: 0, width: `${c.w}px`, height: `${H}px`,
              borderRadius: '24px', overflow: 'hidden', marginRight: `${GAP}px`,
            }}>
              <img src={c.src} alt="" loading="lazy"
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '24px', display: 'block' }}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ── Auto-scrolling SKILLS carousel ──────────────────────────────────────────
const SKILLS = [
  { label: 'Process', rotate: -8 },
  { label: 'Good Vibes', rotate: 8 },
  { label: 'Prototyping', rotate: -8 },
  { label: 'Teamwork', rotate: 8 },
  { label: 'Problem Solving', rotate: -8 },
  { label: 'Visual Design', rotate: 8 },
  { label: 'UX Research', rotate: -8 },
  { label: 'Design Systems', rotate: 8 },
];

const SkillsCarousel = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const posRef = useRef(0);
  const rafRef = useRef(0);
  const dragging = useRef(false);
  const dragStartX = useRef(0);
  const dragStartPos = useRef(0);

  // Measure one set width after mount
  const setWidthRef = useRef(0);
  useEffect(() => {
    if (trackRef.current) {
      const children = trackRef.current.children;
      let w = 0;
      for (let i = 0; i < SKILLS.length && i < children.length; i++) {
        w += (children[i] as HTMLElement).offsetWidth;
      }
      setWidthRef.current = w;
    }
  }, []);

  const animate = useCallback(() => {
    if (!dragging.current && setWidthRef.current > 0) {
      posRef.current -= 0.4;
      if (Math.abs(posRef.current) >= setWidthRef.current) {
        posRef.current += setWidthRef.current;
      }
    }
    if (trackRef.current) {
      trackRef.current.style.transform = `translateX(${posRef.current}px)`;
    }
    rafRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [animate]);

  const onDragStart = (clientX: number) => {
    dragging.current = true;
    dragStartX.current = clientX;
    dragStartPos.current = posRef.current;
  };
  const onDragMove = (clientX: number) => {
    if (!dragging.current) return;
    const delta = clientX - dragStartX.current;
    posRef.current = dragStartPos.current + delta;
  };
  const onDragEnd = () => {
    dragging.current = false;
    const sw = setWidthRef.current;
    if (sw > 0) {
      while (posRef.current > 0) posRef.current -= sw;
      while (posRef.current < -sw) posRef.current += sw;
    }
  };

  // Render 3 sets for seamless loop
  const pills = [0, 1, 2].flatMap(s =>
    SKILLS.map((sk, i) => <SkillPill key={`${s}-${i}`} label={sk.label} rotate={sk.rotate} />)
  );

  return (
    <div
      style={{ width: '100%', overflow: 'hidden', padding: '8px 0 16px', cursor: 'grab' }}
      onTouchStart={(e) => onDragStart(e.touches[0].clientX)}
      onTouchMove={(e) => onDragMove(e.touches[0].clientX)}
      onTouchEnd={onDragEnd}
      onMouseDown={(e) => { onDragStart(e.clientX); e.preventDefault(); }}
      onMouseMove={(e) => onDragMove(e.clientX)}
      onMouseUp={onDragEnd}
      onMouseLeave={onDragEnd}
    >
      <div ref={trackRef} style={{
        display: 'flex', alignItems: 'center',
        willChange: 'transform', height: '60px',
      }}>
        {pills}
      </div>
    </div>
  );
};

// ── Mobile Contact Popup (302×307 Figma spec) ──────────────────────────────
const MobileContactPopup = ({ onClose }: { onClose: () => void }) => {
  const [state, handleSubmit] = useForm('xaqpgpnn');

  const fieldStyle: React.CSSProperties = {
    width: '100%',
    background: '#F5F5F5',
    borderRadius: '2px',
    border: 'none',
    outline: 'none',
    padding: '0 10px',
    boxSizing: 'border-box',
    fontFamily: '"SF Pro", -apple-system, sans-serif',
    fontWeight: 400,
    fontSize: '12px',
    lineHeight: '14px',
    color: '#303030',
  };

  return (
    <>
      <style>{`
        .mob-contact-input::placeholder {
          color: rgba(184, 55, 87, 0.8) !important;
          opacity: 1 !important;
        }
        .mob-contact-input:focus {
          outline: none !important;
          box-shadow: none !important;
        }
        .mob-contact-input:-webkit-autofill,
        .mob-contact-input:-webkit-autofill:hover,
        .mob-contact-input:-webkit-autofill:focus {
          -webkit-box-shadow: 0 0 0 1000px #F5F5F5 inset !important;
          -webkit-text-fill-color: #303030 !important;
        }
      `}</style>

      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          backgroundColor: 'rgba(0,0,0,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '24px',
        }}
      >
        {/* Card — 302×auto from Figma */}
        <div
          onClick={e => e.stopPropagation()}
          style={{
            width: '100%', maxWidth: '302px',
            backgroundColor: '#FFFFFF',
            borderRadius: '6px',
            padding: '35px 28px 24px',
            boxSizing: 'border-box',
            position: 'relative',
          }}
        >
          {/* Close button */}
          <button onClick={onClose} style={{
            position: 'absolute', top: '10px', right: '10px',
            background: 'none', border: 'none', cursor: 'pointer',
            padding: '4px', lineHeight: 1,
          }}>
            <svg width="14" height="14" viewBox="0 0 18 18" fill="none">
              <path d="M4 4L14 14M14 4L4 14" stroke="#303030" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>

          {state.succeeded ? (
            <div style={{ textAlign: 'center', padding: '50px 0' }}>
              <p style={{
                fontFamily: '"SF Pro", -apple-system, sans-serif',
                fontWeight: 510, fontSize: '16px', color: '#900225',
                margin: '0 0 6px 0',
              }}>Message sent!</p>
              <p style={{
                fontFamily: '"SF Pro", -apple-system, sans-serif',
                fontWeight: 400, fontSize: '12px',
                color: 'rgba(184,55,87,0.8)', margin: 0,
              }}>I'll get back to you soon.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{
              display: 'flex', flexDirection: 'column', gap: '13px',
            }}>
              <input
                className="mob-contact-input"
                type="text" name="name" placeholder="Your Name" required
                style={{ ...fieldStyle, height: '39px' }}
              />
              <div>
                <input
                  className="mob-contact-input"
                  type="text" inputMode="email" name="email"
                  placeholder="Email" required
                  style={{ ...fieldStyle, height: '39px' }}
                />
                <ValidationError prefix="Email" field="email" errors={state.errors} />
              </div>
              <div>
                <textarea
                  className="mob-contact-input"
                  name="message" placeholder="Message" required
                  style={{
                    ...fieldStyle,
                    height: '91px', padding: '12px 10px', resize: 'none',
                  }}
                />
                <ValidationError prefix="Message" field="message" errors={state.errors} />
              </div>
              <button
                type="submit" disabled={state.submitting}
                style={{
                  width: '100%', height: '27px',
                  background: 'rgba(255,193,208,0.4)',
                  border: '1px solid #FFC1D0',
                  borderRadius: '2px',
                  fontFamily: '"SF Pro", -apple-system, sans-serif',
                  fontWeight: 400, fontSize: '12px', lineHeight: '14px',
                  color: '#900225',
                  cursor: state.submitting ? 'not-allowed' : 'pointer',
                  opacity: state.submitting ? 0.7 : 1,
                }}
              >
                {state.submitting ? 'Sending...' : 'Submit'}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  );
};


// ═════════════════════════════════════════════════════════════════════════════
// MAIN LAYOUT
// ═════════════════════════════════════════════════════════════════════════════
export default function MobileLayout() {
  const [showSplash, setShowSplash] = useState(true);
  const [contentVisible, setContentVisible] = useState(false);
  const [showContactPopup, setShowContactPopup] = useState(false);
  const upperRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }, []);

  const handleSplashComplete = () => {
    setShowSplash(false);
    setTimeout(() => setContentVisible(true), 100);
  };

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 300);
  };

  // Pin cream content via lerped transform — freezes after 20% of white section is visible
  useEffect(() => {
    const el = upperRef.current;
    if (!el || !contentVisible) return;

    let cachedHeight = el.offsetHeight;
    let rafId = 0;
    let lastY = 0;

    const ro = new ResizeObserver(() => { cachedHeight = el.offsetHeight; });
    ro.observe(el);

    const animate = () => {
      const vh = window.innerHeight;
      const th = vh * 0.4;
      const freezeStart = cachedHeight - vh + th;
      const freezeEnd = freezeStart + th;
      const scrollY = window.scrollY;

      let y = 0;
      if (scrollY > freezeStart && scrollY < freezeEnd && freezeStart > 0) {
        y = scrollY - freezeStart;
      } else if (scrollY >= freezeEnd) {
        y = th;
      }

      // Only update DOM when value actually changes
      if (Math.abs(y - lastY) > 0.1) {
        lastY = y;
        el.style.transform = y > 0 ? `translate3d(0,${y}px,0)` : 'translate3d(0,0,0)';
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    const onResize = () => { cachedHeight = el.offsetHeight; };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
    };
  }, [contentVisible]);

  // Lock body scroll when menu or resume is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  return (
    <>
      {/* Preload above-fold images */}
      <div style={{ display: 'none' }} aria-hidden="true">
        <img src="/Jigyasa character.png" alt="" loading="eager" />
      </div>

      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

      {/* Fixed grid background */}
      <div
        className="grid-pattern"
        style={{
          position: 'fixed', inset: 0,
          zIndex: 0, pointerEvents: 'none',
          opacity: contentVisible ? 1 : 0,
          transition: 'opacity 0.8s ease-in-out',
        }}
      />

      <div
        style={{
          opacity: contentVisible ? 1 : 0,
          transition: 'opacity 0.8s ease-in-out',
          pointerEvents: contentVisible ? 'auto' : 'none',
          minHeight: '100vh',
          position: 'relative', zIndex: 1,
        }}
      >
        {/* Sticky upper content — white section scrolls over this */}
        <div ref={upperRef} style={{ position: 'relative', zIndex: 1, background: '#F4E4E2', willChange: 'transform' }}>
        {/* ═══════════ HEADER ═══════════ */}
        <header style={{
          position: 'relative', zIndex: 50,
          width: '100%', height: '80px',
          background: '#F4E4E2',
          display: 'flex', alignItems: 'center',
          padding: '0 16px', boxSizing: 'border-box',
        }}>
          {/* <img src="/Jigyasa character.png" alt="Jigyasa"
            style={{ width: '25%', objectFit: 'contain' }}
          /> */}
          <div style={{ marginLeft: '0' }}>
            <p style={{
              fontFamily: '"SF Pro", -apple-system, sans-serif',
              fontWeight: 590, fontSize: '14px', lineHeight: '20px',
              color: '#171717', margin: 0,
            }}>Freelance availability</p>
            <p style={{
              fontFamily: '"SF Pro", -apple-system, sans-serif',
              fontWeight: 590, fontSize: '14px', lineHeight: '20px',
              color: 'rgba(184, 55, 87, 0.5)', margin: 0,
            }}>April 2026</p>
          </div>

        </header>

        {/* Hamburger — fixed on screen */}
        <div
          onClick={() => setMenuOpen(true)}
          style={{
            position: 'fixed', top: '22px', right: '16px', zIndex: 51,
            width: '36px', height: '36px',
            cursor: 'pointer',
          }}
        >
          <div style={{
            position: 'absolute', left: 0, top: '2px',
            width: '34px', height: '34px',
            background: '#B83757', border: '0.5px solid #000',
            borderRadius: '5px', boxSizing: 'border-box',
          }} />
          <div style={{
            position: 'absolute', left: '2px', top: 0,
            width: '34px', height: '34px',
            background: '#FFFFFF', border: '0.5px solid #000',
            borderRadius: '5px', boxSizing: 'border-box',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: '4px',
          }}>
            <div style={{ width: '18px', height: '2px', background: '#B83757', borderRadius: '20px' }} />
            <div style={{ width: '18px', height: '2px', background: '#B83757', borderRadius: '20px' }} />
            <div style={{ width: '18px', height: '2px', background: '#B83757', borderRadius: '20px' }} />
          </div>
        </div>

        {/* ═══════════ SLIDE-IN MENU ═══════════ */}
        {menuOpen && (
          <div onClick={() => setMenuOpen(false)} style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.25)', zIndex: 98,
          }} />
        )}
        <nav style={{
          position: 'fixed', top: 0, right: menuOpen ? 0 : '-280px',
          width: '280px', height: '100vh',
          background: 'rgba(244, 228, 226, 0.98)',
          zIndex: 100, transition: 'right 0.3s ease',
          padding: '80px 32px 40px', boxSizing: 'border-box',
          boxShadow: menuOpen ? '-4px 0 20px rgba(0,0,0,0.1)' : 'none',
        }}>
          <div onClick={() => setMenuOpen(false)} style={{
            position: 'absolute', top: '24px', right: '20px',
            cursor: 'pointer', padding: '8px',
          }}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M4 4L14 14M14 4L4 14" stroke="#B83757" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          {[
            { label: 'WORK', id: 'mob-work' },
            { label: 'ABOUT', id: 'mob-about' },
            { label: 'CONTACT', id: 'mob-contact' },
          ].map(item => (
            <div key={item.label} onClick={() => scrollTo(item.id)} style={{
              fontFamily: '"Arial", sans-serif', fontWeight: 700,
              fontSize: '14px', lineHeight: '20px', textTransform: 'uppercase',
              color: '#000', padding: '20px 0',
              borderBottom: '0.5px solid rgba(0,0,0,0.08)', cursor: 'pointer',
            }}>{item.label}</div>
          ))}
        </nav>

        {/* ═══════════ HERO / INTRO ═══════════ */}
        <FadeInSection>
          <div style={{ padding: '110px 17px 0 17px' }}>
            <p style={{
              fontFamily: '"Caveat", cursive', fontWeight: 700,
              fontSize: '15px', lineHeight: '21px', letterSpacing: '4px',
              color: '#B83757', margin: '0 0 8px 0',
            }}>HI I'M JIGYASA</p>

            <h1 style={{
              fontFamily: '"SF Pro", -apple-system, sans-serif',
              fontWeight: 400, fontSize: '43px', lineHeight: '45px',
              textTransform: 'uppercase', color: '#B83757',
              margin: '0 0 8px 0',
            }}>
              A VISUAL AND DIGITAL DESIGNER
            </h1>

            <p style={{
              fontFamily: '"SF Pro", -apple-system, sans-serif',
              fontWeight: 400, fontSize: '14px', lineHeight: '20px',
              color: '#B83757', margin: 0, maxWidth: '306px',
              textTransform: 'uppercase',
            }}>
              Driven by curiosity, I transform messy ideas into clear, effortless digital experiences that just...
              <AutoPointerHighlight>feel right.</AutoPointerHighlight>
            </p>
          </div>
        </FadeInSection>

        {/* ═══════════ WORK SHOWCASE ═══════════ */}
        <div id="mob-work" style={{ marginTop: '120px' }}>
          <FadeInSection>
            <p style={{
              fontFamily: '"SF Pro", -apple-system, sans-serif',
              fontWeight: 400, fontSize: '14px', lineHeight: '20px',
              textAlign: 'center', textTransform: 'uppercase',
              color: 'rgba(0,0,0,0.9)', margin: '0 0 24px 0',
            }}>Work showcase</p>
          </FadeInSection>

          <FadeInSection>
            <MobileProjectCard
              title="Discovery Commerce UX"
              category="WEB | UI"
              description="A conceptual exploration of improving curated commerce by transforming passive browsing into structured, intent-driven discovery through sub-curation."
              mainImage="/pj13.mp4"
              mainImageH={256}
              isVideo
              href="https://www.figma.com/proto/doiZYURdkE9sm2ukA6JV7o/Discovery-Commerce-UX-case-study?page-id=0%3A1&node-id=2-54&viewport=-7487%2C-34%2C0.24&t=ninC0jtFmWkNupJR-1&scaling=contain&content-scaling=fixed"
            />
          </FadeInSection>

          <div style={{ marginTop: '92px' }}>
            <FadeInSection>
              <MobileProjectCard
                title="Kaliedo"
                category="UI/UX"
                description="Designing a Supportive Digital Ecosystem for Autism Awareness in College Communities"
                mainImage="/home page .jpg"
                mainImageH={227}
                smallImages={[
                  { src: '/chat frame .jpg', h: 175 },
                  { src: '/counsellor 2.jpg', h: 175 },
                ]}
                href="https://www.behance.net/gallery/239344859/Kaleido-Website"
              />
            </FadeInSection>
          </div>

          <div style={{ marginTop: '92px' }}>
            <FadeInSection>
              <MobileProjectCard
                title="VC Department Identity"
                category="IDENTITY"
                description="Creating a Distinct Visual Identity for the Visual Communication Department"
                mainImage="/poster vc mockup 2.jpg"
                mainImageH={242}
                smallImages={[
                  { src: '/vc first box.jpg', h: 87 },
                  { src: '/colour vc post gif.gif', h: 87 },
                ]}
                href="https://www.behance.net/gallery/244551185/From-Chaos-to-Clarity-Visual-Communication-Identity"
              />
            </FadeInSection>
          </div>

          <div style={{ marginTop: '92px' }}>
            <FadeInSection>
              <MobileProjectCard
                title="Klque.ai"
                category="BRAND GUIDELINES"
                description="Structuring a Cohesive Brand System Through Clear Guidelines"
                mainImage="/compresses brandbook.mov"
                mainImageH={238}
                isVideo
                href="https://www.behance.net/gallery/245325549/Klqueai-Brand-Guidelines"
              />
            </FadeInSection>
          </div>
        </div>

        {/* ═══════════ OTHER WORK CAROUSEL ═══════════ */}
        <div style={{ marginTop: '80px', paddingBottom: '100px' }}>
          <FadeInSection>
            <MobileCarousel />
          </FadeInSection>
        </div>

        {/* Close sticky upper content */}
        </div>

        {/* ═══════════ WHITE SECTION — scrolls up over sticky cream content ═══════════ */}
        <div id="mob-about" style={{
          background: '#FFFFFF',
          border: '0.5px solid #000',
          borderRadius: '20px 20px 0 0',
          paddingBottom: '30px',
          position: 'relative',
          zIndex: 2,
        }}>
          {/* About intro */}
          <FadeInSection>
            <div style={{ padding: '60px 33px 0', textAlign: 'center' }}>
              <p style={{
                fontFamily: '"SF Pro", -apple-system, sans-serif',
                fontWeight: 700, fontSize: '18px', lineHeight: '23px',
                textAlign: 'center', color: '#000', margin: 0,
              }}>
                Designer by Day, curious human the rest of the time.
              </p>
              <p style={{
                fontFamily: '"SF Pro", -apple-system, sans-serif',
                fontWeight: 400, fontSize: '14px', lineHeight: '20px',
                textAlign: 'center', color: '#000', margin: '8px 0 0 0',
              }}>
                The person behind the portfolio.
              </p>
            </div>
          </FadeInSection>

          {/* Character illustration + curved text */}
          <FadeInSection>
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              marginTop: '20px', position: 'relative',
            }}>
              <svg
                style={{ width: '240px', height: '60px', overflow: 'visible' }}
                viewBox="0 0 240 60" fill="none"
              >
                <defs>
                  <path id="mCurve" d="M 10,55 Q 120,-5 230,55" fill="none" />
                </defs>
                <text
                  fontFamily='"SF Pro", -apple-system, sans-serif'
                  fontWeight={590} fontSize="14" fill="#000" textAnchor="middle"
                >
                  <textPath href="#mCurve" startOffset="50%">
                    What i bring to the table..
                  </textPath>
                </text>
              </svg>

              <img
                src="/character2.png" alt="Jigyasa thinking" loading="lazy"
                style={{
                  width: '189px', height: '186px', objectFit: 'contain',
                  filter: 'drop-shadow(0 6px 16px rgba(0,0,0,0.1))',
                  marginTop: '-8px',
                }}
              />
            </div>
          </FadeInSection>

          {/* Skills auto-scrolling carousel */}
          <FadeInSection>
            <SkillsCarousel />
          </FadeInSection>

          {/* Small wave divider */}
          <div style={{
            width: '46px', height: 0,
            border: '1px solid #B83757',
            margin: '36px auto',
          }} />

          {/* ── "Think we vibe?" + "LET'S WORK TOGETHER!" ── */}
          <div id="mob-contact">
            <FadeInSection>
              <div style={{ textAlign: 'center', padding: '0 8px' }}>
                <p style={{
                  fontFamily: '"SF Pro", -apple-system, sans-serif',
                  fontWeight: 400, fontSize: '14px', lineHeight: '20px',
                  textTransform: 'capitalize', color: '#000',
                  margin: '0 0 16px 0',
                }}>Think we vibe?</p>
                <h2
                  onClick={() => setShowContactPopup(true)}
                  style={{
                    fontFamily: '"SF Pro", -apple-system, sans-serif',
                    fontWeight: 700, fontSize: '45px', lineHeight: '50px',
                    textAlign: 'center', textTransform: 'uppercase',
                    color: '#000', margin: 0, cursor: 'pointer',
                  }}
                >LET'S WORK TOGETHER!</h2>
              </div>
            </FadeInSection>
          </div>

          {/* Email pill */}
          <FadeInSection>
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '48px' }}>
              <a href="mailto:jigyasa.thinks@gmail.com" style={{
                width: '188px', height: '52px',
                background: '#F4E4E2', border: '0.5px solid #000',
                borderRadius: '100px', boxSizing: 'border-box',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                textDecoration: 'none',
              }}>
                <span style={{
                  fontFamily: '"Arial", sans-serif', fontWeight: 700,
                  fontSize: '12px', lineHeight: '20px', textAlign: 'center',
                  color: '#B83757',
                }}>jigyasa.thinks@gmail.com</span>
              </a>
            </div>
          </FadeInSection>

          {/* Behance pill */}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '16px' }}>
            <a
              href="https://www.behance.net/jjigyasa"
              target="_blank" rel="noopener noreferrer"
              style={{
                width: '189px', height: '40px',
                background: '#F4E4E2', border: '0.5px solid #000',
                borderRadius: '100px', boxSizing: 'border-box',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                textDecoration: 'none',
              }}
            >
              <span style={{
                fontFamily: '"Arial", sans-serif', fontWeight: 700,
                fontSize: '12px', lineHeight: '20px', textAlign: 'center',
                textTransform: 'uppercase', color: '#B83757',
              }}>Behance</span>
            </a>
          </div>

          {/* Social links row — LinkedIn · Resume · IG */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            marginTop: '20px',
          }}>
            <a href="https://www.linkedin.com/in/jjigyasa/" target="_blank" rel="noopener noreferrer" style={{
              fontFamily: '"SF Pro", -apple-system, sans-serif',
              fontWeight: 400, fontSize: '12px', lineHeight: '20px',
              textDecoration: 'underline', textTransform: 'uppercase',
              color: '#000', padding: '4px',
            }}>Linkedin</a>
            <span style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: '#B83757', margin: '0 12px', display: 'inline-block',
            }} />
            <a href="https://www.behance.net/jjigyasa" target="_blank" rel="noopener noreferrer" style={{
              fontFamily: '"SF Pro", -apple-system, sans-serif',
              fontWeight: 400, fontSize: '12px', lineHeight: '20px',
              textDecoration: 'underline', textTransform: 'uppercase',
              color: '#000', padding: '4px',
            }}>Resume</a>
            <span style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: '#B83757', margin: '0 12px', display: 'inline-block',
            }} />
            <a href="https://www.instagram.com/jjigyasa_gupta/" target="_blank" rel="noopener noreferrer" style={{
              fontFamily: '"SF Pro", -apple-system, sans-serif',
              fontWeight: 400, fontSize: '12px', lineHeight: '20px',
              textDecoration: 'underline', textTransform: 'uppercase',
              color: '#000', padding: '4px',
            }}>IG</a>
          </div>

          {/* Footer divider */}
          <div style={{
            width: 'calc(100% - 32px)', height: 0,
            borderBottom: '1.5px solid #B83757',
            margin: '40px auto 0',
          }} />

          {/* Copyright */}
          <p style={{
            fontFamily: '"Inter", sans-serif', fontWeight: 400,
            fontSize: '12px', lineHeight: '26px', textAlign: 'center',
            color: '#B83757', margin: '12px 0 0 0',
          }}>
            {'© Jigyasa Gupta, 2026. Curated with \u2665'}
          </p>
        </div>
      </div>

      {/* Mobile Contact Popup */}
      {showContactPopup && <MobileContactPopup onClose={() => setShowContactPopup(false)} />}

    </>
  );
}
