import type { CSSProperties } from 'react';
import { HALL } from './config';

/**
 * The seven works on the /neww gallery wall, in hall order.
 *
 * Order = position in the hall, seen from the wide view:
 *   index 0, 1, 2  → left wall, nearest to deepest   (Left 3, Left 2, Left 1)
 *   index 3        → the far wall, the centre         (CENTRE)
 *   index 4, 5, 6  → right wall, deepest to nearest  (Right 1, Right 2, Right 3)
 * The middle index always becomes the centre, so to change the centre project,
 * move it to the middle of this list. Walking ← → follows the same order.
 *
 * Every image is an original file from /public, never stretched, filtered or
 * edited. All frames are the same 16:9; `fit` says how each artwork sits in its
 * frame, chosen after looking at each file (see the notes on each work).
 */

export type Media = {
    src: string;
    width: number;
    height: number;
    alt: string;
    /** Videos: where playback starts when the work comes into focus (seconds). */
    start?: number;
};

export type Work = {
    id: string;
    title: string;
    /** Short kind, shown after the title in the frame name: "Kaleido / Web platform". */
    kind: string;
    /** Longer category for screen readers and the help text. */
    category: string;
    /** The artwork on the wall. */
    image: Media;
    /** Optional video of the same work, played while it is in focus. */
    motion?: Media;
    /** A prototype or a case study, where one exists (on Figma or Behance). No link, no button. */
    link?: { href: string; type: 'prototype' | 'case-study' };
    fit: Fit;
};

/** A smaller copy of a work's image for small cards (the About strip): same picture, same proportions. */
export const thumbOf = (w: Work) => `/neww/about/thumbs/${w.id}.jpg`;

/**
 * How an artwork sits in its 16:9 frame.
 * - `cover` fills the frame. Only used where the part trimmed off is plain backdrop
 *   (or the edge of a collage that already runs off the page) and the subject stays whole.
 * - `contain` shows the whole artwork; the rest of the frame is `fill`.
 *   `inset` adds a margin around it, as a share of the frame's height.
 * `position` (CSS object-position) picks which part stays in view.
 * `trim` hides this many source pixels along the artwork's edges (contain, no inset):
 *   only for stray encoder lines, never content.
 */
export type Fit = { mode: 'cover' | 'contain'; position?: string; fill?: string; inset?: number; trim?: number };

/** The button text for a link. */
export const linkLabel = (type: 'prototype' | 'case-study') => (type === 'prototype' ? 'Open prototype' : 'View case study');

