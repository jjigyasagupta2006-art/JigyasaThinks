/**
 * /latest: her Behance projects (behance.net/jjigyasa), in the order of her Behance
 * profile. Covers are her own Behance covers (public/latest/thumbs/<id>.jpg, 808 × 632,
 * downloaded as they are), and each card opens the project on Behance.
 * Titles are her Behance titles, shortened where the card's button needs it.
 */

export const FILTERS = [
    { value: 'all', label: 'Featured', short: 'Featured' },
    { value: 'branding', label: 'Branding', short: 'Branding' },
    { value: 'digital', label: 'Digital experience', short: 'Digital' },
] as const;
export type Filter = (typeof FILTERS)[number]['value'];

export type LatestWork = {
    id: string;
    /** On the card's hover button. */
    title: string;
    /** Under the card on touch screens, at the right. */
    tag: string;
    href: string;
    /** Its filter. 'visual' has no filter of its own any more, so those projects show nowhere for now. */
    kind: Exclude<Filter, 'all'> | 'visual';
    /** Shown under "Featured" (four of them); every project still shows under its own filter. */
    featured?: boolean;
};

const BEHANCE = 'https://www.behance.net/gallery';

export const LATEST_WORKS: LatestWork[] = [
    { id: '259212729', title: 'Medication Sharing', tag: 'Product design', href: `${BEHANCE}/259212729/Medication-Sharing-An-Apple-Health-concept`, kind: 'digital', featured: true },
    { id: '247401323', title: 'Discovery Commerce', tag: 'UX case study', href: `${BEHANCE}/247401323/Discovery-Commerce-UX-case-study`, kind: 'digital', featured: true },
    { id: '239344859', title: 'Kaleido Website', tag: 'UI/UX', href: `${BEHANCE}/239344859/Kaleido-Website`, kind: 'digital', featured: true },
    { id: '244305565', title: 'Investment Staircase', tag: 'Data viz', href: `${BEHANCE}/244305565/Investment-Staircase-An-Experiential-Data-Viz-Project`, kind: 'visual' },
    { id: '244551185', title: 'From Chaos to Clarity', tag: 'Visual identity', href: `${BEHANCE}/244551185/From-Chaos-to-Clarity-Visual-Communication-Identity`, kind: 'branding', featured: true },
    { id: '245325549', title: 'Klque.ai Brand Guidelines', tag: 'Brand guidelines', href: `${BEHANCE}/245325549/Klqueai-Brand-Guidelines`, kind: 'branding' },
    { id: '239712121', title: 'FLOWERBX Packaging', tag: 'Packaging', href: `${BEHANCE}/239712121/FLOWERBX-Eco-Driven-Floral-Packaging-Concept`, kind: 'branding' },
    { id: '239194689', title: 'ELYSIAN College Fest', tag: 'Website design', href: `${BEHANCE}/239194689/ELYSIAN-College-Fest-Website-Design`, kind: 'digital' },
];


export const coverOf = (w: LatestWork) => `/latest/thumbs/${w.id}.jpg`;
/** The covers' own shape (808 × 632), so nothing is cropped. */
export const COVER_ASPECT = '808 / 632';
