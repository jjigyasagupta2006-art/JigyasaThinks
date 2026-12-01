import { lerpK } from './player';

/**
 * Follow camera, matched to the reference: 900 u always fill the viewport
 * height (scale = innerHeight / 900); horizontally it keeps her feet at 42% of
 * the width with a frame-independent lerp of 0.075 per 60 fps frame (no dead
 * zone, no look-ahead, so she drifts ahead while walking and settles back);
 * vertically it follows the terrain under her (0.34 while moving, 0.095 idle,
 * 0.13 in cinematics) with the ground about 79% down the screen.
 */

export const CAMERA = {
    anchor: 0.42,
    fX: 0.075,
    fXCine: 0.11,
    fYMove: 0.34,
    fYIdle: 0.095,
    fYCine: 0.13,
    groundFrac: 0.79,
};

export type Camera = { x: number; h: number };

export function stepCamera(cam: Camera, targetX: number, targetH: number, dt: number, moving: boolean, cinematic: boolean) {
    cam.x += (targetX - cam.x) * lerpK(cinematic ? CAMERA.fXCine : CAMERA.fX, dt);
    cam.h += (targetH - cam.h) * lerpK(cinematic ? CAMERA.fYCine : moving ? CAMERA.fYMove : CAMERA.fYIdle, dt);
}
