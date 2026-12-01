/**
 * Line-art rig for the /dev girl.
 *
 * Every pose is generated from the same skeleton so proportions and line weight
 * stay identical across states. Poses are rendered as discrete frames (like the
 * reference's frame-by-frame SVG swaps) — nothing is tweened between them.
 *
 * Coordinates: viewBox 0 0 100 140, character faces right (+x), feet on y = GROUND.
 */

export const VIEW_W = 100;
export const VIEW_H = 140;
export const GROUND = 136;
const CX = 50;

const HEAD_R = 8.6;
const NECK = 4;
const TORSO = 28.5;
const THIGH = 16;
const SHIN = 17;
const UPPER_ARM = 11.5;
const FOREARM = 10.5;

export type Leg = { thigh: number; knee: number; foot: number };
export type Arm = { upper: number; elbow: number };

export type PoseParams = {
    /** Torso lean in degrees, + tips the head forward. */
    lean: number;
    /** Near leg (closest to viewer) and far leg: thigh angle from straight down (+ forward), knee bend (+ shin swings back), foot pitch (+ toes down). */
    legN: Leg;
    legF: Leg;
    /** Arms: upper-arm angle from straight down (+ forward), elbow bend (+ forearm swings forward/up). */
    armN: Arm;
    armF: Arm;
    /** Hair: sway streams the tail backward, lift floats it upward (airborne). */
    hairSway: number;
    hairLift: number;
    /** Extra drop of the whole body (units, + down) after ground solve — used for crouch bob. */
    drop?: number;
    /** If false the figure is placed with the hip at a fixed height (airborne poses). */
    grounded?: boolean;
    /** Seated poses put the hip on the ground instead of solving feet. */
    seated?: boolean;
    /** Lily held up near the face instead of at chest height. */
    lilyHigh?: boolean;
};

type P = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const dirDown = (deg: number): P => [Math.sin(rad(deg)), Math.cos(rad(deg))];
const dirUp = (deg: number): P => [Math.sin(rad(deg)), -Math.cos(rad(deg))];
const mul = (a: P, s: number): P => [a[0] * s, a[1] * s];
const f = (n: number) => (Math.round(n * 10) / 10).toString();
const pt = (p: P) => `${f(p[0])},${f(p[1])}`;

/** Rotate a local point (x forward, y down) by deg around origin and translate to o. */
const local = (o: P, deg: number, x: number, y: number): P => {
    const c = Math.cos(rad(deg));
    const s = Math.sin(rad(deg));
    return [o[0] + x * c - y * s, o[1] + x * s + y * c];
};

function legPoints(hip: P, leg: Leg) {
    const knee = add(hip, mul(dirDown(leg.thigh), THIGH));
    const shinAngle = leg.thigh - leg.knee;
    const ankle = add(knee, mul(dirDown(shinAngle), SHIN));
    return { knee, ankle, shinAngle };
}

/** Rounded little shoe, like the reference's closed-curve feet. */
function shoe(ankle: P, pitch: number) {
    const a = local(ankle, pitch, -2.4, 0.4);
    const b = local(ankle, pitch, -2.6, 3.2);
    const c = local(ankle, pitch, 5.2, 3.3);
    const d = local(ankle, pitch, 5.6, 1.6);
    const e = local(ankle, pitch, 1.6, -0.2);
    return `M${pt(a)} L${pt(b)} L${pt(c)} Q${pt(d)} ${pt(e)} Z`;
}

/** Lowest point of a shoe (for ground contact). */
function shoeBottom(ankle: P, pitch: number) {
    return Math.max(local(ankle, pitch, -2.6, 3.2)[1], local(ankle, pitch, 5.2, 3.3)[1]);
}

export type PoseSvg = {
    /** Shapes drawn behind the body (far limbs). */
    back: string[];
    /** Body shapes that occlude what is behind them (filled with the paper colour). */
    body: string[];
    /** Hair mass (filled with ink). */
    hair: string;
    /** Front lines (near limbs, glasses, details). */
    front: string[];
    /** Lily petals (accent). */
    lily: string;
};

