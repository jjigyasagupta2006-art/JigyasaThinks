/**
 * Sounds for the top-right menu and the About page, made in the browser with the Web
 * Audio API (no audio files). They recreate the reference site's sounds
 * (pacomepertant.com) from measurements of its files (pitch, timing, envelope,
 * loudness); its own files are not used, as they carry no licence for reuse.
 *
 * When each plays, as on the reference:
 *   open      — the pill is clicked: a short woody "blip" (≈447 Hz, gone in ~60 ms)
 *   close     — the × is clicked (or Esc): a tick, then a low "bloop" falling to ≈135 Hz
 *   works     — "works" leads somewhere new: a quick mallet roll on D-major notes
 *   about     — "about": a glassy, strummed D-major bell chord
 *   toggle    — the sound button (heard when sound is switched on)
 *   hover     — About: the pointer reaches a social link: a tiny pitched tap (≈673 Hz)
 *   tick      — About: each sticker in the cursor trail: a dry click
 *   longclick — About: a project in the carousel is chosen: two clicks and a rising swell
 * Nothing plays on menu hover, for "contact", when the dimmed page is clicked, on
 * scroll or on the browser's back button (as on the reference). Levels match the
 * reference's (measured loudness after its volumes).
 *
 * Nothing plays before the visitor interacts (the menu is the first interaction).
 * If audio is unavailable or blocked, every call quietly does nothing.
 * The on/off choice is remembered on this device.
 */

export type MenuSoundName = 'open' | 'close' | 'works' | 'about' | 'toggle' | 'hover' | 'tick' | 'longclick';

const KEY = 'wg-sound';

export type Out = { ctx: BaseAudioContext; out: AudioNode; room: AudioNode };
type Voice = { f: number; to?: number; glide?: number; gain: number; at?: number; attack?: number; tau: number; type?: OscillatorType; wet?: boolean };

/** One oscillator: a quick attack, then an exponential fall with time constant `tau` (s). */
export function voice(o: Out, t0: number, v: Voice) {
    const { ctx } = o;
    const t = t0 + (v.at ?? 0);
    const attack = v.attack ?? 0.004;
    const osc = ctx.createOscillator();
    osc.type = v.type ?? 'sine';
    osc.frequency.setValueAtTime(v.f, t);
    if (v.to) osc.frequency.exponentialRampToValueAtTime(v.to, t + (v.glide ?? 0.04));
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v.gain, t + attack);
    g.gain.setTargetAtTime(0, t + attack, v.tau);
    osc.connect(g).connect(o.out);
    if (v.wet) g.connect(o.room);
    osc.start(t);
    osc.stop(t + attack + v.tau * 9 + 0.02);
}

/** A short band of noise (the "edge" of a tap). */
export function noise(o: Out, t: number, f: number, gain: number, tau: number) {
    const { ctx } = o;
    const len = Math.max(1, Math.floor(ctx.sampleRate * (tau * 8 + 0.01)));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f;
    bp.Q.value = 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.002);
    g.gain.setTargetAtTime(0, t + 0.002, tau);
    src.connect(bp).connect(g).connect(o.out);
    src.start(t);
}

/**
 * The close "bloop": one voice that falls from 700 Hz to a low ≈135 Hz body, holds
 * it briefly and fades (one voice, so the body never beats against itself).
 */
function bloop(o: Out, t: number, gain: number) {
    const { ctx } = o;
    const parts: [number, number][] = [[1, 1], [2, 0.55], [3, 0.12]];
    for (const [mul, g0] of parts) {
        const osc = ctx.createOscillator();
        osc.frequency.setValueAtTime(700 * mul, t);
        osc.frequency.exponentialRampToValueAtTime(135 * mul, t + 0.05);
        osc.frequency.linearRampToValueAtTime(142 * mul, t + 0.2);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(gain * g0, t + 0.02);
        g.gain.setTargetAtTime(gain * g0 * 0.8, t + 0.02, 0.08);
        g.gain.setTargetAtTime(0, t + 0.12, 0.03);
        osc.connect(g).connect(o.out);
        osc.start(t);
        osc.stop(t + 0.5);
    }
}

/**
 * A glassy bell: a bright strike that falls ~20 dB in 60 ms, then a quiet ring of
 * about a second (as measured on the reference), plus two inharmonic partials.
 */
