/**
 * Player motion, matched to the reference (ishikawa.co, home-game.js):
 *  - walk only (no free jump): top speed 0.48 u/ms, +0.0018 u/ms² while a key
 *    is held, ×0.82 per 60 fps frame of friction with no input (glide ≈ 44 u),
 *    snap to rest below 0.015 u/ms, and a ≥ 0.12 u/ms pulse on a fresh tap;
 *  - she is glued to the terrain; vertical motion only happens in scripted
 *    seam cinematics (drop / launch / fall) and the discovery hop;
 *  - walk frames swap every 88 ms while |vx| > 0.08 u/ms, restarting at frame 1;
 *  - facing flips instantly; she sits after 8.5 s idle and relaxes after 18 s.
 * Units are world units (900 u = viewport height) and seconds.
 */

export const PHYS = {
    maxSpeed: 480,
    accel: 1800,
    /** Velocity multiplier per 16.67 ms frame with no input. */
    friction: 0.82,
    stopBelow: 15,
    walkAnimAbove: 80,
    tapPulse: 120,
    frameTime: 0.088,
    sitAfter: 8.5,
    chillAfter: 18,
};

export const WALK = ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6'] as const;

export type Player = {
    x: number;
    vx: number;
    facing: 1 | -1;
    /** Extra height above the terrain from scripted motion (units, + up). */
    lift: number;
    walking: boolean;
    walkTime: number;
    idle: number;
    pose: string;
};

export function createPlayer(x: number): Player {
    return { x, vx: 0, facing: 1, lift: 0, walking: false, walkTime: 0, idle: 0, pose: 'stand' };
}

/**
 * One frame of walking. `dir` is the held direction (-1/0/1), `pulse` a fresh tap.
 * Returns true if she is pushing against a bound.
 */
export function stepWalk(p: Player, dir: number, pulse: number, dt: number, minX: number, maxX: number, speedCap = PHYS.maxSpeed) {
    if (dir !== 0) {
        p.vx += dir * PHYS.accel * dt;
        if (pulse === dir) p.vx = dir > 0 ? Math.max(p.vx, PHYS.tapPulse) : Math.min(p.vx, -PHYS.tapPulse);
        p.vx = Math.max(-speedCap, Math.min(speedCap, p.vx));
        p.facing = dir > 0 ? 1 : -1;
        p.idle = 0;
    } else {
        p.vx *= Math.pow(PHYS.friction, dt / (1 / 60));
        if (Math.abs(p.vx) < PHYS.stopBelow) p.vx = 0;
        if (p.vx === 0) p.idle += dt;
    }
    p.x += p.vx * dt;
    let blocked = false;
    if (p.x < minX) {
        p.x = minX;
        blocked = p.vx < 0;
        p.vx = 0;
    } else if (p.x > maxX) {
        p.x = maxX;
        blocked = p.vx > 0;
        p.vx = 0;
    }

    const walking = Math.abs(p.vx) > PHYS.walkAnimAbove;
    if (walking && !p.walking) p.walkTime = 0;
    p.walking = walking;
    if (walking) {
        p.walkTime += dt;
        p.pose = WALK[Math.floor(p.walkTime / PHYS.frameTime) % WALK.length];
    } else {
        p.pose = p.idle > PHYS.chillAfter ? 'sitChill' : p.idle > PHYS.sitAfter ? 'sit' : 'stand';
    }
    return blocked;
}

/** Frame-independent lerp factor for a per-60fps-frame fraction f. */
export const lerpK = (f: number, dt: number) => 1 - Math.pow(1 - f, dt / (1 / 60));
export const smoothstep = (t: number) => {
    const x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
};
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
