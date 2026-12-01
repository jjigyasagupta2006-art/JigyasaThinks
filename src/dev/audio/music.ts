import type { ChimeKind } from '../engine/game';

/**
 * An original, generative ambient score for the walk, made entirely with the Web
 * Audio API — no recordings, so nothing to license. Soft pad chords in D drift
 * through a slowly breathing filter, sparse pentatonic chimes fall into a long
 * reverb, and a faint layer of air sits underneath. Note choice and timing are
 * randomised, so it never loops audibly. Dark worlds lower the register and close
 * the filter. Small chimes mark discoveries, signs and landings.
 *
 * Audio only starts after a user gesture (choosing a path or the music button),
 * as browsers require, and the overall level is kept deliberately low.
 */

export type Music = {
    /** Call from a user gesture. Resolves once audio is running. */
    start(): Promise<void>;
    setEnabled(on: boolean): void;
    isEnabled(): boolean;
    setMood(dark: boolean): void;
    /** Lower the level while the visitor is looking at work (viewer open). */
    duck(on: boolean): void;
    chime(kind: ChimeKind): void;
    /** Testing hook: whether audio is enabled, the context state, and the current output level (RMS). */
    debug(): { enabled: boolean; context: string; level: number };
    dispose(): void;
};

/** Overall level: quiet, but still audible on laptop speakers (about -33 dBFS RMS at its fullest). */
const MASTER = 1.1;
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

/** Dmaj9 → Bm9 → Gmaj7(♯11) → Asus2, voiced low and open. */
const CHORDS = [
    [50, 57, 61, 64, 66],
    [47, 54, 57, 61, 62],
    [43, 50, 54, 59, 61],
    [45, 52, 59, 61, 64],
];
/** D major pentatonic for the chimes (light worlds an octave above dark ones). */
const PENTA = [74, 76, 78, 81, 83, 86];

