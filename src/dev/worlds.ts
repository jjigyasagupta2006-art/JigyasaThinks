import { makeLayer, type DotSpec } from './world/dots';
import {
    bubble,
    building,
    cloud,
    converge,
    dottedPath,
    groundBox,
    groundLine,
    groundShadow,
    lily,
    magnifier,
    phone,
    posts,
    rolling,
    signpost,
    spiral,
    stippleTree,
    swirl,
    type Ground,
} from './world/build';
import { bloom, chapterFlag, kaleidoscope, tilesSettle, untangle, words } from './world/moments';
import { buildTrack } from './world/track';
import type { Discovery, Exhibit, Label, Morph, Picture, Say, SignSpec, StageSpec, Theme } from './world/types';
import { ELYSIAN, PROCESS, PROJECTS, SAYS, SIDE_QUESTS, SITE, REMARKS } from './content';

/**
 * The walk, stage by stage, on one continuous track. The world is stylised —
 * dotted ground, stippled trees, line-art props — but her work never is: every
 * project image is shown as the original file (an Exhibit), inside a dotted
 * frame, and opens full-size in the project viewer.
 *
 * Each stop shows something real: a project sign, the work itself, a moment in
 * the environment that echoes the project's idea, and a line in her own words.
 * Seams follow the reference's rhythm: walk → drop into the dark → walkable rise
 * → launch up → fall back to the cream ground → walk into "how I work" and the finale.
 *
 * Colour indices in every theme's `dots`:
 *   0 ink · 1 accent · 2 mid · 3 light · 4 rose · 5 project accent · 6 project accent 2
 */

const CREAM = '#F4E4E2';
const INK = '#171717';
const MAROON = '#901C39';
const ROSE = '#B83757';
const PINK = '#FFC1D0';
const DARK = '#303030';

const light = (extra: string[] = []): Theme => ({ paper: CREAM, ink: INK, accent: MAROON, dots: [INK, MAROON, '#86716d', '#bfa6a2', ROSE, ...extra] });
const dark = (paper: string, extra: string[] = []): Theme => ({ paper, ink: CREAM, accent: PINK, dots: [CREAM, PINK, '#a99591', '#6f625f', ROSE, ...extra], dark: true });

const project = (id: string) => PROJECTS.find((p) => p.id === id)!;

function signFor(id: string, x: number, top = 286): SignSpec {
    const p = project(id);
    return { x, top, kicker: p.kicker, title: p.title, tagline: p.tagline, body: p.summary, meta: p.meta, enter: { href: `#project:${id}`, label: 'Open the project' } };
}

/** Space discoveries for a project: its real images, each opening the viewer. */
function findsFor(id: string): { intro: string; items: Discovery[] } {
    const p = project(id);
    return {
        intro: p.tagline,
        items: p.media.flatMap((m, i) => (m.kind === 'video' ? [] : [{ title: m.alt, image: m.src, href: `#project:${id}:${i}`, hrefLabel: 'View it full size' }])),
    };
}

/** An exhibit of one of a project's own media files, at its true proportions. */
function show(id: string, index: number, x: number, w: number, lift: number, extra: Partial<Exhibit> = {}): Exhibit {
    const m = project(id).media[index];
    const aspect = ASPECT[m.src] ?? 1;
    return { x, lift, w, h: Math.round(w / aspect), src: m.src, alt: m.alt, project: id, index, ...extra };
}

/** Width/height of her images (from the files in /public), so frames never distort them. */
const ASPECT: Record<string, number> = {
    '/pj12.png': 0.491,
    '/pj1.png': 0.491,
    '/myth.jpg': 0.724,
    '/home page .jpg': 0.309,
    '/chat frame .jpg': 1.233,
    '/counsellor 2.jpg': 1.233,
    '/vc first box.jpg': 0.692,
    '/poster vc mockup 2.jpg': 1.333,
    '/vc box right.jpg': 1.054,
    '/4 vc .jpg': 3.281,
    '/Free_Book_Mockup_2.jpg': 1.333,
    '/1.jpg': 1.497,
    '/3.jpg': 1.497,
    '/c9.jpg': 0.786,
    '/c8.jpg': 0.66,
    '/c4.jpg': 1.011,
    '/c5.jpg': 0.75,
    '/c7.gif': 1.58,
    '/events page 1.jpg': 1.651,
};

