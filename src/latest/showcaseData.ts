/**
 * /latest's project showcase, in her original portfolio's format (components/ProjectsShowcase.tsx):
 * each project is a "bento" of white tiles (videos, images, a text or logo tile, and the arrow
 * tile), with its title and a short description below. Tiles are placed on the original 959 px
 * wide grid and scale with the page. To add a project, add a WorkLayout below keyed by its
 * LatestWork id (works.ts); the title, link and filter come from there.
 *
 * Assets: the original showcase's own files; the heavy ones (its GIFs, videos and 3,000 px PNGs) as
 * light web copies in public/latest/work/ (same frames, resized; GIFs as MP4 video). For projects it
 * never showed: her Behance images (public/latest/work/, resized only) and her Behance descriptions.
 */

export type Tile =
    | { kind: 'video'; src: string }
    | { kind: 'img'; src: string; pos?: string; fit?: 'cover' | 'contain'; alt: string }
    | { kind: 'pair'; a: string; b: string; alt: string }
    | { kind: 'vstack'; top: string; bottom: string; alt: string }
    | { kind: 'greens'; a: string; b: string; alt: string }
    | { kind: 'text'; line1: string; line2: string; style?: 'apple' }
    | { kind: 'logo'; src: string; bg: string; alt: string }
    | { kind: 'arrow' };

export type Placed = Tile & { x: number; y: number; w: number; h: number };
/**
 * Phones, as her original mobile layout (components/MobileLayout.tsx): one main frame, then
 * optionally two small frames side by side. Heights are the original's at its 358 px card width
 * (small frames are 174 px wide).
 */
export type MobileLayout = { main: Tile; mainH: number; small?: [Tile, Tile]; smallH?: number };
export type WorkLayout = { height: number; tiles: Placed[]; description: string; mobile: MobileLayout };

const W = 959;
export const GRID_W = W;

/** The original's first layout (Discovery Commerce, Klque.ai): a big frame, a wide tile, a small tile and the arrow. */
function layoutA(big: Tile, wide: Tile, small: Tile | null): Placed[] {
    return [
        { ...big, x: 0, y: 0, w: 537, h: 364 },
        { ...wide, x: 550, y: 0, w: 409, h: 257 },
        ...(small ? [{ ...small, x: 550, y: 270, w: 195, h: 94 } as Placed, { kind: 'arrow' as const, x: 758, y: 270, w: 201, h: 94 }] : [{ kind: 'arrow' as const, x: 550, y: 270, w: 409, h: 94 }]),
    ];
}

