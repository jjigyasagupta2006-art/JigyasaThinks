import { createInput } from './input';
import { CAMERA, stepCamera, type Camera } from './camera';
import { createPlayer, easeOutCubic, lerpK, PHYS, smoothstep, stepWalk, WALK, type Player } from './player';
import { drawLayer, makeLayer, type DotLayer, type DotSpec, type View } from '../world/dots';
import { textDots } from '../world/halftone';
import { companionDots } from '../world/companions';
import type { Track } from '../world/track';
import type { CompanionKind, Discovery, Exhibit, Morph, Seam, SignSpec, Stage } from '../world/types';
import { VIEW_H, VIEW_W, GROUND as RIG_GROUND } from '../character/rig';
import { REMARKS, SAYS } from '../content';

/**
 * The walkable-world controller. One requestAnimationFrame loop runs
 * input → motion → camera → canvas + DOM; React only hears about discrete
 * events (stage changes, discoveries, keepsakes, links, the hand-off).
 * Movement follows the reference's measured mechanics (engine/player.ts,
 * engine/camera.ts). On top of that, every stop has something to find: her real
 * work in frames (exhibits), environmental moments, lines in her own words.
 */

export type GameDom = {
    root: HTMLElement;
    stage: HTMLElement;
    canvas: HTMLCanvasElement;
    girlWrap: HTMLElement;
    girl: SVGSVGElement;
    halo: HTMLElement;
    prompt: HTMLElement;
    alert: HTMLElement;
    hint: HTMLElement;
    flash: HTMLElement;
    bubble: HTMLElement;
    /** Sign elements for every stage, flattened in track order. */
    signs: () => (HTMLElement | null)[];
    /** Exhibit elements (her real work) for every stage, flattened in track order. */
    exhibits: () => (HTMLElement | null)[];
    finale: () => HTMLElement | null;
};

export type DiscoveryState = { stage: number; index: number; count: number; item: Discovery; intro: string | null; name: string } | null;
export type ChimeKind = 'sign' | 'find' | 'keepsake' | 'land' | 'say' | 'travel';

export type GameEvents = {
    onStage(index: number): void;
    onDiscovery(state: DiscoveryState): void;
    onKeepsake(kinds: CompanionKind[]): void;
    onAtlas(departureX: number, fromHub: boolean): void;
    /** External URL, mailto:, or "#project:<id>[:<index>]" for the project viewer. */
    onOpen(href: string): void;
    onChime?(kind: ChimeKind): void;
};

export type GameOptions = {
    startX: number;
    /** Resume at a position (returning from the atlas). */
    resumeX?: number;
    resumeFacing?: 1 | -1;
    /** Coming from the entry fork: no seed intro; she starts where the fork left her. */
    fromEntry?: boolean;
};

/** Figure height on screen at scale 1 (px), and rig units → px. */
const GIRL_PX = 118;
const UNIT = GIRL_PX / 100;

const SIGN_ANCHOR = 140;
const SIGN_APPROACH = 340;
const SIGN_READ_AFTER = 0.52;
const SIGN_LIFT = 180;
/** Signs float this much higher than the reference so the ? above her head never sits on their text. */
const SIGN_RAISE = 90;
const DISCOVERY_CLOSE_DIST = 360;
const SAY_TIME = 3.6;
/** Her speech bubble stays where she said the line; it only covers her cues while she is this close. */
const SAY_NEAR = 280;
/** Finale card height above the ground (clear of her speech bubble). */
const FINALE_TOP = 440;
const CINE = {
    drop: { hold: 0.19, total: 1.08, delay: 0.68 },
    launch: { hold: 0.22, total: 1.24, delay: 0.62 },
    fall: { hold: 0.18, total: 1.12, delay: 0.27 },
} as const;
const LAND_LOCK = 1.1;
const LAND_SETTLE = 0.76;
const HOP_TIME = 0.84;

/** Keepsakes and what she has said persist across restarts (returning from the atlas). */
const keepsakes: CompanionKind[] = [];
const said = new Set<string>();
const requestedPictures = new Set<string>();

type Particle = { x: number; h: number; vx: number; vh: number; life: number; max: number; r: number; color: string };
type Mote = { x: number; y: number; z: number; r: number; s: number; ph: number };
type Cine = { seam: Seam; kind: 'drop' | 'launch' | 'fall'; t: number; hold: number; total: number; delay: number; x0: number; h0: number; x1: number; h1: number; dir: 1 | -1 };
/** `shift`: screen-space nudge (px) that keeps a sign fully on a narrow screen while she is near it. */
type SignRef = { stage: Stage; spec: SignSpec; gx: number; state: 'hidden' | 'visible' | 'approach' | 'reading'; shift: number };
type ExhibitRef = { stage: Stage; ex: Exhibit; gx: number; on: boolean };