export function buildPose(p: PoseParams): PoseSvg {
    // 1) Solve hip position.
    let hip: P = [CX, 0];
    const nTest = legPoints([0, 0], p.legN);
    const fTest = legPoints([0, 0], p.legF);
    if (p.seated) {
        hip = [CX - 7, GROUND - 5];
    } else if (p.grounded === false) {
        hip = [CX, 92];
    } else {
        const lowest = Math.max(shoeBottom(nTest.ankle, p.legN.foot), shoeBottom(fTest.ankle, p.legF.foot));
        hip = [CX, GROUND - lowest];
    }
    hip = add(hip, [0, p.drop ?? 0]);

    // 2) Upper body chain.
    const up = dirUp(p.lean);
    const shoulder = add(hip, mul(up, TORSO));
    const neckTop = add(shoulder, mul(up, NECK));
    const head = add(neckTop, add(mul(up, HEAD_R - 0.5), [0.8, 0]));

    // 3) Legs.
    const hipN = add(hip, [1.4, 0]);
    const hipF = add(hip, [-1.4, 0]);
    const ln = legPoints(hipN, p.legN);
    const lf = legPoints(hipF, p.legF);

    // 4) Arms.
    const armPts = (arm: Arm, sh: P) => {
        const elbow = add(sh, mul(dirDown(arm.upper + p.lean), UPPER_ARM));
        const hand = add(elbow, mul(dirDown(arm.upper + p.lean + arm.elbow), FOREARM));
        return { elbow, hand };
    };
    const shN = add(shoulder, mul(dirDown(p.lean), 2.2));
    const shF = add(shN, [-2.6, 0]);
    const an = armPts(p.armN, shN);
    const af = armPts(p.armF, shF);

    // 5) Dress: A-line from shoulders to a hem that follows the thighs.
    const hemFrontAnchor = (a: Leg, b: Leg, pa: P, pb: P) => {
        const fwd = a.thigh >= b.thigh ? { leg: a, h: pa } : { leg: b, h: pb };
        const back = a.thigh >= b.thigh ? { leg: b, h: pb } : { leg: a, h: pa };
        return { fwd, back };
    };
    const hemLegs = hemFrontAnchor(p.legN, p.legF, hipN, hipF);
    const HEM = 7.2;
    const hemF0 = add(hemLegs.fwd.h, mul(dirDown(hemLegs.fwd.leg.thigh), HEM));
    const hemB0 = add(hemLegs.back.h, mul(dirDown(hemLegs.back.leg.thigh), HEM));
    const hemF = add(hemF0, [7.4, 0.6]);
    const hemB = add(hemB0, [-7.6, 0.6]);
    const shL = local(shoulder, p.lean, -5.2, 1.4);
    const shR = local(shoulder, p.lean, 5.0, 1.4);
    const neckL = local(neckTop, p.lean, -2.2, 3.2);
    const neckR = local(neckTop, p.lean, 2.4, 3.2);
    const hemMid = add(mul(add(hemF, hemB), 0.5), [0, 2.2]);
    const dress =
        `M${pt(neckL)} Q${pt(local(shoulder, p.lean, -3.6, 0))} ${pt(shL)} ` +
        `L${pt(hemB)} Q${pt(hemMid)} ${pt(hemF)} ` +
        `L${pt(shR)} Q${pt(local(shoulder, p.lean, 3.8, 0))} ${pt(neckR)} ` +
        `Q${pt(local(neckTop, p.lean, 0.2, 5.4))} ${pt(neckL)} Z`;

    // 6) Head + hair + glasses (3/4 view facing right).
    const headCircle = `M${pt([head[0] - HEAD_R, head[1]])} a${HEAD_R},${HEAD_R} 0 1,0 ${f(HEAD_R * 2)},0 a${HEAD_R},${HEAD_R} 0 1,0 ${f(-HEAD_R * 2)},0 Z`;

    const sway = p.hairSway;
    const lift = p.hairLift;
    const hl = (x: number, y: number) => local(head, p.lean * 0.6, x, y);
    // Tail end of the long hair, pushed by sway/lift.
    const tail: P = add(hl(-9.5, 27), [-sway * 1.6, -lift * 2.2]);
    const tailIn: P = add(hl(-3.2, 25), [-sway * 1.1, -lift * 2.0]);
    const hair =
        `M${pt(hl(5.8, -6.6))} ` + // fringe start above the glasses
        `Q${pt(hl(1.0, -13.4))} ${pt(hl(-7.4, -8.6))} ` + // crown
        `Q${pt(hl(-12.6, -2.6))} ${pt(add(hl(-11.6, 9), [-sway * 0.5, -lift * 0.6]))} ` + // back of head
        `Q${pt(add(hl(-12.4, 19), [-sway * 1.0, -lift * 1.4]))} ${pt(tail)} ` + // falling hair
        `Q${pt(add(hl(-6.8, 28.6), [-sway * 1.3, -lift * 2.1]))} ${pt(tailIn)} ` + // tip
        `Q${pt(add(hl(-4.2, 14), [-sway * 0.5, -lift * 0.8]))} ${pt(hl(-4.4, 7.2))} ` + // inner edge up behind neck
        `Q${pt(hl(-3.0, -1.4))} ${pt(hl(1.6, -2.8))} ` + // side of face
        `Q${pt(hl(4.6, -3.6))} ${pt(hl(5.8, -6.6))} Z`;

    // Signature swirls: a curl on the back edge and one at the tail.
    const curl = (c: P, r: number, flip = 1) =>
        `M${pt(add(c, [r * flip, 0]))} ` +
        `Q${pt(add(c, [r * flip, r]))} ${pt(add(c, [0, r]))} ` +
        `Q${pt(add(c, [-r * flip, r]))} ${pt(add(c, [-r * flip, 0]))} ` +
        `Q${pt(add(c, [-r * flip, -r * 0.8]))} ${pt(add(c, [0, -r * 0.6]))} ` +
        `Q${pt(add(c, [r * 0.45 * flip, -r * 0.3]))} ${pt(add(c, [r * 0.2 * flip, r * 0.2]))}`;
    const curlBack = curl(add(hl(-13.6, 12), [-sway * 0.8, -lift * 1.0]), 2.4, -1);
    const curlTail = curl(add(tail, [-1.6, 1.2]), 2.0, -1);

    const lensR = 3.05;
    const lensBack = hl(1.0, 0.6);
    const lensFront = hl(7.9, 0.6);
    const circle = (c: P, r: number) =>
        `M${pt([c[0] - r, c[1]])} a${r},${r} 0 1,0 ${f(r * 2)},0 a${r},${r} 0 1,0 ${f(-r * 2)},0`;
    const glasses = [
        circle(lensBack, lensR),
        circle(lensFront, lensR),
        `M${pt(add(lensBack, [lensR, -0.4]))} Q${pt(add(lensBack, [lensR + 0.85, -1.4]))} ${pt(add(lensFront, [-lensR, -0.4]))}`,
        `M${pt(add(lensBack, [-lensR, -0.2]))} L${pt(hl(-4.6, 0.2))}`,
    ];

    // 7) Limbs as single strokes, hands as tiny ticks.
    const limb = (a: P, b: P, c: P) => `M${pt(a)} L${pt(b)} L${pt(c)}`;
    const hand = (e: P, h: P) => {
        const d: P = [h[0] - e[0], h[1] - e[1]];
        const len = Math.hypot(d[0], d[1]) || 1;
        const n: P = [d[0] / len, d[1] / len];
        return `M${pt(h)} L${pt(add(h, add(mul(n, 1.4), [n[1] * 1.3, -n[0] * 1.3])))}`;
    };

    // Lily held in the near hand.
    const stemBase = an.hand;
    const stemTop: P = add(stemBase, p.lilyHigh ? [2.5, -9.5] : [3.6, -8.2]);
    const stem = `M${pt(stemBase)} Q${pt(add(stemBase, [3.8, -3.6]))} ${pt(stemTop)}`;
    const petal = (deg: number) => {
        const tip = local(stemTop, deg, 4.2, 0);
        const l = local(stemTop, deg, 1.9, -1.5);
        const r = local(stemTop, deg, 1.9, 1.5);
        return `M${pt(stemTop)} Q${pt(l)} ${pt(tip)} Q${pt(r)} ${pt(stemTop)} Z`;
    };
    const lily = [-150, -90, -30, 30].map(petal).join(' ');

    const back = [
        limb(shF, af.elbow, af.hand),
        hand(af.elbow, af.hand),
        limb(hipF, lf.knee, lf.ankle),
        shoe(lf.ankle, p.legF.foot),
        limb(hipN, ln.knee, ln.ankle),
        shoe(ln.ankle, p.legN.foot),
    ];
    const body = [dress, headCircle];
    const front = [
        curlBack,
        curlTail,
        ...glasses,
        limb(shN, an.elbow, an.hand),
        stem,
    ];

    return { back, body, hair, front, lily };
}

