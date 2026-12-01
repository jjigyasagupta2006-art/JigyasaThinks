import { CAMERA, HALL, INPUT, MOTION } from './config';
import { angles, behind, focusPose, framePoint, layoutWorks, overviewPose, project, viewMatrix, type Cam, type Frame, type Pose } from './geometry';
import type { Work } from './projects';

/**
 * The gallery runtime: camera state, motion, input, and drawing.
 *
 * The 3D view is plain CSS: the world element carries the camera's view matrix
 * and the container's `perspective` gives the camera's field of view, so each
 * work is a real <img> in 3D space. Labels, the selection outline and the case
 * study links are drawn over it by projecting the frame corners with the same
 * matrix (as the reference does over its WebGL canvas).
 *
 * State: `focus` is −1 for the wide view (hall only) or the index of the work in
 * focus. Motion, input rules and numbers follow the reference (see config.ts).
 */

export type GalleryDom = {
    /** The whole gallery room: wheel and drag work anywhere on it. */
    input: HTMLElement;
    /** The 3D stage (measured for the viewport size). */
    stage: HTMLElement;
    viewport: HTMLElement;
    world: HTMLElement;
    frames: () => (HTMLElement | null)[];
    labels: () => (HTMLElement | null)[];
    chips: () => (HTMLElement | null)[];
    selection: SVGPolygonElement;
    hover: SVGPolygonElement;
    handles: SVGRectElement[];
    badge: HTMLElement | null;
};

export type GalleryEvents = {
    /** The work in focus changed (−1 = wide view). */
    onFocus(index: number): void;
    /** Open a work's case study. */
    onOpen(index: number): void;
    /** Hall (false) or one flat row (true). */
    onMode(row: boolean): void;
};

export type GalleryOptions = { reducedMotion: boolean; arrive: boolean };

const shortAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const PX = 'px';

