/**
 * Content for /dev — Jigyasa's walkable portfolio.
 *
 * Everything here is taken verbatim (or trimmed to whole sentences) from her
 * live site, her Behance links, or the `redesign` branch of this repo. Anything
 * that still needs her input is marked `placeholder: true` and renders with a
 * visible tag, so verified copy and placeholders never blur together.
 */

export const SITE = {
    name: 'Jigyasa Gupta',
    short: 'jigyasa',
    role: 'A visual and digital designer',
    tagline: 'Driven by curiosity, I transform messy ideas into clear, effortless digital experiences that just... feel right.',
    meaning: { word: 'जिज्ञासा', say: 'jig · yaa · saa', gloss: 'Jigyasa means curiosity, in Sanskrit.' },
    about: ['Designer by day, curious human the rest of the time.', 'The person behind the portfolio.'],
    brings: ['Process', 'Good vibes', 'Prototyping', 'Teamwork', 'Problem solving', 'Visual design', 'UX research', 'Design systems'],
    disciplines: ['Strategy', 'Branding', 'Digital experience', 'Motion', 'Interaction', 'Vision', 'Management', 'Execution'],
    availability: { label: 'Freelance availability', month: null as string | null },
    email: 'jigyasa.thinks@gmail.com',
    links: [
        { label: 'Behance', href: 'https://www.behance.net/jjigyasa' },
        { label: 'LinkedIn', href: 'https://www.linkedin.com/in/jjigyasa/' },
        { label: 'Instagram', href: 'https://www.instagram.com/jjigyasa_gupta/' },
    ],
    copyright: '© Jigyasa Gupta, 2026. Curated with ♥',
    /** Her live site's "Resume" buttons open Behance; no résumé file exists in the repo yet. */
    resume: { href: 'https://www.behance.net/jjigyasa', label: 'Résumé', isFile: false },
};

/**
 * Things she says on the walk — her own lines from the live site and the
 * `redesign` branch's companion copy. Nothing here is invented.
 */
export const SAYS = {
    hello: "Hi! I'm Jigyasa.",
    name: 'My name means curiosity, in Sanskrit.',
    tryOne: 'Every project opens up. Try one.',
    back: 'Okay, okay. Back to the work.',
    untangled: 'Untangled. Feels right.',
    bye: 'Bye for now. Stay curious!',
    designerByDay: 'Designer by day, curious human the rest of the time.',
    /** Clicking her cycles through these. */
    idle: ["Hi! I'm Jigyasa.", 'My name means curiosity, in Sanskrit.', 'Every project opens up. Try one.', 'Okay, okay. Back to the work.'],
};

/**
 * Short remarks she makes in each world. Each one is a paraphrase of that
 * project's own copy (quoted alongside), so it adds a detail the nearby sign
 * does not repeat, and claims nothing beyond what the project text says.
 */
export const REMARKS = {
    /** Said when the walk begins: an invitation, not a claim. */
    greet: 'Hi! Walk with me?',
    /** "transforming passive browsing into structured, intent-driven discovery" */
    discovery: 'Browsing, but with intent.',
    /** "myth-busting content … in a simple and approachable interface" */
    kaleido: 'Myth-busting, made approachable.',
    /** "screen-printed tote bags and department T-shirts" */
    vc: 'Screen-printed, from totes to tees.',
    /** "applying the identity across digital and print touchpoints" */
    klque: 'One brand, every touchpoint.',
    /** The side quests: two posters, the desk, the bouquet box, two motion pieces. */
    quests: 'Posters, a desk, a bouquet, a little motion.',
};

/** How she works — the process copy from her redesign's "untangle" section. */
export const PROCESS = {
    tagline: 'Messy in. Clear out.',
    body: 'Every project starts as a knot of half-ideas. Each gate takes a little more of the tangle out, until what is left is the part that feels right.',
};

export type Media = { src: string; alt: string; kind?: 'image' | 'video'; caption?: string; href?: string };

export type Project = {
    id: string;
    title: string;
    kicker: string;
    tagline: string;
    /** Short copy for the in-world frame (whole sentences from her own text). */
    summary: string;
    /** Full copy for the atlas. */
    body: string[];
    meta?: string[];
    link?: { href: string; label: string };
    media: Media[];
    /** Image used for the stippled (halftone) picture inside the world. */
    stipple?: string;
    placeholder?: boolean;
};

