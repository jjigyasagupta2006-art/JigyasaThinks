import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { HeroTrail } from '../neww/HeroTrail';
import { ABOUT, SITE } from '../neww/site';
import ContactPopup from '../components/ContactPopup';
import Chat from './Chat';
import DropBox from './DropBox';
import { CLUMPS, bend, toD, type Clump } from './flowers';
import { mountGlass } from './glass';
import { mountRays } from './heroRays';
import ImageTrail from './ImageTrail';
import Showcase from './Showcase';
import { LAYOUTS } from './showcaseData';
import { FILTERS, LATEST_WORKS, type Filter } from './works';
import './latest.css';

/**
 * /latest: her portfolio's home page, rebuilt on cyze.dev's home page (studied from its
 * live page, styles and scripts): the band of coloured light, the short intro with its
 * links, the theme switch, the "Index" of work with its filters and two columns of
 * cards that rise in as they scroll into view, and the footer with its flowers and
 * dithered box, where her original site's ending drops in (DropBox.tsx). Its colours are the reference's (cool blue-violet, light and dark);
 * the words are hers, the cards are her Behance projects, and her own square trail
 * follows the cursor. Not taken: the reference's fonts (hers is SF Pro), its first-visit
 * 3D computer, its AI chat, and its illustrations (the flowers here are drawn anew).
 */

const THEME_KEY = 'latest-theme';
const FILTER_KEY = 'latest-filter';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

function readTheme() {
    try {
        // Light by default; dark only once a visitor has chosen it.
        return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
        return false;
    }
}