export const LAYOUTS: Record<string, WorkLayout> = {
    // Medication Sharing (her newest Behance case study): her images, its name in Apple's style, and her words.
    '259212729': {
        height: 364,
        tiles: layoutA(
            { kind: 'img', src: '/latest/work/medication-hero.jpg', pos: '50% 25%', alt: 'Medication Sharing on iPhone and Apple Watch' },
            { kind: 'img', src: '/latest/work/medication-watch.jpg', pos: '25% 66%', alt: 'The dose follow-up on Apple Watch' },
            { kind: 'text', line1: 'Medication', line2: 'Sharing', style: 'apple' },
        ),
        description:
            '“Did you take your tablet?” Someone asks it every day. Medication Sharing is my concept for Apple Health that answers the question before it’s asked. When a dose is logged on iPhone or Apple Watch, the person who cares can see it.',
        mobile: {
            main: { kind: 'img', src: '/latest/work/medication-hero.jpg', pos: '50% 25%', alt: 'Medication Sharing on iPhone and Apple Watch' },
            mainH: 240,
            small: [
                { kind: 'img', src: '/latest/work/medication-watch.jpg', pos: '25% 66%', alt: 'The dose follow-up on Apple Watch' },
                { kind: 'text', line1: 'Medication', line2: 'Sharing', style: 'apple' },
            ],
            smallH: 120,
        },
    },
    // Discovery Commerce: exactly as on her original site.
    '247401323': {
        height: 364,
        tiles: layoutA({ kind: 'video', src: '/latest/work/discovery.mp4' }, { kind: 'pair', a: '/latest/work/pj12.png', b: '/latest/work/pj1.png', alt: 'Discovery Commerce app screens' }, { kind: 'text', line1: 'Context', line2: 'Over Curation' }),
        description: 'A conceptual exploration of improving curated commerce by transforming passive browsing into structured, intent-driven discovery through sub-curation.',
        // As on her original phone layout: the video alone.
        mobile: { main: { kind: 'video', src: '/latest/work/discovery.mp4' }, mainH: 256 },
    },
    // Kaleido: exactly as on her original site.
    '239344859': {
        height: 507,
        tiles: [
            { kind: 'img', src: '/home page .jpg', pos: 'top', alt: 'Kaleido home page', x: 0, y: 0, w: 374, h: 507 },
            { kind: 'img', src: '/chat frame .jpg', alt: 'Kaleido chat', x: 384, y: 0, w: 363, h: 262 },
            { kind: 'video', src: '/latest/work/kaleido.mp4', x: 384, y: 276, w: 364, h: 230 },
            { kind: 'img', src: '/latest/work/myth.jpg', pos: 'top', alt: 'Myth vs fact card', x: 758, y: 0, w: 201, h: 238 },
            { kind: 'img', src: '/counsellor 2.jpg', alt: 'Counsellor page', x: 758, y: 249, w: 201, h: 150 },
            { kind: 'arrow', x: 758, y: 411, w: 201, h: 95 },
        ],
        description:
            'Kaliedo is a campus-focused digital platform designed to improve awareness and support for autistic students. By combining educational resources, myth-busting content, and counselor connectivity in a simple and approachable interface, the platform aims to foster understanding and create a more inclusive college ecosystem.',
        // As on her original phone layout.
        mobile: {
            main: { kind: 'img', src: '/home page .jpg', pos: 'top', alt: 'Kaleido home page' },
            mainH: 227,
            small: [
                { kind: 'img', src: '/chat frame .jpg', alt: 'Kaleido chat' },
                { kind: 'img', src: '/counsellor 2.jpg', alt: 'Counsellor page' },
            ],
            smallH: 175,
        },
    },
    // From Chaos to Clarity (her VC Department identity): exactly as on her original site.
    '244551185': {
        height: 507,
        tiles: [
            { kind: 'vstack', top: '/vc first box.jpg', bottom: '/4 vc .jpg', alt: 'VC Department identity', x: 0, y: 0, w: 304, h: 506 },
            { kind: 'greens', a: '/Green-1.png', b: '/Green.png', alt: 'VC marks', x: 313, y: 0, w: 223, h: 200 },
            { kind: 'img', src: '/IMG_8673.jpg', alt: 'VC materials', x: 313, y: 211, w: 222, h: 296 },
            { kind: 'img', src: '/vc box right.jpg', alt: 'VC poster', x: 545, y: 0, w: 414, h: 401 },
            { kind: 'video', src: '/latest/work/vc-colour.mp4', x: 545, y: 411, w: 203, h: 95 },
            { kind: 'arrow', x: 758, y: 411, w: 201, h: 95 },
        ],
        description:
            'Designed a visual identity for the Visual Communication Department that reflects its culture of listening, ideating, and creating through a playful yet structured visual language. The identity was developed for applications such as screen-printed tote bags and department T-shirts, creating a recognizable and expressive visual presence for the department.',
        // As on her original phone layout.
        mobile: {
            main: { kind: 'img', src: '/poster vc mockup 2.jpg', alt: 'VC Department identity poster' },
            mainH: 242,
            small: [
                { kind: 'img', src: '/vc first box.jpg', alt: 'VC Department identity' },
                { kind: 'video', src: '/latest/work/vc-colour.mp4' },
            ],
            smallH: 87,
        },
    },
    // Klque.ai: exactly as on her original site.
    '245325549': {
        height: 364,
        tiles: layoutA({ kind: 'video', src: '/latest/work/klque-brandbook.mp4' }, { kind: 'img', src: '/Free_Book_Mockup_2.jpg', alt: 'Klque brandbook mockup' }, { kind: 'logo', src: '/klque logo.png', bg: '#000', alt: 'Klque logo' }),
        description:
            'Developed the brandbook layout and defined a framework for the consistent use of the existing brand assets across platforms. The project focused on organizing guidelines for applying the identity across digital and print touchpoints.',
        // As on her original phone layout: the brandbook video alone.
        mobile: { main: { kind: 'video', src: '/latest/work/klque-brandbook.mp4' }, mainH: 238 },
    },
    // Projects her original site didn't show: her Behance images and words, in the same format.
    '244305565': {
        height: 364,
        tiles: layoutA(
            { kind: 'img', src: '/latest/work/staircase-stairs.jpg', pos: '50% 60%', alt: 'The staircase installation' },
            { kind: 'img', src: '/latest/work/staircase-title.jpg', alt: 'Investment Staircase: rethinking investment comparison through space' },
            { kind: 'img', src: '/latest/work/staircase-steps.jpg', pos: '50% 30%', alt: 'Markers on the steps' },
        ),
        description: 'A spatial data visualization experiment that transforms financial comparison into a physical experience, replacing charts with movement and metrics with progression.',
        mobile: {
            main: { kind: 'img', src: '/latest/work/staircase-stairs.jpg', pos: '50% 60%', alt: 'The staircase installation' },
            mainH: 240,
            small: [
                { kind: 'img', src: '/latest/work/staircase-title.jpg', alt: 'Investment Staircase: rethinking investment comparison through space' },
                { kind: 'img', src: '/latest/work/staircase-steps.jpg', pos: '50% 30%', alt: 'Markers on the steps' },
            ],
            smallH: 120,
        },
    },
    '239712121': {
        height: 364,
        tiles: layoutA(
            { kind: 'img', src: '/latest/work/flowerbx-billboard.jpg', alt: 'FLOWERBX billboard' },
            { kind: 'img', src: '/latest/work/flowerbx-sign.jpg', pos: 'top', alt: 'FLOWERBX signage' },
            { kind: 'img', src: '/latest/work/flowerbx-carry.jpg', pos: 'top', alt: 'FLOWERBX packaging in hand' },
        ),
        description:
            'FlowerBX Packaging is designed to carry blooms safely while staying elegant and eco-friendly. Made from recyclable kraft paper and cardboard, the packaging aligns with SDG 12 through mindful material choices and minimal ink usage.',
        mobile: {
            main: { kind: 'img', src: '/latest/work/flowerbx-billboard.jpg', alt: 'FLOWERBX billboard' },
            mainH: 240,
            small: [
                { kind: 'img', src: '/latest/work/flowerbx-sign.jpg', pos: 'top', alt: 'FLOWERBX signage' },
                { kind: 'img', src: '/latest/work/flowerbx-carry.jpg', pos: 'top', alt: 'FLOWERBX packaging in hand' },
            ],
            smallH: 120,
        },
    },
    '239194689': {
        height: 364,
        tiles: layoutA(
            { kind: 'img', src: '/latest/thumbs/239194689.jpg', alt: 'ELYSIAN website' },
            { kind: 'img', src: '/latest/work/events.jpg', pos: 'top', alt: 'ELYSIAN events page' },
            { kind: 'logo', src: '/elysian logo.png', bg: '#0b0b12', alt: 'ELYSIAN logo' },
        ),
        description:
            'The main idea behind Elysian was to create a digital space that feels lively, fresh, and easy to navigate something that instantly captures the excitement of a college fest while staying functional for users.',
        mobile: {
            main: { kind: 'img', src: '/latest/thumbs/239194689.jpg', alt: 'ELYSIAN website' },
            mainH: 240,
            small: [
                { kind: 'img', src: '/latest/work/events.jpg', pos: 'top', alt: 'ELYSIAN events page' },
                { kind: 'logo', src: '/elysian logo.png', bg: '#0b0b12', alt: 'ELYSIAN logo' },
            ],
            smallH: 120,
        },
    },
};