// ---------------------------------------------------------------------------
// Pose library
// ---------------------------------------------------------------------------

const leg = (thigh: number, knee: number, foot = 0): Leg => ({ thigh, knee, foot });
const arm = (upper: number, elbow: number): Arm => ({ upper, elbow });

/** Six-frame walk cycle, sampled from a phase like the reference's walk_01..06. */
function walkFrame(i: number): PoseParams {
    const ph = (i / 6) * Math.PI * 2;
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    const swingN = Math.max(0, c);
    const swingF = Math.max(0, -c);
    return {
        lean: 3,
        legN: leg(24 * s, 6 + 38 * swingN ** 1.4, -8 * swingN + 6 * Math.max(0, -s)),
        legF: leg(-24 * s, 6 + 38 * swingF ** 1.4, -8 * swingF + 6 * Math.max(0, s)),
        armN: arm(12 - 6 * s, 78),
        armF: arm(22 * s, 18 + 10 * Math.max(0, s)),
        hairSway: 1.2 + 0.7 * Math.abs(Math.sin(ph)),
        hairLift: 0.15 * Math.abs(c),
        drop: 0.6 * Math.abs(c),
    };
}

export const POSES: Record<string, PoseParams> = {
    walk1: walkFrame(0),
    walk2: walkFrame(1),
    walk3: walkFrame(2),
    walk4: walkFrame(3),
    walk5: walkFrame(4),
    walk6: walkFrame(5),
    stand: {
        lean: 1,
        legN: leg(4, 2),
        legF: leg(-3, 2),
        armN: arm(10, 80),
        armF: arm(-4, 10),
        hairSway: 0.2,
        hairLift: 0,
    },
    /** Opening pose: sitting on the ground with knees up, lily resting on the knees. */
    sit: {
        lean: 10,
        legN: leg(140, 105, 0),
        legF: leg(131, 99, 0),
        armN: arm(62, 26),
        armF: arm(54, 30),
        hairSway: 0,
        hairLift: 0,
        seated: true,
    },
    /** Long idle: leaning back on her hands, legs stretched out (reference: sit_chill). */
    sitChill: {
        lean: -18,
        legN: leg(96, 12, 22),
        legF: leg(89, 16, 18),
        armN: arm(-34, 12),
        armF: arm(-46, 8),
        hairSway: -0.6,
        hairLift: 0,
        seated: true,
    },
    /** Crouch before launching (reference: brace_launch). */
    brace: {
        lean: 18,
        legN: leg(58, 96, -6),
        legF: leg(44, 92, -4),
        armN: arm(-28, 30),
        armF: arm(-40, 22),
        hairSway: 1.0,
        hairLift: -0.4,
    },
    /** Body stretched upward, toes pointed (reference: launch). */
    launch: {
        lean: 2,
        legN: leg(4, 4, 34),
        legF: leg(-6, 8, 30),
        armN: arm(168, 8),
        armF: arm(150, 10),
        hairSway: 0.4,
        hairLift: -1.6,
        grounded: false,
        lilyHigh: true,
    },
    /** Airborne, rising (reference: jump). */
    jump: {
        lean: 6,
        legN: leg(44, 76, 10),
        legF: leg(-16, 34, 22),
        armN: arm(132, 22),
        armF: arm(118, 16),
        hairSway: 1.4,
        hairLift: -0.8,
        grounded: false,
        lilyHigh: true,
    },
    /** Falling into the next world (reference: fall). */
    fall: {
        lean: -2,
        legN: leg(8, 14, 18),
        legF: leg(-10, 22, 16),
        armN: arm(140, -18),
        armF: arm(-150, 14),
        hairSway: 0.2,
        hairLift: 2.6,
        grounded: false,
        lilyHigh: true,
    },
    /** Landing squat (reference: land). */
    land: {
        lean: 14,
        legN: leg(62, 104, -4),
        legF: leg(38, 88, -2),
        armN: arm(64, 30),
        armF: arm(30, 26),
        hairSway: -0.4,
        hairLift: 1.2,
        drop: 1,
    },
};

export const WALK_FRAMES = ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6'] as const;
export type PoseName = keyof typeof POSES;

export const POSE_SVGS: Record<string, PoseSvg> = Object.fromEntries(
    Object.entries(POSES).map(([k, v]) => [k, buildPose(v)]),
);
