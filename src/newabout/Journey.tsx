import { useEffect, useRef } from 'react';
import { FIGMA, JOURNEY } from './journeyData';

/**
 * Her journey, built from her own Figma design (journeyData.ts → FIGMA): her hand-drawn path,
 * used exactly (its Bézier points are only moved and scaled, never redrawn), her bow at the
 * start, her markers, and her text and dates where she placed them.
 *
 * Wide screens: the frame at 1:1, centred. Narrow screens: the same path, narrowed into the
 * left gutter and stretched to the text's height (an affine map of its control points, so every
 * curve and bend keeps its order and shape), with each checkpoint's words beside its marker.
 *
 * Scrolling turns the dots into a solid line along the path itself: a mask traced through the path's
 * own measured points reveals the solid pink copy up to the point level with 55% of the screen.
 * (Not stroke-dashoffset: Chrome draws a dash on this path up to ~180 px further than
 * getPointAtLength says, so the line visibly crossed rings before they lit.)
 * A checkpoint lights up when the fill reaches it. Nothing re-renders while scrolling.
 */

const NS = 'http://www.w3.org/2000/svg';

/**
 * Browsers can't use her Figma font (SF Pro Rounded) on the web and fall back to SF Pro, which
 * runs a little wider; so where a line would come out wider than in her design, its letters are
 * drawn a touch closer together until it fits her width (never wider apart, never smaller).
 */
function fitTo(el: HTMLElement | null, target: number) {
    if (!el) return;
    el.style.letterSpacing = '';
    el.style.fontSize = '';
    // Measure the text itself (not its box), so no style rule can hide an overflow.
    const range = document.createRange();
    const measure = () => {
        let widest = 0;
        let chars = 1;
        const lines = [...el.querySelectorAll<HTMLElement>('.jn-ln')];
        for (const l of lines.length ? lines : [el]) {
            range.selectNodeContents(l);
            const text = (l.textContent ?? '').trimEnd();
            const w = range.getBoundingClientRect().width;
            if (w > widest) {
                widest = w;
                chars = Math.max(1, text.length);
            }
        }
        return { widest, chars };
    };
    const { widest, chars } = measure();
    if (widest <= target) return;
    el.style.letterSpacing = `${Math.max(-1.2, (target - widest) / chars).toFixed(3)}px`;
    // Still too wide (a much wider fallback font): a hair smaller as well.
    const after = measure().widest;
    if (after > target) el.style.fontSize = `${((parseFloat(getComputedStyle(el).fontSize) * target) / after).toFixed(2)}px`;
}
const WIDE = 900;
/** The dots' radius, and the least room between a dot and the words beside it. */
const NODE_R = 6.75;
const GAP = 24;

/** Her path data with every point mapped through (x, y) → (ax·x + bx, ay·y + by). */
function mapPath(d: string, ax: number, bx: number, ay: number, by: number) {
    const tok = d.trim().split(/\s+/);
    let out = '';
    let i = 0;
    while (i < tok.length) {
        const c = tok[i++];
        if (c === 'Z') {
            out += ' Z';
            continue;
        }
        const n = c === 'M' ? 1 : 3; // M: one point; C: three
        out += ` ${c}`;
        for (let k = 0; k < n; k++) {
            const x = Number(tok[i++]);
            const y = Number(tok[i++]);
            out += ` ${(ax * x + bx).toFixed(2)} ${(ay * y + by).toFixed(2)}`;
        }
    }
    return out.trim();
}