export default function Latest() {
    const [dark, setDark] = useState(readTheme);
    const [trail] = useState(() => finePointer() && !reduced());
    const [contactOpen, setContactOpen] = useState(false);
    /** The square trail steps aside over any text (plain or clickable) and anything clickable. */
    const [overClickable, setOverClickable] = useState(false);
    useEffect(() => {
        if (!trail) return;
        const range = document.createRange();
        // Is the point on a line of text inside this element (not just its empty box)?
        const onText = (el: Element, x: number, y: number) => {
            for (const n of el.childNodes) {
                if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim()) continue;
                range.selectNodeContents(n);
                for (const r of range.getClientRects()) if (x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2) return true;
            }
            return false;
        };
        let raf = 0;
        let last = { x: 0, y: 0 };
        const check = () => {
            raf = 0;
            const el = document.elementFromPoint(last.x, last.y);
            setOverClickable(!!el && (!!el.closest('a, button, [role="button"], input, textarea, label') || onText(el, last.x, last.y)));
        };
        const on = (e: MouseEvent) => {
            last = { x: e.clientX, y: e.clientY };
            if (!raf) raf = requestAnimationFrame(check);
        };
        window.addEventListener('mousemove', on, { passive: true });
        return () => {
            window.removeEventListener('mousemove', on);
            cancelAnimationFrame(raf);
        };
    }, [trail]);
    const rootRef = useRef<HTMLDivElement>(null);
    const raysRef = useRef<HTMLDivElement>(null);
    const rays = useRef<ReturnType<typeof mountRays>>(null);

    // The page's own background and scrollbars follow the theme.
    useLayoutEffect(() => {
        const html = document.documentElement;
        html.classList.toggle('lt-dark', dark);
        html.classList.add('lt-html');
        rays.current?.setTheme({ dark });
    }, [dark]);
    useEffect(() => {
        const prevTitle = document.title;
        document.title = `${SITE.name}, ${SITE.role}`;
        return () => {
            document.title = prevTitle;
            document.documentElement.classList.remove('lt-html', 'lt-dark');
        };
    }, []);

    // The light: it switches on over 1.8 s (0.5 s on later loads in the same visit).
    useEffect(() => {
        const host = raysRef.current;
        if (!host) return;
        let played = false;
        try {
            played = sessionStorage.getItem('latest-rays') === '1';
            sessionStorage.setItem('latest-rays', '1');
        } catch {
            /* fine */
        }
        rays.current = mountRays(host, { dark: readTheme() }, played ? 500 : 1800);
        return () => {
            rays.current?.dispose();
            rays.current = null;
        };
    }, []);

    // While the page scrolls, cards ignore the pointer (no hover flicker as they pass under it).
    useEffect(() => {
        const root = rootRef.current!;
        let t = 0;
        const onScroll = () => {
            if (!t) root.setAttribute('data-scrolling', '');
            window.clearTimeout(t);
            t = window.setTimeout(() => {
                root.removeAttribute('data-scrolling');
                t = 0;
            }, 150);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.clearTimeout(t);
        };
    }, []);

    // The theme switch: the new theme spreads from the switch as a growing circle.
    const toggleRef = useRef<HTMLButtonElement>(null);
    const switchTheme = () => {
        const next = !dark;
        const apply = () => {
            flushSync(() => setDark(next));
            try {
                localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
            } catch {
                /* not remembered */
            }
        };
        const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } };
        if (!doc.startViewTransition || reduced()) return apply();
        const r = toggleRef.current!.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        const quiet = document.createElement('style');
        quiet.textContent = '::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}';
        const still = document.createElement('style');
        still.textContent = '*,*::before,*::after{transition-duration:0s!important}.lt-toggle-thumb{transition:transform 350ms cubic-bezier(0.2,0,0,1)!important}';
        document.head.append(quiet, still);
        const vt = doc.startViewTransition(apply);
        vt.ready.then(() => {
            still.remove();
            document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] }, { duration: 600, easing: 'cubic-bezier(0.2, 0, 0, 1)', pseudoElement: '::view-transition-new(root)' });
        });
        vt.finished.finally(() => {
            quiet.remove();
            still.remove();
        });
    };

    // Footer "Back to top": the page slides as it jumps (a view transition), else a plain jump.
    const toTop = (e: React.MouseEvent) => {
        e.preventDefault();
        const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
        if (!doc.startViewTransition || reduced()) return window.scrollTo({ top: 0 });
        document.documentElement.dataset.ltJump = 'up';
        doc.startViewTransition(() => window.scrollTo({ top: 0, behavior: 'instant' })).finished.finally(() => {
            delete document.documentElement.dataset.ltJump;
        });
    };

    const ent = (ms: number) => ({ 'data-entrance': '', style: { '--entrance-delay': `${ms}ms` } as CSSProperties });

    return (
        <div className={`lt${dark ? ' dark' : ''}`} ref={rootRef}>
            {trail && (
                <div className="lt-trail">
                    <HeroTrail hidden={overClickable} />
                </div>
            )}
            <main className="lt-main">
                <div className="lt-rays" ref={raysRef} aria-hidden="true" />
                <section className="lt-intro" aria-label="About">
                    <div className="lt-intro-head">
                        <div className="lt-intro-name">
                            <h1 {...ent(0)}>Hi, I'm {SITE.name.split(' ')[0]}</h1>
                            <span className="lt-muted" {...ent(40)}>
                                {SITE.role}
                            </span>
                        </div>
                        <div {...ent(60)}>
                            <button type="button" ref={toggleRef} className="lt-toggle" role="switch" aria-checked={dark} aria-label="Toggle dark mode" onClick={switchTheme}>
                                <span className="lt-toggle-track" aria-hidden="true">
                                    <span className="lt-toggle-icon lt-toggle-sun" />
                                    <span className="lt-toggle-icon lt-toggle-moon" />
                                    <svg className="lt-toggle-icon lt-toggle-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M4 12h15M13 6l6 6-6 6" />
                                    </svg>
                                    <span className="lt-toggle-thumb" />
                                </span>
                            </button>
                        </div>
                    </div>
                    <p className="lt-muted lt-p lt-p-first" {...ent(80)}>
                        I tend to look twice at things most people look past.
                    </p>
                    <p className="lt-muted lt-p" {...ent(110)}>
                        I question, experiment, connect ideas, and occasionally get lost down rabbit holes. It’s how I find interesting problems to solve and turn them into experiences worth interacting with.
                    </p>
                    <p className="lt-links" {...ent(170)}>
                        <span className="lt-talk-line">
                            <Nudge />
                            <LinkRow href="#chat" internal summon icon={<img className="lt-face" src="/latest/icons/me.png" alt="" draggable={false} />} swap={false}>
                                talk to the AI version of me
                            </LinkRow>
                        </span>
                        <br />
                        <LinkRow href="/newabout" internal icon={<img className="lt-flower-icon" src="/latest/icons/flower.png" alt="" draggable={false} />}>
                            learn a little bit about me
                        </LinkRow>
                        <br />
                        <LinkRow href={SITE.links[0].href} icon={<Behance />}>
                            behance.net/jjigyasa
                        </LinkRow>
                        <br />
                        <LinkRow href={SITE.links[1].href} icon={<LinkedIn />}>
                            linkedin.com/in/jjigyasa
                        </LinkRow>
                        <br />
                        <LinkRow href={SITE.links[2].href} icon={<Instagram />}>
                            instagram.com/jjigyasa_gupta
                        </LinkRow>
                    </p>
                </section>

                <Feed />
            </main>

            <Footer onTop={toTop} onContact={() => setContactOpen(true)} />
            <Chat />
            {contactOpen && <ContactPopup onClose={() => setContactOpen(false)} />}
        </div>
    );
}

