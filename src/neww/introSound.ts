import { liveOut, noise, prepareSound, type Out } from './menuSound';

/**
 * The "Curiosity" intro's one sound, a soft whoosh as the panel slides away (Intro.tsx), made with the menu's Web
 * Audio engine (menuSound.ts): no files. They follow the site's sound button, and
 * browsers allow them only once the visitor has clicked, tapped or pressed a key, so
 * before that the intro simply plays silently.
 */

export type IntroSoundName = 'slide';

/** Kept soft: the intro should be felt more than heard. */
const LEVEL = 0.3;

const SOUNDS: Record<IntroSoundName, (o: Out, t: number) => void> = {
    // The panel slides away: a soft breath of air.
    slide: (o, t) => {
        const { ctx } = o;
        const len = Math.floor(ctx.sampleRate * 0.75);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.2;
        bp.frequency.setValueAtTime(500, t);
        bp.frequency.exponentialRampToValueAtTime(2400, t + 0.6);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.3);
        g.gain.linearRampToValueAtTime(0, t + 0.72);
        src.connect(bp).connect(g).connect(o.out);
        src.start(t);
        noise(o, t + 0.02, 3000, 0.02, 0.02);
    },
};

function schedule(ctx: BaseAudioContext, master: AudioNode, room: AudioNode, name: IntroSoundName, t: number) {
    const g = ctx.createGain();
    g.gain.value = LEVEL;
    g.connect(master);
    const r = ctx.createGain();
    r.gain.value = LEVEL;
    r.connect(room);
    SOUNDS[name]({ ctx, out: g, room: r }, t);
}

const devLog: string[] | null = import.meta.env.DEV ? [] : null;
if (devLog) (window as unknown as { __introSound?: unknown }).__introSound = { log: devLog };

export const introSound = {
    /** Start the engine (silent until sound is allowed). */
    prepare() {
        try {
            prepareSound();
        } catch {
            /* no sound: fine */
        }
    },
    play(name: IntroSoundName) {
        try {
            const l = liveOut();
            if (!l) return;
            schedule(l.ctx, l.master, l.room, name, l.t);
            devLog?.push(name);
        } catch {
            /* audio failed: the intro is the same without it */
        }
    },
};