type Parts = {
    back: { dots: DotSpec[]; parallax: number }[];
    front: DotSpec[];
    ground: DotSpec[];
    pictures?: Picture[];
    labels: Label[];
    exhibits?: Exhibit[];
    morphs?: Morph[];
    says?: Say[];
};

/** Dotted frames for exhibits: a board on two posts, or a phone on a little stand. */
function exhibitFrames(ex: Exhibit[], g: Ground, seed: number): { dots: DotSpec[]; labels: Label[] } {
    const dots: DotSpec[] = [];
    const labels: Label[] = [];
    ex.forEach((e, i) => {
        if (e.frame === 'phone') {
            dots.push(...phone(e.x - 7, g, e.w + 14, e.h + 28, [0, 2], seed + i, e.lift - 12).dots);
        } else {
            dots.push(...groundBox(e.x - 7, g, e.w + 14, e.h + 14, [0, 2], seed + i, e.lift - 7));
            if (e.lift > 24) dots.push(...posts(e.x - 7, g, e.w + 14, e.lift - 7, [0, 2], seed + 40 + i));
        }
        if (e.caption) labels.push({ x: e.x + e.w / 2, y: e.lift - 22, text: e.caption, size: 10, align: 'center', tone: 'muted', font: 'mono' });
    });
    return { dots, labels };
}

function stage(base: Omit<StageSpec, 'back' | 'front' | 'groundLine' | 'pictures' | 'pictureLayers' | 'labels' | 'exhibits' | 'morphs' | 'says'>, parts: Parts): StageSpec {
    const frames = exhibitFrames(parts.exhibits ?? [], base.ground, 900 + base.length);
    return {
        ...base,
        back: parts.back.map((b) => makeLayer(b.dots, { parallax: b.parallax, reveal: true, breathe: true, sway: 0.7, part: b.parallax > 0.7 })),
        front: [makeLayer([...parts.front, ...frames.dots], { reveal: true, breathe: true, sway: 0.45, part: true })],
        groundLine: makeLayer(parts.ground, { part: true, sway: 0.25 }),
        pictures: parts.pictures ?? [],
        pictureLayers: [],
        labels: [...parts.labels, ...frames.labels],
        exhibits: parts.exhibits ?? [],
        morphs: parts.morphs ?? [],
        says: parts.says ?? [],
    };
}

const ground = (g: Ground, length: number, seed: number, from = -40, colors = [0, 2, 3]) => groundLine(g, from, length + 40, colors, seed, false);
const speckle = (g: Ground, length: number, seed: number) => groundShadow(g, 0, length, [2, 3], seed);

/** Signpost before a seam: "← previous · next →", like the reference's world signs. */
function exitSign(g: Ground, length: number, prev: string | null, next: string, seed: number) {
    const x = length - 150;
    return {
        dots: signpost(x, g, [0, 2], seed),
        label: { x, y: 66, text: `${prev ? `← ${prev}     ` : ''}${next} →`, size: 11, align: 'center', tone: 'muted', font: 'mono' } as Label,
    };
}

const LILY = { stem: [0, 2], bloom: [1, 4] };

/** A bare dotted flagpole (its pennant is a Morph that rises as she passes). */
const pole = (x: number, g: Ground, h: number, seed: number) =>
    dottedPath(
        [
            [x, -g(x)],
            [x, -g(x) - h],
        ],
        { spacing: 4.4, r: [0.7, 1.3], colors: [0, 2], alpha: [0.45, 0.85], jitter: 0.3, seed },
    );

