import '@fontsource/old-standard-tt/400.css';
import { useEffect, useRef, type CSSProperties } from 'react';
import { SITE } from '../neww/site';
import Journey from './Journey';
import StretchLink from './StretchLink';
import './newabout.css';

/** The collage's grid height: it ends just under the polaroid (the window is 660 of it). */
const STAGE_H = 712;

/** Her hello under the photo, in her words. */
const INTRO =
    "Hi, I'm Jigyasa. A designer by profession, an observer by habit, and someone who rarely takes things at face value. I enjoy exploring ideas, connecting unexpected dots, and making sense of things that seem a little all over the place. There's usually more to a problem than meets the eye, and that's the part I love figuring out.";

/**
 * /newabout: her About page, a scrapbook collage after the moodboard she chose (a
 * "window" in a browser, a polaroid at the centre, stickers and notes around
 * it, a handwritten line, "ME?" at the end). The window holds a cherry-blossom landscape
 * (Unsplash, free licence); everything else is hers: her own photos (public/newabout/), her animated
 * character, her stickers and her own words. It is one composition, laid out on a
 * 1000 × 1250 grid and scaled to the screen, so it keeps its shape everywhere.
 */


export default function NewAbout() {
    const stageRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const prev = document.title;
        document.title = `About ${SITE.name}`;
        document.documentElement.classList.add('na-html');
        return () => {
            document.title = prev;
            document.documentElement.classList.remove('na-html');
        };
    }, []);

    // Pieces arrive as they come into view; stickers drift a little against the scroll.
    useEffect(() => {
        const stage = stageRef.current!;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const items = [...stage.querySelectorAll<HTMLElement>('[data-in]')];
        if (reduced) {
            items.forEach((el) => el.classList.add('is-in'));
            return;
        }
        const io = new IntersectionObserver(
            (es) => {
                for (const e of es) {
                    if (!e.isIntersecting) continue;
                    e.target.classList.add('is-in');
                    io.unobserve(e.target);
                }
            },
            { rootMargin: '0px 0px -6% 0px' },
        );
        items.forEach((el) => io.observe(el));
        // Drift: each piece's resting centre is measured once (and on resize); a scroll frame then
        // only writes one transform per piece, which the compositor moves without restyling.
        const drifters = [...stage.querySelectorAll<HTMLElement>('[data-drift]')].map((el) => ({ el, k: Number(el.dataset.drift), centre: 0 }));
        const measure = () => {
            for (const d of drifters) {
                d.el.style.transform = '';
                const r = d.el.getBoundingClientRect();
                d.centre = r.top + scrollY + r.height / 2;
            }
        };
        let raf = 0;
        const drift = () => {
            raf = 0;
            const mid = scrollY + innerHeight / 2;
            for (const d of drifters) d.el.style.transform = `translate3d(0, ${((d.centre - mid) * d.k).toFixed(1)}px, 0)`;
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(drift);
        };
        const onResize = () => {
            measure();
            onScroll();
        };
        measure();
        drift();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);
        return () => {
            io.disconnect();
            cancelAnimationFrame(raf);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onResize);
        };
    }, []);

    const at = (x: number, y: number, w?: number, extra: CSSProperties = {}) => ({ left: `${x}%`, top: `${(y / STAGE_H) * 100}%`, ...(w ? { width: `${w}%` } : {}), ...extra }) as CSSProperties;
    const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;
    const [first] = SITE.name.split(' ');

    return (
        <main className="na">
            <h1 className="na-sr">About {SITE.name}</h1>
            <div className="na-stage" ref={stageRef} style={{ aspectRatio: `1000 / ${STAGE_H}` }}>
                {/* ── The window: a cherry-blossom landscape, edge to edge ── */}
                <div className="na-window" data-in="" style={delay(0)}>
                    <img className="na-window-img" src="/newabout/window.jpg" alt="A cherry tree in blossom on a hillside, misty mountains beyond" />
                    {/* Back to the portfolio (top left of the window). */}
                    <a className="na-cap na-back" href="/">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M19 12H5M11 6l-6 6 6 6" />
                        </svg>
                        Go back
                    </a>
                    <div className="na-overlay" aria-hidden="true">
                        <img className="na-over-flower" src="/neww/about/flower.png" alt="" />
                        <span className="na-cap na-over-r">
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6a2.5 2.5 0 010 5.5z" />
                            </svg>
                            Product Designer
                        </span>
                        <svg className="na-heart" style={{ left: '24%', top: '23.5%' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                            <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />
                        </svg>
                        <svg className="na-heart" style={{ left: '80.6%', top: '61%' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                            <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />
                        </svg>
                    </div>
                </div>

                {/* ── The collage around the polaroid ── */}
                <figure className="na-piece" style={{ ...at(25.2, 470, 9.6), ...delay(260) }} data-in="" data-drift="0.05">
                    <img src="/newabout/wall.jpg" alt={`${first} drawing on a wall of sticky notes`} />
                </figure>
                <i className="na-slab" style={at(66.7, 408, 3.2)} data-in="" aria-hidden="true" />

                <div className="na-polaroid" style={{ ...at(34.7, 395, 32), ...delay(120) }} data-in="">
                    <div className="na-photo">
                        <img src="/newabout/me.jpg" alt={`${first}, smiling, sitting by a window`} style={{ objectFit: 'cover', objectPosition: '47% 50%' }} />
                    </div>
                </div>

                <figure className="na-piece na-tilt" style={{ ...at(33.4, 392, 9.4), ...delay(420) }} data-in="" data-drift="-0.04">
                    <img src="/newabout/portrait.jpg" alt={`A portrait of ${first} with a collage over her face`} />
                </figure>
                <figure className="na-piece na-diecut" style={{ ...at(66.6, 370, 10), ...delay(520) }} data-in="" data-drift="-0.05">
                    <img src="/newabout/config-card.jpg" alt={`${first} holding up a card at Config`} />
                </figure>
                <img className="na-sticker" style={{ ...at(66, 485, 7.2), ...delay(640) }} src="/newabout/flower-l.png" alt="" data-in="" data-drift="0.06" />
            </div>

            {/* A short hello, and her journey threading down from it (Journey.tsx). */}
            <p className="na-intro">{INTRO}</p>
            <Journey />

            <nav className="na-end" aria-label="Links">
                <StretchLink href="/">← back</StretchLink>
                <StretchLink href={`mailto:${SITE.email}`}>{SITE.email}</StretchLink>
                {SITE.links
                    .filter((l) => l.label !== 'Instagram')
                    .map((l) => (
                        <StretchLink key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">
                            {l.label}
                        </StretchLink>
                    ))}
                {/* In Instagram's place: her résumé (the same file as the home page's download). */}
                <StretchLink href="/Jigyasa-Gupta-Resume.pdf" download>
                    resume
                </StretchLink>
            </nav>
        </main>
    );
}
