import { dottedArc, dottedPath, dottedRect, rng, stipple, type DotSpec } from './dots';

/**
 * World-building helpers. All positions are in world units with y pointing down
 * (y = -height above the baseline), matching the canvas.
 */

export type Ground = (x: number) => number;

/** Gentle rolling ground: sum of slow sines (heights in units, + up). */
export function rolling(amp: number, seed: number, offset = 0): Ground {
    const R = rng(seed);
    const p1 = R() * 6.28;
    const p2 = R() * 6.28;
    return (x) => offset + amp * (0.62 * Math.sin(x / 610 + p1) + 0.38 * Math.sin(x / 263 + p2));
}

/** The beaded ground line, like the reference's dotted horizon. */
export function groundLine(g: Ground, from: number, to: number, colors: number[], seed: number, fadeEnds = true): DotSpec[] {
    const pts: [number, number][] = [];
    for (let x = from; x <= to; x += 12) pts.push([x, -g(x)]);
    const dots = dottedPath(pts, { spacing: 7.5, r: [1.3, 3.0], colors, alpha: [0.4, 0.85], jitter: 2.2, seed });
    if (!fadeEnds) return dots;
    // Thin out toward the ends so the world dissolves instead of stopping.
    const R = rng(seed + 7);
    return dots.filter((d) => {
        const e = Math.min(d.x - from, to - d.x);
        return e > 160 || R() < e / 160;
    });
}

/** Under-ground scatter: a sparse second line and faint speckle below the ground. */
export function groundShadow(g: Ground, from: number, to: number, colors: number[], seed: number): DotSpec[] {
    const R = rng(seed);
    const out: DotSpec[] = [];
    for (let x = from; x < to; x += 9) {
        if (R() < 0.35) out.push({ x: x + R() * 8, y: -g(x) + 10 + R() * 26, r: 0.5 + R() * 1.1, color: colors[Math.floor(R() * colors.length)], alpha: 0.15 + R() * 0.25 });
    }
    return out;
}

/** A stippled lily: dotted stem, a few leaves, and a six-petal bloom. */
export function lily(x: number, g: Ground, height: number, seed: number, colors: { stem: number[]; bloom: number[] }, lean = 0, withBloom = true): DotSpec[] {
    const R = rng(seed);
    const base = -g(x);
    const out: DotSpec[] = [];
    const stem: [number, number][] = [];
    for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        stem.push([x + lean * height * 0.25 * t * t + Math.sin(t * 3 + seed) * 2, base - height * t]);
    }
    out.push(...dottedPath(stem, { spacing: 4.4, r: [0.8, 1.6], colors: colors.stem, alpha: [0.5, 0.9], jitter: 1.2, seed }));
    // Leaves: two long dotted blades.
    for (const side of [-1, 1]) {
        const lh = height * (0.28 + R() * 0.18);
        const blade: [number, number][] = [];
        for (let i = 0; i <= 8; i++) {
            const t = i / 8;
            blade.push([x + side * Math.sin(t * Math.PI * 0.55) * height * 0.16, base - lh * t - t * t * 6]);
        }
        out.push(...dottedPath(blade, { spacing: 4.6, r: [0.7, 1.4], colors: colors.stem, alpha: [0.35, 0.75], jitter: 1, seed: seed + side * 31 }));
    }
    if (withBloom) out.push(...lilyBloom(x, g, height, seed, colors, lean));
    return out;
}

