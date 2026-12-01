import { useEffect, useRef, useState } from 'react';
import { useIsMobile } from '../hooks/useIsMobile';
import AboutHero, { HeroTrail } from './AboutHero';
import { menuSound } from './menuSound';
import { ABOUT, MENU, SITE, type Sticker } from './site';
import './about.css';

/**
 * About (/neww/about):
 *   1. her previous portfolio's homepage hero, restored as it was (AboutHero.tsx);
 *   2. a slow, endless strip of her projects ("view project" goes back to the
 *      works, onto that project), after pacomepertant.com/about;
 *   3. her social links, large, with a trail of her stickers following the cursor.
 * All on white with her old site's grid lines and box trail. It fades in over the works
 * and out again (back button, "works" or Esc).
 * Scrolling is eased like the reference's (Lenis: 1.2 s, wheel × 0.8).
 */

type Props = {
    /** Shown (true) or leaving (false): the page fades out, then calls onGone. */
    open: boolean;
    /** "Lets Chat" in the hero: the contact form. */
    onContact(): void;
    /** The page has begun to fade away: the works can come back in underneath. */
    onUncover(): void;
    /** Gone: unmount. */
    onGone(): void;
};

const SOCIALS = MENU.socials.filter((s) => s.href);

const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

function StickerImg({ s, className }: { s: Sticker; className: string }) {
    return <img className={`${className}${s.pixel ? ' is-pixel' : ''}${s.round ? ' is-round' : ''}`} src={encodeURI(s.src)} alt="" draggable={false} decoding="async" />;
}

/** Stickers that pop out along the cursor's path (reference: every 80 px, each with a tick). */
function StickerTrail({ host }: { host: React.RefObject<HTMLElement | null> }) {
    const items = useRef<(HTMLDivElement | null)[]>([]);
    useEffect(() => {
        const el = host.current;
        if (!el) return;
        const mouse = { x: 0, y: 0 };
        const smooth = { x: 0, y: 0 };
        const last = { x: 0, y: 0 };
        let started = false;
        let raf = 0;
        let next = 0;
        let z = 1;
        const show = () => {
            const it = items.current[next++ % items.current.length];
            if (!it) return;
            const img = it.firstElementChild as HTMLElement | null;
            const w = it.offsetWidth;
            const h = it.offsetHeight;
            const from = `translate(${(smooth.x - w / 2).toFixed(1)}px, ${(smooth.y - h / 2).toFixed(1)}px)`;
            const to = `translate(${(mouse.x - w / 2).toFixed(1)}px, ${(mouse.y - h / 2).toFixed(1)}px)`;
            it.style.zIndex = String(++z);
            it.getAnimations().forEach((a) => a.cancel());
            it.animate(
                [
                    { opacity: 1, transform: `${from} scale(0)` },
                    { opacity: 1, transform: `${to} scale(1)` },
                ],
                { duration: 400, easing: 'cubic-bezier(0.215, 0.61, 0.355, 1)', fill: 'forwards' },
            );
            it.animate(
                [
                    { opacity: 1, transform: `${to} scale(1)` },
                    { opacity: 0, transform: `${to} scale(0.2)` },
                ],
                { duration: 400, delay: 450, easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)', fill: 'forwards' },
            );
            img?.animate([{ transform: 'scale(2.5)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)' });
            menuSound.play('tick');
        };
        const loop = () => {
            smooth.x += (mouse.x - smooth.x) * 0.1;
            smooth.y += (mouse.y - smooth.y) * 0.1;
            if (Math.hypot(mouse.x - last.x, mouse.y - last.y) > 80) {
                show();
                last.x = mouse.x;
                last.y = mouse.y;
            }
            raf = Math.hypot(mouse.x - smooth.x, mouse.y - smooth.y) > 0.5 ? requestAnimationFrame(loop) : 0;
        };
        const onMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return;
            const r = el.getBoundingClientRect();
            mouse.x = e.clientX - r.left;
            mouse.y = e.clientY - r.top;
            if (!started) {
                started = true;
                smooth.x = last.x = mouse.x;
                smooth.y = last.y = mouse.y;
            }
            if (!raf) raf = requestAnimationFrame(loop);
        };
        const onLeave = () => {
            started = false;
        };
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerleave', onLeave);
        return () => {
            cancelAnimationFrame(raf);
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerleave', onLeave);
        };
    }, [host]);
    return (
        <div className="ab-trail" aria-hidden="true">
            {Array.from({ length: 24 }, (_, k) => ABOUT.stickers[k % ABOUT.stickers.length]).map((s, k) => (
                <div
                    key={k}
                    className="ab-trail-item"
                    ref={(el) => {
                        items.current[k] = el;
                    }}
                >
                    <StickerImg s={s} className="ab-trail-img" />
                </div>
            ))}
        </div>
    );
}

