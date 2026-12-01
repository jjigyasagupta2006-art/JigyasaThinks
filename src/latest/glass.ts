/**
 * Real glass for the footer box: whatever is behind it (the page, her square trail) is bent
 * at the edges like light through a thick glass slab, and split into red, green and blue
 * fringes there (dispersion). It's an SVG filter used as a backdrop-filter:
 *   a displacement map (drawn here, sized to the box) pushes the edges inward,
 *   three displacements of slightly different strength, one per colour channel, are
 *   recombined, so the colours separate a little at the edges, as glass does.
 * A real frost (a 12 px blur) comes first, so the glass is softly frosted while its rim still
 * bends and splits the colours. Chromium browsers support SVG backdrop filters; elsewhere the
 * box is clear glass with a little blur.
 */

const NS = 'http://www.w3.org/2000/svg';
const ID = 'lt-glass-refract';

/**
 * Liquid glass: the box behaves like a thick slab with a rounded, convex edge (a lens). Within
 * BEVEL px of its rounded outline the view behind is pulled inward along the surface's normal,
 * most strongly at the very rim (a dome profile), and each colour is bent by a slightly
 * different amount, so the rim shows a faint rainbow (dispersion).
 */
const BEVEL = 40;
const RADIUS = 34;
const SCALES = { r: 74, g: 70, b: 66 };

function displacementMap(w: number, h: number) {
    // Drawn at full size, so the rim stays crisp.
    const q = 1;
    const cw = Math.max(2, Math.round(w / q));
    const ch = Math.max(2, Math.round(h / q));
    const bevel = BEVEL / q;
    const rad = RADIUS / q;
    const hx = cw / 2;
    const hy = ch / 2;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(cw, ch);
    for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
            // Signed distance to the rounded rectangle (negative inside), and the outward normal.
            const px = x + 0.5 - hx;
            const py = y + 0.5 - hy;
            const qx = Math.abs(px) - (hx - rad);
            const qy = Math.abs(py) - (hy - rad);
            let d: number, nx: number, ny: number;
            if (qx > 0 && qy > 0) {
                const l = Math.hypot(qx, qy) || 1;
                d = l - rad;
                nx = (qx / l) * Math.sign(px);
                ny = (qy / l) * Math.sign(py);
            } else if (qx > qy) {
                d = qx - rad;
                nx = Math.sign(px);
                ny = 0;
            } else {
                d = qy - rad;
                nx = 0;
                ny = Math.sign(py);
            }
            const inside = -d; // distance in from the rim
            let m = 0;
            if (inside < bevel) {
                // Dome profile: flat in the middle, steepening towards the rim.
                const t = 1 - Math.max(0, inside) / bevel;
                m = 1 - Math.sqrt(Math.max(0, 1 - t * t));
                m = Math.min(1, m * 1.15);
            }
            const i = (y * cw + x) * 4;
            // Sample from further in (towards the centre), never from outside the glass: clean edges.
            img.data[i] = 128 - nx * m * 127;
            img.data[i + 1] = 128 - ny * m * 127;
            img.data[i + 2] = 128;
            img.data[i + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
}

const supports = () => typeof CSS !== 'undefined' && CSS.supports('backdrop-filter', 'url(#x)') && /Chrome|Chromium|Edg\//.test(navigator.userAgent) && !/Firefox/.test(navigator.userAgent);

/** Puts the filter on `box` and keeps it sized to it. Returns a cleanup. */
export function mountGlass(box: HTMLElement) {
    if (!supports()) return () => {};
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    svg.innerHTML = `<filter id="${ID}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
        <feImage preserveAspectRatio="none" result="map" />
        <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="frost" />
        ${(['r', 'g', 'b'] as const)
            .map(
                (k) => `<feDisplacementMap in="frost" in2="map" scale="${SCALES[k]}" xChannelSelector="R" yChannelSelector="G" result="d${k}" />
        <feColorMatrix in="d${k}" type="matrix" values="${k === 'r' ? '1 0 0 0 0' : '0 0 0 0 0'}  ${k === 'g' ? '0 1 0 0 0' : '0 0 0 0 0'}  ${k === 'b' ? '0 0 1 0 0' : '0 0 0 0 0'}  0 0 0 1 0" result="c${k}" />`,
            )
            .join('\n')}
        <feBlend in="cr" in2="cg" mode="screen" result="rg" />
        <feBlend in="rg" in2="cb" mode="screen" />
    </filter>`;
    document.body.appendChild(svg);
    const filter = svg.querySelector('filter')!;
    const feImage = svg.querySelector('feImage')!;
    let last = '';
    const size = () => {
        const w = Math.round(box.offsetWidth);
        const h = Math.round(box.offsetHeight);
        const key = `${w}x${h}`;
        if (key === last || !w || !h) return;
        last = key;
        for (const el of [filter, feImage]) {
            el.setAttribute('x', '0');
            el.setAttribute('y', '0');
            el.setAttribute('width', String(w));
            el.setAttribute('height', String(h));
        }
        feImage.setAttribute('href', displacementMap(w, h));
    };
    size();
    box.classList.add('has-refraction');
    const ro = new ResizeObserver(size);
    ro.observe(box);
    return () => {
        ro.disconnect();
        box.classList.remove('has-refraction');
        svg.remove();
    };
}
