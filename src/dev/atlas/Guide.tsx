import { useEffect, useRef } from 'react';
import Girl from '../character/Girl';

const WALK = ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6'];

/**
 * The atlas guide: she stays in a fixed slot on the left of the page and walks
 * while you scroll (92 ms frames, facing the scroll direction), sits after
 * 2.6 s of stillness and settles further after 9.2 s — like the reference's guide.
 */
export default function Guide({ hidden }: { hidden: boolean }) {
    const girlRef = useRef<SVGSVGElement>(null);
    const flipRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const svg = girlRef.current;
        const flip = flipRef.current;
        if (!svg || !flip) return;
        let shown = 'sit';
        const show = (pose: string) => {
            if (pose === shown) return;
            svg.querySelector(`[data-pose="${shown}"]`)?.classList.remove('on');
            svg.querySelector(`[data-pose="${pose}"]`)?.classList.add('on');
            shown = pose;
        };
        show('land');
        let lastY = window.scrollY;
        let lastMove = performance.now();
        let walkT = 0;
        let prev = performance.now();
        let raf = 0;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const tick = (now: number) => {
            const dt = (now - prev) / 1000;
            prev = now;
            const y = window.scrollY;
            const dy = y - lastY;
            lastY = y;
            if (Math.abs(dy) > 0.5) {
                if (now - lastMove > 160) walkT = 0;
                lastMove = now;
                walkT += dt;
                flip.style.transform = `scaleX(${dy > 0 ? 1 : -1})`;
                if (!reduce) show(WALK[Math.floor(walkT / 0.092) % WALK.length]);
            } else {
                const idle = (now - lastMove) / 1000;
                show(idle > 9.2 ? 'sitChill' : idle > 2.6 ? 'sit' : idle > 0.16 ? 'stand' : shown);
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, []);

    return (
        <div className="dv-guide" data-hidden={hidden ? 'true' : 'false'} aria-hidden="true">
            <div ref={flipRef} className="dv-guide-flip">
                <Girl ref={girlRef} />
            </div>
        </div>
    );
}
