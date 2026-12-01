import { useEffect, useRef } from 'react';
import type { Track } from '../world/track';
import type { CompanionKind } from '../world/types';
import { companionDots } from '../world/companions';

/** Map labels: the two long world names shortened so neighbours never run together. */
const shortName = (name: string) => name.toLowerCase().replace('discovery commerce', 'discovery').replace('vc department identity', 'vc identity');

/**
 * "Your walk": the route she walked, drawn as a dotted profile of the track —
 * each world in its own colour, the drop, rise, launch and fall between them —
 * with the keepsakes found along the way resting on their worlds.
 */
export default function MemoryMap({ track, keepsakes, visited }: { track: Track; keepsakes: CompanionKind[]; visited: number[] }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const c = ref.current;
        if (!c) return;
        const draw = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = c.clientWidth;
            const h = c.clientHeight;
            c.width = Math.round(w * dpr);
            c.height = Math.round(h * dpr);
            const g = c.getContext('2d')!;
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            g.clearRect(0, 0, w, h);
            const pad = 18;
            const minH = Math.min(...track.stages.map((s) => s.elevation)) - 60;
            const maxH = Math.max(...track.stages.map((s) => s.elevation)) + 60;
            const mx = (x: number) => pad + (x / track.length) * (w - pad * 2);
            const my = (hh: number) => h - pad - ((hh - minH) / (maxH - minH)) * (h - pad * 2 - 30);
            const css = getComputedStyle(c);
            const ink = css.getPropertyValue('--ink').trim() || '#171717';
            // Route: one dot every 7 px along the ground; walked worlds in their trail colour.
            for (let px = pad; px <= w - pad; px += 7) {
                const x = ((px - pad) / (w - pad * 2)) * track.length;
                if (!track.solid(x)) continue;
                const st = track.stageAt(x);
                const seen = visited.includes(st.index);
                g.globalAlpha = seen ? 0.85 : 0.22;
                g.fillStyle = seen ? st.theme.dots[st.trail[0]] ?? ink : ink;
                g.beginPath();
                g.arc(px, my(track.ground(x)), seen ? 1.8 : 1.2, 0, Math.PI * 2);
                g.fill();
            }
            // Seams as dotted arcs.
            for (const sm of track.seams) {
                if (sm.kind === 'walk' || sm.kind === 'slope') continue;
                const x0 = mx(sm.from);
                const x1 = mx(sm.to);
                const y0 = my(sm.fromH);
                const y1 = my(sm.toH);
                const top = Math.min(y0, y1) - (sm.kind === 'launch' ? 26 : 8);
                g.globalAlpha = 0.45;
                g.fillStyle = ink;
                for (let t = 0; t <= 1; t += 0.08) {
                    const x = x0 + (x1 - x0) * t;
                    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * top + t * t * y1;
                    g.beginPath();
                    g.arc(x, y, 1, 0, Math.PI * 2);
                    g.fill();
                }
            }
            // Keepsakes on their worlds, names below.
            g.font = '10px ui-monospace, "SF Mono", Menlo, monospace';
            g.textAlign = 'center';
            track.stages.forEach((st) => {
                if (!st.discoveries) return;
                const cx = mx((st.start + st.end) / 2);
                const cy = my(st.elevation) - 34;
                const found = st.companion && keepsakes.includes(st.companion);
                if (found && st.companion) {
                    for (const d of companionDots(st.companion)) {
                        g.globalAlpha = d.alpha;
                        g.fillStyle = st.theme.dark ? (st.theme.dots[d.color] === '#F4E4E2' ? ink : st.theme.dots[d.color]) : st.theme.dots[d.color] ?? ink;
                        g.beginPath();
                        g.arc(cx + d.x * 0.8, cy + d.y * 0.8, d.r * 0.9, 0, Math.PI * 2);
                        g.fill();
                    }
                }
                // Names only where there is room for them (they collide on phones).
                if (w >= 600) {
                    g.globalAlpha = visited.includes(st.index) ? 0.8 : 0.35;
                    g.fillStyle = ink;
                    g.fillText(shortName(st.name), cx, my(st.elevation) + 20);
                }
            });
            g.globalAlpha = 1;
        };
        draw();
        const ro = new ResizeObserver(draw);
        ro.observe(c);
        return () => ro.disconnect();
    }, [track, keepsakes, visited]);

    return <canvas ref={ref} className="dv-map" role="img" aria-label="Your walk through the six worlds, with the keepsakes you found" />;
}
