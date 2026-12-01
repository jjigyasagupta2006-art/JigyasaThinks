import type { DotLayer } from './dots';

/** Colours for one stage (hex). Dot colour indices in layers refer to `dots`. */
export type Theme = {
    paper: string;
    ink: string;
    accent: string;
    dots: string[];
    dark?: boolean;
};

/** Visual skin of a sign, one per world (the reference varies its media signs the same way). */
export type SignSkin = 'notebook' | 'tag' | 'glass' | 'pixel' | 'tabs' | 'tape';

/** An in-world sign: the project / information frame. */
export type SignSpec = {
    /** Stage-local x of the sign's left edge (units). */
    x: number;
    /** Height of the sign's top edge above the ground at x (units). */
    top: number;
    kicker: string;
    title: string;
    tagline: string;
    body: string;
    meta?: string[];
    /** Enter opens this while the sign is being read. */
    enter?: { href: string; label: string };
    placeholder?: boolean;
};

/** One find in a stage's discovery zone (Space): an image or a note, optionally linked. */
export type Discovery = {
    title: string;
    image?: string;
    href?: string;
    hrefLabel?: string;
};

export type CompanionKind = 'lily' | 'phone' | 'rosette' | 'block' | 'book' | 'blossom';

export type SeamKind = 'walk' | 'slope' | 'drop' | 'launch' | 'fall';

/** Small caption drawn on the canvas (print titles, chapter names, signposts). */
export type Label = {
    x: number;
    /** Height above the ground at x (units). */
    y: number;
    text: string;
    size?: number;
    align?: CanvasTextAlign;
    tone?: 'muted' | 'ink' | 'accent';
    font?: 'mono' | 'serif' | 'sans' | 'hand';
};

/**
 * Dotted lettering that belongs to the world itself (her name in the finale sky).
 * Her design work is never rendered this way — see Exhibit.
 */
export type Picture = {
    text: { value: string; font: string };
    box: { x: number; y: number; w: number; h: number };
    cell: number;
    colors: [number, number, number?];
};

/**
 * A real piece of her work shown in the world, untouched: the original image is a
 * DOM <img> placed inside a dotted frame, and opens the project viewer when clicked.
 */
export type Exhibit = {
    /** Stage-local x of the image's left edge (units). */
    x: number;
    /** Height of the image's bottom edge above the ground (units). */
    lift: number;
    w: number;
    h: number;
    src: string;
    alt: string;
    /** Project id in content.ts (or 'quests' for side work) and the media index to open. */
    project: string;
    index: number;
    fit?: 'cover' | 'contain';
    /** Which part of a tall screenshot to show in the frame. */
    position?: string;
    caption?: string;
    /** Dotted frame drawn around it: a board on posts (default) or a phone outline. */
    frame?: 'board' | 'phone';
};

/**
 * An environmental moment: a set of dots that moves between two arrangements as
 * she arrives (tiles settling into a grid, lilies opening, a tangle straightening).
 * 'scrub' follows her position; 'latch' plays once when she reaches `x0` and stays.
 */
export type Morph = {
    from: [number, number][];
    to: [number, number][];
    r: number[];
    color: number[];
    alpha: number[];
    x0: number;
    x1: number;
    /** 'wake' settles each dot once she has walked past it. */
    mode: 'scrub' | 'latch' | 'wake';
    /** Optional per-dot stagger (0..1 of the transition). */
    delay?: number[];
    /** Continuous rotation around a centre (kaleidoscopes), radians per second. */
    spin?: { cx: number; cy: number; speed: number };
    /** Optional caption that fades in with the morph. */
    caption?: { x: number; y: number; text: string; tone?: 'muted' | 'accent'; font?: 'mono' | 'serif' | 'hand'; size?: number };
};

/** A line she says once when she first walks past `x`. */
export type Say = { x: number; text: string };

export type StageSpec = {
    id: string;
    name: string;
    theme: Theme;
    /** Stage length (units, local x from 0). */
    length: number;
    /** Base height of this stage on the continuous track (units, + up). */
    elevation: number;
    /** Local ground height (units, + up) relative to the elevation. */
    ground: (x: number) => number;
    /** Scenery layers drawn behind pictures and labels. */
    back: DotLayer[];
    pictures: Picture[];
    pictureLayers: DotLayer[];
    /** Her real work shown in this stage (original images, never stylised). */
    exhibits: Exhibit[];
    morphs: Morph[];
    says: Say[];
    /** The beaded ground line (gets the walked-path trail colours). */
    groundLine: DotLayer;
    /** Props drawn in front of pictures/labels. */
    front: DotLayer[];
    labels: Label[];
    signs: SignSpec[];
    sign: SignSkin;
    /** Space discoveries; the zone runs from `from` (default 180) to 60 u before the stage end. */
    discoveries: { intro: string; items: Discovery[]; from?: number } | null;
    companion: CompanionKind | null;
    /** Colour indices used for the walked-path trail on the ground. */
    trail: number[];
    ambient: 'petals' | 'drift' | 'sparks' | 'none';
    /** How this stage connects to the next one. */
    seam: { kind: SeamKind; gap: number } | null;
    finale?: { x: number; kicker: string; title: string; line: string; hint: string };
};

/** A stage placed on the track. */
export type Stage = StageSpec & { index: number; start: number; end: number };

export type Seam = {
    kind: SeamKind;
    /** Global x where the earlier stage's ground ends / the later one begins. */
    from: number;
    to: number;
    fromH: number;
    toH: number;
    /** Index of the stage before (a) and after (b) the seam. */
    a: number;
    b: number;
};