export default function About({ open, onContact, onUncover, onGone }: Props) {
    const [reduced] = useState(prefersReduced);
    const [trail] = useState(() => finePointer() && !prefersReduced());
    const isMobile = useIsMobile();
    /** The hero's grid trail hides while the pointer is on its headline (as on her old site). */
    const [heroTrailHidden, setHeroTrailHidden] = useState(false);
    /** enter → in (shown); "out" (leaving) whenever it is no longer open. */
    const [entered, setEntered] = useState(reduced);
    const phase = !open ? 'out' : entered ? 'in' : 'enter';
    const scrollRef = useRef<HTMLDivElement>(null);
    const socialsRef = useRef<HTMLElement>(null);
    const cbs = useRef({ onUncover, onGone });
    useEffect(() => {
        cbs.current = { onUncover, onGone };
    });

    // Fade in (the works behind are covered first, then the words appear) and out again.
    useEffect(() => {
        if (open) {
            if (entered) return;
            const id = requestAnimationFrame(() => requestAnimationFrame(() => setEntered(true)));
            return () => cancelAnimationFrame(id);
        }
        const t1 = window.setTimeout(() => cbs.current.onUncover(), reduced ? 0 : 350);
        const t2 = window.setTimeout(() => cbs.current.onGone(), reduced ? 0 : 720);
        return () => {
            window.clearTimeout(t1);
            window.clearTimeout(t2);
        };
    }, [open, reduced, entered]);

    // Focus moves into the page, so the keyboard scrolls it straight away.
    useEffect(() => {
        scrollRef.current?.focus({ preventScroll: true });
    }, []);

    // While the hero is in view the menu pill lines up with the availability note across
    // from it; it goes back to its place as the hero leaves.
    useEffect(() => {
        const el = scrollRef.current;
        const root = el?.closest<HTMLElement>('.wg');
        const hero = el?.querySelector<HTMLElement>('.ab-hero');
        if (!el || !root || !hero) return;
        // The menu's margin and pill size, read once (and again on resize): reading styles on
        // every scroll would make the browser recompute them each time.
        let m = 30;
        let half = 24;
        const readMenu = () => {
            const menu = root.querySelector<HTMLElement>('.wg-menu');
            const cs = menu ? getComputedStyle(menu) : null;
            m = (cs && parseFloat(cs.getPropertyValue('--m'))) || 30;
            half = ((cs && parseFloat(cs.getPropertyValue('--pill-h'))) || 48) / 2;
        };
        let last = '';
        const update = () => {
            raf = 0;
            const note = hero.querySelector<HTMLElement>('.ab-hero-tl');
            let shift = 0;
            if (note && el.scrollTop < hero.offsetHeight) {
                const r = note.getBoundingClientRect();
                shift = Math.max(0, (r.top + r.bottom) / 2 - half - m);
            }
            const v = `${shift.toFixed(1)}px`;
            if (v !== last) root.style.setProperty('--wg-menu-shift', (last = v));
        };
        // At most once a frame, however often the page scrolls.
        let raf = 0;
        const align = () => {
            if (!raf) raf = requestAnimationFrame(update);
        };
        const onResize = () => {
            readMenu();
            align();
        };
        readMenu();
        update();
        const resized = new ResizeObserver(align);
        resized.observe(hero);
        // The note is added a moment after About opens (AboutHero.tsx).
        const added = new MutationObserver(align);
        added.observe(hero, { childList: true });
        el.addEventListener('scroll', align, { passive: true });
        window.addEventListener('resize', onResize);
        return () => {
            cancelAnimationFrame(raf);
            resized.disconnect();
            added.disconnect();
            el.removeEventListener('scroll', align);
            window.removeEventListener('resize', onResize);
            root.style.removeProperty('--wg-menu-shift');
        };
    }, []);

    // Leaving: the pill goes back to its usual place.
    useEffect(() => {
        if (open) return;
        scrollRef.current?.closest<HTMLElement>('.wg')?.style.removeProperty('--wg-menu-shift');
    }, [open]);

    // Scrolling is the browser's own (wheel, trackpad, touch, keys): it runs off the main thread,
    // so it stays smooth while the page animates. (A scripted Lenis-style ease felt laggy.)

    return (
        <main className="ab" data-phase={phase} data-reduced={reduced ? 'true' : undefined} aria-label={`About ${SITE.name}`}>
            {/* White behind the whole page, with her old site's grid lines and box trail. */}
            <div className="ab-bg grid-pattern" aria-hidden="true">
                {!isMobile && !reduced && <HeroTrail hidden={heroTrailHidden} />}
            </div>
            <div className="ab-scroll" ref={scrollRef} tabIndex={-1}>
                <h1 className="wg-sr">About {SITE.name}</h1>
                <AboutHero start={open && entered} onContact={onContact} onTaglineHover={setHeroTrailHidden} />

                <section className="ab-socials" ref={socialsRef} aria-label="Find me">
                    {trail && <StickerTrail host={socialsRef} />}
                    <ul className="ab-links">
                        {SOCIALS.map((s) => (
                            <li key={s.id}>
                                <a
                                    href={s.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onPointerEnter={(e) => e.pointerType === 'mouse' && menuSound.play('hover')}
                                    aria-label={`${s.label} (opens in a new tab)`}
                                >
                                    {s.label.toLowerCase()}
                                </a>
                            </li>
                        ))}
                    </ul>
                    <p className="ab-credits">
                        {ABOUT.credits} <span aria-hidden="true">|</span> <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
                    </p>
                </section>
            </div>
        </main>
    );
}
