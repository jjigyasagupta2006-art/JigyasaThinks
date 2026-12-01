/**
 * ContactSection — DOM elements fall with Matter.js physics once on first scroll.
 * Elements stay fallen forever (until page refresh).
 * Physics container is clipped — nothing falls out of view.
 * Final layout matches Figma SVG: pills + circles settle at the bottom.
 *
 * RESPONSIVE FIX: All sizes use fixed px values that work within the 1405px
 * zoom wrapper instead of vw units (which reference actual viewport and break
 * the uniform scaling system).
 */
import { useRef, useEffect, useState, useCallback } from 'react';
import Matter from 'matter-js';

// ── Icon SVGs from Figma ─────────────────────────────────────────────────────

const SnowflakeIcon = ({ size = 60 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 90 90" fill="none">
        <path
            d="M45 10 L45 80 M10 45 L80 45 M18 18 L72 72 M72 18 L18 72 M45 10 L38 22 M45 10 L52 22 M45 80 L38 68 M45 80 L52 68 M10 45 L22 38 M10 45 L22 52 M80 45 L68 38 M80 45 L68 52"
            stroke="#F6E26B" strokeWidth="5" strokeLinecap="round"
        />
    </svg>
);

const ChatIcon = ({ size = 50 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
            fillRule="evenodd" clipRule="evenodd"
            d="M12 21.5C17.247 21.5 21.5 17.247 21.5 12C21.5 6.753 17.247 2.5 12 2.5C6.753 2.5 2.5 6.753 2.5 12C2.5 14.338 3.355 16.474 4.776 18.107C4.437 19.458 3.79 20.956 2.78 22.5C4.93 22.042 7.07 20.998 8.958 19.581C9.937 19.856 10.953 20 12 20C12.35 20 12.698 19.984 13.04 19.953"
            stroke="white" strokeWidth="1.5" strokeLinecap="round"
        />
    </svg>
);

const EmailIcon = ({ size = 50 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
            fillRule="evenodd" clipRule="evenodd"
            d="M3 7C3 5.9 3.9 5 5 5H19C20.1 5 21 5.9 21 7V17C21 18.1 20.1 19 19 19H5C3.9 19 3 18.1 3 17V7ZM5 7L12 12L19 7M5 7V17H19V7L12 13L5 7Z"
            fill="white"
        />
    </svg>
);

const ArrowIcon = ({ size = 50 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 89 101" fill="none">
        <path
            d="M20 80 L68 20 M68 20 L68 70 M68 20 L20 20"
            stroke="#F4E4E2" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
        />
    </svg>
);

// ─────────────────────────────────────────────────────────────────────────────

export default function ContactSection({ onContactClick }: { onContactClick?: () => void }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLDivElement>(null);
    const elementsRef = useRef<HTMLElement[]>([]);
    const fallenRef = useRef(false);
    const pointerDownRef = useRef<{ x: number; y: number } | null>(null);

    const [physicsStarted, setPhysicsStarted] = useState(false);

    // Drag-vs-click detection: only fire click if pointer moved less than 5px
    const handlePointerDown = useCallback((e: React.PointerEvent) => {
        pointerDownRef.current = { x: e.clientX, y: e.clientY };
    }, []);

    const handleClick = useCallback((e: React.MouseEvent) => {
        const start = pointerDownRef.current;
        pointerDownRef.current = null;
        if (!start || !onContactClick) return;
        const dx = Math.abs(e.clientX - start.x);
        const dy = Math.abs(e.clientY - start.y);
        if (dx < 5 && dy < 5) {
            onContactClick();
        }
    }, [onContactClick]);

    // Trigger once on scroll into view
    useEffect(() => {
        if (fallenRef.current) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !fallenRef.current) {
                    setPhysicsStarted(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.3 }
        );
        if (containerRef.current) observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    const registerEl = useCallback((el: HTMLElement | null) => {
        if (el && !elementsRef.current.includes(el)) {
            elementsRef.current.push(el);
        }
    }, []);

    useEffect(() => {
        if (!physicsStarted || fallenRef.current) return;
        fallenRef.current = true;

        const { Engine, Render, World, Bodies, Runner, Mouse, MouseConstraint, Body } = Matter;

        const containerEl = containerRef.current!;
        // Use offsetWidth/offsetHeight (CSS pixels, unaffected by zoom)
        // instead of getBoundingClientRect (which returns zoomed/viewport pixels).
        // The physics world must match the CSS coordinate space because we
        // position elements via el.style.left/top (CSS pixels).
        const width = containerEl.offsetWidth;
        const height = containerEl.offsetHeight;

        // Compute zoom factor for mouse coordinate correction
        const containerRect = containerEl.getBoundingClientRect();
        const zoomFactor = containerRect.width / width;

        const engine = Engine.create();
        engine.world.gravity.y = 1.4;

        const render = Render.create({
            element: canvasRef.current!,
            engine,
            options: { width, height, background: 'transparent', wireframes: false },
        });

        const wallOpts = { isStatic: true, render: { fillStyle: 'transparent', strokeStyle: 'transparent', lineWidth: 0 } };
        // Inset boundaries so elements always stay fully visible (no overflow clipping)
        const FLOOR_INSET = 20; // keep elements just above the bottom edge
        const SIDE_INSET = 40;  // keep elements away from side edges
        const floor = Bodies.rectangle(width / 2, height - FLOOR_INSET + 25, width * 3, 50, wallOpts);
        // No ceiling — elements spawn above the container and must fall in freely
        const wallL = Bodies.rectangle(SIDE_INSET - 25, height / 2, 50, height * 3, wallOpts);
        const wallR = Bodies.rectangle(width - SIDE_INSET + 25, height / 2, 50, height * 3, wallOpts);

        const domBodies: { el: HTMLElement; body: Matter.Body }[] = [];

        elementsRef.current.forEach((el, i) => {
            // Use offsetWidth/offsetHeight for consistent CSS-pixel dimensions
            const elW = el.offsetWidth || 200;
            const elH = el.offsetHeight || 90;

            // Spawn in the middle 60% of the container width
            const middle60Start = width * 0.2;
            const middle60End = width * 0.8;
            const halfW = elW / 2;
            const spawnX = Math.max(halfW, middle60Start + halfW + Math.random() * Math.max(0, (middle60End - middle60Start) - elW));
            const spawnY = -(elH / 2) - i * 20;

            const isCircle = Math.abs(elW - elH) < 12;
            const body = isCircle
                ? Bodies.circle(spawnX, spawnY, elW / 2, {
                    restitution: 0.5, frictionAir: 0.018, friction: 0.4,
                    render: { fillStyle: 'transparent' },
                })
                : Bodies.rectangle(spawnX, spawnY, elW, elH, {
                    restitution: 0.4, frictionAir: 0.02, friction: 0.45,
                    render: { fillStyle: 'transparent' },
                    chamfer: { radius: Math.min(elH / 2, 70) },
                });

            if (!isCircle) {
                Matter.Body.setAngle(body, 0);
            }
            Body.setVelocity(body, { x: (Math.random() - 0.5) * 12, y: 0 });
            Body.setAngularVelocity(body,
                isCircle ? (Math.random() - 0.5) * 0.25 : (Math.random() - 0.5) * 0.04
            );

            el.style.position = 'absolute';
            el.style.margin = '0';
            el.style.left = `${spawnX - elW / 2}px`;
            el.style.top = `${spawnY - elH / 2}px`;
            el.style.zIndex = '5';

            domBodies.push({ el, body });
        });

        const mouse = Mouse.create(containerEl);
        (mouse as any).element.removeEventListener('mousewheel', (mouse as any).mousewheel);
        (mouse as any).element.removeEventListener('DOMMouseScroll', (mouse as any).mousewheel);
        (mouse as any).element.removeEventListener('wheel', (mouse as any).mousewheel);
        // Correct mouse coordinates: mouse events are in viewport pixels but
        // physics world is in CSS pixels. Divide by zoom to convert.
        Mouse.setScale(mouse, { x: 1 / zoomFactor, y: 1 / zoomFactor });
        const mouseConstraint = MouseConstraint.create(engine, {
            mouse,
            constraint: { stiffness: 0.15, render: { visible: false } },
        });

        World.add(engine.world, [floor, wallL, wallR, mouseConstraint, ...domBodies.map(d => d.body)]);

        const runner = Runner.create();
        Runner.run(runner, engine);
        Render.run(render);

        const syncLoop = () => {
            domBodies.forEach(({ el, body }) => {
                const { x, y } = body.position;
                const w = el.offsetWidth || 200;
                const h = el.offsetHeight || 90;

                const escaped =
                    x < -w || x > width + w || y > height + 100 || y < -100;

                if (escaped) {
                    const safeX = w / 2 + 20 + Math.random() * Math.max(0, width - w - 40);
                    const safeY = h / 2 + 20 + Math.random() * Math.max(0, height - h - 40);
                    Matter.Body.setPosition(body, { x: safeX, y: safeY });
                    Matter.Body.setVelocity(body, { x: 0, y: 0 });
                    Matter.Body.setAngularVelocity(body, 0);
                }

                el.style.left = `${body.position.x - w / 2}px`;
                el.style.top = `${body.position.y - h / 2}px`;
                el.style.transform = `rotate(${body.angle}rad)`;
                el.style.transformOrigin = 'center center';
            });
            requestAnimationFrame(syncLoop);
        };
        syncLoop();

        return () => {
            Render.stop(render);
            Runner.stop(runner);
        };
    }, [physicsStarted]);

    // ── Shared style getters ────────────────────────────────────────────────────

    const prePos = (style: React.CSSProperties): React.CSSProperties =>
        physicsStarted ? {} : style;

    const pillStyle = (bg: string, extra: React.CSSProperties = {}): React.CSSProperties => ({
        borderRadius: '100px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        userSelect: 'none',
        background: bg,
        ...extra,
    });

    const circleStyle = (bg: string, extra: React.CSSProperties = {}): React.CSSProperties => ({
        borderRadius: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        userSelect: 'none',
        background: bg,
        ...extra,
    });

    // Fixed px sizes that scale uniformly with the 1405px zoom wrapper (scaled up 25%)
    const PILL_H = '112px';
    const CIRCLE_SIZE = '125px';

    return (
        <section
            style={{
                width: '100%',
                position: 'relative',
                padding: '75px 0 0 0',
            }}
        >
            {/* Physics container — full width, heading inside at top */}
            <div
                ref={containerRef}
                style={{
                    position: 'relative',
                    width: '100%',
                    height: '620px',
                    overflow: 'hidden',
                    borderRadius: '24px',
                }}
            >
                {/* Heading — fixed at top of container, above falling elements */}
                <h2
                    style={{
                        position: 'relative',
                        zIndex: 10,
                        fontFamily: '"SF Pro", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
                        fontWeight: 590,
                        fontSize: '36px',
                        lineHeight: 1.2,
                        textAlign: 'center',
                        textTransform: 'capitalize',
                        color: '#99005C',
                        margin: 0,
                        padding: '30px 24px 0 24px',
                        pointerEvents: 'none',
                    }}
                >
                    <span style={{ color: '#99005C' }}>Let's Work </span>
                    <span style={{ color: '#000000' }}>together !</span>
                </h2>
                    {/* Canvas layer (invisible wireframe, behind) */}
                    <div
                        ref={canvasRef}
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            zIndex: 0,
                            pointerEvents: 'none',
                            opacity: 0,
                        }}
                    />

                    {/* ── Say hiie — top-left, rotated ── */}
                    <div
                        ref={registerEl}
                        onPointerDown={handlePointerDown}
                        onClick={handleClick}
                        style={{
                            ...pillStyle('#F6E26B'),
                            ...prePos({
                                position: 'absolute',
                                left: '4%',
                                top: '8%',
                                transform: 'rotate(-29.41deg)',
                            }),
                            width: '400px',
                            height: PILL_H,
                            boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                            zIndex: 2,
                        }}
                    >
                        <span style={{
                            fontFamily: '"SF Pro", -apple-system, sans-serif',
                            fontWeight: 510,
                            fontSize: '50px',
                            color: '#303030',
                        }}>Say hiie</span>
                    </div>

                    {/* ── Dark-red circle with arrow — left-center ── */}
                    <div
                        ref={registerEl}
                        onPointerDown={handlePointerDown}
                        onClick={handleClick}
                        style={{
                            ...circleStyle('#7A0014'),
                            ...prePos({
                                position: 'absolute',
                                left: '28%',
                                top: '28%',
                            }),
                            width: CIRCLE_SIZE,
                            height: CIRCLE_SIZE,
                            zIndex: 2,
                        }}
                    >
                        <ArrowIcon size={55} />
                    </div>

                    {/* ── Let's chat — top-right, rotated ── */}
                    <div
                        ref={registerEl}
                        onPointerDown={handlePointerDown}
                        onClick={handleClick}
                        style={{
                            ...pillStyle('#7A0014'),
                            ...prePos({
                                position: 'absolute',
                                right: '3%',
                                top: '5%',
                                transform: 'rotate(30.67deg)',
                            }),
                            width: '375px',
                            height: PILL_H,
                            boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                            zIndex: 2,
                        }}
                    >
                        <span style={{
                            fontFamily: '"SF Pro", -apple-system, sans-serif',
                            fontWeight: 510,
                            fontSize: '50px',
                            color: '#F4E4E2',
                        }}>Let's chat</span>
                    </div>

                    {/* ── Send a message — bottom-center ── */}
                    <div
                        ref={registerEl}
                        onPointerDown={handlePointerDown}
                        onClick={handleClick}
                        style={{
                            ...pillStyle('#B83757'),
                            ...prePos({
                                position: 'absolute',
                                left: '50%',
                                bottom: '10%',
                                transform: 'translateX(-50%)',
                            }),
                            width: '600px',
                            height: PILL_H,
                            boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                            zIndex: 2,
                        }}
                    >
                        <span style={{
                            fontFamily: '"SF Pro", -apple-system, sans-serif',
                            fontWeight: 510,
                            fontSize: '48px',
                            color: '#FFFFFF',
                        }}>Send a message</span>
                    </div>

                    {/* ── Dark circle (#303030) — snowflake, right ── */}
                    <div
                        ref={registerEl}
                        onPointerDown={handlePointerDown}
                        onClick={handleClick}
                        style={{
                            ...circleStyle('#303030'),
                            ...prePos({
                                position: 'absolute',
                                right: '2%',
                                bottom: '8%',
                            }),
                            width: CIRCLE_SIZE,
                            height: CIRCLE_SIZE,
                            zIndex: 2,
                        }}
                    >
                        <SnowflakeIcon size={55} />
                    </div>

                    {/* ── Blue circle (#9BC8EB) — chat bubble ── */}
                    <div
                        ref={registerEl}
                        onPointerDown={handlePointerDown}
                        onClick={handleClick}
                        style={{
                            ...circleStyle('#9BC8EB'),
                            ...prePos({
                                position: 'absolute',
                                right: '14%',
                                bottom: '8%',
                            }),
                            width: CIRCLE_SIZE,
                            height: CIRCLE_SIZE,
                            zIndex: 2,
                        }}
                    >
                        <ChatIcon size={55} />
                    </div>

                    {/* ── Pink circle (#B83757) — email ── */}
                    <div
                        ref={registerEl}
                        onPointerDown={handlePointerDown}
                        onClick={handleClick}
                        style={{
                            ...circleStyle('#B83757'),
                            ...prePos({
                                position: 'absolute',
                                right: '26%',
                                bottom: '22%',
                            }),
                            width: CIRCLE_SIZE,
                            height: CIRCLE_SIZE,
                            zIndex: 2,
                        }}
                    >
                        <EmailIcon size={50} />
                    </div>
            </div>
        </section>
    );
}