/** "New ↶", tilted, pointing at the first link (beside it on narrow screens). */
function Nudge() {
    const arrow = (
        <svg className="lt-nudge-arrow" viewBox="0 0 36 18" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 13C9 4 21 3 33 9" />
            <path d="M28 5.5l5 3.5-4.6 3.8" />
        </svg>
    );
    return (
        <>
            <span className="lt-nudge lt-nudge--wide" style={{ '--nudge-tilt': '-6deg' } as CSSProperties} aria-hidden="true">
                {arrow}
                <span>New</span>
            </span>
            <span className="lt-nudge lt-nudge--narrow" style={{ '--nudge-tilt': '-4deg' } as CSSProperties} aria-hidden="true">
                <svg className="lt-nudge-arrow lt-flip" viewBox="0 0 36 18" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 13C9 4 21 3 33 9" />
                    <path d="M28 5.5l5 3.5-4.6 3.8" />
                </svg>
                <span>New</span>
            </span>
        </>
    );
}

/** A link with its icon at the left; on hover it slides right and the icon turns into an arrow. */
function LinkRow({ href, icon, children, internal, summon, swap = true, className = '' }: { href: string; icon: ReactNode; children: ReactNode; internal?: boolean; summon?: boolean; swap?: boolean; className?: string }) {
    return (
        <a
            href={href}
            {...(summon ? { 'data-summon-chat': '' } : {})}
            className={`lt-link is-brand${swap ? ' has-swap' : ''} ${className}`}
            {...(internal ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
            aria-label={internal ? undefined : `${typeof children === 'string' ? children : ''} (opens in a new tab)`}
        >
            <span className="lt-link-icon" aria-hidden="true">
                <span className="lt-link-icon-layer">{icon}</span>
                {swap && <Arrow className="lt-link-swap" />}
            </span>
            {children}
        </a>
    );
}

function Arrow({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 17L17 7M8.5 7H17v8.5" />
        </svg>
    );
}
function Behance() {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="1" y="1" width="22" height="22" rx="4.5" />
            <text x="12" y="16.2" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--lt-icon-inner)" fontFamily="-apple-system, BlinkMacSystemFont, sans-serif">
                Bē
            </text>
        </svg>
    );
}
function LinkedIn() {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="1" y="1" width="22" height="22" rx="3" />
            <g fill="var(--lt-icon-inner)">
                <rect x="5" y="9.5" width="3.2" height="9.5" />
                <circle cx="6.6" cy="6.2" r="1.85" />
                <path d="M10.5 9.5h3.05v1.35c.5-.9 1.6-1.6 3.1-1.6 3 0 3.35 2 3.35 4.4V19h-3.2v-4.6c0-1.15-.05-2.55-1.6-2.55-1.55 0-1.5 1.25-1.5 2.5V19h-3.2z" />
            </g>
        </svg>
    );
}
function Instagram() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
            <circle cx="12" cy="12" r="4.4" />
            <circle cx="17.6" cy="6.4" r="1.2" fill="currentColor" stroke="none" />
        </svg>
    );
}

// ── The Index: filters, and her projects in her original showcase format ────────

