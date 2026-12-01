/**
 * The footer's flowers (drawn for this page, in the style of cyze.dev's): little clumps
 * of daisies, tulips, buds and leaves on thin stems. Every shape is built from plain
 * path commands (M, L, C, Z) so the whole clump can bend: as the pointer comes near,
 * each point leans by an angle that grows with its height, like a stem in a breeze.
 */

export type Cmd = { c: 'M' | 'L' | 'C' | 'Z'; n: number[] };
export type Part = { cmds: Cmd[]; kind: 'fill' | 'stem' | 'hole' };
export type Clump = { w: number; h: number; parts: Part[] };

const K = 0.5523;

function circle(cx: number, cy: number, r: number): Cmd[] {
    const k = r * K;
    return [
        { c: 'M', n: [cx + r, cy] },
        { c: 'C', n: [cx + r, cy + k, cx + k, cy + r, cx, cy + r] },
        { c: 'C', n: [cx - k, cy + r, cx - r, cy + k, cx - r, cy] },
        { c: 'C', n: [cx - r, cy - k, cx - k, cy - r, cx, cy - r] },
        { c: 'C', n: [cx + k, cy - r, cx + r, cy - k, cx + r, cy] },
        { c: 'Z', n: [] },
    ];
}

/** A pointed leaf from (x, y), `len` long, at `deg` (0 = right, -90 = up). */
function leaf(x: number, y: number, len: number, wide: number, deg: number): Cmd[] {
    const a = (deg * Math.PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const px = -uy;
    const py = ux;
    const P = (t: number, s: number) => [x + ux * len * t + px * wide * s, y + uy * len * t + py * wide * s];
    return [
        { c: 'M', n: [x, y] },
        { c: 'C', n: [...P(0.25, 0.9), ...P(0.75, 0.75), ...P(1, 0)] },
        { c: 'C', n: [...P(0.75, -0.75), ...P(0.25, -0.9), x, y] },
        { c: 'Z', n: [] },
    ];
}

/** A daisy: round petals around a centre (the centre is a hole showing the page). */
function daisy(cx: number, cy: number, r: number, petals = 7): Part[] {
    const out: Part[] = [];
    for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2 - Math.PI / 2;
        out.push({ kind: 'fill', cmds: circle(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.46) });
    }
    out.push({ kind: 'fill', cmds: circle(cx, cy, r * 0.62) });
    out.push({ kind: 'hole', cmds: circle(cx, cy, r * 0.27) });
    return out;
}

/** A tulip: a cup with three points on top. */
function tulip(cx: number, cy: number, w: number, h: number): Part {
    const l = cx - w / 2;
    const r = cx + w / 2;
    const top = cy - h / 2;
    const bot = cy + h / 2;
    return {
        kind: 'fill',
        cmds: [
            { c: 'M', n: [l, top + h * 0.05] },
            { c: 'L', n: [cx - w * 0.2, top + h * 0.3] },
            { c: 'L', n: [cx, top] },
            { c: 'L', n: [cx + w * 0.2, top + h * 0.3] },
            { c: 'L', n: [r, top + h * 0.05] },
            { c: 'C', n: [r + w * 0.08, top + h * 0.6, cx + w * 0.3, bot, cx, bot] },
            { c: 'C', n: [cx - w * 0.3, bot, l - w * 0.08, top + h * 0.6, l, top + h * 0.05] },
            { c: 'Z', n: [] },
        ],
    };
}

/** A thin stem from the ground (x0, ground) curving to (x1, y1). */
function stem(x0: number, ground: number, x1: number, y1: number, bend = 0): Part {
    return { kind: 'stem', cmds: [{ c: 'M', n: [x0, ground] }, { c: 'C', n: [x0 + bend, ground - (ground - y1) * 0.4, x1 - bend * 0.5, y1 + (ground - y1) * 0.35, x1, y1] }] };
}

const L = (cmds: Cmd[]): Part => ({ kind: 'fill', cmds });