export const WORKS: Work[] = [
    {
        id: 'discovery-commerce',
        title: 'Discovery Commerce',
        kind: 'UX case study',
        category: 'UX case study · Concept',
        // A still frame taken from her own Discovery Commerce video (pj13.mp4) at 2.2 s.
        // That clip only fades the phones in and out around this frame (it is still in
        // between), so looping it would leave the work blank most of the time; the
        // still is shown on its own.
        image: { src: '/neww/discovery-commerce-still.jpg', width: 1792, height: 1340, alt: 'Two phone screens from Discovery Commerce: a wishlist and a curated product grid' },
        link: {
            href: 'https://www.figma.com/proto/doiZYURdkE9sm2ukA6JV7o/Discovery-Commerce-UX-case-study?page-id=0%3A1&node-id=2-54&viewport=-7487%2C-34%2C0.24&t=ninC0jtFmWkNupJR-1&scaling=contain&content-scaling=fixed',
            type: 'prototype',
        },
        // 4:3. The two phones fill most of its height, so it is not cropped. It stands
        // on its own #F3F3F3 studio grey (measured on the still and the video), so the
        // frame is filled with that same grey and the image runs seamlessly to its edges.
        // The video encoder left a dark 2 px line along its left, right and top edges; scaled down,
        // it smears over ~8 source px, so that much plain backdrop is hidden at the edges.
        fit: { mode: 'contain', fill: '#F3F3F3', trim: 8 },
    },
    {
        id: 'vc-department-identity',
        title: 'VC Department',
        kind: 'Identity',
        category: 'Visual identity · Print',
        image: { src: '/poster vc mockup 2.jpg', width: 1200, height: 900, alt: 'VC Department identity poster on a sunlit wall' },
        link: { href: 'https://www.behance.net/gallery/244551185/From-Chaos-to-Clarity-Visual-Communication-Identity', type: 'case-study' },
        // 4:3 photo. Filling the frame trims only the concrete wall above and below; the poster stays whole.
        fit: { mode: 'cover', position: '50% 55%' },
    },
    {
        id: 'the-tangle-within',
        title: 'The Tangle Within',
        kind: 'Poster',
        category: 'Film poster',
        image: { src: '/c9.jpg', width: 943, height: 1200, alt: 'Film poster for The Tangle Within, a woman with scribbles over her head' },
        // A portrait poster: shown whole, never cropped.
        fit: { mode: 'contain', inset: 0.05 },
    },
    {
        id: 'kaleido',
        title: 'Kaleido',
        kind: 'Web platform',
        category: 'UI/UX · Web platform for autism support',
        image: { src: '/c1.jpg', width: 1200, height: 900, alt: 'Kaleido website screens: action cards, counsellor profiles and chat' },
        link: { href: 'https://www.behance.net/gallery/239344859/Kaleido-Website', type: 'case-study' },
        // 4:3 collage of screens that already runs off every edge. Filling the frame keeps
        // the Action Cards page and its three illustrated cards whole; only the edges of
        // the surrounding screens are trimmed.
        fit: { mode: 'cover', position: '50% 72%' },
    },
    {
        id: 'print-its-neat',
        title: 'Print Its Neat',
        kind: 'Type poster',
        category: 'Type poster',
        image: { src: '/c8.jpg', width: 792, height: 1200, alt: 'Type poster that reads Print Its Neat in misregistered pink and blue' },
        // A portrait poster: shown whole, never cropped.
        fit: { mode: 'contain', inset: 0.05 },
    },
    {
        id: 'elysian',
        title: 'Elysian',
        kind: 'Fest website',
        category: 'Website design · College fest',
        image: { src: '/events page 1.jpg', width: 1420, height: 860, alt: 'The Elysian events page' },
        link: { href: 'https://www.behance.net/gallery/239194689/ELYSIAN-College-Fest-Website-Design', type: 'case-study' },
        // Almost 16:9 already (1.65). Filling the frame trims 31 px of black from the top and
        // bottom, which also removes the white rounded corners of the screenshot.
        fit: { mode: 'cover' },
    },
    {
        id: 'klque-ai',
        title: 'Klque.ai',
        kind: 'Brand guidelines',
        category: 'Brand guidelines · Editorial',
        image: { src: '/Free_Book_Mockup_2.jpg', width: 1200, height: 900, alt: 'The Klque.ai brandbook as a printed book' },
        link: { href: 'https://www.behance.net/gallery/245325549/Klqueai-Brand-Guidelines', type: 'case-study' },
        // 4:3 photo of the book on a plain grey backdrop: filling the frame trims only backdrop; the book stays whole and centred.
        fit: { mode: 'cover', position: '50% 70%' },
    },
];

/**
 * A contained artwork's `trim`: a clip that hides that many source pixels along
 * its edges, as percentages of the frame (the artwork is centred in it, whole).
 */
function trimClip(w: Work) {
    const t = w.fit.trim;
    if (!t || w.fit.mode !== 'contain' || w.fit.inset) return undefined;
    const ia = w.image.width / w.image.height;
    const fa = HALL.frameRatio;
    const fw = Math.min(1, ia / fa);
    const fh = Math.min(1, fa / ia);
    const x = ((1 - fw) / 2 + (t / w.image.width) * fw) * 100;
    const y = ((1 - fh) / 2 + (t / w.image.height) * fh) * 100;
    return `inset(${y.toFixed(3)}% ${x.toFixed(3)}%)`;
}

/**
 * How each artwork sits in a 16:9 frame (see `fit`), as CSS variables for the
 * gallery's frames and the About page's project cards alike.
 */
export const FIT_STYLES = WORKS.map((w) => {
    const clip = trimClip(w);
    return {
        '--fit': w.fit.mode,
        '--pos': w.fit.position ?? '50% 50%',
        '--inset': String(w.fit.inset ?? 0),
        ...(w.fit.fill ? { '--fill': w.fit.fill } : {}),
        ...(clip ? { '--clip': clip } : {}),
    } as CSSProperties;
});

/* ── The Work page (/neww), after ondastudio.co/work ───────────────────────
   Everything the Work page shows lives here. Its words are hers (from her live
   site, Behance and the /dev copy); what is not known yet is a visible
   [placeholder] to fill in. The page shows title, number, industry and role, as
   the reference does; description and year are kept here but not shown. */

/** The Work page's filters, in her own words (her site's ticker and skills). */
export const SERVICES = ['Branding', 'Digital experience', 'Visual design'] as const;
export type Service = (typeof SERVICES)[number];

