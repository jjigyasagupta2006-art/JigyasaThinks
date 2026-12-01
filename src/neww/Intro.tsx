import { useEffect, useRef, useState } from 'react';
import { introSound, type IntroSoundName } from './introSound';
import './intro.css';

/**
 * "Curiosity", the opening of /neww (her storyboard, Curiosity_Circle_Character_Storyboard.pdf),
 * in her portfolio's colours: a round pink character on her maroon wakes up, looks
 * around, notices the viewer, spots something, and a "Come on in" badge appears; then
 * the maroon panel slides away to the left, character and badge with it, showing the
 * portfolio, which is already loaded underneath. About 5.5 s, in six frames:
 *   1 enters (0–0.8 s)       rises gently from the bottom; the eyes pop open a moment later;
 *   2 wake-up (0.8–1.6)      a blink; pupils glance left, pause, glance right; a soft bob;
 *   3 notices you (1.6–2.4)  pupils follow the cursor with a little lag (straight ahead if
 *                            it hasn't moved), and hold eye contact;
 *   4 spots something (2.4–3.2)  a small spark on the right; pupils shift to it, the
 *                            eyes widen a little, a tiny lean towards it; a pause;
 *   5 the invitation (3.2–4.2)   the spark becomes the words "Come on in"; a glance
 *                            at the viewer and back to it, as if to say "follow me";
 *   6 the slide (4.2–5.3)    the panel slides away and the portfolio is there;
 *   7 goodbye (5.3–7)        it peeks back in from the left edge, looks, blinks, and is gone.
 * One sound only: a soft whoosh as the panel slides away (introSound.ts).
 * It plays on every load of the page (introGate.ts). Skip with the button or Esc; the
 * badge itself also leads in. Reduced motion: the character, still, then a fade.
 */

/** Her portfolio's colours: maroon (#901C39) from her site, her pink (#EBB5CB) and a paler pink for the highlight, ink #171717. */
const C = {
    bg: '#901c39',
    body: '#ebb5cb',
    shade: '#d897ab',
    shine: '#f4d3dc',
    ink: '#171717',
};
/** How far a pupil may travel from its eye's centre (viewBox units; the eye's radius is 20). */
const REACH = 8;
const EYES = [114, 156];

type Props = {
    /** The panel starts to move: the page underneath may come in. */
    onReveal(): void;
    /** Gone: unmount. */
    onDone(): void;
};

const wait = (ms: number, signal: AbortSignal) =>
    new Promise<void>((res, rej) => {
        if (signal.aborted) return rej(new DOMException('skip', 'AbortError'));
        const t = window.setTimeout(res, ms);
        signal.addEventListener('abort', () => {
            window.clearTimeout(t);
            rej(new DOMException('skip', 'AbortError'));
        });
    });

