import { dottedPath, makeLayer, type DotLayer, type DotSpec } from './dots';
import type { Seam, Stage, StageSpec } from './types';

/**
 * The continuous track: stages laid end to end, joined by seams. Like the
 * reference's single 18 000 u world, she never leaves the track — dark and light
 * worlds blend into each other across seams, and the drops / launches / falls
 * between them are scripted cinematics triggered just by walking into them.
 */

export type Track = {
    stages: Stage[];
    seams: Seam[];
    length: number;
    ground(x: number): number;
    /** Whether there is walkable ground at x (false over cinematic gaps). */
    solid(x: number): boolean;
    stageAt(x: number): Stage;
    /** Blended theme at x: colours as CSS strings plus 0..1 darkness. */
    themeAt(x: number): { paper: string; ink: string; accent: string; darkness: number; t: number; a: Stage; b: Stage };
    /** Ground on walkable slopes and the dotted walls at cliff edges (global coords). */
    seamLayers: { layer: DotLayer; seam: Seam }[];
};

type RGB = [number, number, number];
const hex = (h: string): RGB => {
    const v = h.replace('#', '');
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
};
const mix = (a: string, b: string, t: number) => {
    const A = hex(a);
    const B = hex(b);
    const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
    return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
};
const smooth = (t: number) => {
    const x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
};

/** How far either side of a plain walking seam the colours blend. */
const WALK_BLEND = 320;

export function buildTrack(specs: StageSpec[]): Track {
    const stages: Stage[] = [];
    let x = 0;
    specs.forEach((s, index) => {
        stages.push({ ...s, index, start: x, end: x + s.length });
        x += s.length + (s.seam?.gap ?? 0);
    });
    const localH = (st: Stage, gx: number) => st.elevation + st.ground(gx - st.start);

    const seams: Seam[] = [];
    for (let i = 0; i < stages.length - 1; i++) {
        const a = stages[i];
        const b = stages[i + 1];
        const kind = a.seam?.kind ?? 'walk';
        seams.push({ kind, from: a.end, to: b.start, fromH: localH(a, a.end), toH: localH(b, b.start), a: i, b: i + 1 });
    }
    const length = stages[stages.length - 1].end;

    function stageAt(gx: number): Stage {
        for (const st of stages) if (gx <= st.end) return st;
        return stages[stages.length - 1];
    }

    function seamAt(gx: number) {
        return seams.find((s) => gx > s.from && gx < s.to);
    }

    function ground(gx: number) {
        const sm = seamAt(gx);
        if (sm) {
            const t = (gx - sm.from) / (sm.to - sm.from);
            return sm.kind === 'slope' ? sm.fromH + (sm.toH - sm.fromH) * smooth(t) : sm.fromH + (sm.toH - sm.fromH) * t;
        }
        const st = stageAt(gx);
        return localH(st, Math.min(st.end, Math.max(st.start, gx)));
    }

    function solid(gx: number) {
        const sm = seamAt(gx);
        return !sm || sm.kind === 'slope' || sm.kind === 'walk';
    }

    function themeAt(gx: number) {
        let a = stageAt(gx);
        let b = a;
        let t = 0;
        for (const sm of seams) {
            const r0 = sm.kind === 'walk' ? sm.from - WALK_BLEND : sm.from;
            const r1 = sm.kind === 'walk' ? sm.to + WALK_BLEND : sm.to;
            if (gx > r0 && gx < r1) {
                a = stages[sm.a];
                b = stages[sm.b];
                t = smooth((gx - r0) / (r1 - r0));
                break;
            }
        }
        const A = a.theme;
        const B = b.theme;
        return {
            paper: mix(A.paper, B.paper, t),
            ink: mix(A.ink, B.ink, t),
            accent: mix(A.accent, B.accent, t),
            darkness: (A.dark ? 1 : 0) * (1 - t) + (B.dark ? 1 : 0) * t,
            t,
            a,
            b,
        };
    }

    // Seam geometry: slope ground, and dotted walls marking cliff edges.
    const seamLayers: { layer: DotLayer; seam: Seam }[] = [];
    seams.forEach((sm, k) => {
        const dots: DotSpec[] = [];
        if (sm.kind === 'slope') {
            const pts: [number, number][] = [];
            for (let gx = sm.from; gx <= sm.to; gx += 12) pts.push([gx, -ground(gx)]);
            dots.push(...dottedPath(pts, { spacing: 7.5, r: [1.1, 2.4], colors: [0, 2, 3], alpha: [0.45, 0.9], jitter: 2, seed: 900 + k }));
        } else if (sm.kind !== 'walk') {
            const wall = (gx: number, h: number, depth: number, seed: number) =>
                dottedPath(
                    [
                        [gx, -h],
                        [gx + 4, -h + depth],
                    ],
                    { spacing: 6, r: [0.8, 1.9], colors: [0, 2, 3], alpha: [0.3, 0.8], jitter: 5, seed },
                );
            dots.push(...wall(sm.from, sm.fromH, sm.kind === 'launch' ? 90 : 210, 950 + k));
            dots.push(...wall(sm.to, sm.toH, sm.kind === 'launch' ? 160 : 70, 970 + k));
        }
        if (dots.length) seamLayers.push({ layer: makeLayer(dots, { part: true }), seam: sm });
    });

    return { stages, seams, length, ground, solid, stageAt, themeAt, seamLayers };
}