/** The lily's bloom alone: six dotted petal outlines fanning upward, tips curling back, plus stamens. */
export function lilyBloom(x: number, g: Ground, height: number, seed: number, colors: { stem: number[]; bloom: number[] }, lean = 0): DotSpec[] {
    const R = rng(seed + 501);
    const out: DotSpec[] = [];
    const top: [number, number] = [x + lean * height * 0.25, -g(x) - height];
    const L = height * 0.13 + 13;
    const W = L * 0.24;
    for (let k = 0; k < 6; k++) {
        const a = -Math.PI / 2 + (k - 2.5) * 0.5 + (R() - 0.5) * 0.12;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        const left: [number, number][] = [];
        const right: [number, number][] = [];
        for (let i = 0; i <= 9; i++) {
            const t = i / 9;
            const along = L * t;
            const hw = Math.sin(Math.PI * Math.min(1, t * 1.08)) * W * (1 - 0.35 * t);
            const droop = t ** 3 * L * 0.32 * Math.abs(dx);
            const cx = top[0] + dx * along;
            const cy = top[1] + dy * along + droop;
            left.push([cx - dy * hw, cy + dx * hw]);
            right.push([cx + dy * hw, cy - dx * hw]);
        }
        out.push(...dottedPath([...left, ...right.reverse()], { spacing: 2.7, r: [0.6, 1.25], colors: colors.bloom, alpha: [0.45, 0.95], jitter: 0.5, seed: seed + k * 13 }));
    }
    for (let k = 0; k < 4; k++) {
        const a = -Math.PI / 2 + (k - 1.5) * 0.32;
        const end: [number, number] = [top[0] + Math.cos(a) * L * 0.7, top[1] + Math.sin(a) * L * 0.7];
        out.push(...dottedPath([top, end], { spacing: 2.6, r: [0.4, 0.8], colors: colors.stem, alpha: [0.4, 0.8], seed: seed + 90 + k }));
        out.push({ x: end[0], y: end[1], r: 1.5, color: colors.stem[0], alpha: 0.85 });
    }
    return out;
}

/** A soft stippled cluster (cloud / canopy) — ellipse with density falloff. */
export function cloud(cx: number, cy: number, rx: number, ry: number, count: number, colors: number[], seed: number, alpha: [number, number] = [0.15, 0.45]): DotSpec[] {
    return stipple(
        count,
        { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 },
        (x, y) => {
            const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
            return d > 1 ? 0 : (1 - d) ** 0.7;
        },
        { r: [0.7, 2.0], colors, alpha, seed },
    );
}

/** Dotted rectangle sitting on the ground (a frame/screen/box prop). */
export function groundBox(x: number, g: Ground, w: number, h: number, colors: number[], seed: number, lift = 0): DotSpec[] {
    const y = -g(x + w / 2) - lift - h;
    return dottedRect(x, y, w, h, { spacing: 6, r: [0.8, 1.7], colors, alpha: [0.4, 0.85], jitter: 1.2, seed });
}

/** Two dotted posts under a frame, like the reference's signboards. */
export function posts(x: number, g: Ground, w: number, height: number, colors: number[], seed: number): DotSpec[] {
    const out: DotSpec[] = [];
    for (const px of [x + w * 0.12, x + w * 0.88]) {
        const base = -g(px);
        out.push(...dottedPath([[px, base], [px, base - height]], { spacing: 5, r: [0.8, 1.5], colors, alpha: [0.4, 0.8], jitter: 0.8, seed: seed + px }));
    }
    return out;
}

/** A small dotted signpost: "← previous · next →" sits on this. */
export function signpost(x: number, g: Ground, colors: number[], seed: number): DotSpec[] {
    const base = -g(x);
    return [
        ...dottedPath([[x, base], [x, base - 56]], { spacing: 4.5, r: [0.8, 1.5], colors, alpha: [0.5, 0.9], jitter: 0.6, seed }),
        ...dottedPath([[x - 34, base - 52], [x + 34, base - 52]], { spacing: 4.5, r: [0.7, 1.3], colors, alpha: [0.4, 0.8], jitter: 0.6, seed: seed + 1 }),
    ];
}


/**
 * A dense stippled tree like the reference's forest: a conical canopy whose dot
 * count scales with its area (≈ w·h / 54), darker toward the core, on a dotted trunk.
 */
