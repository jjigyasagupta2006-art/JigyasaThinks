import { CAMERA, HALL } from './config';

/**
 * Hall geometry and camera maths, in metres, with y pointing up (as in the
 * reference). Rendering converts to CSS pixels (y down) with a scale S.
 */

export type V3 = [number, number, number];

export type Frame = {
    i: number;
    /** Centre (m). */
    c: V3;
    /** Rotation about the vertical axis: +90° faces right (left wall), −90° faces left. */
    rot: number;
    w: number;
    h: number;
    /** Unit normal (the side the work faces). */
    n: V3;
    /** Farthest the camera may stand from it (m). */
    maxd: number;
};

export type Pose = { p: V3; l: V3 };
export type Cam = { x: number; y: number; z: number; yaw: number; pitch: number };

function frame(i: number, c: V3, rot: number, w: number, h: number, maxd: number): Frame {
    return { i, c, rot, w, h, n: [Math.sin(rot), 0, Math.cos(rot)], maxd };
}

/**
 * Hang the works. Every work gets the same 16:9 frame. Hall: the first half go
 * down the left wall, the middle one closes the hall on the far wall, the rest
 * come back up the right wall (the last one nearest the entrance); both walls use
 * the same spacing, mirrored, so their frames lead to one vanishing point.
 * Row: one flat line, left to right.
 */
export function layoutWorks(n: number, row: boolean) {
    const centre = Math.floor((n - 1) / 2);
    const H = HALL.frameHeight;
    const W = H * HALL.frameRatio;
    const frames: Frame[] = new Array(n);
    let z0 = HALL.rowZ;
    if (row) {
        let cur = 0;
        for (let i = 0; i < n; i++) {
            frames[i] = frame(i, [cur + W / 2, HALL.frameY, HALL.rowZ], 0, W, H, CAMERA.maxDistFar);
            cur += W + HALL.gap;
        }
    } else {
        const depth = (k: number) => -(HALL.firstCentre + k * HALL.pitch);
        for (let i = 0; i < centre; i++) {
            frames[i] = frame(i, [-HALL.width / 2, HALL.frameY, depth(i)], Math.PI / 2, W, H, CAMERA.maxDistSide);
        }
        for (let i = n - 1; i > centre; i--) {
            frames[i] = frame(i, [HALL.width / 2, HALL.frameY, depth(n - 1 - i)], -Math.PI / 2, W, H, CAMERA.maxDistSide);
        }
        const deepest = Math.max(centre, n - 1 - centre) - 1;
        z0 = depth(Math.max(0, deepest)) - HALL.farBeyond;
        // The far wall: the same frame as every other work, at the end of the hall.
        frames[centre] = frame(centre, [0, HALL.frameY, z0], 0, W, H, CAMERA.maxDistFar);
    }
    return { frames, z0, centre };
}

/** The screen: size (px), CSS perspective P (px) and layout mode. */
export type View = { vw: number; vh: number; P: number; row: boolean };

/**
 * Where a work in focus is drawn: its height on screen and the screen y of its
 * centre (px). It fills CAMERA.focusWidth of the width (1/1.07 in the row),
 * within the height limits, and sits a little above the middle, clear of the bars.
 */
export function focusBox(f: Frame, v: View) {
    const byWidth = (v.row ? v.vw / CAMERA.fitWidthTall : v.vw * CAMERA.focusWidth) * (f.h / f.w);
    const room = Math.max(40, v.vh - CAMERA.focusClearTop - CAMERA.focusClearBottom);
    const h = Math.min(Math.max(byWidth, v.row ? 0 : CAMERA.focusHeightMin * v.vh), CAMERA.focusHeightMax * v.vh, room);
    const yc = Math.min(Math.max(v.vh / 2 - CAMERA.focusRise * v.vh, CAMERA.focusClearTop + h / 2), v.vh - CAMERA.focusClearBottom - h / 2);
    return { h, yc };
}

/**
 * Standing square in front of a frame and looking straight at it (no tilt), so
 * the work in focus is drawn perfectly straight: level top and bottom edges,
 * upright sides. The camera's height places the frame where focusBox wants it.
 */
export function focusPose(f: Frame, v: View): Pose {
    const { h, yc } = focusBox(f, v);
    const d = Math.min(f.maxd, (f.h * v.P) / h);
    const y = f.c[1] - ((v.vh / 2 - yc) * d) / v.P;
    return { p: [f.c[0] + f.n[0] * d, y, f.c[2] + f.n[2] * d], l: [f.c[0], y, f.c[2]] };
}

/** The wide view: before the entrance, looking down the hall at the far wall. */
export function overviewPose(z0: number): Pose {
    return { p: [0, HALL.eye, HALL.overviewZ], l: [0, HALL.overviewLookY, z0] };
}

/** A few metres behind a pose, looking the same way (the arrival starts here). */
export function behind(o: Pose, back: number): Pose {
    const dx = o.l[0] - o.p[0];
    const dz = o.l[2] - o.p[2];
    const len = Math.hypot(dx, dz) || 1;
    return { p: [o.p[0] - (dx / len) * back, o.p[1], o.p[2] - (dz / len) * back], l: o.l };
}

/** Yaw (left is positive) and pitch (up is positive) of a pose (reference `angles`). */
export function angles(o: Pose) {
    const dx = o.l[0] - o.p[0];
    const dy = o.l[1] - o.p[1];
    const dz = o.l[2] - o.p[2];
    return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
}

/**
 * CSS view matrix (column-major, for matrix3d) for a camera at `cam` (metres,
 * y up), applied to world points in CSS pixels (y down) at S px per metre.
 * After it, the camera sits at the CSS eye (0, 0, P) looking toward −z, so the
 * container's `perspective: P` gives exactly the camera's field of view.
 *
 * Derivation: camera rotation R = Ry(yaw)·Rx(pitch); with F = diag(1, −1, 1)
 * flipping between y-up and CSS y-down, the map is F·Rᵀ·F·p − F·Rᵀ·c + (0, 0, P).
 */
export function viewMatrix(cam: Cam, P: number, S: number): number[] {
    const cy = Math.cos(cam.yaw);
    const sy = Math.sin(cam.yaw);
    const cp = Math.cos(cam.pitch);
    const sp = Math.sin(cam.pitch);
    // A = F·Rᵀ·F
    const a00 = cy, a01 = 0, a02 = -sy;
    const a10 = -sy * sp, a11 = cp, a12 = -cy * sp;
    const a20 = sy * cp, a21 = sp, a22 = cy * cp;
    const x = cam.x * S, y = cam.y * S, z = cam.z * S;
    const r0 = cy * x - sy * z;
    const r1 = sy * sp * x + cp * y + cy * sp * z;
    const r2 = sy * cp * x - sp * y + cy * cp * z;
    const t0 = -r0;
    const t1 = r1;
    const t2 = -r2 + P;
    return [a00, a10, a20, 0, a01, a11, a21, 0, a02, a12, a22, 0, t0, t1, t2, 1];
}

/** A point on a frame (local px, CSS y down, origin at the centre) → world CSS px. */
export function framePoint(f: Frame, S: number, lx: number, ly: number): V3 {
    return [f.c[0] * S + lx * Math.cos(f.rot), -f.c[1] * S + ly, f.c[2] * S - lx * Math.sin(f.rot)];
}

/** World CSS px → screen px. `depth` is the distance in front of the eye (px); ≤ 0 is behind. */
export function project(m: number[], P: number, ox: number, oy: number, p: V3) {
    const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
    const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
    const z = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14];
    const depth = P - z;
    const s = P / depth;
    return { x: ox + x * s, y: oy + y * s, depth };
}