// ── 1 · Curiosity: who she is, in a lily field that opens as she walks ─────
function curiosity(): StageSpec {
    const g = rolling(12, 3);
    const length = 2400;
    const s = exitSign(g, length, null, 'Discovery Commerce', 77);
    const lilies: [number, number][] = [
        [1150, 168],
        [1230, 226],
        [1320, 182],
        [2020, 240],
        [2100, 176],
        [2185, 214],
    ];
    return stage(
        {
            id: 'curiosity',
            name: 'Curiosity',
            theme: light(),
            length,
            elevation: 0,
            ground: g,
            signs: [
                {
                    x: 780,
                    top: 292,
                    kicker: `${SITE.short} · ${SITE.meaning.word} · noun`,
                    title: "Hi, I'm Jigyasa",
                    tagline: SITE.role,
                    body: SITE.tagline,
                    meta: ['curiosity, in Sanskrit'],
                },
                {
                    x: 1560,
                    top: 288,
                    kicker: SITE.about[0].split(',')[0],
                    title: 'Curious human the rest of the time',
                    tagline: 'What I bring to the table..',
                    body: `${SITE.brings.join(' · ')}.`,
                },
            ],
            sign: 'notebook',
            discoveries: {
                intro: SITE.role,
                from: 1050,
                items: [
                    { title: `${SITE.meaning.gloss} ${SITE.meaning.word} — ${SITE.meaning.say}.` },
                    { title: `${SITE.disciplines.join(' → ')} →` },
                    { title: `Say hi — ${SITE.email}`, href: `mailto:${SITE.email}`, hrefLabel: 'Write to her' },
                ],
            },
            companion: 'lily',
            trail: [1, 4, 2],
            ambient: 'petals',
            seam: { kind: 'walk', gap: 0 },
        },
        {
            back: [
                { dots: [...cloud(700, -600, 240, 46, 150, [2, 3], 11), ...cloud(1900, -640, 280, 52, 170, [2, 3], 12)], parallax: 0.42 },
                { dots: [1180, 1290, 1420, 1530].flatMap((x, i) => swirl(x, -390 - (i % 2) * 70 - i * 12, 9 + (i % 3) * 3, [2, 3], 40 + i)), parallax: 0.6 },
                { dots: [500, 1080, 1460, 1800, 2280].flatMap((x, i) => lily(x, g, 70 + (i % 3) * 26, 60 + i, { stem: [3], bloom: [3, 4] }, (i % 2 ? 1 : -1) * 0.15)), parallax: 0.84 },
                { dots: [[1060, 110, 270], [2130, 150, 380]].flatMap(([x, w, h], i) => stippleTree(x, g, w, h, { canopy: [4, 3, 1, 2], trunk: [2, 0] }, 120 + i)), parallax: 0.9 },
                { dots: [[300, 160, 400], [2380, 130, 330]].flatMap(([x, w, h], i) => stippleTree(x, g, w, h, { canopy: [1, 4, 2, 3], trunk: [0, 2] }, 140 + i)), parallax: 0.96 },
            ],
            front: [...speckle(g, length, 102), ...lilies.flatMap(([x, h], i) => lily(x, g, h, 300 + i * 9, LILY, (i % 2 ? 1 : -1) * 0.18, false)), ...s.dots],
            ground: ground(g, length, 101, -900),
            labels: [s.label],
            morphs: lilies.map(([x, h], i) => bloom(x, g, h, 300 + i * 9, LILY, (i % 2 ? 1 : -1) * 0.18)),
            says: [
                { x: 1300, text: SAYS.name },
            ],
        },
    );
}