export function bell(o: Out, t: number, f: number, gain: number, bright = 1) {
    voice(o, t, { f, gain, attack: 0.006, tau: 0.022, wet: true });
    voice(o, t, { f, gain: gain * 0.17, attack: 0.01, tau: 0.2, wet: true });
    voice(o, t, { f: f * 2.76, gain: gain * 0.2 * bright, attack: 0.003, tau: 0.03, wet: true });
    voice(o, t, { f: f * 5.4, gain: gain * 0.07 * bright, attack: 0.002, tau: 0.015, wet: true });
}

/** A mallet hit: short and wooden, with a faint fourth partial. */
export function mallet(o: Out, t: number, f: number, gain: number, tau = 0.05) {
    voice(o, t, { f, gain, attack: 0.008, tau, wet: true });
    voice(o, t, { f: f * 3.93, gain: gain * 0.12, attack: 0.002, tau: 0.012, wet: true });
}

// D major (as in the reference): D4 294, D5 587, F#5 740, A5 880, D6 1175.
const ROLL = [587, 294, 587, 740, 294, 880, 740, 587, 294, 880, 740, 587, 294, 740, 587, 740];

/** Each sound, scheduled at t (s). `level` scales it to the reference's loudness. */
const SOUNDS: Record<MenuSoundName, { level: number; play: (o: Out, t: number) => void }> = {
    open: {
        level: 1,
        play: (o, t) => {
            const s = t + 0.021; // the reference's file starts after 21 ms
            voice(o, s, { f: 462, to: 440, glide: 0.04, gain: 0.9, attack: 0.004, tau: 0.011 });
            voice(o, s, { f: 754, gain: 0.2, attack: 0.003, tau: 0.007 });
            voice(o, s, { f: 161, gain: 0.18, attack: 0.004, tau: 0.012 });
        },
    },
    close: {
        level: 1,
        play: (o, t) => {
            // A tick (the loudest moment, at ~20 ms)…
            voice(o, t + 0.004, { f: 520, gain: 1, attack: 0.014, tau: 0.016 });
            noise(o, t + 0.012, 2500, 0.55, 0.008);
            // …then, ~8 dB lower, a "bloop" that falls into a low body and fades by ~340 ms.
            bloop(o, t + 0.08, 0.5);
        },
    },
    works: {
        level: 1,
        play: (o, t) => {
            const s = t + 0.244; // the reference's file starts after 244 ms
            // One clear hit with a sub thump, then a quick, quiet roll that dies away over ~0.5 s.
            ROLL.forEach((f, k) => {
                const at = s + k * 0.047;
                mallet(o, at, f, k === 0 ? 1 : 0.12 * Math.pow(0.9, k - 1), k === 0 ? 0.05 : 0.08);
                if (k === 0) voice(o, at, { f: 54, gain: 0.8, attack: 0.006, tau: 0.06 });
                else if (k % 3 === 0 && k < 9) voice(o, at, { f: 54, gain: 0.14 * Math.pow(0.8, k), attack: 0.006, tau: 0.03 });
            });
        },
    },
    about: {
        level: 1,
        play: (o, t) => {
            const s = t + 0.24; // the reference's file starts after 240 ms
            voice(o, s, { f: 90, gain: 0.08, attack: 0.004, tau: 0.03 });
            // A strummed chord, D5, A5, F#5, D6 over 60 ms, building to its last note.
            bell(o, s, 594, 0.2);
            bell(o, s + 0.02, 877, 0.26);
            bell(o, s + 0.045, 737, 0.32);
            bell(o, s + 0.06, 1176, 0.18, 0.5);
        },
    },
    toggle: {
        level: 1,
        play: (o, t) => SOUNDS.open.play(o, t),
    },
    hover: {
        level: 1,
        play: (o, t) => {
            // ≈673 Hz (E5) with 517 and 711 Hz partials, gone (−40 dB) in 20 ms.
            voice(o, t, { f: 673, gain: 1, attack: 0.002, tau: 0.0043 });
            voice(o, t, { f: 517, gain: 0.45, attack: 0.002, tau: 0.0035 });
            voice(o, t, { f: 711, gain: 0.35, attack: 0.002, tau: 0.0035 });
        },
    },
    tick: {
        level: 1,
        play: (o, t) => {
            // A dry click around 3.6 kHz, gone (−40 dB) in about 6 ms.
            noise(o, t, 3600, 1, 0.0013);
            voice(o, t, { f: 2900, gain: 0.45, attack: 0.0005, tau: 0.0012 });
        },
    },
    longclick: {
        level: 1,
        play: (o, t) => {
            const { ctx } = o;
            // Two clicks…
            for (const [at, g] of [[0.06, 0.55], [0.24, 0.8]] as const) {
                noise(o, t + at, 2200, g, 0.004);
                voice(o, t + at, { f: 900, gain: g * 0.5, attack: 0.001, tau: 0.006 });
            }
            // …then a swell (B2 with F#4 and B4) and rising noise, peaking at 0.68 s, gone by ~1.1 s.
            const peak = t + 0.676;
            for (const [f0, f1, g0] of [[115, 123.5, 1], [345, 370, 0.62], [460, 494, 0.5]] as const) {
                const osc = ctx.createOscillator();
                osc.frequency.setValueAtTime(f0, t + 0.26);
                osc.frequency.exponentialRampToValueAtTime(f1, peak);
                const g = ctx.createGain();
                g.gain.setValueAtTime(0.0001, t + 0.26);
                g.gain.exponentialRampToValueAtTime(g0, peak);
                g.gain.linearRampToValueAtTime(g0 * 0.8, peak + 0.08);
                g.gain.setTargetAtTime(0, peak + 0.08, 0.055);
                osc.connect(g).connect(o.out);
                osc.start(t + 0.26);
                osc.stop(t + 1.3);
            }
            const len = Math.floor(ctx.sampleRate * 0.9);
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = buf.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
            const src = ctx.createBufferSource();
            src.buffer = buf;
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.Q.value = 1.2;
            bp.frequency.setValueAtTime(300, t + 0.26);
            bp.frequency.exponentialRampToValueAtTime(1500, t + 0.88);
            const ng = ctx.createGain();
            ng.gain.setValueAtTime(0.0001, t + 0.26);
            ng.gain.exponentialRampToValueAtTime(0.42, t + 0.84);
            ng.gain.setTargetAtTime(0, t + 0.88, 0.04);
            src.connect(bp).connect(ng).connect(o.out);
            src.start(t + 0.26);
        },
    },
};