export default function Intro({ onReveal, onDone }: Props) {
    const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const rootRef = useRef<HTMLDivElement>(null);
    const posRef = useRef<HTMLDivElement>(null);
    const bodyRef = useRef<HTMLDivElement>(null);
    const floatRef = useRef<HTMLDivElement>(null);
    const shadowRef = useRef<HTMLDivElement>(null);
    const eyesRef = useRef<SVGGElement>(null);
    const lidRefs = useRef<(SVGGElement | null)[]>([]);
    const pupilRefs = useRef<(SVGCircleElement | null)[]>([]);
    const cueRef = useRef<HTMLDivElement>(null);
    const badgeRef = useRef<HTMLButtonElement>(null);
    const skipRef = useRef<HTMLButtonElement>(null);
    const skipFn = useRef<() => void>(() => {});
    const cbs = useRef({ onReveal, onDone });
    useEffect(() => {
        cbs.current = { onReveal, onDone };
    });

    useEffect(() => {
        const abort = new AbortController();
        const signal = abort.signal;
        const root = rootRef.current!;
        const pos = posRef.current!;
        const body = bodyRef.current!;
        const float = floatRef.current!;
        const shadow = shadowRef.current!;
        const eyes = eyesRef.current!;
        const cue = cueRef.current!;
        const badge = badgeRef.current!;
        const sfx = (n: IntroSoundName) => introSound.play(n);
        introSound.prepare();

        let revealed = false;
        const reveal = () => {
            if (revealed) return;
            revealed = true;
            cbs.current.onReveal();
            // Nothing left to skip once the panel moves.
            const sk = skipRef.current;
            if (sk) {
                sk.tabIndex = -1;
                sk.style.pointerEvents = 'none';
                sk.animate([{ opacity: 1 }, { opacity: 0 }], {
                    duration: 200,
                    fill: 'forwards',
                });
            }
        };
        let finished = false;
        /** Unmounted (or React's development double-mount): nothing more may happen. */
        let disposed = false;
        const finish = () => {
            if (finished || disposed) return;
            finished = true;
            reveal();
            cbs.current.onDone();
        };

        // ── Pupils ease towards a target (set by the scene, or by the cursor) ──
        const look = {
            x: 0.25,
            y: -0.35,
            tx: 0.25,
            ty: -0.35,
            ease: 0.14,
            follow: false,
        };
        const pointer = { x: 0, y: 0, at: -Infinity };
        const onMove = (e: PointerEvent) => {
            pointer.x = e.clientX;
            pointer.y = e.clientY;
            pointer.at = performance.now();
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        const centre = (el: Element) => {
            const r = el.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        };
        // ── Floating: once awake it hovers, bobbing gently, and leans after its eyes ──
        let size = pos.offsetWidth;
        const onResize = () => (size = pos.offsetWidth);
        window.addEventListener('resize', onResize);
        let floatFrom = Infinity;
        let raf = 0;
        const frame = () => {
            if (look.follow) {
                // Towards the cursor, restrained; straight at the viewer if it hasn't moved lately.
                const e = centre(eyes);
                const dx = pointer.x - e.x;
                const dy = pointer.y - e.y;
                const d = Math.hypot(dx, dy) || 1;
                const fresh = performance.now() - pointer.at < 1200;
                const pull = d < 24 ? 0 : Math.min(1, d / 280);
                look.tx = fresh ? (dx / d) * pull : 0;
                look.ty = fresh ? (dy / d) * pull : 0;
            }
            look.x += (look.tx - look.x) * look.ease;
            look.y += (look.ty - look.y) * look.ease;
            const tr = `translate(${(look.x * REACH).toFixed(2)} ${(look.y * REACH).toFixed(2)})`;
            for (const p of pupilRefs.current) p?.setAttribute('transform', tr);
            const now = performance.now();
            if (now > floatFrom) {
                const k = Math.min(1, (now - floatFrom) / 600); // eases in
                const ramp = k * k * (3 - 2 * k);
                const lift = (0.5 - 0.5 * Math.cos(((now - floatFrom) / 2600) * Math.PI * 2)) * size * 0.035 * ramp; // 0 → up
                const x = look.x * size * 0.03 * ramp;
                const y = -lift + look.y * size * 0.015 * ramp;
                float.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${(look.x * 4 * ramp).toFixed(2)}deg)`;
                // The shadow stays on the ground: smaller and fainter as it rises, sliding a little with it.
                const h = lift / (size * 0.035 || 1);
                shadow.style.transform = `translateX(${(x * 0.6).toFixed(2)}px) scale(${(1 - 0.16 * h).toFixed(3)})`;
                shadow.style.opacity = (ramp * (1 - 0.3 * h)).toFixed(3);
            }
            raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        const gaze = (x: number, y: number, ease = 0.14) => {
            look.follow = false;
            look.tx = x;
            look.ty = y;
            look.ease = ease;
        };
        const gazeAt = (el: Element, ease: number) => {
            const a = centre(eyes);
            const b = centre(el);
            const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            gaze((b.x - a.x) / d, (b.y - a.y) / d, ease);
        };

        const play = (el: Element, k: Keyframe[], o: KeyframeAnimationOptions) => el.animate(k, { fill: 'forwards', ...o });
        const blink = () => {
            for (const lid of lidRefs.current) {
                if (lid) lid.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.1)', offset: 0.45 }, { transform: 'scaleY(1)' }], { duration: 160, easing: 'ease-in-out' });
            }
        };
        const slideOff = (duration: number) =>
            play(
                root,
                [
                    {
                        transform: getComputedStyle(root).transform.replace('none', 'translateX(0)'),
                    },
                    { transform: 'translateX(-100%)' },
                ],
                { duration, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' },
            ).finished;

        const run = async () => {
            if (reduced) {
                // A moment with the character and the invitation, still; then the page.
                root.dataset.still = '';
                await wait(1100, signal);
                reveal();
                await play(root, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }).finished;
                return;
            }

            // ── 1. Enters (0–0.8 s) ────────────────────────────────────────────
            play(pos, [{ transform: 'translateY(75vh)' }, { transform: 'translateY(-1.5%)', offset: 0.82 }, { transform: 'translateY(0)' }], {
                duration: 640,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            });
            play(body, [{ transform: 'scale(1, 1)' }, { transform: 'scale(0.98, 1.02)', offset: 0.6 }, { transform: 'scale(1.025, 0.975)', offset: 0.85 }, { transform: 'scale(1, 1)' }], {
                duration: 700,
                easing: 'ease-out',
            });
            await wait(520, signal);
            play(eyes, [{ transform: 'scale(0)' }, { transform: 'scale(1.12)', offset: 0.65 }, { transform: 'scale(1)' }], { duration: 230, easing: 'ease-out' });
            floatFrom = performance.now(); // awake: it starts to float
            await wait(280, signal);

            // ── 2. A quick wake-up (0.8–1.6 s) ─────────────────────────────────
            blink();
            play(body, [{ transform: 'translateY(0)' }, { transform: 'translateY(-1.6%)', offset: 0.45 }, { transform: 'translateY(0)' }], { duration: 760, easing: 'ease-in-out' });
            await wait(190, signal);
            gaze(-1, 0.05, 0.12); // left…
            await wait(320, signal); // …a pause…
            gaze(1, 0, 0.16); // …right
            await wait(290, signal);

            // ── 3. It notices you (1.6–2.4 s) ──────────────────────────────────
            look.ease = 0.08; // a little behind the cursor, never jittery
            look.follow = true;
            await wait(170, signal);
            await wait(630, signal); // eye contact

            // ── 4. It spots something (2.4–3.2 s) ──────────────────────────────
            play(
                cue,
                [
                    { opacity: 0, transform: 'translateY(-56px)' },
                    { opacity: 1, transform: 'translateY(5px)', offset: 0.7 },
                    { opacity: 1, transform: 'translateY(0)' },
                ],
                { duration: 320, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)' },
            );
            await wait(140, signal);
            gazeAt(cue.firstElementChild!, 0.4);
            play(eyes, [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }], {
                duration: 200,
                easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)',
            });
            play(body, [{ transform: 'translateX(0) rotate(0deg)' }, { transform: 'translateX(1.5%) rotate(3deg)' }], { duration: 320, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)' });
            await wait(660, signal); // a pause

            // ── 5. The invitation (3.2–4.2 s) ──────────────────────────────────
            play(cue, [{ opacity: 1 }, { opacity: 0 }], { duration: 160 });
            badge.style.visibility = 'visible';
            play(badge, [{ transform: 'scale(0.15)' }, { transform: 'scale(1.07)', offset: 0.65 }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' });
            play(badge.firstElementChild!, [{ opacity: 0 }, { opacity: 1 }], {
                duration: 220,
                delay: 160,
            });
            gazeAt(badge, 0.25);
            play(eyes, [{ transform: 'scale(1.1)' }, { transform: 'scale(1)' }], {
                duration: 300,
                easing: 'ease-out',
            });
            play(body, [{ transform: 'translateX(1.5%) rotate(3deg)' }, { transform: 'translateX(0.5%) rotate(1deg)' }], { duration: 400, easing: 'ease-in-out' });
            await wait(420, signal);
            gaze(0, 0.05, 0.2); // a look at the viewer…
            await wait(260, signal);
            gazeAt(badge, 0.2); // …and back: "come on"
            blink();
            await wait(320, signal);

            // ── 6. The panel slides away (4.2–5.5 s) ───────────────────────────
            reveal();
            sfx('slide');
            await slideOff(1050);

            // ── 7. Goodbye (5.3–7 s): a peek back in from the left edge, over the portfolio ──
            // The panel is gone; only the character is left, and the page underneath works.
            root.style.background = 'transparent';
            root.style.pointerEvents = 'none';
            root.setAttribute('aria-hidden', 'true');
            badge.style.visibility = 'hidden';
            shadow.style.visibility = 'hidden';
            const layoutX = pos.offsetLeft + size / 2;
            const out = `translate(${(-layoutX - size * 0.65).toFixed(0)}px, 0) rotate(0deg)`;
            const peek = `translate(${(-layoutX - size * 0.14).toFixed(0)}px, 0) rotate(14deg)`;
            for (const a of root.getAnimations()) a.cancel();
            pos.getAnimations().forEach((a) => a.cancel());
            pos.style.transform = out;
            gaze(1, 0.15, 0.2); // peering in at the work
            await play(pos, [{ transform: out }, { transform: peek }], { duration: 480, easing: 'cubic-bezier(0.3, 1.35, 0.5, 1)' }).finished;
            await wait(380, signal);
            gaze(0.2, 0, 0.18); // a look at you…
            await wait(260, signal);
            blink(); // …a blink…
            await wait(300, signal);
            gaze(1, 0.1, 0.2); // …one more look at the work…
            await wait(260, signal);
            await play(pos, [{ transform: peek }, { transform: out }], { duration: 380, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' }).finished; // …and away
        };

        // Skip (button or Esc), or the badge: the panel slides straight off.
        const skip = () => {
            if (!finished) abort.abort();
        };
        skipFn.current = skip;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') skip();
        };
        window.addEventListener('keydown', onKey);

        // Never block the site: whatever happens, it ends.
        const failsafe = window.setTimeout(finish, 10000);
        run()
            .catch(async (err) => {
                if ((err as DOMException)?.name !== 'AbortError' || disposed) return;
                reveal();
                if (!reduced) {
                    sfx('slide');
                    await slideOff(420).catch(() => {});
                }
            })
            .finally(finish);

        return () => {
            disposed = true;
            abort.abort();
            window.clearTimeout(failsafe);
            cancelAnimationFrame(raf);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('resize', onResize);
            window.removeEventListener('keydown', onKey);
        };
        // Once.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="ci" ref={rootRef} role="dialog" aria-label="Intro" aria-modal="true" style={{ background: C.bg }}>
            <div className="ci-pos" ref={posRef}>
                <div className="ci-shadow" ref={shadowRef} aria-hidden="true" />
                <div className="ci-float" ref={floatRef}>
                    <div className="ci-body" ref={bodyRef}>
                        <svg className="ci-char" viewBox="0 0 200 200" role="img" aria-label="A small round character with big curious eyes">
                            {/* A soft shaded rim, lower right, so it reads round rather than flat. */}
                            <clipPath id="ci-round">
                                <circle cx="100" cy="100" r="100" />
                            </clipPath>
                            <circle cx="100" cy="100" r="100" fill={C.shade} />
                            <circle cx="91" cy="89" r="100" fill={C.body} clipPath="url(#ci-round)" />
                            {/* The soft highlight on its left side. */}
                            <path d="M62 54L45 105L65 152Q106 103 62 54Z" fill={C.shine} stroke={C.shine} strokeWidth="8" strokeLinejoin="round" />
                            <defs>
                                {EYES.map((cx, i) => (
                                    <clipPath key={cx} id={`ci-eye-${i}`}>
                                        <circle cx={cx} cy="58" r="20" />
                                    </clipPath>
                                ))}
                            </defs>
                            <g className="ci-eyes" ref={eyesRef}>
                                {EYES.map((cx, i) => (
                                    <g
                                        key={cx}
                                        className="ci-lid"
                                        ref={(el) => {
                                            lidRefs.current[i] = el;
                                        }}
                                    >
                                        <circle cx={cx} cy="58" r="20" fill="#fff" />
                                        <g clipPath={`url(#ci-eye-${i})`}>
                                            <circle
                                                cx={cx}
                                                cy="58"
                                                r="11"
                                                fill={C.ink}
                                                ref={(el) => {
                                                    pupilRefs.current[i] = el;
                                                }}
                                            />
                                        </g>
                                    </g>
                                ))}
                            </g>
                        </svg>
                    </div>
                </div>
            </div>
            <div className="ci-cue" ref={cueRef} aria-hidden="true">
                <span className="ci-cue-mark" />
            </div>
            <button type="button" className="ci-badge" ref={badgeRef} onClick={() => skipFn.current()}>
                <span>Come on in</span>
            </button>
            <button type="button" className="ci-skip" ref={skipRef} onClick={() => skipFn.current()}>
                Skip intro
            </button>
        </div>
    );
}