/** Seven clumps, in the reference's sizes (w × h). */
export const CLUMPS: Clump[] = [
    // A tall daisy and a smaller one, leaves at their feet.
    {
        w: 56,
        h: 72,
        parts: [stem(20, 72, 22, 20, -3), stem(40, 72, 42, 34, 2), L(leaf(20, 62, 13, 5, -150)), L(leaf(21, 56, 11, 4, -30)), L(leaf(41, 64, 10, 4, -30)), L(leaf(41, 58, 9, 3.5, -150)), ...daisy(22, 16, 10), ...daisy(42, 31, 8, 6)],
    },
    // A tulip and a small daisy.
    {
        w: 59,
        h: 62,
        parts: [stem(22, 62, 20, 12, 3), stem(42, 62, 44, 32, -2), L(leaf(21, 50, 12, 4.5, -150)), L(leaf(21, 44, 10, 4, -40)), L(leaf(43, 54, 10, 4, -25)), L(leaf(22, 36, 7, 3, -160)), tulip(19, 10, 12, 12), ...daisy(44, 29, 7, 6)],
    },
    // A tall daisy with branching leaves and a bud.
    {
        w: 51,
        h: 81,
        parts: [stem(24, 81, 28, 20, -4), stem(25, 60, 42, 50, 0), L(leaf(24, 74, 12, 4.5, -150)), L(leaf(25, 66, 11, 4, -35)), L(leaf(26, 48, 10, 4, -150)), L(leaf(27, 40, 10, 3.8, -35)), L(leaf(26, 31, 8, 3.2, -150)), tulip(43, 47, 8, 8), ...daisy(28, 16, 10)],
    },
    // Three little daisies.
    {
        w: 48,
        h: 52,
        parts: [stem(14, 52, 12, 24, 2), stem(25, 52, 25, 14, -1), stem(36, 52, 38, 26, -2), L(leaf(14, 46, 8, 3.2, -150)), L(leaf(25, 44, 8, 3.2, -35)), L(leaf(37, 47, 8, 3.2, -30)), ...daisy(12, 22, 6.5, 6), ...daisy(25, 12, 7, 6), ...daisy(38, 24, 6.5, 6)],
    },
    // A single tulip with leaves.
    {
        w: 42,
        h: 55,
        parts: [stem(21, 55, 22, 14, 2), L(leaf(21, 50, 11, 4.2, -155)), L(leaf(21, 47, 11, 4.2, -25)), L(leaf(22, 38, 8, 3.2, -145)), L(leaf(22, 34, 8, 3.2, -35)), tulip(22, 11, 13, 14)],
    },
    // A daisy, and a tulip leaning out over a long leaf.
    {
        w: 56,
        h: 57,
        parts: [stem(15, 57, 15, 22, 1), stem(34, 57, 44, 12, -2), L(leaf(15, 48, 9, 3.5, -150)), L(leaf(15, 42, 8, 3.2, -35)), L(leaf(34, 50, 16, 5, -20)), L(leaf(36, 40, 12, 4.5, -120)), ...daisy(15, 19, 8, 6), tulip(45, 11, 11, 12)],
    },
    // A small daisy on a leafy stem.
    {
        w: 30,
        h: 59,
        parts: [stem(15, 59, 16, 18, -2), L(leaf(15, 53, 9, 3.5, -150)), L(leaf(15, 49, 9, 3.5, -30)), L(leaf(16, 38, 7, 3, -145)), L(leaf(16, 33, 7, 3, -35)), ...daisy(16, 15, 7.5, 6)],
    },
];

export const toD = (cmds: Cmd[]) => cmds.map((x) => (x.c === 'Z' ? 'Z' : `${x.c}${x.n.map((v) => v.toFixed(2)).join(' ')}`)).join(' ');

/**
 * The clump bent by `sway` (radians at the top), with `lag` for the springy whip:
 * points lean around the ground by an angle that grows with their height.
 */
export function bend(cmds: Cmd[], h: number, sway: number, lag: number): string {
    return cmds
        .map((x) => {
            if (x.c === 'Z') return 'Z';
            const n: string[] = [];
            for (let i = 0; i < x.n.length; i += 2) {
                const y = x.n[i + 1];
                const k = Math.max(0, 1 - y / h);
                const a = (sway + lag * 3 * k) * k * k;
                const r = h * k;
                n.push((x.n[i] + r * Math.sin(a)).toFixed(2), (y + r * (1 - Math.cos(a)) * 3).toFixed(2));
            }
            return `${x.c}${n.join(' ')}`;
        })
        .join(' ');
}
