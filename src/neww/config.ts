/**
 * Gallery configuration for /neww. Every number marked "reference" was measured
 * from alimdesigner.com/#works (its scene script and live Three.js scene), so the
 * hall, camera and motion match it; the rest are this site's own choices.
 * Change values here to retune the gallery without touching the engine.
 */

/** The hall, in metres. */
export const HALL = {
    /** Wall to wall (reference). */
    width: 10,
    /**
     * One identical 16:9 landscape frame for all works: 3.7 m × 2.08 m, so the
     * reference's 1.3 m gap stays between neighbours at the 5 m spacing below.
     */
    frameHeight: 2.08,
    frameRatio: 16 / 9,
    /** Height of each frame's centre (reference). */
    frameY: 2.2,
    /** Depth of the nearest frame's centre on each wall (m). */
    firstCentre: 4.9,
    /** Centre-to-centre spacing along each wall (m). */
    pitch: 5,
    /** The far wall (the centre work) lies this far beyond the deepest side frame's centre (m). */
    farBeyond: 4.7,
    /** Phones / portrait screens: gap between neighbours in the single row (reference). */
    gap: 1.3,
    /** Camera eye height (reference). */
    eye: 1.7,
    /** Wide view: the camera stands this far in front of the entrance (reference: 3). */
    overviewZ: 3.6,
    /** Wide view: height of the point it looks at on the far wall (reference). */
    overviewLookY: 2.1,
    /** Phones / portrait screens: the works hang in one flat row this deep (reference). */
    rowZ: -8,
};

export const CAMERA = {
    /** Vertical field of view (reference: 44°, or 62° on screens taller than wide). */
    fovWide: 44,
    fovTall: 62,
    /** Below this width/height ratio the works hang in one row (reference: 0.9). */
    rowAspect: 0.9,
    /** Near clip, in metres (reference). */
    near: 0.3,
    /**
     * Focus framing, as in the reference's focused view: the work in focus fills
     * this share of the screen width, so about 0.55 m of each neighbour on the same
     * wall still shows at the left and right edges (dimmed).
     */
    focusWidth: 0.5,
    /** …but never less or more than these shares of the screen height. */
    focusHeightMin: 0.4,
    focusHeightMax: 0.62,
    /** Its centre sits this share of the screen height above the middle (reference: 0.037). */
    focusRise: 0.035,
    /** Room kept clear (px) above a work in focus for the top bar and its name, and below it for its button and the toolbar. */
    focusClearTop: 56,
    focusClearBottom: 102,
    /** Phones / portrait screens (one row): the work in focus fills 1/1.07 of the width (reference). */
    fitWidthTall: 1.07,
    /** Farthest the camera may stand from a side-wall frame (reference: hall width − 1.4). */
    maxDistSide: 8.6,
    maxDistFar: 30,
    /** Arrival: the camera starts this far behind the wide view and glides in (reference). */
    entryBack: 3.5,
};

export const MOTION = {
    /** Camera easing per second: k = 1 − e^(−ease·dt) (reference). */
    ease: 3.2,
    /** Opacity easing for the works not in focus (reference). */
    fadeEase: 4.5,
    /** Works not in focus dim to this while one is in focus (reference). */
    dimOpacity: 0.4,
    /** Between two works the camera leans back this far mid-move (m), over this long (s) (reference). */
    hop: 0.75,
    hopTime: 1.15,
    /** Mouse drag looks around up to these angles (rad), at this rate (rad/px) (reference). */
    lookYaw: 0.55,
    lookPitch: 0.5,
    lookSpeed: 0.0035,
};

export const INPUT = {
    /** Wheel events smaller than this (|dx| + |dy|) are ignored (reference). */
    wheelMin: 18,
    /** A pause this long (ms) ends a wheel gesture; one gesture moves one work. */
    wheelGap: 180,
    /** Never two wheel steps closer than this (ms). */
    wheelInterval: 380,
    /** Pointer movement (px) below which a press is a click (reference). */
    clickSlop: 8,
    /** Touch swipe needed to step (px) (reference). */
    swipe: 48,
    /** Row mode: a release this far (px) always moves on (reference). */
    rowSwipe: 56,
};

/** For reference: the CSS (neww.css) holds the live values. */
export const COLORS = {
    /** Pure white gallery. */
    canvas: '#FFFFFF',
    /** A frame's own colour, seen around artwork that does not fill it (no shadows). */
    frameFill: '#F3F3F3',
    /** Her main site's dark pink: selection, active states, accents. */
    accent: '#B83757',
};
