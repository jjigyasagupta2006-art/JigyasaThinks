import Matter from 'matter-js';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/**
 * The end of her original portfolio (components/ContactSection.tsx), inside /latest's
 * footer box: her pills and circles, which drop in with the
 * same Matter.js physics once the box comes into view (gravity 1.4; the same bounce,
 * friction, spin, spawn band, floor and walls) and can be dragged and thrown. A press
 * that doesn't move opens her contact form, as on the original. Only the sizes change:
 * the pieces are scaled down to fit the box.
 */

const SnowflakeIcon = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 90 90" fill="none">
        <path d="M45 10 L45 80 M10 45 L80 45 M18 18 L72 72 M72 18 L18 72 M45 10 L38 22 M45 10 L52 22 M45 80 L38 68 M45 80 L52 68 M10 45 L22 38 M10 45 L22 52 M80 45 L68 38 M80 45 L68 52" stroke="#F6E26B" strokeWidth="5" strokeLinecap="round" />
    </svg>
);
const ChatIcon = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path fillRule="evenodd" clipRule="evenodd" d="M12 21.5C17.247 21.5 21.5 17.247 21.5 12C21.5 6.753 17.247 2.5 12 2.5C6.753 2.5 2.5 6.753 2.5 12C2.5 14.338 3.355 16.474 4.776 18.107C4.437 19.458 3.79 20.956 2.78 22.5C4.93 22.042 7.07 20.998 8.958 19.581C9.937 19.856 10.953 20 12 20C12.35 20 12.698 19.984 13.04 19.953" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
);
const EmailIcon = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path fillRule="evenodd" clipRule="evenodd" d="M3 7C3 5.9 3.9 5 5 5H19C20.1 5 21 5.9 21 7V17C21 18.1 20.1 19 19 19H5C3.9 19 3 18.1 3 17V7ZM5 7L12 12L19 7M5 7V17H19V7L12 13L5 7Z" fill="white" />
    </svg>
);
const ArrowIcon = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 89 101" fill="none">
        <path d="M20 80 L68 20 M68 20 L68 70 M68 20 L20 20" stroke="#F4E4E2" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

/** Her pieces, at the original's sizes (px) and in its order. */
type Piece = { w: number; h: number; bg: string; shadow?: string; label?: [string, number, string]; icon?: (s: number) => ReactNode; iconSize?: number; img?: string; alt?: string };
const PILL_H = 112;
const CIRCLE = 125;
const PIECES: Piece[] = [
    { w: 400, h: PILL_H, bg: '#F6E26B', shadow: '0 4px 16px rgba(0,0,0,0.08)', label: ["Say hiie", 50, '#303030'] },
    { w: CIRCLE, h: CIRCLE, bg: '#7A0014', icon: (s) => <ArrowIcon size={s} />, iconSize: 55 },
    { w: 375, h: PILL_H, bg: '#7A0014', shadow: '0 4px 16px rgba(0,0,0,0.08)', label: ["Let's chat", 50, '#F4E4E2'] },
    { w: 600, h: PILL_H, bg: '#B83757', shadow: '0 4px 20px rgba(0,0,0,0.1)', label: ['Send a message', 48, '#FFFFFF'] },
    { w: CIRCLE, h: CIRCLE, bg: '#303030', icon: (s) => <SnowflakeIcon size={s} />, iconSize: 55 },
    { w: CIRCLE, h: CIRCLE, bg: '#9BC8EB', icon: (s) => <ChatIcon size={s} />, iconSize: 55 },
    { w: CIRCLE, h: CIRCLE, bg: '#B83757', icon: (s) => <EmailIcon size={s} />, iconSize: 50 },
    // Her two flower illustrations, falling in with the rest.
    { w: 150, h: 150, bg: 'transparent', img: '/newabout/flower-l.png', alt: 'Her flower illustration' },
    { w: 135, h: 135, bg: 'transparent', img: '/newabout/flower-r.png', alt: 'Her flower illustration' },
];

/** Smaller than the original, so they fit the box: 0.85 of it on a wide screen, down to 0.5 on a phone (where the longest pill just fits). */
const scaleFor = (width: number) => Math.min(0.85, Math.max(0.5, width / 1460));