function Feed() {
    const [filter, setFilter] = useState<Filter>(() => {
        try {
            const f = localStorage.getItem(FILTER_KEY) as Filter | null;
            return f && FILTERS.some((x) => x.value === f) ? f : 'all';
        } catch {
            return 'all';
        }
    });
    const shown = LATEST_WORKS.filter((w) => (filter === 'all' ? w.featured : w.kind === filter)).filter((w) => LAYOUTS[w.id]);

    // The underline slides under the chosen filter.
    const barRef = useRef<HTMLDivElement>(null);
    const lineRef = useRef<HTMLSpanElement>(null);
    const placeLine = (animate: boolean) => {
        const bar = barRef.current;
        const line = lineRef.current;
        const on = bar?.querySelector<HTMLElement>('.lt-filter.is-active');
        if (!bar || !line || !on) return;
        const b = bar.getBoundingClientRect();
        const r = on.getBoundingClientRect();
        if (!animate) line.classList.add('no-anim');
        line.style.transform = `translateX(${r.left - b.left}px)`;
        line.style.width = `${r.width}px`;
        if (!animate) {
            void line.offsetWidth;
            line.classList.remove('no-anim');
        }
    };
    const first = useRef(true);
    useLayoutEffect(() => {
        placeLine(!first.current);
        first.current = false;
    }, [filter]);
    useEffect(() => {
        const on = () => placeLine(false);
        window.addEventListener('resize', on);
        document.fonts?.ready.then(on);
        return () => window.removeEventListener('resize', on);
    }, []);

    const choose = (f: Filter) => {
        setFilter(f);
        try {
            localStorage.setItem(FILTER_KEY, f);
        } catch {
            /* fine */
        }
    };

    return (
        <section id="work" className="lt-work" aria-label="Work">
            <div className="lt-index-head" data-entrance="" style={{ '--entrance-delay': '180ms' } as CSSProperties}>
                <h2 className="lt-index">Index</h2>
                <div className="lt-filters" ref={barRef} role="group" aria-label="Filter the work">
                    {FILTERS.map((f) => (
                        <button key={f.value} type="button" className={`lt-filter${filter === f.value ? ' is-active' : ''}`} aria-pressed={filter === f.value} onClick={() => choose(f.value)}>
                            <span className="lt-filter-long">{f.label}</span>
                            <span className="lt-filter-short" aria-hidden="true">
                                {f.short}
                            </span>
                        </button>
                    ))}
                    <span className="lt-filter-line" ref={lineRef} />
                </div>
            </div>
            {/* Her original portfolio's way of showing work (Showcase.tsx, showcase.ts). */}
            <div className="lt-showcase">
                {shown.map((w) => (
                    <Showcase key={w.id} work={w} layout={LAYOUTS[w.id]} />
                ))}
            </div>
            {/* Her original portfolio's image trail, after the last project. */}
            <ImageTrail />
        </section>
    );
}

// ── Footer ──────────────────────────────────────────────────────────────────

/** One clump of flowers (flowers.ts); its paths are re-bent while it sways. */
function Flower({ clump }: { clump: Clump }) {
    return (
        <svg viewBox={`0 0 ${clump.w} ${clump.h}`} width={clump.w} height={clump.h} overflow="visible">
            {clump.parts.map((p, i) => (
                <path key={i} className={`lt-fl-${p.kind}`} d={toD(p.cmds)} />
            ))}
        </svg>
    );
}

/** The dithered fade on the footer: an ordered (Bayer) pattern, solid at the top, thinning away to nothing. */
function ditherMask() {
    const B = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
    let rects = '';
    for (let y = 0; y < 192; y++) {
        // Down to nothing at the bottom edge, so the box melts into the page.
        const v = y < 70 ? 1 : Math.pow(1 - (y - 70) / 122, 1.15);
        for (let x = 0; x < 8; x++) if ((B[(y % 8) * 8 + x] + 0.5) / 64 < v) rects += `<rect x='${x}' y='${y}' width='1' height='1'/>`;
    }
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='8' height='192' viewBox='0 0 8 192' preserveAspectRatio='none' shape-rendering='crispEdges'>${rects}</svg>`)}")`;
}