export function stippleTree(x: number, g: Ground, w: number, h: number, colors: { canopy: number[]; trunk: number[] }, seed: number): DotSpec[] {
    const R = rng(seed);
    const base = -g(x);
    const out: DotSpec[] = [];
    const trunkH = h * 0.32;
    for (let yy = 0; yy < trunkH; yy += 3.4) {
        out.push({ x: x + (R() - 0.5) * 7, y: base - yy, r: 1.3 + R() * 1.8, color: colors.trunk[Math.floor(R() * colors.trunk.length)], alpha: 0.35 + R() * 0.45 });
    }
    const top = base - h;
    const canopyBottom = base - trunkH * 0.55;
    const count = Math.round((w * h) / 54);
    out.push(
        ...stipple(
            count,
            { x: x - w / 2, y: top, w, h: canopyBottom - top },
            (px, py) => {
                const t = (py - top) / (canopyBottom - top); // 0 at tip → 1 at bottom
                const half = (w / 2) * (0.12 + 0.88 * Math.pow(t, 0.85));
                const d = Math.abs(px - x) / half;
                if (d > 1) return 0;
                return (1 - d * d * 0.7) * (0.55 + 0.45 * Math.sin(t * Math.PI * 0.9 + 0.2));
            },
            { r: [1.7, 5.2], colors: colors.canopy, alpha: [0.16, 0.5], seed: seed + 3 },
        ),
    );
    return out;
}

type Pt = [number, number];
const DOT = (spacing: number, colors: number[], seed: number, r: [number, number] = [0.8, 1.6], alpha: [number, number] = [0.4, 0.85], jitter = 0.8) => ({ spacing, r, colors, alpha, seed, jitter });

/** Rounded rectangle outline as points (for phones, bubbles, frames). */
function roundRectPts(x: number, y: number, w: number, h: number, rad: number): Pt[] {
    const pts: Pt[] = [];
    const corner = (cx: number, cy: number, a0: number) => {
        for (let i = 0; i <= 6; i++) {
            const a = a0 + (i / 6) * (Math.PI / 2);
            pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
        }
    };
    corner(x + w - rad, y + rad, -Math.PI / 2);
    corner(x + w - rad, y + h - rad, 0);
    corner(x + rad, y + h - rad, Math.PI / 2);
    corner(x + rad, y + rad, Math.PI);
    pts.push(pts[0]);
    return pts;
}

/** Loose tiles drifting in the air: passive browsing before curation. */
export function tilesScatter(x0: number, x1: number, top: number, bottom: number, count: number, colors: number[], seed: number): DotSpec[] {
    const R = rng(seed);
    const out: DotSpec[] = [];
    for (let i = 0; i < count; i++) {
        const cx = x0 + R() * (x1 - x0);
        const cy = top + R() * (bottom - top);
        const size = 12 + R() * 16;
        const a = (R() - 0.5) * 1.2;
        const c = Math.cos(a);
        const sn = Math.sin(a);
        const corners: Pt[] = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
            [-1, -1],
        ].map(([u, v]) => [cx + (u * c - v * sn) * size * 0.5, cy + (u * sn + v * c) * size * 0.5]);
        out.push(...dottedPath(corners, DOT(4.2, colors, seed + i * 7, [0.6, 1.3], [0.3, 0.75], 0.4)));
    }
    return out;
}

/** Tiles settled into ordered rows on a shelf: the curated side. */
export function tilesGrid(x: number, g: Ground, cols: number, rows: number, size: number, gap: number, colors: number[], seed: number, lift = 0): DotSpec[] {
    const out: DotSpec[] = [];
    const base = -g(x + (cols * (size + gap)) / 2) - lift;
    for (let r = 0; r < rows; r++) {
        const y = base - (r + 1) * (size + gap);
        for (let c = 0; c < cols; c++) {
            out.push(...dottedRect(x + c * (size + gap), y, size, size, DOT(4.4, colors, seed + r * 31 + c, [0.6, 1.3], [0.35, 0.8], 0.3)));
        }
        out.push(...dottedPath([[x - 6, y + size + gap * 0.5], [x + cols * (size + gap), y + size + gap * 0.5]], DOT(5, colors, seed + 900 + r, [0.6, 1.1], [0.3, 0.6], 0.4)));
    }
    return out;
}

