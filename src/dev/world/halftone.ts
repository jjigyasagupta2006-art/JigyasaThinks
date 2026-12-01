import type { DotSpec } from './dots';

/**
 * Dotted lettering for the world itself (her name in the finale sky). Her design
 * work is never converted to dots — it is shown as the original files (Exhibits).
 */

type HalftoneOpts = {
    /** World-space box the picture occupies (top-left + size, y down). */
    x: number;
    y: number;
    w: number;
    h: number;
    /** Grid cell size in world units. */
    cell: number;
    /** Colour indices: [dark, mid] (+ optional accent for strongly red pixels). */
    colors: [number, number, number?];
    /** On dark paper, light pixels become dots instead of dark ones. */
    invert?: boolean;
    /** Pixels lighter than this (0..1) leave no dot. */
    cutoff?: number;
    seed?: number;
};

function sample(src: CanvasImageSource, sw: number, sh: number, o: HalftoneOpts): DotSpec[] {
    const cols = Math.max(4, Math.round(o.w / o.cell));
    const rows = Math.max(4, Math.round(o.h / o.cell));
    const c = document.createElement('canvas');
    c.width = cols;
    c.height = rows;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    // Cover-fit the source into the grid.
    const s = Math.max(cols / sw, rows / sh);
    const dw = sw * s;
    const dh = sh * s;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, cols, rows);
    g.drawImage(src, (cols - dw) / 2, (rows - dh) / 2, dw, dh);
    const px = g.getImageData(0, 0, cols, rows).data;
    const out: DotSpec[] = [];
    const cutoff = o.cutoff ?? 0.88;
    let seed = o.seed ?? 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
            const k = (j * cols + i) * 4;
            const r = px[k] / 255;
            const gg = px[k + 1] / 255;
            const b = px[k + 2] / 255;
            let lum = 0.299 * r + 0.587 * gg + 0.114 * b;
            if (o.invert) lum = 1 - lum;
            if (lum > cutoff) continue;
            const ink = (cutoff - lum) / cutoff; // 0..1 darkness
            const reddish = o.colors[2] !== undefined && r > 0.45 && r - Math.max(gg, b) > 0.22;
            out.push({
                x: o.x + (i + 0.5) * o.cell + (rand() - 0.5) * o.cell * 0.25,
                y: o.y + (j + 0.5) * o.cell + (rand() - 0.5) * o.cell * 0.25,
                r: o.cell * (0.12 + 0.46 * Math.sqrt(ink)),
                color: reddish ? (o.colors[2] as number) : ink > 0.55 ? o.colors[0] : o.colors[1],
                alpha: 0.35 + 0.6 * ink,
            });
        }
    }
    return out;
}

/** Text drawn as a dot field in the world's style. */
export function textDots(text: string, o: HalftoneOpts & { font: string }): DotSpec[] {
    const c = document.createElement('canvas');
    const g = c.getContext('2d')!;
    g.font = o.font;
    const m = g.measureText(text);
    const w = Math.ceil(m.width) + 8;
    const h = Math.ceil((m.actualBoundingBoxAscent || 40) + (m.actualBoundingBoxDescent || 10)) + 8;
    c.width = w;
    c.height = h;
    g.font = o.font;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#000';
    g.textBaseline = 'top';
    g.fillText(text, 4, 4);
    return sample(c, w, h, { ...o, w: o.w, h: (o.w * h) / w, cutoff: 0.6 });
}