export default function Journey() {
    const rootRef = useRef<HTMLElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
        const root = rootRef.current!;
        const svg = svgRef.current!;
        const base = svg.querySelector<SVGPathElement>('.jn-base')!;
        const full = svg.querySelector<SVGPathElement>('.jn-full')!;
        const reveal = svg.querySelector<SVGPathElement>('.jn-reveal')!;
        const nodesG = svg.querySelector<SVGGElement>('.jn-nodes')!;
        const stops = [...root.querySelectorAll<HTMLElement>('.jn-stop')];
        const dates = [...root.querySelectorAll<HTMLElement>('.jn-date')];
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const P = FIGMA.path;

        let total = 1;
        let top = 0;
        let samples: { len: number; x: number; y: number }[] = [];
        let nodeLen: number[] = [];
        let nodes: SVGGElement[] = [];

        const refit = () => {
            if (root.clientWidth >= WIDE) {
                FIGMA.stops.forEach((st, i) => {
                    fitTo(stops[i].querySelector<HTMLElement>('.jn-title'), st.titleW + 1);
                    fitTo(stops[i].querySelector<HTMLElement>('.jn-text'), st.text[2]);
                });
            } else {
                root.querySelectorAll<HTMLElement>('.jn-title, .jn-text').forEach((e) => (e.style.letterSpacing = ''));
            }
        };

        const build = () => {
            const W = root.clientWidth;
            const wide = W >= WIDE;
            root.classList.toggle('is-wide', wide);
            let ax: number, bx: number, ay: number, by: number, H: number;
            /** Maps a point in the frame to the section. */
            let fx: (x: number) => number, fy: (y: number) => number;

            refit();
            if (wide) {
                // 1:1, centred; the section starts where her intro ends.
                const ox = (W - FIGMA.frameW) / 2;
                fx = (x) => x + ox;
                fy = (y) => y - FIGMA.introBottom;
                ax = 1;
                ay = 1;
                bx = P.x + ox;
                by = P.y - FIGMA.introBottom;
                FIGMA.stops.forEach((s, i) => {
                    const el = stops[i];
                    // Words keep at least GAP px clear of their dot, on whichever side they sit.
                    const left = s.text[0] < s.marker[0] ? Math.min(s.text[0], s.marker[0] - NODE_R - GAP - s.text[2]) : Math.max(s.text[0], s.marker[0] + NODE_R + GAP);
                    el.style.left = `${fx(left)}px`;
                    el.style.top = `${fy(s.text[1])}px`;
                    el.style.width = `${s.text[2]}px`;
                    const dt = s.date ? dates.find((d) => d.dataset.i === String(i)) : null;
                    if (dt && s.date) {
                        dt.style.left = `${fx(s.date[0])}px`;
                        dt.style.top = `${fy(s.date[1])}px`;
                    }
                });
                H = fy(P.y + P.h) + 60;
            } else {
                // The path narrowed into a 60 px gutter; its height stretched so each checkpoint's words fit.
                ax = 52 / P.w;
                bx = 6;
                const gutter = 84;
                const mk = FIGMA.stops.map((s) => s.marker[1] - P.y); // marker heights along the path (local)
                stops.forEach((el) => {
                    el.style.left = `${gutter}px`;
                    el.style.width = `${W - gutter}px`;
                });
                let k = 0.6;
                stops.forEach((el, i) => {
                    if (i < stops.length - 1) k = Math.max(k, (el.offsetHeight + 56) / (mk[i + 1] - mk[i]));
                });
                ay = k;
                by = 40;
                fx = (x) => ax * (x - P.x) + bx;
                fy = (y) => ay * (y - P.y) + by;
                stops.forEach((el, i) => {
                    // Words start level with the marker (the heading's middle on the marker).
                    el.style.top = `${fy(FIGMA.stops[i].marker[1]) - 12}px`;
                });
                H = by + ay * P.h + 40;
            }
            root.style.height = `${Math.ceil(H)}px`;
            svg.setAttribute('viewBox', `0 0 ${W} ${Math.ceil(H)}`);
            svg.setAttribute('width', String(W));
            svg.setAttribute('height', String(Math.ceil(H)));

            const d = mapPath(P.d, ax, bx, ay, by);
            for (const p of [base, full]) p.setAttribute('d', d);
            total = base.getTotalLength();

            // Her fade at the open end, over the same share of the path's height.
            const yFade = by + ay * P.h * P.fadeFrom;
            const yEnd = by + ay * P.h;
            svg.style.setProperty('--fade', `linear-gradient(#000 ${yFade.toFixed(0)}px, transparent ${yEnd.toFixed(0)}px)`);

            samples = [];
            const N = Math.max(300, Math.round(total / 5));
            for (let i = 0; i <= N; i++) {
                const len = (total * i) / N;
                const pt = base.getPointAtLength(len);
                samples.push({ len, x: pt.x, y: pt.y });
            }
            const markerPts = FIGMA.stops.map((s) => [fx(s.marker[0]), fy(s.marker[1])] as [number, number]);
            nodeLen = markerPts.map(([x, y]) => {
                let best = 0;
                let bd = Infinity;
                for (const smp of samples) {
                    const dd = (smp.x - x) ** 2 + (smp.y - y) ** 2;
                    if (dd < bd) {
                        bd = dd;
                        best = smp.len;
                    }
                }
                return best;
            });
            // Fill the moment the line touches the ring, not when it reaches the centre: step back
            // along the path from the dot's nearest point to where it first enters the ring's edge.
            // (The ring's outer edge plus the line's half-width, measured to half a pixel.)
            const edge = NODE_R + 1.25 + 1;
            nodeLen = nodeLen.map((nl, k) => {
                const [x, y] = markerPts[k];
                let touch = nl;
                for (let l = nl; l >= Math.max(0, nl - 40); l -= 0.5) {
                    const pt = base.getPointAtLength(l);
                    if (Math.hypot(pt.x - x, pt.y - y) > edge) break;
                    touch = l;
                }
                return touch;
            });
            nodesG.replaceChildren();
            // Each dot: a ripple, the ring, and the pink that swells inside it like a bubble when reached.
            nodes = markerPts.map(([x, y], i) => {
                const g = document.createElementNS(NS, 'g');
                g.setAttribute('class', `jn-node-g${JOURNEY[i].when ? '' : ' is-open'}`);
                for (const cls of ['jn-node-ripple', 'jn-node', 'jn-node-fill']) {
                    const c = document.createElementNS(NS, 'circle');
                    c.setAttribute('cx', x.toFixed(1));
                    c.setAttribute('cy', y.toFixed(1));
                    c.setAttribute('r', String(NODE_R));
                    c.setAttribute('class', cls);
                    g.appendChild(c);
                }
                nodesG.appendChild(g);
                return g;
            });
            top = root.getBoundingClientRect().top + scrollY;
        };

        let raf = 0;
        let last = -1;
        // The line travels towards the scroll position rather than jumping there, so however far a
        // wheel or flick scrolls in one go, each dot fills at the frame the moving tip meets its ring.
        let cur = 0;
        const draw = () => {
            raf = 0;
            let goal = total;
            if (!reduced) {
                const target = scrollY + innerHeight * 0.55 - top;
                goal = 0;
                // The exact point between samples, so the tip moves smoothly.
                for (let n = 0; n < samples.length; n++) {
                    const smp = samples[n];
                    if (smp.y > target) {
                        const prev = samples[n - 1];
                        if (prev && smp.y > prev.y) goal = prev.len + ((target - prev.y) / (smp.y - prev.y)) * (smp.len - prev.len);
                        break;
                    }
                    goal = smp.len;
                }
            }
            // Snap on first draw (and after a re-layout); otherwise ease, quickly, towards the goal.
            if (last < 0 || reduced) cur = goal;
            else {
                // At most ~24 px a frame for short distances, so the tip is seen arriving at each dot;
                // long jumps still catch up quickly.
                const diff = goal - cur;
                const step = Math.min(Math.abs(diff) * 0.2, Math.max(24, Math.abs(diff) * 0.08));
                const next = cur + Math.sign(diff) * step;
                // Never step over a ring: stop on its edge for that frame, so it lights at the touch.
                const ring = diff > 0 ? nodeLen.find((nl) => nl > cur && nl < next) : undefined;
                cur = ring ?? next;
            }
            if (Math.abs(goal - cur) < 0.3) cur = goal;
            if (Math.abs(cur - last) >= 0.1) {
                last = cur;
                // The mask: every sample up to the tip, then the tip itself.
                let rd = '';
                for (const smp of samples) {
                    if (smp.len >= cur) break;
                    rd += `${rd ? 'L' : 'M'}${smp.x.toFixed(1)} ${smp.y.toFixed(1)}`;
                }
                if (cur > 0) {
                    const tip = base.getPointAtLength(cur);
                    rd += `${rd ? 'L' : 'M'}${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`;
                }
                reveal.setAttribute('d', rd || 'M0 0');
                nodeLen.forEach((nl, i) => {
                    const on = cur >= nl;
                    stops[i].classList.toggle('is-reached', on);
                    nodes[i]?.classList.toggle('is-reached', on);
                    dates.find((dt) => dt.dataset.i === String(i))?.classList.toggle('is-reached', on);
                });
            }
            if (cur !== goal) raf = requestAnimationFrame(draw);
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(draw);
        };
        let built = '';
        const onResize = () => {
            const key = `${root.clientWidth}`;
            // Re-fit the words always (cheap); redraw the path only when the width changed.
            if (key === built) {
                refit();
                return;
            }
            built = key;
            build();
            last = -1;
            draw();
        };
        onResize();
        let w = root.clientWidth;
        const ro = new ResizeObserver(() => {
            if (root.clientWidth !== w) {
                w = root.clientWidth;
                onResize();
            }
        });
        ro.observe(root);
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);
        // Fit again once fonts and images have settled (widths can change as they load).
        document.fonts?.ready.then(onResize);
        window.addEventListener('load', onResize);
        const again = [300, 1200].map((ms) => window.setTimeout(onResize, ms));
        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onResize);
            window.removeEventListener('load', onResize);
            again.forEach((t) => window.clearTimeout(t));
        };
    }, []);

    return (
        <section className="jn" ref={rootRef} aria-label="My journey">
            <svg className="jn-svg" ref={svgRef} aria-hidden="true" focusable="false">
                <defs>
                    <mask id="jn-progress" maskUnits="userSpaceOnUse">
                        <path className="jn-reveal" />
                    </mask>
                </defs>
                <path className="jn-base" />
                <path className="jn-full" mask="url(#jn-progress)" />
                <g className="jn-nodes" />
            </svg>
            {JOURNEY.map((c, i) =>
                c.when ? (
                    <span key={`d${i}`} className="jn-date" data-i={i} aria-hidden="true">
                        {c.when}
                    </span>
                ) : null,
            )}
            <ol className="jn-stops">
                {JOURNEY.map((c) => (
                    <li key={c.title} className="jn-stop">
                        {c.when && <span className="jn-when">{c.when}</span>}
                        <h3 className="jn-title">{c.title}</h3>
                        {c.text && <Lines className="jn-text" lines={c.text} />}
                    </li>
                ))}
            </ol>
        </section>
    );
}

/** Her exact lines (wide screens), flowing as one paragraph on narrow ones (a line ending in "-" joins without a space). */
export function Lines({ lines, className }: { lines: string[]; className: string }) {
    return (
        <p className={className}>
            {lines.map((l, i) => (
                <span key={i} className="jn-ln">
                    {l}
                    {i < lines.length - 1 && !l.endsWith('-') ? ' ' : ''}
                </span>
            ))}
        </p>
    );
}