/** A phone frame on a little stand; its screen is filled by a halftone later. */
export function phone(x: number, g: Ground, w: number, h: number, colors: number[], seed: number, lift = 26): { dots: DotSpec[]; screen: { x: number; y: number; w: number; h: number } } {
    const base = -g(x + w / 2) - lift;
    const y = base - h;
    const dots = [
        ...dottedPath(roundRectPts(x, y, w, h, 12), DOT(4.2, colors, seed, [0.8, 1.5], [0.5, 0.9], 0.5)),
        ...dottedPath([[x + w * 0.4, y + 8], [x + w * 0.6, y + 8]], DOT(3, colors, seed + 1)),
        ...dottedPath([[x + w * 0.3, -g(x + w * 0.3)], [x + w * 0.5, base], [x + w * 0.7, -g(x + w * 0.7)]], DOT(4.6, colors, seed + 2, [0.7, 1.3], [0.35, 0.7])),
    ];
    return { dots, screen: { x: x + 7, y: y + 16, w: w - 14, h: h - 28 } };
}

/** A dotted magnifier: ring and handle (discovery). */
export function magnifier(cx: number, cy: number, r: number, colors: number[], seed: number): DotSpec[] {
    return [
        ...dottedArc(cx, cy, r, DOT(4.6, colors, seed, [0.8, 1.7], [0.45, 0.9], 0.6)),
        ...dottedPath([[cx + r * 0.72, cy + r * 0.72], [cx + r * 1.55, cy + r * 1.55]], DOT(3.6, colors, seed + 3, [1.2, 2.2], [0.5, 0.9])),
    ];
}

/** Kaleidoscope rosette: mirrored petals around a centre (n-fold symmetry). */
export function rosette(cx: number, cy: number, r: number, folds: number, colors: number[], seed: number): DotSpec[] {
    const R = rng(seed);
    const out: DotSpec[] = [];
    const petalLen = r;
    const petalW = r * (0.18 + R() * 0.12);
    for (let k = 0; k < folds; k++) {
        const a = (k / folds) * Math.PI * 2;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        const left: Pt[] = [];
        const right: Pt[] = [];
        for (let i = 0; i <= 8; i++) {
            const t = i / 8;
            const hw = Math.sin(Math.PI * t) * petalW;
            const cxp = cx + dx * petalLen * t;
            const cyp = cy + dy * petalLen * t;
            left.push([cxp - dy * hw, cyp + dx * hw]);
            right.push([cxp + dy * hw, cyp - dx * hw]);
        }
        out.push(...dottedPath([...left, ...right.reverse()], DOT(4, colors, seed + k * 5, [0.6, 1.3], [0.35, 0.85], 0.3)));
        out.push({ x: cx + dx * petalLen * 1.12, y: cy + dy * petalLen * 1.12, r: 1.8, color: colors[k % colors.length], alpha: 0.8 });
    }
    out.push(...dottedArc(cx, cy, r * 0.32, DOT(4, colors, seed + 99, [0.6, 1.2], [0.4, 0.8], 0.3)));
    out.push(...dottedArc(cx, cy, r * 1.25, DOT(7, colors, seed + 98, [0.5, 1.0], [0.2, 0.5], 0.6)));
    return out;
}

/** A campus building: pediment, columns and steps, in dots. */
export function building(x: number, g: Ground, w: number, h: number, colors: number[], seed: number): DotSpec[] {
    const base = -g(x + w / 2);
    const top = base - h;
    const out: DotSpec[] = [];
    out.push(...dottedPath([[x - 12, top], [x + w / 2, top - h * 0.32], [x + w + 12, top], [x - 12, top]], DOT(5, colors, seed)));
    out.push(...dottedPath([[x - 6, top + 10], [x + w + 6, top + 10]], DOT(5, colors, seed + 1)));
    const cols = 5;
    for (let i = 0; i < cols; i++) {
        const cx = x + (i + 0.5) * (w / cols);
        out.push(...dottedPath([[cx, top + 14], [cx, base - 14]], DOT(5.4, colors, seed + 10 + i, [0.7, 1.4], [0.35, 0.75])));
    }
    for (let i = 0; i < 3; i++) out.push(...dottedPath([[x - 10 - i * 7, base - 12 + i * 5], [x + w + 10 + i * 7, base - 12 + i * 5]], DOT(5.5, colors, seed + 40 + i, [0.6, 1.2], [0.3, 0.65])));
    return out;
}