export const PROJECTS: Project[] = [
    {
        id: 'discovery',
        title: 'Discovery Commerce',
        kicker: 'UX case study / concept',
        tagline: 'Context over curation.',
        summary:
            'A conceptual exploration of improving curated commerce by transforming passive browsing into structured, intent-driven discovery through sub-curation.',
        body: [
            'A conceptual exploration of improving curated commerce by transforming passive browsing into structured, intent-driven discovery through sub-curation.',
        ],
        meta: ['Concept', 'UX'],
        link: {
            href: 'https://www.figma.com/proto/doiZYURdkE9sm2ukA6JV7o/Discovery-Commerce-UX-case-study?page-id=0%3A1&node-id=2-54&viewport=-7487%2C-34%2C0.24&t=ninC0jtFmWkNupJR-1&scaling=contain&content-scaling=fixed',
            label: 'Open the prototype',
        },
        media: [
            { src: '/pj13.mp4', alt: 'Two phone screens of the Discovery Commerce app moving side by side', kind: 'video' },
            { src: '/pj12.png', alt: 'Wishlist screen with curated categories and a hero banner' },
            { src: '/pj1.png', alt: 'Product grid screen with prices and saved items' },
        ],
        stipple: '/pj12.png',
    },
    {
        id: 'kaleido',
        title: 'Kaleido',
        kicker: 'UI/UX / web platform',
        tagline: 'Designing a supportive digital ecosystem for autism awareness in college communities.',
        summary: 'Kaleido is a campus-focused digital platform designed to improve awareness and support for autistic students.',
        body: [
            'Kaleido is a campus-focused digital platform designed to improve awareness and support for autistic students.',
            'By combining educational resources, myth-busting content, and counselor connectivity in a simple and approachable interface, the platform aims to foster understanding and create a more inclusive college ecosystem.',
        ],
        meta: ['Web', 'Autism support'],
        link: { href: 'https://www.behance.net/gallery/239344859/Kaleido-Website', label: 'View on Behance' },
        media: [
            { src: '/home page .jpg', alt: 'The Kaleido home page' },
            { src: '/myth.jpg', alt: 'A myth-busting card from Kaleido' },
            { src: '/counsellor 2.jpg', alt: 'The counsellor connection screen' },
            { src: '/chat frame .jpg', alt: 'The Kaleido chat screen' },
        ],
        stipple: '/myth.jpg',
    },
    {
        id: 'vc',
        title: 'VC Department Identity',
        kicker: 'Identity / print',
        tagline: 'From sketch to system, from chaos to clarity.',
        summary:
            'Designed a visual identity for the Visual Communication Department that reflects its culture of listening, ideating, and creating through a playful yet structured visual language.',
        body: [
            'Designed a visual identity for the Visual Communication Department that reflects its culture of listening, ideating, and creating through a playful yet structured visual language.',
            'The identity was developed for applications such as screen-printed tote bags and department T-shirts, creating a recognizable and expressive visual presence for the department.',
        ],
        meta: ['Identity', 'Screen print'],
        link: { href: 'https://www.behance.net/gallery/244551185/From-Chaos-to-Clarity-Visual-Communication-Identity', label: 'View on Behance' },
        media: [
            { src: '/poster vc mockup 2.jpg', alt: 'VC identity poster on a sunlit wall' },
            { src: '/vc first box.jpg', alt: 'Framed VC identity poster' },
            { src: '/vc box right.jpg', alt: 'VC identity tote bag being carried' },
            { src: '/4 vc .jpg', alt: 'Five variations of the VC poster' },
        ],
        stipple: '/vc first box.jpg',
    },
    {
        id: 'klque',
        title: 'Klque.ai',
        kicker: 'Brand guidelines',
        tagline: 'Structuring a cohesive brand system through clear guidelines.',
        summary: 'Developed the brandbook layout and defined a framework for the consistent use of the existing brand assets across platforms.',
        body: [
            'Developed the brandbook layout and defined a framework for the consistent use of the existing brand assets across platforms.',
            'The project focused on organizing guidelines for applying the identity across digital and print touchpoints.',
        ],
        meta: ['Brandbook', 'Layout'],
        link: { href: 'https://www.behance.net/gallery/245325549/Klqueai-Brand-Guidelines', label: 'View on Behance' },
        media: [
            { src: '/Free_Book_Mockup_2.jpg', alt: 'The Klque.ai brandbook as a printed book' },
            { src: '/1.jpg', alt: 'A Klque.ai brandbook spread' },
            { src: '/3.jpg', alt: 'A Klque.ai brandbook spread' },
        ],
        stipple: '/Free_Book_Mockup_2.jpg',
    },
];