const FONTS = {
    mono: 'ui-monospace, "SF Mono", Menlo, monospace',
    serif: '"Lora", Georgia, serif',
    sans: '"Geist Variable", system-ui, sans-serif',
    hand: '"Caveat", "Lora", cursive',
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export function startGame(dom: GameDom, track: Track, ev: GameEvents, opts: GameOptions) {
    const ctx = dom.canvas.getContext('2d')!;
    let viewW = 0;
    let viewH = 0;
    let scale = 1;
    let dpr = 1;

    const player: Player = createPlayer(opts.resumeX ?? opts.startX);
    if (opts.resumeFacing) player.facing = opts.resumeFacing;
    const cam: Camera = { x: 0, h: 0 };
    const playIntro = !opts.fromEntry && opts.resumeX === undefined;
    let phase: 'intro' | 'walk' | 'cine' | 'atlas' = playIntro ? 'intro' : 'walk';
    let running = true;
    let paused = false;
    let raf = 0;
    let last = performance.now();
    let clock = 0;
    let stageIndex = -1;
    let furthest = player.x;
    let stopped = 0;
    let landTimer = 0;
    let lockUntil = 0;
    let hop = -1;
    let cine: Cine | null = null;
    let bump = 0;
    let bumpSign = 1;
    let shake = 0;
    let flash = 0;
    let travelFade = 0;
    let density = 1;
    let scenery = opts.resumeX !== undefined ? 1 : 0;
    let firstStep = opts.resumeX !== undefined;
    let firstRead = false;
    let hintIdle = 0;
    let atlasFired = false;
    let walkTarget: number | null = null;
    let sayText = '';
    let sayTimer = 0;
    let sayX = 0;
    let sayH = 0;
    /** A greeting shortly after the walk begins (not when resuming mid-walk). */
    let greetIn = opts.resumeX === undefined && !said.has('greet') ? 0.8 : -1;
    let pokeIndex = 0;
    const particles: Particle[] = [];
    const motes: Mote[] = [];
    let dustTimer = 0;
    let dustSide = 1;

    let disc: { stage: number; index: number; atX: number } | null = null;
    const seenIntro = new Set<number>();
    const discIndex = new Map<number, number>();

    const companionLayers = new Map<CompanionKind, DotSpec[]>();
    const companionPos: { x: number; h: number }[] = [];

    const signs: SignRef[] = [];
    const exhibits: ExhibitRef[] = [];
    track.stages.forEach((st) => {
        st.signs.forEach((spec) => signs.push({ stage: st, spec, gx: st.start + spec.x, state: 'hidden', shift: 0 }));
        st.exhibits.forEach((ex) => exhibits.push({ stage: st, ex, gx: st.start + ex.x, on: false }));
    });
    const morphState = new Map<Morph, { p: number; started: boolean }>();

    const input = createInput(() => phase !== 'atlas' && !paused);

    // ------------------------------------------------------------ intro seed
    const intro = { t: 0, dots: [] as { x: number; y: number; r: number; o: number }[], ready: false, done: !playIntro, unroll: playIntro ? 0 : 1e9, seedGx: 0, walkFrom: 0 };
    const INTRO = { reveal: 0.62, hold: 1.4, gather: 0.72, fall: 1.8, unrollFrom: 0.76, unrollTo: 3.2, walkFrom: 1.12, walkTo: 3.9 };
    if (playIntro) {
        document.fonts.load('700 120px "Caveat"').finally(() => {
            const c = document.createElement('canvas');
            const g = c.getContext('2d')!;
            const size = Math.round(Math.min(230, Math.max(164, (dom.root.clientHeight || 800) * 0.255)));
            g.font = `700 ${size}px "Caveat", "Lora", cursive`;
            c.width = Math.ceil(g.measureText('jigyasa').width) + 20;
            c.height = Math.round(size * 1.7);
            g.font = `700 ${size}px "Caveat", "Lora", cursive`;
            g.textBaseline = 'alphabetic';
            g.fillStyle = '#000';
            g.fillText('jigyasa', 10, Math.round(size * 1.05));
            const px = g.getImageData(0, 0, c.width, c.height).data;
            for (let y = 0; y < c.height; y += 5) {
                for (let x = 0; x < c.width; x += 5) {
                    if (px[(y * c.width + x) * 4 + 3] > 128 && intro.dots.length < 430) intro.dots.push({ x: x - c.width / 2, y: y - c.height / 2, r: 1 + Math.random() * 1.2, o: x / c.width });
                }
            }
            intro.ready = true;
        });
    }

    // Dotted lettering that belongs to the world (her name in the finale sky).
    function loadPictures(st: Stage | undefined) {
        if (!st) return;
        st.pictures.forEach((p, i) => {
            const key = `${st.id}:${i}`;
            if (requestedPictures.has(key)) return;
            requestedPictures.add(key);
            document.fonts
                .load(p.text.font)
                .then(() => textDots(p.text.value, { ...p.box, cell: p.cell, colors: p.colors, font: p.text.font }))
                .then((dots) => st.pictureLayers.push(makeLayer(dots, { reveal: true, part: true })))
                .catch(() => requestedPictures.delete(key));
        });
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        viewW = dom.root.clientWidth;
        viewH = dom.root.clientHeight;
        scale = viewH / 900;
        dom.canvas.width = Math.round(viewW * dpr);
        dom.canvas.height = Math.round(viewH * dpr);
        dom.canvas.style.width = `${viewW}px`;
        dom.canvas.style.height = `${viewH}px`;
        dom.girl.style.width = `${VIEW_W * UNIT * scale}px`;
        dom.girl.style.height = `${VIEW_H * UNIT * scale}px`;
        dom.halo.style.width = `${116 * scale}px`;
        dom.halo.style.height = `${164 * scale}px`;
        dom.root.style.setProperty('--world-scale', String(scale));
        seedMotes();
    }

    const visibleW = () => viewW / scale;
    /**
     * Text in the world (signs, her speech, the finale) scales with the world,
     * but never below a readable size on short screens (landscape phones).
     */
    const textScale = () => (viewH < 560 ? Math.max(scale, 0.6) : scale);
    const screenX = (gx: number) => (gx - cam.x) * scale;
    const screenY = (h: number) => viewH * CAMERA.groundFrac - (h - cam.h) * scale;
    const camTargetX = () => Math.min(track.length + 260 - visibleW(), Math.max(-200, player.x - CAMERA.anchor * visibleW()));

    function seedMotes() {
        motes.length = 0;
        const n = Math.round((viewW * viewH) / 12000);
        for (let i = 0; i < n; i++) motes.push({ x: Math.random() * viewW, y: Math.random() * viewH, z: 0.3 + Math.random() * 0.7, r: 0.6 + Math.random() * 1.6, s: 6 + Math.random() * 16, ph: Math.random() * 6.28 });
    }

    function burst(gx: number, h: number, n: number, color: string, speed = 160) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI;
            const sp = 40 + Math.random() * speed;
            const life = 0.45 + Math.random() * 0.5;
            particles.push({ x: gx, h, vx: Math.cos(a) * sp, vh: Math.sin(a) * sp * 0.75, life, max: life, r: 0.8 + Math.random() * 1.8, color });
        }
    }

    /** She says a line; the bubble stays where she said it, like a sign, and fades. */
    function say(text: string) {
        sayText = text;
        sayTimer = SAY_TIME;
        sayX = player.x;
        sayH = track.ground(player.x) + player.lift;
        dom.bubble.textContent = text;
        ev.onChime?.('say');
    }

    function setStage(i: number) {
        if (i === stageIndex) return;
        stageIndex = i;
        ev.onStage(i);
        loadPictures(track.stages[i]);
        loadPictures(track.stages[i + 1]);
    }

    /** Whether a world-space box (x0..x1, heights h0..h1) would cover one of her images. */
    function coversExhibit(x0: number, x1: number, h0: number, h1: number) {
        return exhibits.some((e) => {
            if (!e.on || e.gx > x1 || e.gx + e.ex.w < x0) return false;
            const bottom = e.stage.elevation + e.stage.ground(e.ex.x + e.ex.w / 2) + e.ex.lift;
            return bottom < h1 && bottom + e.ex.h > h0;
        });
    }

    function closeDiscovery() {
        if (!disc) return;
        disc = null;
        ev.onDiscovery(null);
    }

    function showDiscovery(st: Stage) {
        const d = st.discoveries!;
        const idx = discIndex.get(st.index) ?? 0;
        const item = d.items[idx % d.items.length];
        const introLine = seenIntro.has(st.index) ? null : d.intro;
        seenIntro.add(st.index);
        ev.onDiscovery({ stage: st.index, index: idx % d.items.length, count: d.items.length, item, intro: introLine, name: st.name });
    }

    function openDiscovery(st: Stage) {
        disc = { stage: st.index, index: discIndex.get(st.index) ?? 0, atX: player.x };
        showDiscovery(st);
        hop = 0;
        ev.onChime?.('find');
        if (st.companion && !keepsakes.includes(st.companion)) {
            keepsakes.push(st.companion);
            companionPos.push({ x: player.x - player.facing * 40, h: track.ground(player.x) + 30 });
            ev.onKeepsake([...keepsakes]);
            ev.onChime?.('keepsake');
        }
    }

    function startCine(seam: Seam, dir: 1 | -1) {
        // Reversed seams play the opposite motion: a reversed launch drops, a reversed drop/fall launches.
        const kind: Cine['kind'] = dir === 1 ? (seam.kind as Cine['kind']) : seam.kind === 'launch' ? 'fall' : 'launch';
        const spec = CINE[kind];
        const x1 = dir === 1 ? seam.to + 110 : seam.from - 110;
        cine = { seam, kind, t: 0, hold: spec.hold, total: spec.total, delay: spec.delay, x0: player.x, h0: track.ground(player.x), x1, h1: track.ground(x1), dir };
        player.vx = 0;
        walkTarget = null;
        phase = 'cine';
        closeDiscovery();
    }

    function endCine() {
        if (!cine) return;
        player.x = cine.x1;
        player.lift = 0;
        player.vx = 0;
        const falling = cine.kind !== 'launch';
        bump = 1;
        bumpSign = cine.kind === 'launch' ? -1 : 1;
        if (falling) {
            flash = 1;
            shake = 0.5;
        }
        landTimer = LAND_SETTLE;
        lockUntil = clock + LAND_LOCK;
        burst(player.x, track.ground(player.x), 26, track.stageAt(player.x).theme.ink);
        ev.onChime?.('land');
        cine = null;
        phase = 'walk';
    }

    /** Jump to a world from the progress map: a soft fade, then she is there. */
    function travelTo(i: number) {
        const st = track.stages[i];
        if (!st || phase === 'atlas') return;
        closeDiscovery();
        cine = null;
        intro.done = true;
        intro.unroll = 1e9;
        phase = 'walk';
        sayTimer = 0;
        player.x = i === 0 ? opts.startX : st.start + 180;
        player.vx = 0;
        player.lift = 0;
        player.facing = 1;
        hop = -1;
        landTimer = 0;
        walkTarget = null;
        furthest = Math.max(furthest, player.x);
        firstStep = true;
        scenery = 1;
        cam.x = camTargetX();
        cam.h = track.ground(player.x);
        companionPos.forEach((c, k) => {
            c.x = player.x - 70 - 60 * k;
            c.h = track.ground(c.x) + 34;
        });
        travelFade = 1;
        setStage(st.index);
        ev.onChime?.('travel');
    }

    function updateMorphs(dt: number) {
        for (const st of track.stages) {
            if (st.end < player.x - 2600 || st.start > player.x + 2600) continue;
            const lx = player.x - st.start;
            for (const m of st.morphs) {
                let s = morphState.get(m);
                if (!s) morphState.set(m, (s = { p: 0, started: false }));
                if (m.mode === 'latch') {
                    if (!s.started && lx >= m.x0) s.started = true;
                    if (s.started) s.p = Math.min(1, s.p + dt / 0.9);
                } else if (m.mode === 'scrub') {
                    s.p = smoothstep((lx - m.x0) / (m.x1 - m.x0));
                }
            }
        }
    }

    // ---------------------------------------------------------------- update
    function update(dt: number) {
        clock += dt;
        let dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        let pulse = input.consumePulse();
        let action = input.consumeAction();
        let enter = input.consumeEnter();
        const escape = input.consumeEscape();
        if (paused) {
            dir = 0;
            pulse = 0;
            action = enter = false;
            walkTarget = null;
        }
        if (dir !== 0) walkTarget = null;

        if (phase === 'intro') {
            intro.t += intro.ready ? dt : 0;
            const seedStart = INTRO.hold + INTRO.gather;
            const ts = intro.t - INTRO.hold;
            const sinceSeed = intro.t - seedStart;
            if (sinceSeed > INTRO.unrollFrom) intro.unroll = easeOutCubic((sinceSeed - INTRO.unrollFrom) / (INTRO.unrollTo - INTRO.unrollFrom)) * visibleW() * 0.75;
            if (sinceSeed > INTRO.walkFrom) {
                const p = clamp01((sinceSeed - INTRO.walkFrom) / (INTRO.walkTo - INTRO.walkFrom));
                player.x = lerp(intro.walkFrom, opts.startX, smoothstep(p));
                player.walkTime += dt;
                player.pose = p < 1 ? WALK[Math.floor(player.walkTime / 0.132) % WALK.length] : 'stand';
            } else {
                player.x = intro.walkFrom;
                player.pose = 'stand';
            }
            const done = sinceSeed >= INTRO.walkTo;
            const skip = ts > INTRO.gather && (dir !== 0 || action || walkTarget !== null);
            if (done || skip) {
                intro.done = true;
                intro.unroll = 1e9;
                phase = 'walk';
            }
            dir = 0;
            pulse = 0;
        }

        if (phase === 'walk') {
            if (clock < lockUntil) {
                dir = 0;
                pulse = 0;
            }
            // Click-to-walk: head toward the clicked spot until she arrives or a key takes over.
            if (dir === 0 && walkTarget !== null && clock >= lockUntil) {
                const d = walkTarget - player.x;
                if (Math.abs(d) < 14) walkTarget = null;
                else dir = d > 0 ? 1 : -1;
            }
            if (dir !== 0 && !firstStep) firstStep = true;

            // Discovery card: walking or Esc closes it; Space shows another find; Enter opens it.
            if (disc) {
                const st = track.stages[disc.stage];
                if (dir !== 0 || escape || Math.abs(player.x - disc.atX) > DISCOVERY_CLOSE_DIST) closeDiscovery();
                else if (action) {
                    discIndex.set(st.index, (discIndex.get(st.index) ?? 0) + 1);
                    disc.index++;
                    showDiscovery(st);
                    hop = 0;
                    ev.onChime?.('find');
                    action = false;
                } else if (enter) {
                    const d = st.discoveries!;
                    const item = d.items[(discIndex.get(st.index) ?? 0) % d.items.length];
                    if (item.href) ev.onOpen(item.href);
                    enter = false;
                }
            }

            const hub = track.stages[track.stages.length - 1];
            const cap = player.x > hub.start + (hub.finale?.x ?? 0) - 400 ? 300 : PHYS.maxSpeed;
            const before = player.x;
            stepWalk(player, dir, pulse, dt, 160, track.length + 40, cap);

            // Cliff seams: walking into the edge plays the seam cinematic.
            for (const sm of track.seams) {
                if (sm.kind === 'walk' || sm.kind === 'slope') continue;
                if (player.vx >= 0 && before <= sm.from - 30 + 1e-6 && player.x > sm.from - 30 && dir > 0) {
                    player.x = sm.from - 30;
                    startCine(sm, 1);
                    break;
                }
                if (player.vx <= 0 && before >= sm.to + 30 - 1e-6 && player.x < sm.to + 30 && dir < 0) {
                    player.x = sm.to + 30;
                    startCine(sm, -1);
                    break;
                }
                if (player.x > sm.from - 30 && player.x < sm.to + 30 && phase === 'walk') player.x = before;
            }

            if (landTimer > 0) {
                landTimer -= dt;
                player.pose = 'land';
            }
            if (hop >= 0) {
                hop += dt;
                const p = hop / HOP_TIME;
                const keys = [
                    [0, 5],
                    [0.3, -51],
                    [0.52, -63],
                    [0.82, -12],
                    [0.93, 2],
                    [1, 0],
                ];
                let y = 0;
                for (let k = 1; k < keys.length; k++) {
                    if (p <= keys[k][0]) {
                        const [p0, y0] = keys[k - 1];
                        const [p1, y1] = keys[k];
                        y = lerp(y0, y1, smoothstep((p - p0) / (p1 - p0)));
                        break;
                    }
                }
                player.lift = -y;
                player.pose = p < 0.82 ? 'jump' : 'land';
                if (p >= 1) {
                    hop = -1;
                    player.lift = 0;
                }
            }

            stopped = dir === 0 && player.vx === 0 ? stopped + dt : 0;
            furthest = Math.max(furthest, player.x);

            // Signs: visible near, react within 340 u, open when she pauses.
            let reading: SignRef | null = null;
            for (const sg of signs) {
                const d = Math.abs(player.x - (sg.gx + SIGN_ANCHOR));
                const visible = player.x >= sg.gx - 420 && player.x < sg.gx + 1680;
                const next = !visible ? 'hidden' : d < SIGN_APPROACH ? (stopped >= SIGN_READ_AFTER && !disc ? 'reading' : 'approach') : 'visible';
                if (next === 'reading' && sg.state !== 'reading') ev.onChime?.('sign');
                sg.state = next;
                if (next === 'reading') reading = sg;
            }
            if (reading && !firstRead) firstRead = true;
            if (enter && reading?.spec.enter && !disc) ev.onOpen(reading.spec.enter.href);

            // Exhibits: her real work, shown when she is within about a screen of it.
            for (const e of exhibits) e.on = player.x > e.gx - 1100 && player.x < e.gx + e.ex.w + 1500;

            // Discoveries: Space inside the current stage's zone.
            const st = track.stageAt(player.x);
            setStage(st.index);
            const inZone = !!st.discoveries && player.x > st.start + (st.discoveries.from ?? 180) && player.x < st.end - 60;
            if (action && inZone && !disc) openDiscovery(st);

            // Lines in her own words, said once as she first walks past.
            if (greetIn > 0 && (greetIn -= dt) <= 0 && !said.has('greet')) {
                said.add('greet');
                say(REMARKS.greet);
            }
            for (const s of st.says) {
                const key = `${st.id}:${s.x}`;
                if (!said.has(key) && player.x - st.start >= s.x && player.vx > 0) {
                    said.add(key);
                    say(s.text);
                }
            }

            // The end of the walk: into the atlas.
            if (player.x >= track.length - 60 && !atlasFired) {
                atlasFired = true;
                phase = 'atlas';
                walkTarget = null;
                closeDiscovery();
                ev.onAtlas(track.length - 420, true);
            }

            // Cues.
            const approaching = signs.some((s) => s.state === 'approach') && !reading;
            // While she is speaking, her bubble is the only cue above her head.
            const speaking = sayTimer > 0.4 && Math.abs(player.x - sayX) < SAY_NEAR;
            // "Press Space" sits beside her head; never on top of her work (the bottom button still shows).
            const feet = track.ground(player.x) + player.lift;
            const promptOverWork = coversExhibit(player.x + 40, player.x + 40 + 130 / scale, feet + 148 - 30 / scale, feet + 148);
            cues.prompt = inZone && !disc && !reading && !approaching && hop < 0 && !speaking && !promptOverWork;
            cues.space = inZone && !disc && !reading && !approaching && hop < 0;
            cues.alert = speaking ? '' : reading?.spec.enter ? '!' : approaching ? '?' : '';
            cues.alertLabel = approaching && !firstRead ? 'Stop to read' : '';
            cues.reading = !!reading?.spec.enter;
            const busy = cues.prompt || !!cues.alert || !!disc || !!reading;
            hintIdle = dir === 0 && player.vx === 0 ? hintIdle + dt : 0;
            cues.hint = !busy && (!input.used || hintIdle > 0.9);
        } else if (phase === 'cine' && cine) {
            if (escape) cine.t = cine.total;
            cine.t += dt;
            const c = cine;
            const p = clamp01((c.t - c.hold) / (c.total - c.hold));
            player.x = lerp(c.x0, c.x1, smoothstep(p));
            let h: number;
            if (c.kind === 'launch') {
                const peak = Math.max(c.h0, c.h1) + 184;
                h = p < 0.76 ? lerp(c.h0, peak, easeOutCubic(p / 0.76)) : lerp(peak, c.h1, smoothstep((p - 0.76) / 0.24));
            } else {
                h = c.h0 + (c.h1 - c.h0) * Math.pow(p, c.kind === 'drop' ? 2.7 : 2.15);
            }
            player.lift = h - track.ground(player.x);
            if (c.t < c.hold) player.pose = c.kind === 'launch' ? 'brace' : 'stand';
            else if (c.kind === 'launch') player.pose = p < 0.76 ? 'launch' : 'fall';
            else player.pose = 'fall';
            player.facing = c.dir;
            cues.prompt = false;
            cues.space = false;
            cues.alert = '';
            cues.hint = false;
            cues.reading = false;
            if (c.t >= c.total) endCine();
        }

        if (phase === 'atlas') {
            cues.prompt = false;
            cues.space = false;
            cues.alert = '';
            cues.hint = false;
            cues.reading = false;
        }

        // Camera: x follows with the 42% anchor; y follows the terrain (delayed in cinematics).
        let targetH = track.ground(player.x);
        if (cine) {
            const p = clamp01((cine.t - cine.hold) / (cine.total - cine.hold));
            targetH = lerp(cine.h0, cine.h1, smoothstep((p - cine.delay) / (1 - cine.delay)));
        }
        if (bump > 0) {
            bump = Math.max(0, bump - dt / LAND_LOCK);
            targetH += Math.sin(bump * Math.PI) * (bumpSign > 0 ? 16 : -9);
        }
        const tx = phase === 'intro' ? Math.max(-200, opts.startX - CAMERA.anchor * visibleW()) : camTargetX();
        stepCamera(cam, tx, targetH, dt, player.walking || dir !== 0, phase === 'cine');

        // Density breathing: thin the world while walking, fill it back when still.
        const want = player.walking ? 0.44 : phase === 'cine' ? 0.36 : 1;
        density += (want - density) * lerpK(want < density ? 0.24 : 0.12, dt);
        if (firstStep) scenery = Math.min(1, scenery + dt / 1.2);
        updateMorphs(dt);

        // Footstep dust every 165 ms while walking.
        if (phase === 'walk' && player.walking && player.lift === 0) {
            dustTimer += dt;
            if (dustTimer >= 0.165) {
                dustTimer = 0;
                dustSide = -dustSide;
                const fx = player.x - player.facing * 18 + dustSide * 3;
                const color = track.stageAt(player.x).theme.dots[2];
                for (let i = 0; i < 4 + (Math.random() < 0.5 ? 1 : 0); i++) {
                    const life = 0.24 + Math.random() * 0.52;
                    particles.push({ x: fx, h: track.ground(fx) + 1, vx: -player.facing * (20 + Math.random() * 40), vh: 12 + Math.random() * 30, life, max: life, r: 0.6 + Math.random() * 1.1, color });
                }
            }
        }
        for (let i = particles.length - 1; i >= 0; i--) {
            const q = particles[i];
            q.life -= dt;
            if (q.life <= 0) {
                particles.splice(i, 1);
                continue;
            }
            q.vh -= 380 * dt;
            q.x += q.vx * dt;
            q.h += q.vh * dt;
            q.vx *= Math.pow(0.2, dt);
        }

        companionPos.forEach((c, k) => {
            const cx = player.x - player.facing * (70 + 60 * k);
            const ch = track.ground(cx) + player.lift * 0.5 + 34 + Math.sin(clock * 2 + k) * 5;
            c.x += (cx - c.x) * lerpK(0.08, dt);
            c.h += (ch - c.h) * lerpK(0.1, dt);
        });

        sayTimer = Math.max(0, sayTimer - dt);
        shake = Math.max(0, shake - dt);
        flash = Math.max(0, flash - dt / 0.54);
        travelFade = Math.max(0, travelFade - dt / 0.7);
    }

    const cues = { prompt: false, space: false, alert: '' as '' | '?' | '!', alertLabel: '', hint: false, reading: false };

    // ---------------------------------------------------------------- render
    let shownPose = '';
    function drawStageLayers(st: Stage, layers: DotLayer[], v: View, palette: string[]) {
        for (const layer of layers) drawLayer(ctx, layer, v, st.start, st.elevation, palette);
    }

    const morphPaths = new Map<string, Path2D>();
    function drawMorphs(st: Stage, v: View) {
        const s = v.scale;
        const baseY = v.viewH * v.groundFrac;
        const lx = player.x - st.start;
        const pal = st.theme.dots;
        for (const m of st.morphs) {
            const state = morphState.get(m);
            const p = state?.p ?? 0;
            morphPaths.clear();
            let spinA = 0;
            if (m.spin) spinA = clock * m.spin.speed;
            for (let i = 0; i < m.to.length; i++) {
                let pi = p;
                if (m.mode === 'wake') pi = smoothstep((lx - m.to[i][0] + 80) / 240);
                if (m.delay) pi = clamp01((pi - m.delay[i]) / Math.max(0.05, 1 - m.delay[i]));
                const e = m.mode === 'wake' ? pi : easeOutCubic(pi);
                let x = lerp(m.from[i][0], m.to[i][0], e);
                let y = lerp(m.from[i][1], m.to[i][1], e);
                if (m.spin) {
                    const a = spinA * (0.3 + 0.7 * e);
                    const dx = x - m.spin.cx;
                    const dy = y - m.spin.cy;
                    x = m.spin.cx + dx * Math.cos(a) - dy * Math.sin(a);
                    y = m.spin.cy + dx * Math.sin(a) + dy * Math.cos(a);
                }
                const gx = st.start + x;
                const sx = (gx - v.camX) * s;
                if (sx < -60 || sx > v.viewW + 60) continue;
                const sy = baseY - (st.elevation - y - v.camH) * s;
                const a = m.alpha[i] * v.scenery * (0.55 + 0.45 * e);
                const key = `${m.color[i]}:${Math.max(1, Math.round(a * 5))}`;
                let path = morphPaths.get(key);
                if (!path) morphPaths.set(key, (path = new Path2D()));
                const r = Math.max(0.5, m.r[i] * s);
                path.moveTo(sx + r, sy);
                path.arc(sx, sy, r, 0, Math.PI * 2);
            }
            for (const [key, path] of morphPaths) {
                const [c, a] = key.split(':').map(Number);
                ctx.globalAlpha = a / 5;
                ctx.fillStyle = pal[c] ?? pal[0];
                ctx.fill(path);
            }
            if (m.caption) {
                const ca = m.mode === 'wake' ? smoothstep((lx - m.caption.x + 60) / 160) : m.from.length ? p : state?.p ?? 0;
                if (ca > 0.01) {
                    const c = m.caption;
                    ctx.globalAlpha = ca * v.scenery;
                    ctx.font = `${((c.size ?? 11) * Math.max(1, scale)).toFixed(1)}px ${FONTS[c.font ?? 'mono']}`;
                    ctx.fillStyle = c.tone === 'accent' ? st.theme.accent : st.theme.dots[2];
                    ctx.textAlign = 'left';
                    ctx.fillText(c.text, screenX(st.start + c.x), screenY(st.elevation + st.ground(c.x) + c.y) + (1 - ca) * 8 * scale);
                }
            }
        }
        ctx.globalAlpha = 1;
    }

    function render() {
        const th = track.themeAt(player.x);
        const st = track.stageAt(player.x);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, viewW, viewH);

        dom.root.style.setProperty('--paper', th.paper);
        dom.root.style.setProperty('--ink', th.ink);
        dom.root.style.setProperty('--accent', th.accent);
        dom.root.style.setProperty('--progress', clamp01(player.x / track.length).toFixed(4));
        dom.root.dataset.dark = th.darkness > 0.5 ? 'true' : 'false';

        if (st.ambient !== 'none' && scenery > 0) {
            ctx.fillStyle = st.ambient === 'petals' ? th.accent : st.theme.dots[2];
            for (const m of motes) {
                const px = (((m.x - cam.x * scale * m.z * 0.35 + Math.sin(clock * 0.4 + m.ph) * 8) % viewW) + viewW) % viewW;
                const py = (((m.y + clock * m.s * (st.ambient === 'sparks' ? -1 : 1)) % viewH) + viewH) % viewH;
                ctx.globalAlpha = (st.ambient === 'petals' ? 0.16 : 0.22) * m.z * scenery;
                ctx.beginPath();
                if (st.ambient === 'petals') ctx.ellipse(px, py, m.r * 1.6, m.r * 0.8, m.ph + clock * 0.6, 0, Math.PI * 2);
                else ctx.arc(px, py, m.r * 0.7, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        }

        const v: View = {
            camX: cam.x,
            camH: cam.h,
            scale,
            viewW,
            viewH,
            groundFrac: CAMERA.groundFrac,
            px: player.x,
            ph: track.ground(player.x) + player.lift,
            revealEdge: player.x + 250,
            scenery,
            density,
            time: clock,
        };
        const view0 = cam.x - 1400;
        const view1 = cam.x + visibleW() + 1400;
        const nearStages = track.stages.filter((s) => s.end > view0 && s.start < view1);

        for (const s of nearStages) drawStageLayers(s, s.back, v, s.theme.dots);
        for (const s of nearStages) drawStageLayers(s, s.pictureLayers, v, s.theme.dots);

        ctx.textBaseline = 'alphabetic';
        for (const s of nearStages) {
            for (const l of s.labels) {
                const gx = s.start + l.x;
                const sx = screenX(gx);
                if (sx < -300 || sx > viewW + 300) continue;
                const rv = clamp01((v.revealEdge - gx) / 440) * scenery;
                if (rv <= 0) continue;
                ctx.globalAlpha = rv;
                ctx.font = `${((l.size ?? 11) * Math.max(1, scale)).toFixed(1)}px ${FONTS[l.font ?? 'mono']}`;
                ctx.fillStyle = l.tone === 'accent' ? s.theme.accent : l.tone === 'ink' ? s.theme.ink : s.theme.dots[2];
                ctx.textAlign = l.align ?? 'left';
                ctx.fillText(l.text, sx, screenY(s.elevation + s.ground(l.x) + l.y));
            }
        }
        ctx.globalAlpha = 1;

        for (const s of nearStages) drawGround(s, v);
        for (const sl of track.seamLayers) {
            if (sl.seam.to < view0 || sl.seam.from > view1) continue;
            const pal = player.x < (sl.seam.from + sl.seam.to) / 2 ? track.stages[sl.seam.a].theme.dots : track.stages[sl.seam.b].theme.dots;
            drawLayer(ctx, sl.layer, v, 0, 0, pal);
        }
        for (const s of nearStages) drawStageLayers(s, s.front, v, s.theme.dots);
        for (const s of nearStages) drawMorphs(s, v);

        if (phase === 'intro' || (!intro.done && intro.t > 0)) drawIntro(th.ink);

        for (const q of particles) {
            ctx.globalAlpha = 0.95 * Math.sin(Math.PI * clamp01(q.life / q.max));
            ctx.fillStyle = q.color;
            ctx.beginPath();
            ctx.arc(screenX(q.x), screenY(q.h), q.r * scale, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        keepsakes.forEach((kind, k) => {
            const pos = companionPos[k];
            if (!pos) return;
            if (!companionLayers.has(kind)) companionLayers.set(kind, companionDots(kind));
            const pal = track.stageAt(pos.x).theme.dots;
            const sx = screenX(pos.x);
            const sy = screenY(pos.h);
            for (const d of companionLayers.get(kind)!) {
                ctx.globalAlpha = d.alpha;
                ctx.fillStyle = pal[d.color] ?? pal[0];
                ctx.beginPath();
                ctx.arc(sx + d.x * scale * 0.9, sy + d.y * scale * 0.9, Math.max(0.5, d.r * scale), 0, Math.PI * 2);
                ctx.fill();
            }
        });
        ctx.globalAlpha = 1;

        // Girl: feet on the terrain, tilted with the slope (±4°), mirrored by facing.
        const gx = screenX(player.x);
        const settle = landTimer > 0 ? (landTimer / LAND_SETTLE) * 7 : 0;
        const gy = screenY(track.ground(player.x) + player.lift) + settle * scale;
        const w = VIEW_W * UNIT * scale;
        const h = VIEW_H * UNIT * scale;
        const slope = (track.ground(player.x + 8) - track.ground(player.x - 8)) / 16;
        const angle = Math.max(-4, Math.min(4, -slope * 24));
        let wobble = '';
        if (phase === 'cine' && player.pose === 'fall') wobble = ` rotate(${(Math.sin(clock * 17.5) * 4).toFixed(2)}deg)`;
        if (phase === 'cine' && cine && cine.t < cine.hold) wobble = ` translateX(${(Math.sin(clock * 52) * 2).toFixed(2)}px)`;
        dom.girlWrap.style.transform = `translate3d(${(gx - w / 2).toFixed(1)}px, ${(gy - (RIG_GROUND / VIEW_H) * h).toFixed(1)}px, 0) rotate(${angle.toFixed(2)}deg)${wobble} scaleX(${player.facing})`;
        dom.girlWrap.dataset.moving = player.walking ? 'true' : 'false';
        dom.root.dataset.moving = dom.girlWrap.dataset.moving;
        dom.halo.style.transform = `translate3d(${(gx - 58 * scale).toFixed(1)}px, ${(gy - 150 * scale).toFixed(1)}px, 0)`;
        if (player.pose !== shownPose) {
            if (shownPose) dom.girl.querySelector(`[data-pose="${shownPose}"]`)?.classList.remove('on');
            else dom.girl.querySelectorAll('g.on').forEach((g) => g.classList.remove('on'));
            dom.girl.querySelector(`[data-pose="${player.pose}"]`)?.classList.add('on');
            shownPose = player.pose;
        }

        // Signs and exhibits are DOM in world space; they scale with the world.
        const signEls = dom.signs();
        signs.forEach((sg, i) => {
            const el = signEls[i];
            if (!el) return;
            if (sg.state === 'hidden') {
                if (el.dataset.state !== 'hidden') el.dataset.state = 'hidden';
                return;
            }
            const top = sg.stage.elevation + sg.stage.ground(sg.spec.x + SIGN_ANCHOR) + sg.spec.top + SIGN_RAISE;
            const ts = textScale();
            const raw = screenX(sg.gx);
            // While she is at a sign, slide it fully into view if the screen is too narrow for it.
            let want = 0;
            if (sg.state === 'approach' || sg.state === 'reading') {
                const w = 360 * ts;
                const lo = 12;
                const hi = Math.max(lo, viewW - 12 - w);
                want = Math.min(Math.max(raw, lo), hi) - raw;
            }
            sg.shift += (want - sg.shift) * 0.14;
            if (Math.abs(sg.shift) < 0.05) sg.shift = 0;
            el.style.transform = `translate3d(${(raw + sg.shift).toFixed(1)}px, ${screenY(top).toFixed(1)}px, 0) scale(${ts.toFixed(4)})`;
            // The lift stays proportional to the world even when the text is scaled up.
            el.style.setProperty('--lift', `${((-SIGN_LIFT * scale) / ts).toFixed(1)}px`);
            if (el.dataset.state !== sg.state) el.dataset.state = sg.state;
        });
        const exEls = dom.exhibits();
        exhibits.forEach((e, i) => {
            const el = exEls[i];
            if (!el) return;
            const want = e.on ? 'on' : 'off';
            if (el.dataset.state !== want) el.dataset.state = want;
            if (!e.on) return;
            const top = e.stage.elevation + e.stage.ground(e.ex.x + e.ex.w / 2) + e.ex.lift + e.ex.h;
            el.style.transform = `translate3d(${screenX(e.gx).toFixed(1)}px, ${screenY(top).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        });

        const fin = dom.finale();
        const hub = track.stages[track.stages.length - 1];
        if (fin && hub.finale) {
            const fx = hub.start + hub.finale.x;
            fin.style.transform = `translate3d(${screenX(fx).toFixed(1)}px, ${screenY(hub.elevation + FINALE_TOP).toFixed(1)}px, 0) scale(${textScale().toFixed(4)})`;
            fin.style.setProperty('--approach', clamp01((player.x - (fx - 900)) / 760).toFixed(3));
            fin.dataset.on = player.x > fx - 1100 ? 'true' : 'false';
        }

        dom.prompt.dataset.on = cues.prompt ? 'true' : 'false';
        dom.prompt.style.transform = `translate3d(${(gx + 40 * scale).toFixed(1)}px, ${(gy - 148 * scale).toFixed(1)}px, 0)`;
        dom.alert.dataset.on = cues.alert ? 'true' : 'false';
        if (cues.alert) dom.alert.dataset.kind = cues.alert === '!' ? 'act' : 'ask';
        dom.alert.dataset.label = cues.alertLabel;
        dom.alert.style.transform = `translate3d(${(gx + 22 * scale).toFixed(1)}px, ${(gy - 150 * scale).toFixed(1)}px, 0)`;
        dom.bubble.dataset.on = sayTimer > 0 && phase !== 'atlas' ? 'true' : 'false';
        // Anchored in the world where she spoke (bottom-left corner at her head), scaled like the signs.
        dom.bubble.style.transform = `translate3d(${(screenX(sayX) - 18 * scale).toFixed(1)}px, ${(screenY(sayH) - 158 * scale).toFixed(1)}px, 0) scale(${textScale().toFixed(4)}) translateY(-100%)`;
        dom.hint.dataset.on = cues.hint && intro.done ? 'true' : 'false';
        dom.root.dataset.cue = cues.reading ? 'enter' : cues.space ? 'space' : '';
        dom.flash.style.opacity = Math.max(flash * 0.5, travelFade).toFixed(3);
        dom.stage.style.transform = shake > 0 ? `translate3d(${((Math.random() - 0.5) * 5).toFixed(1)}px, ${((Math.random() - 0.5) * 4).toFixed(1)}px, 0)` : '';
    }

    /** Ground line: dots behind the furthest point she has walked take the trail colours. */
    const groundPaths = new Map<string, Path2D>();
    function drawGround(st: Stage, v: View) {
        const layer = st.groundLine;
        const s = v.scale;
        const left = v.camX - st.start - 40;
        const right = v.camX - st.start + v.viewW / s + 40;
        if (layer.maxX < left || layer.minX > right) return;
        groundPaths.clear();
        const baseY = v.viewH * v.groundFrac;
        const pal = st.theme.dots;
        const trailUntil = furthest - st.start;
        const unrollC = intro.seedGx - st.start;
        for (const b of layer.buckets) {
            for (let i = 0; i < b.xs.length; i++) {
                const lx = b.xs[i];
                if (lx < left || lx > right) continue;
                if (!intro.done && Math.abs(lx - unrollC) > intro.unroll) continue;
                const hsh = b.hs[i];
                const trail = lx < trailUntil && lx > opts.startX - st.start;
                const color = trail ? (st.trail[hsh < 0.68 ? 0 : hsh < 0.91 ? 1 : 2] ?? st.trail[0]) : b.color;
                const alpha = trail ? 0.64 + hsh * 0.24 : b.alpha;
                const gx = st.start + lx;
                const sx = (gx - v.camX) * s + Math.sin(v.time * 0.9 + hsh * 40) * 0.25 * s;
                const height = st.elevation - b.ys[i];
                const sy = baseY - (height - v.camH) * s;
                const r = Math.max(0.5, b.rs[i] * (trail ? 1.12 : 1) * s);
                const key = `${color}:${Math.round(alpha * 5)}`;
                let path = groundPaths.get(key);
                if (!path) groundPaths.set(key, (path = new Path2D()));
                path.moveTo(sx + r, sy);
                path.arc(sx, sy, r, 0, Math.PI * 2);
            }
        }
        for (const [key, path] of groundPaths) {
            const [c, a] = key.split(':').map(Number);
            ctx.globalAlpha = a / 5;
            ctx.fillStyle = pal[c] ?? pal[0];
            ctx.fill(path);
        }
        ctx.globalAlpha = 1;
    }

    function drawIntro(ink: string) {
        const t = intro.t;
        const cx = viewW / 2;
        const cy = viewH * 0.445;
        const groundY = screenY(track.ground(intro.seedGx || cam.x + visibleW() / 2));
        const tGather = t - INTRO.hold;
        const tSeed = tGather - INTRO.gather;
        ctx.fillStyle = ink;
        if (tSeed < 0) {
            const breathe = 1 + Math.sin(t * 2.4) * 0.012;
            const g = smoothstep(tGather / INTRO.gather);
            for (const d of intro.dots) {
                const rv = clamp01((t - d.o * INTRO.reveal * 0.6) / (INTRO.reveal * 0.4));
                ctx.globalAlpha = rv * (1 - g * 0.4) * 0.8;
                ctx.beginPath();
                ctx.arc(lerp(cx + d.x * breathe, cx, g * g), lerp(cy + d.y * breathe, cy, g * g), d.r * (1 - g * 0.5), 0, Math.PI * 2);
                ctx.fill();
            }
            if (g > 0) {
                ctx.globalAlpha = g * 0.9;
                ctx.beginPath();
                ctx.arc(cx, cy, 2 + g * 3, 0, Math.PI * 2);
                ctx.fill();
            }
        } else {
            const fall = clamp01(tSeed / INTRO.fall);
            const impact = 0.62;
            if (fall < impact) {
                ctx.globalAlpha = 0.9;
                ctx.beginPath();
                ctx.arc(cx, lerp(cy, groundY, (fall / impact) ** 2), 4.5, 0, Math.PI * 2);
                ctx.fill();
            }
            for (let k = 0; k < 3; k++) {
                const rp = clamp01((fall - impact - k * 0.08) / (1 - impact));
                if (rp <= 0 || rp >= 1) continue;
                const rx = rp * 260 * scale;
                const ry = rx * 0.16;
                ctx.globalAlpha = (1 - rp) * 0.7;
                for (let a = 0; a < Math.PI * 2; a += 0.09) {
                    ctx.beginPath();
                    ctx.arc(cx + Math.cos(a) * rx, groundY + Math.sin(a) * ry, 1.3, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
        ctx.globalAlpha = 1;
    }

    function frame(now: number) {
        if (!running) return;
        const dt = Math.min(0.034, (now - last) / 1000);
        last = now;
        update(dt);
        render();
        raf = requestAnimationFrame(frame);
    }

    /** Mouse / touch on the world: tap her to hear a line, tap anywhere else to walk there. */
    function onPointer(e: PointerEvent) {
        if (paused || phase === 'atlas' || phase === 'cine') return;
        const r = dom.canvas.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const gx = screenX(player.x);
        const gy = screenY(track.ground(player.x) + player.lift);
        if (Math.abs(x - gx) < 40 * scale && y < gy + 6 && y > gy - 140 * scale) {
            say(SAYS.idle[pokeIndex++ % SAYS.idle.length]);
            if (hop < 0 && player.lift === 0) hop = 0;
            return;
        }
        if (phase === 'intro') return;
        walkTarget = Math.max(160, Math.min(track.length + 40, cam.x + x / scale));
        firstStep = true;
        input.used = true;
    }

    resize();
    setStage(track.stageAt(player.x).index);
    cam.x = camTargetX();
    cam.h = track.ground(player.x);
    // From the entry fork she stands centred; the camera settles to its 42% anchor as she sets off.
    if (opts.fromEntry) cam.x = player.x - 0.5 * visibleW();
    if (keepsakes.length) {
        keepsakes.forEach((_, k) => companionPos.push({ x: player.x - player.facing * (70 + 60 * k), h: track.ground(player.x) + 34 }));
        ev.onKeepsake([...keepsakes]);
    }
    if (phase === 'intro') {
        intro.walkFrom = cam.x - 80;
        intro.seedGx = cam.x + visibleW() * 0.5;
        player.x = intro.walkFrom;
        player.pose = 'stand';
    }
    dom.canvas.addEventListener('pointerdown', onPointer);
    const ro = new ResizeObserver(() => resize());
    ro.observe(dom.root);
    raf = requestAnimationFrame((n) => {
        last = n;
        frame(n);
    });

    return {
        dispose() {
            running = false;
            cancelAnimationFrame(raf);
            ro.disconnect();
            dom.canvas.removeEventListener('pointerdown', onPointer);
            input.dispose();
        },
        travelTo,
        setPaused(p: boolean) {
            paused = p;
            if (p) input.clear();
        },
        press(dir: -1 | 1, down: boolean) {
            input.setVirtual(dir, down);
            if (down) walkTarget = null;
        },
        action: () => input.queueAction(),
        enter: () => input.queueEnter(),
        /** Debug/testing hook. */
        state: () => ({
            phase,
            x: player.x,
            vx: player.vx,
            lift: player.lift,
            pose: player.pose,
            facing: player.facing,
            stage: stageIndex,
            stageId: track.stages[stageIndex]?.id,
            camX: cam.x,
            camH: cam.h,
            scale,
            density,
            paused,
            walkTarget,
            saying: sayTimer > 0 ? sayText : '',
            reading: signs.findIndex((s) => s.state === 'reading'),
            approach: signs.findIndex((s) => s.state === 'approach'),
            exhibitsOn: exhibits.filter((e) => e.on).length,
            discovery: disc ? { stage: disc.stage, index: disc.index } : null,
            keepsakes: [...keepsakes],
            cine: cine ? { kind: cine.kind, t: cine.t } : null,
            cues: { ...cues },
            length: track.length,
            introDone: intro.done,
            morphs: track.stages[stageIndex]?.morphs.map((m) => +(morphState.get(m)?.p ?? 0).toFixed(2)),
        }),
    };
}

export type GameHandle = ReturnType<typeof startGame>;