export function createMusic(): Music {
    let ctx: AudioContext | null = null;
    let master: GainNode | null = null;
    let padFilter: BiquadFilterNode | null = null;
    let reverbIn: ConvolverNode | null = null;
    let wet: GainNode | null = null;
    let dry: GainNode | null = null;
    let enabled = false;
    let dark = false;
    let ducked = false;
    let chordIndex = 0;
    let timers: number[] = [];
    let started = false;
    let meter: AnalyserNode | null = null;

    const level = () => (enabled ? MASTER * (ducked ? 0.45 : 1) : 0);

    function impulse(c: AudioContext, seconds: number) {
        const len = Math.round(c.sampleRate * seconds);
        const buf = c.createBuffer(2, len, c.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
            const data = buf.getChannelData(ch);
            for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
        }
        return buf;
    }

    function build() {
        const c = new AudioContext();
        ctx = c;
        master = c.createGain();
        master.gain.value = 0;
        master.connect(c.destination);

        const verb = c.createConvolver();
        verb.buffer = impulse(c, 3.4);
        reverbIn = verb;
        wet = c.createGain();
        wet.gain.value = 0.55;
        dry = c.createGain();
        dry.gain.value = 0.6;
        verb.connect(wet).connect(master);
        dry.connect(master);

        padFilter = c.createBiquadFilter();
        padFilter.type = 'lowpass';
        padFilter.frequency.value = 1100;
        padFilter.Q.value = 0.4;
        padFilter.connect(dry);
        padFilter.connect(verb);
        // The filter breathes very slowly.
        const lfo = c.createOscillator();
        const lfoGain = c.createGain();
        lfo.frequency.value = 0.045;
        lfoGain.gain.value = 240;
        lfo.connect(lfoGain).connect(padFilter.frequency);
        lfo.start();

        // A faint bed of air: filtered noise.
        const noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
        const nd = noise.getChannelData(0);
        let b = 0;
        for (let i = 0; i < nd.length; i++) {
            b = 0.985 * b + 0.015 * (Math.random() * 2 - 1);
            nd[i] = b * 6;
        }
        const air = c.createBufferSource();
        air.buffer = noise;
        air.loop = true;
        const airFilter = c.createBiquadFilter();
        airFilter.type = 'bandpass';
        airFilter.frequency.value = 650;
        airFilter.Q.value = 0.5;
        const airGain = c.createGain();
        airGain.gain.value = 0.012;
        air.connect(airFilter).connect(airGain).connect(verb);
        air.start();

        // Keep it quiet while the tab is hidden.
        document.addEventListener('visibilitychange', onVisibility);
    }

    function onVisibility() {
        if (!ctx) return;
        if (document.hidden) void ctx.suspend();
        else if (enabled) void ctx.resume();
    }

    function voice(freq: number, at: number, dur: number, gain: number) {
        if (!ctx || !padFilter) return;
        const c = ctx;
        const g = c.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(gain, at + 3.2);
        g.gain.setValueAtTime(gain, at + dur - 4);
        g.gain.linearRampToValueAtTime(0, at + dur);
        g.connect(padFilter);
        for (const [type, detune, mul] of [
            ['sine', -5, 1],
            ['triangle', 6, 0.35],
        ] as const) {
            const o = c.createOscillator();
            o.type = type;
            o.frequency.value = freq;
            o.detune.value = detune;
            const og = c.createGain();
            og.gain.value = mul;
            o.connect(og).connect(g);
            o.start(at);
            o.stop(at + dur + 0.1);
        }
    }

    function nextChord() {
        if (!ctx || !enabled) return;
        const at = ctx.currentTime + 0.05;
        const dur = 11 + Math.random() * 3;
        const chord = CHORDS[chordIndex++ % CHORDS.length];
        chord.forEach((n, i) => voice(midi(n - (dark ? 12 : 0) * (i < 2 ? 1 : 0)), at + i * 0.35, dur, i === 0 ? 0.022 : 0.016));
        timers.push(window.setTimeout(nextChord, (dur - 4.5) * 1000));
    }

    function bell(n: number, at: number, gain: number, decay = 2.6) {
        if (!ctx || !dry) return;
        const c = ctx;
        const g = c.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(gain, at + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
        const o = c.createOscillator();
        o.type = 'sine';
        o.frequency.value = midi(n);
        const o2 = c.createOscillator();
        o2.type = 'triangle';
        o2.frequency.value = midi(n) * 2;
        const g2 = c.createGain();
        g2.gain.value = 0.18;
        o.connect(g);
        o2.connect(g2).connect(g);
        // Chimes live mostly in the reverb, with a little of the dry note on top.
        const drySend = c.createGain();
        drySend.gain.value = 0.35;
        g.connect(drySend).connect(dry);
        if (reverbIn) g.connect(reverbIn);
        o.start(at);
        o2.start(at);
        o.stop(at + decay + 0.1);
        o2.stop(at + decay + 0.1);
    }

    function chimes() {
        if (!ctx || !enabled) return;
        const at = ctx.currentTime + 0.05;
        const shift = dark ? -12 : 0;
        const n = PENTA[Math.floor(Math.random() * PENTA.length)] + shift;
        bell(n, at, 0.028);
        if (Math.random() < 0.3) bell(PENTA[Math.floor(Math.random() * PENTA.length)] + shift, at + 0.42 + Math.random() * 0.3, 0.018);
        timers.push(window.setTimeout(chimes, 2600 + Math.random() * 4800));
    }

    function schedule() {
        timers.forEach((t) => clearTimeout(t));
        timers = [];
        nextChord();
        timers.push(window.setTimeout(chimes, 1800));
    }

    function applyLevel(time = 1.4) {
        if (!ctx || !master) return;
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(master.gain.value, now);
        master.gain.linearRampToValueAtTime(level(), now + time);
    }

    return {
        async start() {
            if (!ctx) build();
            if (!ctx) return;
            if (ctx.state !== 'running') await ctx.resume().catch(() => {});
            if (enabled && !started) {
                started = true;
                schedule();
            }
            applyLevel();
        },
        setEnabled(on) {
            enabled = on;
            if (!ctx) return;
            if (on) {
                void ctx.resume().then(() => {
                    if (!started) {
                        started = true;
                        schedule();
                    }
                    applyLevel();
                });
            } else {
                applyLevel(0.6);
                timers.forEach((t) => clearTimeout(t));
                timers = [];
                started = false;
                window.setTimeout(() => {
                    if (!enabled) void ctx?.suspend();
                }, 700);
            }
        },
        isEnabled: () => enabled,
        setMood(d) {
            if (d === dark) return;
            dark = d;
            if (ctx && padFilter) padFilter.frequency.setTargetAtTime(d ? 640 : 1100, ctx.currentTime, 2.5);
        },
        duck(on) {
            ducked = on;
            applyLevel(0.8);
        },
        chime(kind) {
            if (!ctx || !enabled || ctx.state !== 'running') return;
            const at = ctx.currentTime + 0.02;
            const s = dark ? -12 : 0;
            if (kind === 'find') {
                bell(81 + s, at, 0.05, 1.8);
                bell(86 + s, at + 0.12, 0.04, 2.2);
            } else if (kind === 'keepsake') {
                [74, 78, 81, 86].forEach((n, i) => bell(n + s, at + i * 0.09, 0.045, 2.4));
            } else if (kind === 'sign') {
                bell(78 + s, at, 0.035, 2.4);
            } else if (kind === 'say') {
                bell(88 + s, at, 0.014, 0.9);
            } else if (kind === 'travel') {
                [86, 81, 78].forEach((n, i) => bell(n + s, at + i * 0.07, 0.03, 1.6));
            } else if (kind === 'land') {
                const c = ctx;
                const o = c.createOscillator();
                const g = c.createGain();
                o.frequency.setValueAtTime(140, at);
                o.frequency.exponentialRampToValueAtTime(60, at + 0.25);
                g.gain.setValueAtTime(0.06, at);
                g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
                o.connect(g).connect(master!);
                o.start(at);
                o.stop(at + 0.32);
            }
        },
        debug() {
            let rms = 0;
            if (ctx && master) {
                if (!meter) {
                    meter = ctx.createAnalyser();
                    meter.fftSize = 2048;
                    master.connect(meter);
                }
                const buf = new Float32Array(meter.fftSize);
                meter.getFloatTimeDomainData(buf);
                rms = Math.sqrt(buf.reduce((a, v) => a + v * v, 0) / buf.length);
            }
            return { enabled, context: ctx?.state ?? 'none', level: rms };
        },
        dispose() {
            timers.forEach((t) => clearTimeout(t));
            timers = [];
            started = false;
            document.removeEventListener('visibilitychange', onVisibility);
            void ctx?.close();
            ctx = null;
            master = padFilter = reverbIn = wet = dry = meter = null;
        },
    };
}
