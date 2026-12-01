/**
 * Site details for /neww. Copy is taken from the main portfolio (About section,
 * hero line, contact links) so both pages say the same thing.
 */
export const SITE = {
    name: 'Jigyasa Gupta',
    role: 'Product Designer',
    /** Main site hero line. */
    intro: 'Driven by curiosity, I transform messy ideas into clear, effortless digital experiences that just… feel right.',
    /** Main site About section. */
    about: 'Designer by day, curious human the rest of the time.',
    /** "What i bring to the table.." chips on the main site. */
    brings: ['Process', 'Good vibes', 'Prototyping', 'Teamwork', 'Problem solving', 'Visual design'],
    /** The disciplines in the main site's scrolling marquee. */
    disciplines: ['Strategy', 'Branding', 'Digital experience', 'Motion', 'Interaction', 'Vision', 'Management', 'Execution'],
    email: 'jigyasa.thinks@gmail.com',
    links: [
        { label: 'Behance', href: 'https://www.behance.net/jjigyasa' },
        { label: 'LinkedIn', href: 'https://www.linkedin.com/in/jjigyasa/' },
        { label: 'Instagram', href: 'https://www.instagram.com/jjigyasa_gupta/' },
    ],
};

/**
 * The top-right menu (after pacomepertant.com's). Words open parts of this page;
 * the round buttons are her social profiles, in the reference's order.
 * To add one later (e.g. X), give it an href: entries without one are not shown.
 */
export const MENU = {
    items: [
        { id: 'works', label: 'works' },
        { id: 'about', label: 'about' },
        { id: 'contact', label: 'contact' },
    ] as const,
    socials: [
        { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/jjigyasa_gupta/' },
        { id: 'x', label: 'X', href: '' },
        { id: 'behance', label: 'Behance', href: 'https://www.behance.net/jjigyasa' },
        { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/jjigyasa/' },
    ] as const,
};

export type MenuAction = (typeof MENU.items)[number]['id'];

/** A small image of her own work or illustration (die-cut where possible). */
export type Sticker = { src: string; pixel?: boolean; round?: boolean };

/**
 * The About page. Its opening is her previous portfolio's homepage hero (AboutHero.tsx,
 * built from the original components); after it come her projects and her links.
 */
export const ABOUT = {
    /** Stickers that trail the cursor over the social links: her illustrations, type and work. */
    stickers: [
        { src: '/neww/about/me.png' },
        { src: '/neww/about/flower.png' },
        { src: '/neww/about/pixel-aa.png', pixel: true },
        { src: '/neww/about/desk.jpg', round: true },
        { src: '/neww/about/me-full.png' },
        { src: '/neww/about/type-aa.png' },
        { src: '/neww/about/vc.jpg', round: true },
        { src: '/neww/about/elysian.png' },
        { src: '/doodleheart.png' },
        { src: '/neww/about/myth.jpg', round: true },
        { src: '/br.png', pixel: true },
    ] as Sticker[],
    /** Her site's sign-off (from her live site), with her email. */
    credits: '© Jigyasa Gupta, 2026. Curated with ♥',
};
