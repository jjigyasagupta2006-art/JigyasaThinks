import { dottedPath, dottedRect, rng, type DotSpec } from './dots';
import { lilyBloom, rosette, type Ground } from './build';
import type { Morph } from './types';

/**
 * Environmental moments: dots that rearrange as she arrives. Each one reflects
 * something real about the work it sits beside — browsing tiles settling into a
 * curated grid (Discovery Commerce), a brandbook's chapters rising (Klque.ai), a
 * tangle straightening behind her (her "messy in, clear out" process).
 */

type Pt = [number, number];

function morph(from: Pt[], to: DotSpec[], x0: number, x1: number, mode: Morph['mode'], extra: Partial<Morph> = {}): Morph {
    return {
        from,
        to: to.map((d) => [d.x, d.y] as Pt),
        r: to.map((d) => d.r),
        color: to.map((d) => d.color),
        alpha: to.map((d) => d.alpha),
        x0,
        x1,
        mode,
        ...extra,
    };
}

/** A lily that opens from a closed bud as she approaches, and stays open. */
export function bloom(x: number, g: Ground, height: number, seed: number, colors: { stem: number[]; bloom: number[] }, lean = 0): Morph {
    const open = lilyBloom(x, g, height, seed, colors, lean);
    const top: Pt = [x + lean * height * 0.25, -g(x) - height];
    const R = rng(seed + 9);
    const from = open.map((): Pt => [top[0] + (R() - 0.5) * 6, top[1] + 3 + (R() - 0.3) * 8]);
    return morph(from, open, x - 300, x - 120, 'latch');
}

/**
 * Loose browsing tiles drifting in the air that settle into an ordered, curated
 * grid when she reaches `trigger`, each tile with a small stagger.
 */
export function tilesSettle(
    scatter: { x0: number; x1: number; top: number; bottom: number },
    grid: { x: number; cols: number; rows: number; size: number; gap: number; lift?: number },
    g: Ground,
    colors: number[],
    seed: number,
    trigger: number,
    caption?: Morph['caption'],
): Morph {
    const R = rng(seed);
    const { x, cols, rows, size, gap } = grid;
    const base = -g(x + (cols * (size + gap)) / 2) - (grid.lift ?? 0);
    const from: Pt[] = [];
    const to: DotSpec[] = [];
    const delay: number[] = [];
    const n = cols * rows;
    for (let i = 0; i < n; i++) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const gx = x + c * (size + gap);
        const gy = base - (r + 1) * (size + gap);
        const outline = dottedRect(0, 0, size, size, { spacing: 4.4, r: [0.6, 1.3], colors, alpha: [0.4, 0.85], seed: seed + i * 7, jitter: 0.2 });
        const sx = scatter.x0 + R() * (scatter.x1 - scatter.x0);
        const sy = scatter.top + R() * (scatter.bottom - scatter.top);
        const a = (R() - 0.5) * 1.4;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const d = R();
        for (const o of outline) {
            const ox = o.x - size / 2;
            const oy = o.y - size / 2;
            from.push([sx + ox * ca - oy * sa, sy + ox * sa + oy * ca]);
            to.push({ ...o, x: gx + o.x, y: gy + o.y });
            delay.push(d * 0.6);
        }
    }
    // The shelf lines under each row appear as the tiles land.
    for (let r = 0; r < rows; r++) {
        const y = base - r * (size + gap) - gap * 0.5;
        for (const d of dottedPath([[x - 6, y], [x + cols * (size + gap), y]], { spacing: 5, r: [0.6, 1.1], colors, alpha: [0.3, 0.6], seed: seed + 900 + r, jitter: 0.4 })) {
            from.push([d.x, y + 60]);
            to.push(d);
            delay.push(0.7);
        }
    }
    return morph(from, to, trigger, trigger + 1, 'latch', { delay, caption });
}

/** A kaleidoscope rosette that gathers from scattered sparks and keeps slowly turning. */
export function kaleidoscope(cx: number, cy: number, r: number, folds: number, colors: number[], seed: number, trigger: number): Morph {
    const dots = rosette(cx, cy, r, folds, colors, seed);
    const R = rng(seed + 3);
    const from = dots.map((): Pt => {
        const a = R() * Math.PI * 2;
        const d = r * (0.6 + R() * 1.4);
        return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
    });
    return morph(from, dots, trigger, trigger + 1, 'latch', { spin: { cx, cy, speed: 0.12 + (seed % 5) * 0.02 } });
}

/** A brandbook chapter flag whose pennant rises up its pole as she passes. */
export function chapterFlag(x: number, g: Ground, h: number, colors: number[], seed: number, label: string): Morph {
    const base = -g(x);
    const pennant = (top: number) => dottedPath([[x, top], [x + 30, top + 9], [x, top + 18]], { spacing: 3.6, r: [0.7, 1.4], colors, alpha: [0.45, 0.9], seed, jitter: 0.3 });
    const up = pennant(base - h);
    const down = pennant(base - 20);
    return morph(
        down.map((d): Pt => [d.x, d.y]),
        up,
        x - 230,
        x - 80,
        'latch',
        { caption: { x: x + 4, y: h + 22, text: label, tone: 'muted', font: 'mono', size: 10 } },
    );
}

/**
 * A scribbled knot that straightens into a calm line behind her as she walks
 * through it (mode 'wake': each dot settles once she has passed it).
 */
export function untangle(x0: number, x1: number, g: Ground, height: number, colors: number[], seed: number, caption?: Morph['caption']): Morph {
    const R = rng(seed);
    const pts: Pt[] = [];
    const n = 260;
    let ang = 0;
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = x0 + (x1 - x0) * t;
        ang += (R() - 0.5) * 2.4;
        const loop = 30 + 14 * Math.sin(t * 9);
        pts.push([x + Math.cos(ang + t * 40) * loop, -g(x) - height + Math.sin(ang * 1.3 + t * 33) * loop]);
    }
    // Walk the scribble and drop a dot every ~3.4 u, remembering how far along it is.
    const from: Pt[] = [];
    const to: DotSpec[] = [];
    const step = 3.4;
    let acc = 0;
    let next = 0;
    for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[i + 1];
        const len = Math.hypot(bx - ax, by - ay) || 1e-6;
        while (next <= acc + len) {
            const u = (next - acc) / len;
            const t = (i + u) / (pts.length - 1);
            const lx = x0 + (x1 - x0) * t;
            from.push([ax + (bx - ax) * u, ay + (by - ay) * u]);
            to.push({ x: lx, y: -g(lx) - 24, r: 0.7 + R() * 0.7, color: colors[Math.floor(R() * colors.length)], alpha: 0.45 + R() * 0.45 });
            next += step;
        }
        acc += len;
    }
    return morph(from, to, x0, x1, 'wake', { caption });
}

/** Words that write themselves into the world as she walks past (text only). */
export function words(x: number, y: number, text: string, opts: { tone?: 'muted' | 'accent'; font?: 'mono' | 'serif' | 'hand'; size?: number } = {}): Morph {
    return { from: [], to: [], r: [], color: [], alpha: [], x0: x - 320, x1: x - 120, mode: 'latch', caption: { x, y, text, ...opts } };
}
