import { useEffect, useRef, type CSSProperties } from 'react';

/**
 * "What i bring to the table": her original portfolio's About block (components/AboutSection.tsx),
 * without its white and pink cards, in the site's font. The six pills are frosted glass, like the
 * footer box. The heading, her character, the curved line and the pills keep the original layout; the stage below is the original 1647-wide frame, cropped to the
 * pills and character and scaled with the container (1 frame px = 100/1647 cqw).
 */

interface Pill {
    x: number;
    y: number;
    rotate: number;
    label: string;
    wide: boolean;
}

// Each pill's front face, where it sat in the original frame (its frame position plus the face's offset).
const PILLS: Pill[] = [
    { x: 328.53, y: 258.42, rotate: 8, label: 'Process', wide: false },
    { x: 182, y: 439, rotate: 0, label: 'Good vibes', wide: true },
    { x: 278.97, y: 588, rotate: -8, label: 'prototyping', wide: false },
    { x: 1135.97, y: 249, rotate: -8, label: 'Teamwork', wide: false },
    { x: 1262, y: 430, rotate: 0, label: 'Problem Solving', wide: true },
    { x: 1163.97, y: 580.42, rotate: 8, label: 'Visual Design', wide: true },
];

/** Where the stage's crop of the original frame starts (its height, 470, is in latest.css). */
const TOP = 225;
/** Phones: her original mobile rail's eight skills, tilted alternately (MobileLayout.tsx). */
const RAIL = ['Process', 'Good Vibes', 'Prototyping', 'Teamwork', 'Problem Solving', 'Visual Design', 'UX Research', 'Design Systems'];

const u = (n: number) => `${(n / 16.47).toFixed(3)}cqw`;

export default function Bring() {
    return (
        <section className="lt-bring" aria-labelledby="lt-bring-title">
            <h2 id="lt-bring-title" className="lt-bring-title">
                Designer by day,
                <br />
                curious human the rest of the time.
                <span className="lt-bring-sub">The person behind the portfolio.</span>
            </h2>

            <div className="lt-bring-stage">
                <svg className="lt-bring-curve" style={{ '--x': u(620), '--y': u(290 - TOP), '--w': u(440) } as CSSProperties} viewBox="0 0 440 120" aria-hidden="true">
                    <defs>
                        <path id="lt-bring-arc" d="M 30,110 Q 220,-10 410,110" fill="none" />
                    </defs>
                    <text textAnchor="middle">
                        <textPath href="#lt-bring-arc" startOffset="50%">
                            What i bring to the table..
                        </textPath>
                    </text>
                </svg>
                <img className="lt-bring-me" style={{ '--x': u(686), '--y': u(376.8 - TOP), '--w': u(306) } as CSSProperties} src="/character2.png" alt="Jigyasa's character, thinking, holding a lily" loading="lazy" draggable={false} />
                <ul className="lt-bring-pills">
                    {PILLS.map((p) => (
                        <li
                            key={p.label}
                            className={`lt-pill${p.wide ? ' is-wide' : ''}`}
                            style={
                                {
                                    '--x': u(p.x),
                                    '--y': u(p.y - TOP),
                                    '--r': `${p.rotate}deg`,
                                } as CSSProperties
                            }
                        >
                            {p.label}
                        </li>
                    ))}
                </ul>
                <PillRail />
            </div>
        </section>
    );
}

/**
 * Phones: the pills run past in an endless rail under her character, as on her original mobile
 * site (0.4 px a frame, leftward; three copies so it loops seamlessly). A finger drags it along;
 * it pauses off screen and stands still for reduced motion.
 */
function PillRail() {
    const rootRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const root = rootRef.current!;
        const track = trackRef.current!;
        if (getComputedStyle(root).display === 'none' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let pos = 0;
        let setW = 0;
        let raf = 0;
        let visible = false;
        let drag: { x: number; pos: number } | null = null;
        const measure = () => {
            // One set: from the first pill to the first pill of the second copy.
            const kids = track.children;
            setW = (kids[RAIL.length] as HTMLElement).offsetLeft - (kids[0] as HTMLElement).offsetLeft;
        };
        const wrap = () => {
            if (setW <= 0) return;
            while (pos > 0) pos -= setW;
            while (pos <= -setW) pos += setW;
        };
        const frame = () => {
            raf = 0;
            if (!drag) pos -= 0.4;
            wrap();
            track.style.transform = `translate3d(${pos.toFixed(2)}px, 0, 0)`;
            if (visible) raf = requestAnimationFrame(frame);
        };
        const io = new IntersectionObserver(([e]) => {
            visible = !!e?.isIntersecting;
            if (visible && !raf) raf = requestAnimationFrame(frame);
        });
        const down = (e: PointerEvent) => {
            drag = { x: e.clientX, pos };
        };
        const move = (e: PointerEvent) => {
            if (drag) pos = drag.pos + (e.clientX - drag.x);
        };
        const up = () => {
            drag = null;
        };
        measure();
        io.observe(root);
        root.addEventListener('pointerdown', down);
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
        window.addEventListener('resize', measure);
        return () => {
            cancelAnimationFrame(raf);
            io.disconnect();
            root.removeEventListener('pointerdown', down);
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('pointercancel', up);
            window.removeEventListener('resize', measure);
        };
    }, []);

    return (
        <div className="lt-bring-rail" ref={rootRef} aria-hidden="true">
            <div className="lt-bring-rail-track" ref={trackRef}>
                {[0, 1, 2].flatMap((c) =>
                    RAIL.map((label, i) => (
                        <span key={`${c}-${i}`} className="lt-pill lt-pill--rail" style={{ '--r': `${i % 2 ? 8 : -8}deg` } as CSSProperties}>
                            {label}
                        </span>
                    )),
                )}
            </div>
        </div>
    );
}