// ── 2 · Discovery Commerce: loose browsing tiles settle into a curated grid ──
function discovery(): StageSpec {
    const g = rolling(9, 21);
    const length = 2500;
    const s = exitSign(g, length, 'Curiosity', 'Kaleido', 78);
    const accent = 5;
    return stage(
        {
            id: 'discovery',
            name: 'Discovery Commerce',
            theme: light(['#DE4F14']),
            length,
            elevation: 0,
            ground: g,
            signs: [signFor('discovery', 360)],
            sign: 'tag',
            discoveries: findsFor('discovery'),
            companion: 'phone',
            trail: [accent, 1, 2],
            ambient: 'drift',
            seam: { kind: 'drop', gap: 420 },
        },
        {
            back: [
                { dots: [...cloud(800, -620, 260, 48, 150, [2, 3], 21), ...cloud(2100, -600, 230, 44, 130, [2, 3], 22)], parallax: 0.42 },
                { dots: magnifier(2200, -400, 44, [0, 2], 24), parallax: 0.78 },
            ],
            front: [...speckle(g, length, 202), ...s.dots],
            ground: ground(g, length, 201),
            labels: [s.label],
            exhibits: [
                show('discovery', 1, 960, 124, 40, { frame: 'phone', caption: 'wishlist' }),
                show('discovery', 2, 1130, 124, 40, { frame: 'phone', caption: 'product grid' }),
            ],
            morphs: [
                tilesSettle({ x0: 260, x1: 1560, top: -500, bottom: -300 }, { x: 1760, cols: 5, rows: 3, size: 24, gap: 9 }, g, [0, 2, accent], 26, 1440, {
                    x: 1790,
                    y: 122,
                    text: 'sub-curated',
                    tone: 'muted',
                    font: 'mono',
                    size: 10,
                }),
            ],
            says: [{ x: 1640, text: REMARKS.discovery }],
        },
    );
}

// ── 3 · Kaleido: a campus at dusk, kaleidoscopes and kind myth-busting ──
function kaleido(): StageSpec {
    const g = rolling(12, 33);
    const length = 2500;
    const s = exitSign(g, length, 'Discovery Commerce', 'VC Department Identity', 79);
    return stage(
        {
            id: 'kaleido',
            name: 'Kaleido',
            theme: dark(DARK),
            length,
            elevation: -380,
            ground: g,
            signs: [signFor('kaleido', 360)],
            sign: 'glass',
            discoveries: findsFor('kaleido'),
            companion: 'rosette',
            trail: [1, 4, 0],
            ambient: 'sparks',
            seam: { kind: 'slope', gap: 560 },
        },
        {
            back: [{ dots: building(2050, g, 260, 160, [2, 3], 35), parallax: 0.86 }],
            front: [...speckle(g, length, 302), ...bubble(1410, -330, 130, 58, [0, 2], 36), ...bubble(1540, -410, 104, 48, [1, 2], 37, false), ...s.dots],
            ground: ground(g, length, 301),
            labels: [s.label],
            exhibits: [
                show('kaleido', 0, 900, 132, 60, { position: 'top', h: 220, fit: 'cover', caption: 'home page' }),
                show('kaleido', 1, 1100, 160, 60, { caption: 'myth card' }),
                show('kaleido', 2, 1680, 230, 60, { caption: 'counsellor connect' }),
            ],
            morphs: [
                kaleidoscope(700, -470, 66, 8, [1, 2, 4], 31, 380),
                kaleidoscope(1380, -580, 46, 6, [2, 3], 32, 1060),
                kaleidoscope(2080, -520, 84, 12, [1, 4, 2], 33, 1700),
            ],
            says: [{ x: 1300, text: REMARKS.kaleido }],
        },
    );
}

// ── 4 · VC Department Identity: we listen, we ideate, we create ──
function vc(): StageSpec {
    const g = rolling(9, 44);
    const length = 2500;
    const s = exitSign(g, length, 'Kaleido', 'Klque.ai', 80);
    return stage(
        {
            id: 'vc',
            name: 'VC Department Identity',
            theme: light(['#622E6F', '#A1CD3A']),
            length,
            elevation: 0,
            ground: g,
            signs: [signFor('vc', 360, 296)],
            sign: 'pixel',
            discoveries: findsFor('vc'),
            companion: 'block',
            trail: [5, 6, 2],
            ambient: 'drift',
            seam: { kind: 'launch', gap: 640 },
        },
        {
            back: [{ dots: cloud(1900, -640, 240, 44, 120, [2, 3], 41), parallax: 0.42 }],
            front: [...speckle(g, length, 402), ...s.dots],
            ground: ground(g, length, 401),
            labels: [s.label],
            exhibits: [
                show('vc', 1, 900, 150, 70, { caption: 'the poster' }),
                show('vc', 0, 1110, 250, 70, { caption: 'on the wall' }),
                show('vc', 2, 1430, 200, 60, { caption: 'the tote' }),
                show('vc', 3, 1700, 330, 250, { caption: 'five variations' }),
            ],
            morphs: [
                words(1000, 420, 'we listen', { font: 'hand', size: 22, tone: 'accent' }),
                words(1330, 455, 'we ideate', { font: 'hand', size: 22, tone: 'accent' }),
                words(1660, 430, 'we create', { font: 'hand', size: 22, tone: 'accent' }),
            ],
            says: [{ x: 1660, text: REMARKS.vc }],
        },
    );
}