/** Speech bubble with a tail (myth-busting chat). */
export function bubble(x: number, y: number, w: number, h: number, colors: number[], seed: number, tailLeft = true): DotSpec[] {
    const tx = tailLeft ? x + w * 0.22 : x + w * 0.78;
    return [
        ...dottedPath(roundRectPts(x, y, w, h, 14), DOT(4.4, colors, seed, [0.7, 1.4], [0.4, 0.85], 0.4)),
        ...dottedPath([[tx - 8, y + h], [tx - (tailLeft ? 14 : -14), y + h + 16], [tx + 8, y + h]], DOT(4, colors, seed + 1)),
        ...[0.3, 0.5, 0.7].flatMap((t, i) => dottedPath([[x + 16, y + h * t], [x + w - 16 - i * 18, y + h * t]], DOT(6, colors, seed + 5 + i, [0.5, 1.0], [0.25, 0.5], 0.3))),
    ];
}

const PIXEL_FONT: Record<string, string[]> = {
    V: ['10001', '10001', '10001', '10001', '01010', '01010', '00100'],
    C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
};

/** Pixel letters built from dotted blocks, like her pixel type for the VC identity. */
export function pixelWord(word: string, x: number, g: Ground, block: number, colors: number[], seed: number, lift = 0): DotSpec[] {
    const out: DotSpec[] = [];
    const R = rng(seed);
    let cx = x;
    const base = -g(x + word.length * block * 3) - lift;
    for (const ch of word) {
        const rows = PIXEL_FONT[ch];
        if (!rows) {
            cx += block * 3;
            continue;
        }
        rows.forEach((row, j) => {
            [...row].forEach((bit, i) => {
                if (bit !== '1') return;
                const bx = cx + i * block;
                const by = base - (rows.length - j) * block;
                out.push(...dottedRect(bx + 1.5, by + 1.5, block - 3, block - 3, DOT(3.6, colors, seed + i * 13 + j * 7, [0.6, 1.2], [0.4, 0.85], 0.2)));
                if (R() < 0.6) out.push({ x: bx + block / 2, y: by + block / 2, r: 1.6, color: colors[1 % colors.length], alpha: 0.7 });
            });
        });
        cx += block * 6;
    }
    return out;
}

/** A tote bag: body and two handles. */
export function tote(x: number, g: Ground, w: number, h: number, colors: number[], seed: number, lift = 0): DotSpec[] {
    const base = -g(x + w / 2) - lift;
    const top = base - h;
    return [
        ...dottedPath([[x, top], [x + w, top], [x + w * 1.04, base], [x - w * 0.04, base], [x, top]], DOT(4.6, colors, seed, [0.8, 1.5], [0.45, 0.9], 0.5)),
        ...dottedArc(x + w * 0.32, top, w * 0.16, { ...DOT(4, colors, seed + 1), from: Math.PI, to: Math.PI * 2 }),
        ...dottedArc(x + w * 0.68, top, w * 0.16, { ...DOT(4, colors, seed + 2), from: Math.PI, to: Math.PI * 2 }),
    ];
}

/** An open book on the ground; returns the page boxes for halftone spreads. */
export function book(x: number, g: Ground, w: number, h: number, colors: number[], seed: number, lift = 0): { dots: DotSpec[]; pages: { x: number; y: number; w: number; h: number }[] } {
    const base = -g(x + w / 2) - lift;
    const top = base - h;
    const mid = x + w / 2;
    // Page top edges bow upward toward the outer corners, dipping at the spine.
    const curve = (x0: number, x1: number, y: number, rise: number): Pt[] => {
        const pts: Pt[] = [];
        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            pts.push([x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * rise]);
        }
        return pts;
    };
    const dots = [
        ...dottedPath([[x, top + 8], ...curve(x, mid, top, 8).slice(1), [mid, base], [x, base - 6], [x, top + 8]], DOT(4.4, colors, seed, [0.7, 1.4], [0.45, 0.85], 0.4)),
        ...dottedPath([[mid, top], ...curve(mid, x + w, top, 8).slice(1), [x + w, base - 6], [mid, base]], DOT(4.4, colors, seed + 1, [0.7, 1.4], [0.45, 0.85], 0.4)),
    ];
    return {
        dots,
        pages: [
            { x: x + 10, y: top + 14, w: w / 2 - 18, h: h - 26 },
            { x: mid + 8, y: top + 14, w: w / 2 - 18, h: h - 26 },
        ],
    };
}