/** Side quests: posters, marks, motion — titles as given in the redesign's desk. */
export const SIDE_QUESTS: { title: string; medium: string; src: string; alt: string }[] = [
    { title: 'The Tangle Within', medium: 'Poster', src: '/c9.jpg', alt: 'Film poster for The Tangle Within, a woman with scribbles over her head' },
    { title: 'Print Its Neat', medium: 'Type poster', src: '/c8.jpg', alt: 'Print Its Neat type poster' },
    { title: 'The desk', medium: 'Illustration', src: '/c4.jpg', alt: 'Top-down illustration of a designer at a cluttered desk' },
    { title: 'Bouquet box', medium: 'Photograph', src: '/c5.jpg', alt: 'A bouquet box' },
    { title: 'Blossom', medium: 'Motion mark', src: '/c7.gif', alt: 'Blossom motion mark' },
    { title: 'Go with the flow', medium: 'Motion', src: '/c2.gif', alt: 'Go with the flow motion piece' },
];

export const ELYSIAN = {
    title: 'Elysian',
    kicker: 'Web / UI',
    tagline: 'College fest web experience.',
    summary:
        "A website design for Elysian, the GGSIPU University's cultural fest, created to centralize event information, schedules, and participation details in a visually engaging interface.",
    link: { href: 'https://www.behance.net/gallery/239194689/ELYSIAN-College-Fest-Website-Design', label: 'View on Behance' },
    media: [{ src: '/events page 1.jpg', alt: 'The Elysian events page' }],
};

/**
 * Projects she named for this experience but whose details are not in the repo
 * yet. Names only — no descriptions are invented. Fill these in to publish them.
 */
export const UPCOMING: { title: string; note: string }[] = [
    { title: 'Zee Entertainment / Bullet', note: 'Product design work' },
    { title: 'Pulse UI', note: 'Details to add' },
    { title: 'toastd', note: 'Details to add' },
    { title: 'Investment Staircase', note: 'Details to add' },
    { title: 'NEER Yamuna', note: 'Details to add' },
    { title: 'VR Sundae Builder', note: 'Details to add' },
];

/** Everything the project viewer shows for one stop: her copy and her original media. */
export type Gallery = {
    id: string;
    title: string;
    kicker: string;
    tagline: string;
    body: string[];
    meta?: string[];
    link?: { href: string; label: string };
    media: Media[];
};

export function gallery(id: string): Gallery | null {
    if (id === 'quests') {
        return {
            id,
            title: 'Side quests',
            kicker: 'Posters, marks, motion',
            tagline: 'The bits that did not fit inside a case study.',
            body: [`${SIDE_QUESTS.map((q) => q.title).join(', ')} — and ${ELYSIAN.title}, a ${ELYSIAN.tagline.toLowerCase().replace(/\.$/, '')}.`],
            link: { href: SITE.links[0].href, label: 'Everything else lives on Behance' },
            media: [
                ...SIDE_QUESTS.map((q) => ({ src: q.src, alt: q.alt, caption: `${q.title} · ${q.medium}` })),
                { src: ELYSIAN.media[0].src, alt: ELYSIAN.media[0].alt, caption: `${ELYSIAN.title} · ${ELYSIAN.summary}`, href: ELYSIAN.link.href },
            ],
        };
    }
    const p = PROJECTS.find((x) => x.id === id);
    if (!p) return null;
    return { id: p.id, title: p.title, kicker: p.kicker, tagline: p.tagline, body: p.body, meta: p.meta, link: p.link, media: p.media };
}