/**
 * Playback volumes: the loudness each sound had on the reference after its own
 * volume (≈ −24.5, −25.1, −27.5 and −27.3 LUFS for click, close, home, about;
 * −36.7, −42.7 and −18.7 LUFS for hover, tick and longclick), matched by
 * measuring these sounds the same way.
 */
const GAIN: Record<MenuSoundName, number> = { open: 0.528, close: 0.24, works: 0.2, about: 0.444, toggle: 0.528, hover: 0.16, tick: 0.215, longclick: 0.245 };

/** A short generated room so the bells and mallets ring out a little. */
function makeRoom(ctx: BaseAudioContext, out: AudioNode) {
    const len = Math.floor(ctx.sampleRate * 1.1);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    }
    const conv = ctx.createConvolver();
    conv.buffer = buf;
    const wet = ctx.createGain();
    wet.gain.value = 0.18;
    conv.connect(wet).connect(out);
    return conv;
}

let live: { ctx: AudioContext; master: GainNode; room: ConvolverNode } | null = null;
let failed = false;
/** Has the visitor interacted yet (a click, tap or key)? Browsers allow sound only after that. */
let activated = false;
const hasActivation = () => activated || !!(navigator as unknown as { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;
let muted = readMuted();
const lastAt = new Map<MenuSoundName, number>();
const listeners = new Set<(muted: boolean) => void>();

function readMuted() {
    try {
        return localStorage.getItem(KEY) === 'off';
    } catch {
        return false;
    }
}

function audio() {
    if (failed) return null;
    if (live) return live;
    try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) {
            failed = true;
            return null;
        }
        const ctx = new AC();
        const master = ctx.createGain();
        master.gain.value = muted ? 0 : 1;
        master.connect(ctx.destination);
        live = { ctx, master, room: makeRoom(ctx, master) };
        return live;
    } catch {
        failed = true;
        return null;
    }
}