// ── 5 · Klque.ai: a brandbook you walk through, chapter by chapter ──
function klque(): StageSpec {
    const g = rolling(10, 55);
    const length = 2800;
    const s = exitSign(g, length, 'VC Department Identity', 'Side quests', 81);
    const chapters = ['Introduction', 'Logo', 'Colour', 'Typography', 'Mascot', 'Art direction', 'Application'];
    return stage(
        {
            id: 'klque',
            name: 'Klque.ai',
            theme: dark(INK),
            length,
            elevation: 440,
            ground: g,
            signs: [signFor('klque', 360)],
            sign: 'tabs',
            discoveries: findsFor('klque'),
            companion: 'book',
            trail: [1, 4, 2],
            ambient: 'drift',
            seam: { kind: 'fall', gap: 700 },
        },
        {
            back: [{ dots: [...cloud(1000, -610, 230, 42, 110, [3, 2], 52), ...cloud(2300, -640, 260, 48, 120, [3, 2], 53)], parallax: 0.42 }],
            front: [...speckle(g, length, 502), ...chapters.flatMap((_, i) => pole(1960 + i * 100, g, 80 + (i % 2) * 14, 560 + i)), ...s.dots],
            ground: ground(g, length, 501),
            labels: [s.label],
            exhibits: [
                show('klque', 0, 900, 240, 70, { caption: 'the brandbook' }),
                show('klque', 1, 1210, 250, 70, { caption: 'a spread' }),
                show('klque', 2, 1530, 250, 70, { caption: 'another spread' }),
            ],
            morphs: chapters.map((c, i) => chapterFlag(1960 + i * 100, g, 80 + (i % 2) * 14, [0, i % 3 === 0 ? 1 : 2], 600 + i, c)),
            says: [{ x: 2020, text: REMARKS.klque }],
        },
    );
}

// ── 6 · Side quests: a small gallery of posters, marks and motion ──
function quests(): StageSpec {
    const g = rolling(9, 66);
    const length = 2800;
    const s = exitSign(g, length, 'Klque.ai', 'How I work', 82);
    const q = (i: number, x: number, w: number, lift: number): Exhibit => {
        const item = SIDE_QUESTS[i];
        return { x, lift, w, h: Math.round(w / (ASPECT[item.src] ?? 1)), src: item.src, alt: item.alt, project: 'quests', index: i, caption: `${item.title} · ${item.medium.toLowerCase()}` };
    };
    return stage(
        {
            id: 'quests',
            name: 'Side quests',
            theme: light(),
            length,
            elevation: 0,
            ground: g,
            signs: [
                {
                    x: 360,
                    top: 292,
                    kicker: 'Posters, marks, motion',
                    title: 'Side quests',
                    tagline: 'The bits that did not fit inside a case study.',
                    body: `${SIDE_QUESTS.map((x) => x.title).join(', ')}.`,
                    enter: { href: '#project:quests', label: 'Open the gallery' },
                },
                { x: 1960, top: 286, kicker: ELYSIAN.kicker, title: ELYSIAN.title, tagline: ELYSIAN.tagline, body: ELYSIAN.summary, enter: { href: '#project:quests:6', label: 'Open the project' } },
            ],
            sign: 'tape',
            discoveries: {
                intro: 'Posters, marks and motion.',
                items: [
                    ...SIDE_QUESTS.flatMap((x, i) => (x.src.endsWith('c2.gif') ? [] : [{ title: `${x.title} — ${x.medium.toLowerCase()}.`, image: x.src, href: `#project:quests:${i}`, hrefLabel: 'View it full size' }])),
                    { title: ELYSIAN.media[0].alt, image: ELYSIAN.media[0].src, href: '#project:quests:6', hrefLabel: 'View it full size' },
                ],
            },
            companion: 'blossom',
            trail: [1, 4, 2],
            ambient: 'petals',
            seam: { kind: 'walk', gap: 0 },
        },
        {
            back: [
                { dots: [...cloud(800, -620, 240, 44, 120, [2, 3], 61), ...cloud(2200, -600, 220, 40, 110, [2, 3], 62)], parallax: 0.42 },
                { dots: [[300, 150, 360], [1880, 120, 300]].flatMap(([x, w, h], i) => stippleTree(x, g, w, h, { canopy: [4, 3, 1, 2], trunk: [2, 0] }, 160 + i)), parallax: 0.92 },
            ],
            front: [...speckle(g, length, 602), ...s.dots],
            ground: ground(g, length, 601),
            labels: [s.label],
            exhibits: [
                q(0, 860, 150, 80),
                q(1, 1050, 128, 80),
                q(2, 1220, 190, 80),
                q(3, 1450, 140, 80),
                q(4, 1630, 230, 110),
                { x: 2370, lift: 80, w: 250, h: Math.round(250 / ASPECT['/events page 1.jpg']), src: ELYSIAN.media[0].src, alt: ELYSIAN.media[0].alt, project: 'quests', index: 6, caption: 'Elysian · events page' },
            ],
            says: [{ x: 560, text: REMARKS.quests }],
        },
    );
}

