/**
 * Dot field primitives for the stippled world.
 *
 * Everything textured — ground lines, stippled props, dotted frames — is a list of
 * dots generated once from a seeded RNG, then bucketed by colour + alpha so each
 * frame draws only what the camera can see, in a handful of fill() calls.
 */

export type DotSpec = { x: number; y: number; r: number; color: number; alpha: number };

export function rng(seed: number) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export type Rand = ReturnType<typeof rng>;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Dots along a polyline, like the reference's beaded ground line. */
export function dottedPath(
    pts: [number, number][],
    o: { spacing: number; r: [number, number]; colors: number[]; alpha: [number, number]; jitter?: number; gap?: number; seed: number },
): DotSpec[] {
    const R = rng(o.seed);
    const out: DotSpec[] = [];
    let carry = 0;
    for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const len = Math.hypot(x1 - x0, y1 - y0);
        let d = carry;
        while (d < len) {
            const t = d / len;
            if (!o.gap || R() > o.gap) {
                const j = o.jitter ?? 0;
                out.push({
                    x: lerp(x0, x1, t) + (R() - 0.5) * j * 0.6,
                    y: lerp(y0, y1, t) + (R() - 0.5) * j,
                    r: lerp(o.r[0], o.r[1], R() ** 1.6),
                    color: o.colors[Math.floor(R() * o.colors.length)],
                    alpha: lerp(o.alpha[0], o.alpha[1], R()),
                });
            }
            d += o.spacing * lerp(0.7, 1.3, R());
        }
        carry = d - len;
    }
    return out;
}

/** Random dots inside an arbitrary shape test, denser toward `bias`. */
export function stipple(
    count: number,
    bounds: { x: number; y: number; w: number; h: number },
    inside: (x: number, y: number) => number, // returns density 0..1
    o: { r: [number, number]; colors: number[]; alpha: [number, number]; seed: number },
): DotSpec[] {
    const R = rng(o.seed);
    const out: DotSpec[] = [];
    let guard = count * 12;
    while (out.length < count && guard-- > 0) {
        const x = bounds.x + R() * bounds.w;
        const y = bounds.y + R() * bounds.h;
        const dens = inside(x, y);
        if (dens <= 0 || R() > dens) continue;
        out.push({
            x,
            y,
            r: lerp(o.r[0], o.r[1], R() ** 1.4),
            color: o.colors[Math.floor(R() * o.colors.length)],
            alpha: lerp(o.alpha[0], o.alpha[1], R()),
        });
    }
    return out;
}

/** Dotted outline of a rectangle (frames, screens, boxes). */
export function dottedRect(
    x: number,
    y: number,
    w: number,
    h: number,
    o: { spacing: number; r: [number, number]; colors: number[]; alpha: [number, number]; seed: number; jitter?: number },
): DotSpec[] {
    return dottedPath(
        [
            [x, y],
            [x + w, y],
            [x + w, y + h],
            [x, y + h],
            [x, y],
        ],
        o,
    );
}

/** Dotted circle / arc. */
export function dottedArc(
    cx: number,
    cy: number,
    rad: number,
    o: { spacing: number; r: [number, number]; colors: number[]; alpha: [number, number]; seed: number; from?: number; to?: number; jitter?: number },
): DotSpec[] {
    const from = o.from ?? 0;
    const to = o.to ?? Math.PI * 2;
    const steps = Math.max(8, Math.round((Math.abs(to - from) * rad) / Math.max(1, o.spacing / 3)));
    const pts: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
        const a = lerp(from, to, i / steps);
        pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    return dottedPath(pts, o);
}

// ---------------------------------------------------------------------------
// Bucketed layer for fast drawing
// ---------------------------------------------------------------------------

const ALPHA_STEPS = 5;

export type LayerOpts = {
    /** Parallax factor (1 = moves with the ground). */
    parallax?: number;
    /** Draws itself just ahead of her (reference: revealed from x + 250 over 440 u). */
    reveal?: boolean;
    /** Thins out while she walks (reference: 44% of dots while moving). */
    breathe?: boolean;
    /** Gentle per-dot sway/bob. */
    sway?: number;
    /** Dots part around her. */
    part?: boolean;
};

export type DotLayer = {
    parallax: number;
    reveal: boolean;
    breathe: boolean;
    sway: number;
    part: boolean;
    /** Layer centre (local x) used as the parallax anchor. */
    cx: number;
    /** One bucket per colour/alpha step; dots sorted by x for culling. */
    buckets: { color: number; alpha: number; xs: Float32Array; ys: Float32Array; rs: Float32Array; hs: Float32Array }[];
    minX: number;
    maxX: number;
};