export function createGallery(dom: GalleryDom, works: Work[], ev: GalleryEvents, opts: GalleryOptions) {
    const n = works.length;
    const reduce = opts.reducedMotion;

    // ------------------------------------------------------------ view setup
    let vw = 0;
    let vh = 0;
    let aspect = 1;
    let row = false;
    let fov = CAMERA.fovWide;
    let P = 1000;
    /** CSS pixels per metre: chosen so a work in focus is drawn at about 1:1 (sharp). */
    let S = 100;
    let frames: Frame[] = [];
    let z0 = 0;
    let centre = 0;

    function measure() {
        vw = dom.stage.clientWidth || window.innerWidth;
        vh = dom.stage.clientHeight || window.innerHeight;
        aspect = vw / vh;
        row = aspect < CAMERA.rowAspect;
        fov = row ? CAMERA.fovTall : CAMERA.fovWide;
        P = vh / 2 / Math.tan((fov * Math.PI) / 360);
        S = row ? vw * 0.25 : vh * 0.21;
        const lay = layoutWorks(n, row);
        frames = lay.frames;
        z0 = lay.z0;
        centre = lay.centre;
        dom.viewport.style.perspective = P.toFixed(2) + PX;
        // Hang each work: size and place it once; only the camera moves after this.
        const els = dom.frames();
        frames.forEach((f, i) => {
            const el = els[i];
            if (!el) return;
            const w = f.w * S;
            const h = f.h * S;
            el.style.width = w.toFixed(2) + PX;
            el.style.height = h.toFixed(2) + PX;
            el.style.marginLeft = (-w / 2).toFixed(2) + PX;
            el.style.marginTop = (-h / 2).toFixed(2) + PX;
            // Margin around artwork shown whole (posters), as a share of the frame's height.
            el.style.setProperty('--mat', (h * (works[i]?.fit.inset ?? 0)).toFixed(2) + PX);
            el.style.transform = `translate3d(${(f.c[0] * S).toFixed(2)}px, ${(-f.c[1] * S).toFixed(2)}px, ${(f.c[2] * S).toFixed(2)}px) rotateY(${f.rot.toFixed(5)}rad)`;
        });
    }

    // ------------------------------------------------------------ state
    let focus = -1;
    const cam: Cam = { x: 0, y: HALL.eye, z: 10, yaw: 0, pitch: 0 };
    const tgt: Cam = { ...cam };
    const off = { yaw: 0, pitch: 0 };
    let hopT = 1;
    const opacity = new Array(n).fill(1);
    let hoverIdx = -1;
    let active = true;

    /** The resting view: the wide view in the hall, the centre work in the row. */
    const home = () => (row ? centre : -1);

    function poseFor(i: number): Pose {
        if (i < 0) return overviewPose(z0);
        return focusPose(frames[i], { vw, vh, P, row });
    }

    function setView() {
        const o = poseFor(focus);
        const a = angles(o);
        tgt.x = o.p[0];
        tgt.y = o.p[1];
        tgt.z = o.p[2];
        tgt.yaw = a.yaw;
        tgt.pitch = a.pitch;
        wake();
    }

    function snapTo(o: Pose) {
        const a = angles(o);
        cam.x = o.p[0];
        cam.y = o.p[1];
        cam.z = o.p[2];
        cam.yaw = a.yaw;
        cam.pitch = a.pitch;
    }

    function focusStop(i: number) {
        if (i === focus) {
            setView();
            return;
        }
        // Moving from one work to another: the camera leans back mid-move (not from the wide view).
        if (i >= 0 && focus >= 0 && !row && !reduce) hopT = 0;
        focus = i;
        off.yaw = 0;
        off.pitch = 0;
        restartVideo(i);
        setView();
        ev.onFocus(focus);
    }

    /** Walk the hall: 0 → n−1, then back to the wide view (the row wraps round). */
    function step(d: number) {
        if (!n) return;
        if (row) {
            focusStop((((focus < 0 ? centre : focus) + d) % n + n) % n);
            return;
        }
        if (d > 0 && focus === n - 1) {
            focusStop(home());
            return;
        }
        const i = clamp(focus + d, -1, n - 1);
        if (i !== focus) focusStop(i);
    }

    // ------------------------------------------------------------ video for works that have one
    const videos = new Map<number, HTMLVideoElement | null>();
    const videoOf = (i: number) => {
        if (!videos.has(i)) videos.set(i, dom.frames()[i]?.querySelector('video') ?? null);
        return videos.get(i) ?? null;
    };
    function restartVideo(i: number) {
        for (let k = 0; k < n; k++) {
            const v = videoOf(k);
            if (v && k !== i && !v.paused) {
                v.pause();
                v.dataset.on = 'false';
            }
        }
        const v = i >= 0 ? videoOf(i) : null;
        if (!v || reduce) return;
        const start = works[i].motion?.start ?? 0;
        const begin = () => {
            try {
                v.currentTime = start;
            } catch {
                /* not seekable yet */
            }
        };
        if (!v.src && v.dataset.src) {
            v.src = v.dataset.src;
            v.addEventListener('loadedmetadata', begin, { once: true });
        } else begin();
        // Shown only once a frame at the start point is ready, so the still never blinks.
        v.addEventListener('seeked', () => {
            if (focus === i) v.dataset.on = 'true';
        }, { once: true });
        if (v.readyState >= 2 && Math.abs(v.currentTime - start) < 0.05) v.dataset.on = 'true';
        void v.play().catch(() => {});
    }

    // ------------------------------------------------------------ drawing
    let running = false;
    let raf = 0;
    let last = 0;
    let arriveT = opts.arrive && !reduce ? 0 : 1;
    /** Last drawn screen corners of each work (null when any corner is behind the camera). */
    const quads: (number[][] | null)[] = [];

    function draw() {
        const hop = hopT < 1 ? MOTION.hop * Math.pow(Math.sin(Math.PI * hopT), 2) : 0;
        const cp = Math.cos(cam.pitch);
        const render: Cam = {
            x: cam.x + Math.sin(cam.yaw) * cp * hop,
            y: cam.y - Math.sin(cam.pitch) * hop,
            z: cam.z + Math.cos(cam.yaw) * cp * hop,
            yaw: cam.yaw,
            pitch: cam.pitch,
        };
        const m = viewMatrix(render, P, S);
        dom.world.style.transform = `matrix3d(${m.map((v) => +v.toFixed(6)).join(',')})`;
        if (arriveT < 1) dom.viewport.style.opacity = Math.min(1, arriveT * 1.8).toFixed(3);
        else if (dom.viewport.style.opacity) dom.viewport.style.opacity = '';

        const ox = vw / 2;
        const oy = vh / 2;
        const near = CAMERA.near * S;
        const els = dom.frames();
        const labels = dom.labels();
        const chips = dom.chips();
        let selPts: number[][] | null = null;
        let hoverPts: number[][] | null = null;
        quads.length = 0;
        for (let i = 0; i < n; i++) {
            const f = frames[i];
            const el = els[i];
            const hw = (f.w * S) / 2;
            const hh = (f.h * S) / 2;
            // Corners: bottom-left, bottom-right, top-right, top-left (as in the reference).
            const pts = [
                project(m, P, ox, oy, framePoint(f, S, -hw, hh)),
                project(m, P, ox, oy, framePoint(f, S, hw, hh)),
                project(m, P, ox, oy, framePoint(f, S, hw, -hh)),
                project(m, P, ox, oy, framePoint(f, S, -hw, -hh)),
            ];
            const inFront = pts.every((q) => q.depth > near);
            const allBehind = pts.every((q) => q.depth <= near);
            if (el) {
                const vis = allBehind ? 'hidden' : 'visible';
                if (el.style.visibility !== vis) el.style.visibility = vis;
                el.style.opacity = opacity[i] >= 0.999 ? '' : opacity[i].toFixed(3);
            }
            const p = inFront ? pts.map((q) => [q.x, q.y]) : null;
            quads.push(p);
            const sel = i === focus;
            const label = labels[i];
            if (label) {
                // Only the work in focus shows its name; the wide view shows none.
                const show = sel && !!p;
                if (label.hidden === show) label.hidden = !show;
                if (show && p) {
                    const a = Math.atan2(p[2][1] - p[3][1], p[2][0] - p[3][0]);
                    // Along the frame's top edge and never wider than the frame: a long name wraps
                    // onto a second line (upwards) rather than run past the frame or the screen.
                    let x = p[3][0];
                    let room = Math.hypot(p[2][0] - p[3][0], p[2][1] - p[3][1]);
                    if (Math.abs(a) < 0.02) {
                        x = clamp(x, 8, Math.max(8, vw - 8 - Math.min(room, 160)));
                        room = Math.min(room, vw - 8 - x);
                    }
                    label.style.maxWidth = Math.max(96, room).toFixed(0) + PX;
                    label.style.transform = `translate(${x.toFixed(1)}px, ${p[3][1].toFixed(1)}px) rotate(${a.toFixed(4)}rad) translateY(-100%)`;
                }
            }
            const chip = chips[i];
            if (chip) {
                // The action button belongs to the focused view only.
                const on = sel && !!p && !!works[i].link;
                if (on !== (chip.dataset.on === 'true')) chip.dataset.on = on ? 'true' : 'false';
                if (p) chip.style.transform = `translate(${p[0][0].toFixed(1)}px, ${(p[0][1] + 9).toFixed(1)}px) rotate(${Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]).toFixed(4)}rad)`;
            }
            if (sel && p) selPts = p;
            else if (i === hoverIdx && p) hoverPts = p;
        }
        dom.selection.setAttribute('points', selPts ? selPts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ') : '');
        dom.hover.setAttribute('points', hoverPts ? hoverPts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ') : '');
        dom.handles.forEach((h, k) => {
            if (selPts) {
                h.style.display = 'block';
                h.setAttribute('x', (selPts[k][0] - 4.5).toFixed(1));
                h.setAttribute('y', (selPts[k][1] - 4.5).toFixed(1));
            } else h.style.display = 'none';
        });
        if (dom.badge) {
            if (selPts) {
                dom.badge.hidden = false;
                // At the selection's bottom-right corner, but always inside the window.
                const bw = dom.badge.offsetWidth || 80;
                const bx = Math.min(selPts[1][0] + 6, vw - bw - 8);
                const by = Math.min(selPts[1][1] + 6, vh - 120);
                dom.badge.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px)`;
            } else dom.badge.hidden = true;
        }
    }

    function tick(now: number) {
        const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
        last = now;
        if (arriveT < 1) arriveT = Math.min(1, arriveT + dt / 0.9);
        const k = reduce ? 1 : 1 - Math.exp(-dt * MOTION.ease);
        cam.x += (tgt.x - cam.x) * k;
        cam.y += (tgt.y - cam.y) * k;
        cam.z += (tgt.z - cam.z) * k;
        const dy = shortAngle(tgt.yaw + off.yaw - cam.yaw);
        cam.yaw += dy * k;
        cam.pitch += (tgt.pitch + off.pitch - cam.pitch) * k;
        if (hopT < 1) hopT = Math.min(1, hopT + dt / MOTION.hopTime);
        const kf = reduce ? 1 : 1 - Math.exp(-dt * MOTION.fadeEase);
        let fading = false;
        for (let i = 0; i < n; i++) {
            const want = focus >= 0 && i !== focus ? MOTION.dimOpacity : 1;
            if (Math.abs(opacity[i] - want) > 0.002) {
                opacity[i] += (want - opacity[i]) * kf;
                fading = true;
            } else opacity[i] = want;
        }
        draw();
        const still =
            Math.abs(tgt.x - cam.x) < 1e-4 &&
            Math.abs(tgt.y - cam.y) < 1e-4 &&
            Math.abs(tgt.z - cam.z) < 1e-4 &&
            Math.abs(dy) < 1e-5 &&
            Math.abs(tgt.pitch + off.pitch - cam.pitch) < 1e-5 &&
            hopT >= 1 &&
            !fading &&
            arriveT >= 1;
        if (still) {
            running = false;
            return;
        }
        raf = requestAnimationFrame(tick);
    }

    function wake() {
        if (running) return;
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
    }

    // ------------------------------------------------------------ input: wheel / trackpad
    // One step per gesture: a gesture ends after a short pause, so a trackpad's
    // momentum never walks past more than one work. A fresh, stronger flick
    // during the momentum counts as a new gesture.
    let wheelLast = 0;
    let wheelStepAt = -Infinity;
    let wheelMag = 0;
    let wheelUsed = false;
    function onWheel(e: WheelEvent) {
        if (!active || !n) return;
        e.preventDefault();
        // Time the gesture by when each event was produced, not when it was handled, so a
        // busy moment on the page can't fake a pause and split one swipe into two steps.
        const now = e.timeStamp || performance.now();
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vh : 1;
        const dx = e.deltaX * unit;
        const dy = e.deltaY * unit;
        const mag = Math.abs(dx) + Math.abs(dy);
        const fresh = now - wheelLast > INPUT.wheelGap || (mag > wheelMag * 1.8 + 8 && now - wheelStepAt > INPUT.wheelInterval);
        wheelLast = now;
        wheelMag = mag;
        if (fresh) wheelUsed = false;
        if (wheelUsed || mag < INPUT.wheelMin || now - wheelStepAt < INPUT.wheelInterval) return;
        wheelUsed = true;
        wheelStepAt = now;
        const d = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
        step(d > 0 ? 1 : -1);
    }

    // ------------------------------------------------------------ input: pointer
    type Down = { x: number; y: number; lx: number; ly: number; moved: number; touch: boolean; pan: boolean; vx: number; wpp: number; id: number };
    let down: Down | null = null;
    let dragged = false;

    const rowXs = () => frames.map((f) => f.c[0]);

    function onPointerDown(e: PointerEvent) {
        if (!active || e.button > 0) return;
        if ((e.target as Element).closest?.('[data-no-drag]')) return;
        down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, touch: e.pointerType !== 'mouse', pan: false, vx: 0, wpp: 0, id: e.pointerId };
        dragged = false;
    }

    function onPointerMove(e: PointerEvent) {
        if (!down || e.pointerId !== down.id) return;
        const dx = e.clientX - down.lx;
        const dy = e.clientY - down.ly;
        down.lx = e.clientX;
        down.ly = e.clientY;
        down.moved = Math.max(down.moved, Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y));
        if (down.moved < INPUT.clickSlop) return;
        if (!dragged) {
            dragged = true;
            dom.input.dataset.drag = 'true';
            try {
                dom.input.setPointerCapture(e.pointerId);
            } catch {
                /* pointer already gone */
            }
        }
        if (!down.touch) {
            // Mouse: look around.
            off.yaw = clamp(off.yaw + dx * MOTION.lookSpeed, -MOTION.lookYaw, MOTION.lookYaw);
            off.pitch = clamp(off.pitch + dy * MOTION.lookSpeed, -MOTION.lookPitch, MOTION.lookPitch);
            wake();
        } else if (row) {
            // Finger on the row: it slides with the finger, one to one.
            const xs = rowXs();
            const wpp = (2 * Math.abs(cam.z - HALL.rowZ) * Math.tan((fov * Math.PI) / 360) * aspect) / vw;
            tgt.x = clamp(tgt.x - dx * wpp, xs[0] - 2, xs[xs.length - 1] + 2);
            cam.x = tgt.x;
            down.vx = down.vx * 0.6 + dx * 0.4;
            down.wpp = wpp;
            down.pan = true;
            wake();
        }
    }

    function onPointerUp(e: PointerEvent) {
        if (!down || e.pointerId !== down.id) return;
        const d = down;
        down = null;
        delete dom.input.dataset.drag;
        if (!dragged) return; // a click: the frame's own click handler takes it
        const sx = e.clientX - d.x;
        const sy = e.clientY - d.y;
        if (d.pan) {
            // Let go: settle on the work the row was heading for.
            const xs = rowXs();
            const aim = tgt.x - d.vx * d.wpp * 10;
            let best = 0;
            let bd = Infinity;
            xs.forEach((x, k) => {
                const q = Math.abs(x - aim);
                if (q < bd) {
                    bd = q;
                    best = k;
                }
            });
            if (best === focus && Math.abs(sx) > INPUT.rowSwipe) best = clamp(best + (sx < 0 ? 1 : -1), 0, n - 1);
            if (best === focus) setView();
            else focusStop(best);
        } else if (d.touch && Math.abs(sx) > INPUT.swipe && Math.abs(sx) > Math.abs(sy) * 1.3) {
            step(sx < 0 ? 1 : -1);
        }
        // The click that follows a drag must not select anything.
        window.setTimeout(() => (dragged = false), 0);
    }

    function onPointerCancel() {
        down = null;
        dragged = false;
        delete dom.input.dataset.drag;
    }

    // ------------------------------------------------------------ resize
    function onResize() {
        const wasRow = row;
        measure();
        if (row !== wasRow) {
            if (row && focus < 0) focus = centre;
            hopT = 1;
            ev.onMode(row);
            ev.onFocus(focus);
            snapTo(poseFor(focus));
        }
        setView();
        draw();
    }

    // ------------------------------------------------------------ boot
    measure();
    focus = home();
    {
        const o = poseFor(focus);
        snapTo(arriveT < 1 ? behind(o, CAMERA.entryBack) : o);
        setView();
        draw();
    }
    ev.onMode(row);
    ev.onFocus(focus);

    dom.input.addEventListener('wheel', onWheel, { passive: false });
    dom.input.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('resize', onResize);

    return {
        next: () => active && step(1),
        prev: () => active && step(-1),
        /** Back to the resting view (wide view in the hall). */
        back: () => active && focusStop(home()),
        /** Step up to a work. */
        focus: (i: number) => active && i >= 0 && i < n && focusStop(i),
        /**
         * Enter / click on a work: step up to it, or open its case study if it is
         * already in focus. With no work given (Enter from the wide view), the
         * centre work comes into focus.
         */
        activate(i: number) {
            if (!active) return;
            if (dragged) {
                dragged = false;
                return;
            }
            if (i < 0) i = focus >= 0 ? focus : centre;
            if (i !== focus) focusStop(i);
            else if (works[i].link) ev.onOpen(i);
        },
        setHover(i: number) {
            if (hoverIdx === i) return;
            hoverIdx = i;
            if (!running) draw();
        },
        setActive(on: boolean) {
            active = on;
            if (!on) {
                down = null;
                dragged = false;
                delete dom.input.dataset.drag;
            }
        },
        /**
         * Play the arrival again: the works fade in as the camera eases in from a
         * little behind its resting pose (used when coming back from About).
         */
        arrive() {
            if (reduce) return;
            arriveT = 0;
            snapTo(behind(poseFor(focus), CAMERA.entryBack));
            setView();
            draw();
        },
        focusIndex: () => focus,
        centreIndex: () => centre,
        isRow: () => row,
        /** For tests: camera, target, focus and mode. */
        state: () => ({ focus, row, centre, n, cam: { ...cam }, tgt: { ...tgt }, off: { ...off }, settled: !running, fov, S, P }),
        /** For tests: each work's corners on screen (bottom-left, bottom-right, top-right, top-left). */
        quads: () => quads.map((q) => (q ? q.map((v) => [...v]) : null)),
        dispose() {
            cancelAnimationFrame(raf);
            running = false;
            dom.input.removeEventListener('wheel', onWheel);
            dom.input.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            window.removeEventListener('pointercancel', onPointerCancel);
            window.removeEventListener('resize', onResize);
            videos.forEach((v) => v?.pause());
        },
    };
}

export type GalleryEngine = ReturnType<typeof createGallery>;