// ── 7 · How I work, then every world's line converges into the finale ──
function finale(): StageSpec {
    const length = 2600;
    const g: Ground = (x) => 46 * Math.min(1, Math.max(0, (x - 900) / 1200)) + 4 * Math.sin(x / 210);
    return stage(
        {
            id: 'hub',
            name: 'How I work',
            theme: light(),
            length,
            elevation: 0,
            ground: g,
            signs: [
                {
                    x: 280,
                    top: 292,
                    kicker: 'How I work',
                    title: PROCESS.tagline,
                    tagline: 'Every project starts as a knot of half-ideas.',
                    body: PROCESS.body,
                },
            ],
            sign: 'notebook',
            discoveries: null,
            companion: null,
            trail: [1, 4, 2, 0],
            ambient: 'petals',
            seam: null,
            finale: { x: 1820, kicker: 'Every world, one walk', title: SITE.short, line: 'Everything you passed, gathered on one page', hint: 'Walk on to the work' },
        },
        {
            back: [
                { dots: [...converge(600, 1600, -380, 9, [1, 2, 4, 3, 0], 63), ...spiral(1640, -380, 112, 3.2, [1, 2, 4], 64)], parallax: 0.94 },
                { dots: stippleTree(2380, g, 140, 340, { canopy: [1, 4, 3, 2], trunk: [0, 2] }, 180), parallax: 0.95 },
            ],
            front: [[1180, 170], [1260, 220], [2240, 190], [2330, 150]].flatMap(([x, h], i) => lily(x, g, h, 680 + i * 7, LILY, (i % 2 ? 1 : -1) * 0.2)),
            ground: ground(g, length, 701, -40, [0, 2, 3, 4]),
            pictures: [{ text: { value: SITE.short, font: '700 120px "Caveat", "Lora", cursive' }, box: { x: 1380, y: -690, w: 460, h: 0 }, cell: 3.4, colors: [3, 1] }],
            labels: [{ x: 640, y: 150, text: 'messy in.', size: 15, align: 'left', tone: 'muted', font: 'serif' }],
            morphs: [untangle(700, 1300, g, 70, [0, 1, 2], 65, { x: 1240, y: 70, text: 'clear out.', tone: 'accent', font: 'serif', size: 15 })],
            says: [
                { x: 1340, text: SAYS.untangled },
                { x: 1960, text: SAYS.bye },
            ],
        },
    );
}

export const STAGES: StageSpec[] = [curiosity(), discovery(), kaleido(), vc(), klque(), quests(), finale()];
export const TRACK = buildTrack(STAGES);

/** Where the walk starts (global x). */
export const START_X = 520;
