import { startTransition, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import HeroSection from '../components/HeroSection';

/**
 * About opens with the hero of her previous portfolio's homepage, restored as it was:
 * the original HeroSection with the settings and copy of App.tsx, scaled the original way
 * (a 1405 px wide design zoomed to the screen). The page behind it is white, with her old
 * site's grid and box trail (About.tsx).
 *
 * Of the old site's corner pieces only the availability note stays; its ticker and its
 * Resume, socials and email buttons are left out, as she asked. The ticker's height is
 * kept as space at the top, so everything else stays where it was.
 *
 * Adaptations, each to keep the composition whole on this page:
 *   - It fills the screen. On screens taller than the reference (1440 × 900) it grows, so
 *     her character still stands at the bottom, cut by the screen's edge where the
 *     reference cuts it. On 16:10 and wider screens it is exactly the original.
 *   - Phones (under 768 px, where the old site switched to a separate layout) and upright
 *     tablets (where it drew this hero very small) show the same composition scaled to the
 *     width; about.css pins its screen-relative sizes to their values on the reference
 *     screen, so the headline keeps its three lines. On phones, where she is small, she
 *     stands whole at the bottom instead of being cut.
 *   - The availability note leaves with the hero instead of staying on every section.
 */

/** App.tsx: the width the design is drawn at. */
const REFERENCE_WIDTH = 1405;
/** HeroSection's height in that design. */
const HERO_HEIGHT = 950;
/** On the reference screen (1440 × 900) the hero runs this far below the screen's edge, cutting her character there. */
const FOLD_CROP = HERO_HEIGHT - (900 - 0.038 * 900) / (1440 / REFERENCE_WIDTH);
/** Scaled to the width: from the centre to the far end of the composition ("Hi, I'm Jigyasa") at 1440 px, and the margin kept beyond it. */
const FIT_HALF_WIDTH = 450;
const FIT_MARGIN = 12;
const SIDE = 'clamp(20px, 2.5vw, 40px)';
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Fit = { fitted: boolean; width: number; z: number; h: number; top: number; pad: number };

/** The screen's height without phone browsers' sliding bars, so the hero doesn't jump as they move. */
function screenHeight() {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    const h = probe.getBoundingClientRect().height;
    probe.remove();
    return h || window.innerHeight;
}

/**
 * z: the design's zoom (the screen's width over 1405, as on the old site; scaled to the
 * width, the composition's width). h: HeroSection's height in design pixels. top: the
 * space at the top where the old site's ticker was (its height, App.tsx's clamp). pad:
 * room kept below her on phones (App.tsx's corner margin), where she stands whole.
 */
function fitFor(width: number, height: number): Fit {
    const top = clamp(0.038 * height, 28, 48);
    const fitted = width < 768 || (width < 1024 && height > width);
    const z = fitted ? Math.min(1, (width / 2 - FIT_MARGIN) / FIT_HALF_WIDTH) : width / REFERENCE_WIDTH;
    const pad = width < 768 ? clamp(0.03 * height, 20, 40) : 0;
    const h = pad ? Math.max(HERO_HEIGHT, (height - top - pad) / z) : Math.max(HERO_HEIGHT, (height - top) / z + FOLD_CROP);
    return { fitted, width, z, h, top, pad };
}

const sameFit = (a: Fit, b: Fit) =>
    a.fitted === b.fitted &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.z - b.z) < 1e-4 &&
    Math.abs(a.h - b.h) < 0.5 &&
    Math.abs(a.top - b.top) < 0.05 &&
    Math.abs(a.pad - b.pad) < 0.5;

/** App.tsx's FadeInSection: fades and rises into place when it comes into view. */
function FadeIn({ children }: { children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.08 },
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
}


type Props = {
    /** Play the hero's entrance (once About has come in). */
    start: boolean;
    /** "Lets Chat": the contact form. */
    onContact(): void;
    /** The pointer is on the headline (the grid trail hides meanwhile). */
    onTaglineHover(on: boolean): void;
};

export default function AboutHero({ start, onContact, onTaglineHover }: Props) {
    const ref = useRef<HTMLElement>(null);
    // A first guess from the window (About is still invisible then), measured properly below.
    const [fit, setFit] = useState<Fit>(() => fitFor(window.innerWidth, window.innerHeight));
    /** The hero is built in the background, after About starts to come in (it is a lot to set up:
     *  some 80 animated letters), so opening About doesn't stall the menu as it closes.
     *  About's words fade in only after its background, by which time it is there. */
    const [built, setBuilt] = useState(false);

    useEffect(() => {
        startTransition(() => setBuilt(true));
    }, []);

    // Measured once built (after a paint, so it doesn't force an extra layout), and whenever the window changes.
    useEffect(() => {
        if (!built) return;
        const update = () => {
            const el = ref.current;
            if (!el) return;
            const next = fitFor(el.clientWidth || window.innerWidth, screenHeight());
            setFit((prev) => (sameFit(prev, next) ? prev : next));
        };
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, [built]);

    const { fitted, width, z, h, top, pad } = fit;
    const vars = { '--ab-z': z, '--ab-top': `${top}px`, '--ab-h': `${h}px`, '--ab-pad': `${pad}px` } as CSSProperties;
    const cornerTop = `calc(${top}px + clamp(15px, 2.5vh, 30px))`;

    return (
        <section className="ab-hero" data-fit={fitted ? 'width' : 'original'} ref={ref} aria-label="Hello" style={vars}>
            {/* The availability note: top left while the hero is in view */}
            {built && (
                <div className="ab-hero-corners">
                    <div className="ab-hero-pin">
                        <div className="ab-hero-tl" style={{ top: cornerTop, left: SIDE }}>
                            <p
                                style={{
                                    fontFamily: '"SF Pro", -apple-system, sans-serif',
                                    fontWeight: 400,
                                    fontSize: 'clamp(14px, 0.9vw, 13px)',
                                    lineHeight: '22px',
                                    color: '#171717',
                                    margin: 0,
                                }}
                            >
                                Freelance availability
                            </p>
                            <p
                                style={{
                                    fontFamily: '"SF Pro", -apple-system, sans-serif',
                                    fontWeight: 400,
                                    fontSize: 'clamp(14px, 0.9vw, 13px)',
                                    lineHeight: '22px',
                                    color: '#A1A1A1',
                                    margin: 0,
                                }}
                            >
                                March 2026
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* The hero itself, drawn at 1405 px and zoomed as one piece (centred; scaled to the width, its empty sides run off the screen) */}
            <div className="ab-hero-stage" style={{ zoom: z, marginLeft: `${(width - REFERENCE_WIDTH * z) / (2 * z)}px` }}>
                {built && (
                    <FadeIn>
                        <HeroSection onContactClick={onContact} startAnimation={start} onTaglineHoverChange={onTaglineHover} />
                    </FadeIn>
                )}
            </div>
        </section>
    );
}

export { HeroTrail } from './HeroTrail';