export type WorkCard = {
    id: string;
    title: string;
    /** Her short description (not shown on the Work page, which shows none). */
    description: string;
    industry: string;
    /** Shown as "Role: A | B". */
    roles: string[];
    /** The filters it appears under. */
    services: Service[];
    /** Not shown on the Work page. */
    year: string;
    /** The card's shape, as on the reference: 16:9 or square. */
    aspect: 'wide' | 'square';
    /** Her picture and how it sits in the card. None yet: a plain placeholder card. */
    image?: Media;
    fit?: CSSProperties;
    /** Her case study or prototype (opens in a new tab). None: the card is not a link. */
    link?: { href: string; type: 'prototype' | 'case-study' };
    /** Named, not ready to show: dimmed, no link, "Coming soon" (the reference's own state). */
    comingSoon?: boolean;
};

/** Placeholders: shown as-is until she fills them in. */
export const TBA = {
    description: '[Project description to be added]',
    industry: '[Industry]',
    role: '[Role]',
    year: '[Year]',
} as const;

/** A work from the list above: her picture, link and its fit. */
function fromWork(id: string) {
    const i = WORKS.findIndex((w) => w.id === id);
    const w = WORKS[i];
    return { id: w.id, title: w.title, image: w.image, link: w.link, fit: FIT_STYLES[i] };
}

export const WORK_CARDS: WorkCard[] = [
    {
        ...fromWork('discovery-commerce'),
        description: 'A conceptual exploration of improving curated commerce by transforming passive browsing into structured, intent-driven discovery through sub-curation.',
        industry: 'Commerce',
        roles: ['UX case study', 'Concept'],
        services: ['Digital experience'],
        year: TBA.year,
        aspect: 'wide',
    },
    {
        ...fromWork('vc-department-identity'),
        description: 'Designed a visual identity for the Visual Communication Department that reflects its culture of listening, ideating, and creating through a playful yet structured visual language.',
        industry: TBA.industry,
        roles: ['Visual identity', 'Print'],
        services: ['Branding', 'Visual design'],
        year: TBA.year,
        aspect: 'wide',
    },
    {
        ...fromWork('the-tangle-within'),
        description: TBA.description,
        industry: 'Film',
        roles: ['Poster design'],
        services: ['Visual design'],
        year: TBA.year,
        // A portrait poster: a square card shows it whole.
        aspect: 'square',
    },
    {
        ...fromWork('kaleido'),
        description: 'Kaleido is a campus-focused digital platform designed to improve awareness and support for autistic students.',
        industry: 'Autism support',
        roles: ['UI/UX', 'Web platform'],
        services: ['Digital experience'],
        year: TBA.year,
        aspect: 'wide',
    },
    {
        ...fromWork('print-its-neat'),
        description: TBA.description,
        industry: TBA.industry,
        roles: ['Type poster'],
        services: ['Visual design'],
        year: TBA.year,
        aspect: 'square',
    },
    {
        ...fromWork('elysian'),
        description:
            "A website design for Elysian, the GGSIPU University's cultural fest, created to centralize event information, schedules, and participation details in a visually engaging interface.",
        industry: 'College fest',
        roles: ['Website design'],
        services: ['Digital experience'],
        year: TBA.year,
        aspect: 'wide',
    },
    {
        ...fromWork('klque-ai'),
        description: 'Developed the brandbook layout and defined a framework for the consistent use of the existing brand assets across platforms.',
        industry: TBA.industry,
        roles: ['Brand guidelines', 'Editorial'],
        services: ['Branding', 'Visual design'],
        year: TBA.year,
        aspect: 'wide',
    },
    // Named by her (src/dev/content.ts, UPCOMING), with nothing in the repo yet.
    {
        id: 'zee-bullet',
        title: 'Zee Entertainment / Bullet',
        description: TBA.description,
        industry: 'Streaming',
        roles: ['Product design'],
        services: ['Digital experience'],
        year: TBA.year,
        aspect: 'wide',
        comingSoon: true,
    },
    {
        id: 'pulse-ui',
        title: 'Pulse UI',
        description: TBA.description,
        industry: TBA.industry,
        roles: ['Design system'],
        services: ['Digital experience'],
        year: TBA.year,
        aspect: 'square',
        comingSoon: true,
    },
    {
        id: 'toastd',
        title: 'toastd',
        description: TBA.description,
        industry: TBA.industry,
        roles: [TBA.role],
        services: [],
        year: TBA.year,
        aspect: 'wide',
        comingSoon: true,
    },
];
