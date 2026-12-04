import { useEffect, useRef, type AnchorHTMLAttributes } from 'react';

/**
 * A footer link whose letters are beads on an elastic thread: grab any letter and pull it,
 * and its neighbours follow less the further away they are, tilting along the curve and
 * blushing pink with the stretch. Let go and they spring back with a wobble.
 * A plain click still opens the link; a pull doesn't. With reduced motion it's plain text.
 */

/** How far the pull reaches along the word (letters; a Gaussian falloff). */
const REACH = 2.6;
/** Spring towards the target, and how much velocity each frame keeps (lower = less wobble). */
const PULL = 0.2;
const KEEP = 0.78;
/** Past this many pixels, the press is a pull, not a click. */
const CLICK_SLOP = 4;
/** Full pink at this stretch (px). */
const FULL_TINT = 36;

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { children: string };

export default function StretchLink({ children, ...rest }: Props) {
    const ref = useRef<HTMLAnchorElement>(null);
    const chars = [...children];

    useEffect(() => {
        const a = ref.current;
        if (!a || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const spans = [...a.querySelectorAll<HTMLSpanElement>('.na-ch')];
        const n = spans.length;
        const x = new Float32Array(n);
        const y = new Float32Array(n);
        const vx = new Float32Array(n);
        const vy = new Float32Array(n);
        let centres: number[] = [];
        let grab = -1;
        let sx = 0;
        let sy = 0;
        let dx = 0;
        let dy = 0;
        let pulled = false;
        let raf = 0;

        const tick = () => {
            raf = 0;
            let moving = false;
            for (let i = 0; i < n; i++) {
                const f = grab < 0 ? 0 : Math.exp(-((i - grab) ** 2) / (2 * REACH * REACH));
                vx[i] = (vx[i] + (dx * f - x[i]) * PULL) * KEEP;
                vy[i] = (vy[i] + (dy * f - y[i]) * PULL) * KEEP;
                x[i] += vx[i];
                y[i] += vy[i];
                if (Math.abs(x[i]) + Math.abs(y[i]) + Math.abs(vx[i]) + Math.abs(vy[i]) > 0.05) moving = true;
            }
            for (let i = 0; i < n; i++) {
                // Tilt along the thread: the slope between this letter's neighbours.
                const l = Math.max(0, i - 1);
                const r = Math.min(n - 1, i + 1);
                const run = centres[r] - centres[l] + x[r] - x[l];
                const deg = r > l && run > 1 ? (Math.atan2(y[r] - y[l], run) * 180) / Math.PI : 0;
                const tint = Math.min(1, Math.hypot(x[i], y[i]) / FULL_TINT);
                const s = spans[i].style;
                if (moving || grab >= 0) {
                    s.transform = `translate(${x[i].toFixed(2)}px, ${y[i].toFixed(2)}px) rotate(${deg.toFixed(2)}deg)`;
                    s.color = tint > 0.01 ? `color-mix(in oklab, var(--jn-pink, #b83757) ${(tint * 100).toFixed(0)}%, currentColor)` : '';
                } else {
                    s.transform = '';
                    s.color = '';
                }
            }
            if (moving || grab >= 0) raf = requestAnimationFrame(tick);
        };
        const run = () => {
            if (!raf) raf = requestAnimationFrame(tick);
        };

        const onDown = (e: PointerEvent) => {
            if (e.button !== 0) return;
            const hit = (e.target as HTMLElement).closest<HTMLSpanElement>('.na-ch');
            if (!hit) return;
            // Letter centres at rest, for the tilt (the word's own layout, before any pull).
            centres = spans.map((sp) => sp.offsetLeft + sp.offsetWidth / 2);
            grab = spans.indexOf(hit);
            // Pull from where the letter is now (it may still be springing back).
            sx = e.clientX - x[grab];
            sy = e.clientY - y[grab];
            dx = x[grab];
            dy = y[grab];
            pulled = false;
            a.setPointerCapture(e.pointerId);
            a.classList.add('is-pulling');
            run();
        };
        const onMove = (e: PointerEvent) => {
            if (grab < 0) return;
            dx = e.clientX - sx;
            dy = e.clientY - sy;
            if (Math.hypot(dx, dy) > CLICK_SLOP) pulled = true;
        };
        const onUp = () => {
            if (grab < 0) return;
            grab = -1;
            dx = 0;
            dy = 0;
            a.classList.remove('is-pulling');
            run();
        };
        const onClick = (e: MouseEvent) => {
            if (pulled) {
                e.preventDefault();
                pulled = false;
            }
        };
        const noDrag = (e: DragEvent) => e.preventDefault();

        a.addEventListener('pointerdown', onDown);
        a.addEventListener('pointermove', onMove);
        a.addEventListener('pointerup', onUp);
        a.addEventListener('pointercancel', onUp);
        a.addEventListener('click', onClick);
        a.addEventListener('dragstart', noDrag);
        return () => {
            cancelAnimationFrame(raf);
            a.removeEventListener('pointerdown', onDown);
            a.removeEventListener('pointermove', onMove);
            a.removeEventListener('pointerup', onUp);
            a.removeEventListener('pointercancel', onUp);
            a.removeEventListener('click', onClick);
            a.removeEventListener('dragstart', noDrag);
        };
    }, [children]);

    return (
        <a ref={ref} aria-label={children} draggable={false} {...rest}>
            {chars.map((c, i) => (
                <span key={i} className="na-ch" aria-hidden="true">
                    {c === ' ' ? ' ' : c}
                </span>
            ))}
        </a>
    );
}