export function makeLayer(dots: DotSpec[], opts: LayerOpts | number = {}): DotLayer {
    const o: LayerOpts = typeof opts === 'number' ? { parallax: opts } : opts;
    const map = new Map<string, DotSpec[]>();
    let minX = Infinity;
    let maxX = -Infinity;
    for (const d of dots) {
        const step = Math.max(1, Math.min(ALPHA_STEPS, Math.round(d.alpha * ALPHA_STEPS)));
        const key = `${d.color}:${step}`;
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(d);
        minX = Math.min(minX, d.x - d.r);
        maxX = Math.max(maxX, d.x + d.r);
    }
    let seed = 1;
    const buckets = [...map.entries()].map(([key, list]) => {
        list.sort((a, b) => a.x - b.x);
        const [c, st] = key.split(':').map(Number);
        return {
            color: c,
            alpha: st / ALPHA_STEPS,
            xs: Float32Array.from(list, (d) => d.x),
            ys: Float32Array.from(list, (d) => d.y),
            rs: Float32Array.from(list, (d) => d.r),
            // Stable per-dot hash in [0,1): density breathing + sway phase.
            hs: Float32Array.from(list, () => ((seed = (seed * 16807) % 2147483647) / 2147483647)),
        };
    });
    return {
        parallax: o.parallax ?? 1,
        reveal: o.reveal ?? false,
        breathe: o.breathe ?? false,
        sway: o.sway ?? 0,
        part: o.part ?? false,
        cx: Number.isFinite(minX) ? (minX + maxX) / 2 : 0,
        buckets,
        minX,
        maxX,
    };
}

function lowerBound(arr: Float32Array, v: number) {
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (arr[mid] < v) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

/** Everything the renderer needs to place a dot on screen this frame. */
export type View = {
    camX: number;
    camH: number;
    scale: number;
    viewW: number;
    viewH: number;
    groundFrac: number;
    /** Her global x and height (for parting). */
    px: number;
    ph: number;
    /** Global x up to which the world is drawn (her x + 250). */
    revealEdge: number;
    /** 0..1 scenery visibility (0 until her first step). */
    scenery: number;
    /** Share of breathing dots drawn (0.44 walking … 1 still). */
    density: number;
    time: number;
};

const LEVELS = 4;
const paths: Path2D[] = [];

/**
 * Draw a stage-local layer. Stage offset (ox, oh) maps local x / y-down coords to
 * global x / height. Parallax is relative to the layer's own anchor, so far layers
 * stay near their stage on a long track: sx = (x − camX + (camX − anchor)(1 − p))·s.
 */
export function drawLayer(ctx: CanvasRenderingContext2D, layer: DotLayer, v: View, ox: number, oh: number, palette: string[], fade = 1) {
    if (fade <= 0) return;
    const s = v.scale;
    const p = layer.parallax;
    const anchor = ox + layer.cx;
    const shift = (v.camX - anchor) * (1 - p);
    // Visible local-x window for culling.
    const left = v.camX - shift - ox - 60;
    const right = v.camX - shift - ox + v.viewW / s + 60;
    if (layer.maxX < left || layer.minX > right) return;
    const baseY = v.viewH * v.groundFrac;
    const t = v.time;
    const partR = 78;
    const partRy = 126;

    for (const b of layer.buckets) {
        const start = lowerBound(b.xs, left);
        if (start >= b.xs.length) continue;
        for (let q = 1; q <= LEVELS; q++) paths[q] = new Path2D();
        let any = false;
        for (let i = start; i < b.xs.length; i++) {
            const lx = b.xs[i];
            if (lx > right) break;
            const h = b.hs[i];
            if (layer.breathe && h > v.density) continue;
            const gx = ox + lx;
            let a = 1;
            let r = b.rs[i];
            if (layer.reveal) {
                // Parallax layers reveal where they appear, not where they are anchored.
                const rv = Math.min(1, Math.max(0, (v.revealEdge - (gx + shift)) / 440)) * v.scenery;
                if (rv <= 0) continue;
                a *= rv;
                r *= 0.72 + 0.28 * rv;
            }
            let sx = (gx - v.camX + shift) * s;
            const height = oh - b.ys[i];
            let sy = baseY - (height - v.camH) * s;
            if (layer.sway) {
                const sp = 0.7 + h * 0.9;
                sx += Math.sin(t * sp + h * 40) * layer.sway * s;
                sy += Math.cos(0.7 * t * sp + h * 40) * layer.sway * 0.8 * s;
            }
            if (layer.part) {
                const dx = gx - v.px;
                const dy = height - (v.ph + 70);
                const e = (dx / partR) ** 2 + (dy / partRy) ** 2;
                if (e < 1) {
                    const k = 1 - e;
                    const len = Math.hypot(dx, dy * 0.72) || 1;
                    sx += (dx / len) * 22 * k * s;
                    sy -= ((dy * 0.72) / len) * 22 * k * s;
                    a *= 1 - 0.56 * k;
                    r *= 1 - 0.12 * k;
                }
            }
            const q = Math.max(1, Math.ceil(a * LEVELS - 1e-6));
            const rr = Math.max(0.45, r * s);
            paths[q].moveTo(sx + rr, sy);
            paths[q].arc(sx, sy, rr, 0, Math.PI * 2);
            any = true;
        }
        if (!any) continue;
        ctx.fillStyle = palette[b.color] ?? palette[0];
        for (let q = 1; q <= LEVELS; q++) {
            ctx.globalAlpha = b.alpha * (q / LEVELS) * fade;
            ctx.fill(paths[q]);
        }
    }
    ctx.globalAlpha = 1;
}
