import { useEffect, useRef } from 'react';
import Girl from '../character/Girl';

const WALK = ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6'];
const DURATION = 4.4;

/** The atlas guide slot (fixed on the left of the page; matches .dv-guide). */
function guideSlot() {
    const w = 84;
    const h = 118;
    const left = Math.max(38, window.innerWidth / 2 - 548) + (184 - w) / 2;
    const top = window.innerHeight / 2 - 58 + (138 - h) / 2;
    return { left, top, w, h };
}

/**
 * The 4.4 s hand-off into the atlas (reference: memory flight). A paper veil
 * fades out over the page while she walks in place, braces, plunges off the
 * bottom, then drops back in from above into the guide slot and lands.
 * Esc, Tab or a resize finishes it at once.
 */
export default function HandOff({ from, onDone }: { from: DOMRect | null; onDone: () => void }) {
    const veilRef = useRef<HTMLDivElement>(null);
    const wrapRef = useRef<HTMLDivElement>(null);
    const girlRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
        const veil = veilRef.current!;
        const wrap = wrapRef.current!;
        const svg = girlRef.current!;
        const slot = guideSlot();
        const start = from ?? new DOMRect(window.innerWidth * 0.42 - 42, window.innerHeight * 0.79 - 110, 84, 118);
        const w0 = start.width;
        const h0 = start.height;
        let shown = 'sit';
        const show = (pose: string) => {
            if (pose === shown) return;
            svg.querySelector(`[data-pose="${shown}"]`)?.classList.remove('on');
            svg.querySelector(`[data-pose="${pose}"]`)?.classList.add('on');
            shown = pose;
        };
        let raf = 0;
        let finished = false;
        const t0 = performance.now();
        const finish = () => {
            if (finished) return;
            finished = true;
            cancelAnimationFrame(raf);
            onDone();
        };
        const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
        const tick = (now: number) => {
            const t = (now - t0) / 1000;
            veil.style.opacity = String(Math.max(0, 0.96 * (1 - t / 3.08)));
            let x = start.left;
            let y = start.top;
            let w = w0;
            let h = h0;
            if (t < 0.242) show(WALK[Math.floor(t / 0.112) % WALK.length]);
            else if (t < 0.66) show('brace');
            else if (t < 3.12) show('fall');
            else show('land');
            if (t > 0.528 && t < 2.244) {
                const p = ease((t - 0.528) / (2.024 - 0.528));
                x = start.left + (window.innerWidth / 2 - w0 / 2 - start.left) * p;
                y = start.top + (window.innerHeight + 220 - start.top) * p * p;
                w = w0 * (1 - 0.11 * p);
                h = h0 * (1 - 0.11 * p);
            } else if (t >= 2.244) {
                const p = ease((t - 2.244) / (3.652 - 2.244));
                x = slot.left;
                y = -220 + (slot.top + 220) * (1 - (1 - p) * (1 - p));
                w = slot.w;
                h = slot.h;
            }
            wrap.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
            svg.style.width = `${w.toFixed(1)}px`;
            svg.style.height = `${h.toFixed(1)}px`;
            if (t >= DURATION) finish();
            else raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        const onKey = (e: KeyboardEvent) => {
            if (e.code === 'Escape' || e.code === 'Tab') finish();
        };
        window.addEventListener('keydown', onKey);
        window.addEventListener('resize', finish);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', finish);
        };
    }, [from, onDone]);

    return (
        <div className="dv-handoff" aria-hidden="true">
            <div className="dv-handoff-veil" ref={veilRef} />
            <div className="dv-handoff-girl" ref={wrapRef}>
                <Girl ref={girlRef} />
            </div>
        </div>
    );
}