function Footer({ onTop, onContact }: { onTop: (e: React.MouseEvent) => void; onContact(): void }) {
    const [mask] = useState(ditherMask);
    const contentRef = useRef<HTMLDivElement>(null);
    const flowersRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    const footRef = useRef<HTMLElement>(null);

    // The glass: what's behind bends and splits into colours at its edges (glass.ts).
    useEffect(() => mountGlass(footRef.current!), []);

    // The links rise in as the footer comes into view.
    useEffect(() => {
        const el = contentRef.current!;
        const io = new IntersectionObserver(
            (es) => {
                if (es.some((e) => e.isIntersecting)) {
                    el.classList.add('is-visible');
                    io.disconnect();
                }
            },
            { rootMargin: '0px 0px -10% 0px' },
        );
        io.observe(el);
        return () => io.disconnect();
    }, []);

    // The flowers sway away from the pointer, on springs, and settle when it leaves.
    useEffect(() => {
        if (!finePointer() || reduced()) return;
        const frame = frameRef.current!;
        const items = [...flowersRef.current!.querySelectorAll<HTMLElement>('.lt-flower')].map((el, i) => ({
            el,
            clump: CLUMPS[i],
            paths: [...el.querySelectorAll('path')],
            sway: 0,
            v: 0,
            bent: false,
            k: 0.03 * (1 + ((i % 3) - 1) * 0.15),
        }));
        const p = { x: 0, y: 0, on: false };
        let raf = 0;
        const step = () => {
            let still = true;
            for (const f of items) {
                let target = 0;
                if (p.on && f.el.offsetParent) {
                    const r = f.el.getBoundingClientRect();
                    const cx = r.left + r.width / 2;
                    const d = Math.hypot(p.x - cx, p.y - (r.top + r.height / 2));
                    if (d < 150) {
                        const e = 1 - d / 150;
                        target = (Math.sign(cx - p.x) || 1) * 0.09 * e * e * (3 - 2 * e);
                    }
                }
                f.v = (f.v + (target - f.sway) * f.k) * 0.88;
                f.sway += f.v;
                if (Math.abs(f.sway) < 8e-4 && Math.abs(f.v) < 8e-4 && !target) {
                    // At rest: back to the drawing exactly as it was.
                    if (f.bent) {
                        f.bent = false;
                        f.sway = f.v = 0;
                        f.paths.forEach((el, j) => el.setAttribute('d', toD(f.clump.parts[j].cmds)));
                    }
                } else {
                    still = false;
                    f.bent = true;
                    // The stems bend from the ground up, the tops whipping a little behind.
                    f.paths.forEach((el, j) => el.setAttribute('d', bend(f.clump.parts[j].cmds, f.clump.h, f.sway, f.v)));
                }
            }
            raf = still ? 0 : requestAnimationFrame(step);
        };
        const kick = () => {
            if (!raf) raf = requestAnimationFrame(step);
        };
        const move = (e: PointerEvent) => {
            p.x = e.clientX;
            p.y = e.clientY;
            p.on = true;
            kick();
        };
        const leave = () => {
            p.on = false;
            kick();
        };
        frame.addEventListener('pointermove', move);
        frame.addEventListener('pointerleave', leave);
        return () => {
            cancelAnimationFrame(raf);
            frame.removeEventListener('pointermove', move);
            frame.removeEventListener('pointerleave', leave);
        };
    }, []);

    return (
        <div className="lt-foot-frame" ref={frameRef}>
            <div className="lt-foot-tagline">
                <span>{ABOUT.credits}</span>
                <div className="lt-flowers" ref={flowersRef} aria-hidden="true">
                    {CLUMPS.map((c, i) => (
                        <span className="lt-flower" key={i} style={{ width: c.w, height: c.h }}>
                            <Flower clump={c} />
                        </span>
                    ))}
                </div>
                <span>Life’s brewing, and so am I.</span>
            </div>
            <footer className="lt-foot" ref={footRef} style={{ '--lt-dither': mask } as CSSProperties}>
                <svg className="lt-foot-ink" aria-hidden="true" focusable="false">
                    <rect className="lt-ink-fill" width="100%" height="100%" />
                </svg>
                <div className="lt-foot-content" ref={contentRef}>
                    <ul className="lt-foot-links">
                        <li>
                            <a className="lt-link" href="/newabout">
                                learn a little bit about me
                            </a>
                        </li>
                        <li>
                            <LinkRow href={SITE.links[0].href} icon={<Behance />} swap={false}>
                                behance.net/jjigyasa
                            </LinkRow>
                        </li>
                        <li>
                            <LinkRow href={SITE.links[1].href} icon={<LinkedIn />} swap={false}>
                                linkedin.com/in/jjigyasa
                            </LinkRow>
                        </li>
                        <li>
                            <LinkRow href={SITE.links[2].href} icon={<Instagram />} swap={false}>
                                instagram.com/jjigyasa_gupta
                            </LinkRow>
                        </li>
                        <li>
                            <a className="lt-link" href="#" onClick={onTop}>
                                <span className="lt-top-arrow" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M12 20V5M6 11l6-6 6 6" />
                                    </svg>
                                </span>
                                Back to top
                            </a>
                        </li>
                    </ul>
                </div>
                {/* Her original site's ending: the heading and the pieces that drop in. */}
                <DropBox onContact={onContact} />
            </footer>
        </div>
    );
}