/** A chapter flag: post with a small pennant. */
export function flag(x: number, g: Ground, h: number, colors: number[], seed: number): DotSpec[] {
    const base = -g(x);
    return [
        ...dottedPath([[x, base], [x, base - h]], DOT(4.4, colors, seed, [0.7, 1.3], [0.45, 0.85], 0.3)),
        ...dottedPath([[x, base - h], [x + 30, base - h + 9], [x, base - h + 18]], DOT(3.6, colors, seed + 1, [0.7, 1.4], [0.45, 0.9], 0.3)),
    ];
}

/** A scribbled tangle that straightens into a calm line: messy in, clear out. */
export function tangle(x0: number, x1: number, g: Ground, height: number, colors: number[], seed: number): DotSpec[] {
    const R = rng(seed);
    const pts: Pt[] = [];
    const n = 220;
    let ang = 0;
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const calm = Math.min(1, Math.max(0, (t - 0.45) / 0.4)); // 0 = tangled, 1 = straight
        const x = x0 + (x1 - x0) * t;
        const baseY = -g(x) - height * (1 - calm * 0.85);
        ang += (R() - 0.5) * 2.4;
        const loop = (1 - calm) * 34;
        pts.push([x + Math.cos(ang + t * 40) * loop, baseY + Math.sin(ang * 1.3 + t * 33) * loop]);
    }
    return dottedPath(pts, DOT(3.4, colors, seed, [0.6, 1.3], [0.35, 0.85], 0.3));
}

/** Lines of dots streaming in from the left and converging into one point. */
export function converge(fromX: number, tx: number, ty: number, lines: number, colors: number[], seed: number): DotSpec[] {
    const R = rng(seed);
    const out: DotSpec[] = [];
    for (let l = 0; l < lines; l++) {
        const sy = ty - 260 + (l / (lines - 1)) * 420 + (R() - 0.5) * 30;
        const pts: Pt[] = [];
        for (let i = 0; i <= 24; i++) {
            const t = i / 24;
            const e = t * t * (3 - 2 * t);
            pts.push([fromX + (tx - fromX) * t, sy + (ty - sy) * e]);
        }
        out.push(...dottedPath(pts, DOT(9 + R() * 6, [colors[l % colors.length]], seed + l * 17, [0.9, 2.0], [0.35, 0.85], 2)));
    }
    return out;
}

/** A dotted spiral (the map the worlds become). */
export function spiral(cx: number, cy: number, r: number, turns: number, colors: number[], seed: number): DotSpec[] {
    const pts: Pt[] = [];
    const n = Math.round(turns * 60);
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const a = t * turns * Math.PI * 2;
        pts.push([cx + Math.cos(a) * r * t, cy + Math.sin(a) * r * t]);
    }
    return dottedPath(pts, DOT(7, colors, seed, [0.8, 2.0], [0.35, 0.9], 1));
}

/** Her hair-curl swirl, floating like a thought. */
export function swirl(cx: number, cy: number, r: number, colors: number[], seed: number): DotSpec[] {
    const pts: Pt[] = [];
    for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const a = t * Math.PI * 3.2;
        pts.push([cx + Math.cos(a) * r * (1 - t * 0.75), cy + Math.sin(a) * r * (1 - t * 0.75)]);
    }
    return dottedPath(pts, DOT(3.4, colors, seed, [0.5, 1.1], [0.3, 0.7], 0.3));
}

export { dottedArc, dottedPath, dottedRect, stipple };