export default function DropBox({ onContact }: { onContact(): void }) {
    const areaRef = useRef<HTMLDivElement>(null);
    const els = useRef<(HTMLDivElement | null)[]>([]);
    const down = useRef<{ x: number; y: number } | null>(null);
    const [scale, setScale] = useState(0.85);
    const [started, setStarted] = useState(false);

    useEffect(() => {
        const area = areaRef.current!;
        setScale(scaleFor(area.offsetWidth));
        // Once, when it comes into view (as on the original).
        const io = new IntersectionObserver(
            ([e]) => {
                if (e?.isIntersecting) {
                    setStarted(true);
                    io.disconnect();
                }
            },
            { threshold: 0.3 },
        );
        io.observe(area);
        return () => io.disconnect();
    }, []);

    useEffect(() => {
        if (!started) return;
        const { Engine, World, Bodies, Runner, Mouse, MouseConstraint, Body } = Matter;
        const area = areaRef.current!;
        const width = area.offsetWidth;
        const height = area.offsetHeight;
        const engine = Engine.create();
        engine.world.gravity.y = 1.4;

        const wall = { isStatic: true };
        const FLOOR_INSET = 20;
        const SIDE_INSET = width < 640 ? 16 : 40;
        const floor = Bodies.rectangle(width / 2, height - FLOOR_INSET + 25, width * 3, 50, wall);
        const wallL = Bodies.rectangle(SIDE_INSET - 25, height / 2, 50, height * 3, wall);
        const wallR = Bodies.rectangle(width - SIDE_INSET + 25, height / 2, 50, height * 3, wall);

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const bodies: { el: HTMLDivElement; body: Matter.Body; w: number; h: number }[] = [];
        els.current.forEach((el, i) => {
            if (!el) return;
            const w = el.offsetWidth;
            const h = el.offsetHeight;
            // Spawn above the box, across its middle 60%.
            const from = width * 0.2;
            const to = width * 0.8;
            const x = Math.max(w / 2, from + w / 2 + Math.random() * Math.max(0, to - from - w));
            const y = -(h / 2) - i * 20;
            const round = Math.abs(w - h) < 12;
            const body = round
                ? Bodies.circle(x, y, el.querySelector('.lt-drop-img') ? w * 0.44 : w / 2, { restitution: 0.5, frictionAir: 0.018, friction: 0.4 }) // her flowers: their petals, not their square
                : Bodies.rectangle(x, y, w, h, { restitution: 0.4, frictionAir: 0.02, friction: 0.45, chamfer: { radius: Math.min(h / 2, 70) } });
            Body.setVelocity(body, { x: (Math.random() - 0.5) * 12, y: 0 });
            Body.setAngularVelocity(body, round ? (Math.random() - 0.5) * 0.25 : (Math.random() - 0.5) * 0.04);
            bodies.push({ el, body, w, h });
        });

        // Drag and throw with a mouse or trackpad. (On touch screens, a finger on the box
        // keeps scrolling the page instead; a tap still opens the form.)
        const fine = window.matchMedia('(pointer: fine)').matches;
        let mouse: Matter.Mouse | null = null;
        if (fine) {
            mouse = Mouse.create(area);
            const m = mouse as unknown as { element: HTMLElement; mousewheel: EventListener };
            for (const t of ['mousewheel', 'DOMMouseScroll', 'wheel']) m.element.removeEventListener(t, m.mousewheel);
            World.add(engine.world, MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.15, render: { visible: false } } as Matter.IConstraintDefinition }));
        }
        World.add(engine.world, [floor, wallL, wallR, ...bodies.map((b) => b.body)]);

        // Reduced motion: let them settle out of sight, then show them where they came to rest.
        if (reduced) for (let i = 0; i < 600; i++) Engine.update(engine, 1000 / 60);

        const runner = Runner.create();
        Runner.run(runner, engine);
        let raf = 0;
        const sync = () => {
            for (const { el, body, w, h } of bodies) {
                const { x, y } = body.position;
                if (x < -w || x > width + w || y > height + 100 || y < -100 - h * 8) {
                    Body.setPosition(body, { x: w / 2 + 20 + Math.random() * Math.max(0, width - w - 40), y: h / 2 + 20 + Math.random() * Math.max(0, height - h - 40) });
                    Body.setVelocity(body, { x: 0, y: 0 });
                    Body.setAngularVelocity(body, 0);
                }
                el.style.transform = `translate(${body.position.x - w / 2}px, ${body.position.y - h / 2}px) rotate(${body.angle}rad)`;
            }
            raf = requestAnimationFrame(sync);
        };
        sync();
        area.dataset.dropped = '';

        // Nothing to compute while the box is off screen.
        const io = new IntersectionObserver(([e]) => {
            runner.enabled = !!e?.isIntersecting;
        });
        io.observe(area);
        return () => {
            io.disconnect();
            cancelAnimationFrame(raf);
            Runner.stop(runner);
            if (mouse) Mouse.clearSourceEvents(mouse);
            World.clear(engine.world, false);
            Engine.clear(engine);
        };
    }, [started]);

    const s = scale;
    return (
        <div className="lt-drop" ref={areaRef}>
            {PIECES.map((p, i) => (
                <div
                    key={i}
                    ref={(el) => {
                        els.current[i] = el;
                    }}
                    className="lt-drop-piece"
                    role="button"
                    tabIndex={0}
                    aria-label={p.label ? `${p.label[0]}: open the contact form` : p.alt ? `${p.alt}: open the contact form` : 'Open the contact form'}
                    onPointerDown={(e) => (down.current = { x: e.clientX, y: e.clientY })}
                    onClick={(e) => {
                        const d = down.current;
                        down.current = null;
                        // A click, not a drag (the original's 5 px rule); keyboard clicks have no press.
                        if (!d || (Math.abs(e.clientX - d.x) < 5 && Math.abs(e.clientY - d.y) < 5)) onContact();
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onContact();
                        }
                    }}
                    style={
                        {
                            width: p.w * s,
                            height: p.h * s,
                            background: p.bg,
                            borderRadius: p.label ? 100 : '100%',
                            boxShadow: p.shadow,
                        } as CSSProperties
                    }
                >
                    {p.img ? (
                        <img className="lt-drop-img" src={p.img} alt="" draggable={false} />
                    ) : p.label ? (
                        <span style={{ fontSize: p.label[1] * s, color: p.label[2] }}>{p.label[0]}</span>
                    ) : (
                        p.icon!(Math.round((p.iconSize ?? 55) * s))
                    )}
                </div>
            ))}
        </div>
    );
}