/** Schedule one sound into a graph: its own gain, then the shared output and room. */
function schedule(ctx: BaseAudioContext, master: AudioNode, room: AudioNode, name: MenuSoundName, t: number) {
    const g = ctx.createGain();
    g.gain.value = GAIN[name] * SOUNDS[name].level;
    g.connect(master);
    const r = ctx.createGain();
    r.gain.value = GAIN[name] * SOUNDS[name].level;
    r.connect(room);
    SOUNDS[name].play({ ctx, out: g, room: r }, t);
}

/** Development only: the sounds actually played (for the tests), and an offline render (for level checks). */
const devLog: string[] | null = import.meta.env.DEV ? [] : null;
if (devLog) {
    (window as unknown as { __menuSound?: unknown }).__menuSound = {
        log: devLog,
        async render(name: MenuSoundName, seconds = 2) {
            const ctx = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
            const master = ctx.createGain();
            master.connect(ctx.destination);
            schedule(ctx, master, makeRoom(ctx, master), name, 0);
            const buf = await ctx.startRendering();
            return [Array.from(buf.getChannelData(0)), Array.from(buf.getChannelData(1))];
        },
    };
}

/**
 * Starting the audio engine can take ~0.1 s, which would hold up the menu's first
 * frames if it happened on the click. So it starts in idle time right after the
 * visitor's first interaction anywhere (a user gesture: nothing plays, and the
 * browser allows it); by the time the menu is clicked it is ready.
 */
if (typeof window !== 'undefined') {
    const events = ['pointerdown', 'pointerup', 'keydown'] as const;
    const warm = (e: Event) => {
        // Touch counts as a gesture only when the finger lifts.
        if (e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
        activated = true;
        events.forEach((t) => window.removeEventListener(t, warm, true));
        if (muted) return;
        // The intro may have started the engine already, waiting for this moment.
        if (live?.ctx.state === 'suspended') void live.ctx.resume().catch(() => {});
        const later = window.requestIdleCallback ? (cb: () => void) => window.requestIdleCallback(cb, { timeout: 250 }) : (cb: () => void) => window.setTimeout(cb, 1);
        later(() => {
            if (!muted) audio();
        });
    };
    events.forEach((t) => window.addEventListener(t, warm, { capture: true, passive: true }));
}

/**
 * For the intro (introSound.ts): start the engine early. It stays silent until the
 * browser allows sound (the visitor's first click, tap or key).
 */
export function prepareSound() {
    if (!muted) audio();
}

/** For the intro: where to schedule a sound now, or null if it couldn't be heard (muted, or not allowed yet). */
export function liveOut(): { ctx: BaseAudioContext; master: AudioNode; room: AudioNode; t: number } | null {
    if (muted || !live || live.ctx.state !== 'running') return null;
    return { ctx: live.ctx, master: live.master, room: live.room, t: live.ctx.currentTime + 0.005 };
}

/** Never the same sound twice within this long (s): no stutter from double events. */
const MIN_GAP = 0.06;

export const menuSound = {
    play(name: MenuSoundName) {
        // Before any interaction nothing could be heard anyway: don't even start the engine.
        if (muted || !hasActivation()) return;
        const a = audio();
        if (!a) return;
        try {
            if (a.ctx.state === 'suspended') void a.ctx.resume().catch(() => {});
            const now = a.ctx.currentTime;
            const prev = lastAt.get(name);
            if (prev !== undefined && now - prev < MIN_GAP) return;
            lastAt.set(name, now);
            schedule(a.ctx, a.master, a.room, name, now + 0.005);
            devLog?.push(name);
        } catch {
            /* audio failed: the menu works the same without it */
        }
    },
    isMuted: () => muted,
    setMuted(on: boolean) {
        muted = on;
        // Muting also silences anything still ringing.
        if (live) {
            try {
                live.master.gain.setTargetAtTime(on ? 0 : 1, live.ctx.currentTime, 0.02);
            } catch {
                /* ignore */
            }
        }
        try {
            localStorage.setItem(KEY, on ? 'off' : 'on');
        } catch {
            /* not remembered: fine */
        }
        listeners.forEach((l) => l(on));
    },
    subscribe(l: (muted: boolean) => void) {
        listeners.add(l);
        return () => {
            listeners.delete(l);
        };
    },
};
