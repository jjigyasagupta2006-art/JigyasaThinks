import { useCallback, useEffect, useRef, useState } from 'react';
import ContactPopup from '../components/ContactPopup';
import About from './About';
import SiteMenu from './Menu';
import { createGallery, type GalleryEngine } from './engine';
import { FIT_STYLES, WORKS, linkLabel } from './projects';
import { SITE, type MenuAction } from './site';
import './neww.css';

const n = WORKS.length;
const NOTE_KEY = 'wg-note-seen';

/** The Works page and its About (a real address, so the back button and links work). */
const WORKS_PATH = '/neww';
const ABOUT_PATH = '/neww/about';
const onAboutPath = () => typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === ABOUT_PATH;
const ARRIVED_KEY = 'wg-arrived';

const isTyping = (t: EventTarget | null) => {
    const el = t as HTMLElement | null;
    return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
};

const storage = {
    get(k: string, session = false) {
        try {
            return (session ? sessionStorage : localStorage).getItem(k);
        } catch {
            return null;
        }
    },
    set(k: string, v: string, session = false) {
        try {
            (session ? sessionStorage : localStorage).setItem(k, v);
        } catch {
            /* storage unavailable: nothing to remember */
        }
    },
};

/**
 * /neww — "Works": the portfolio as a gallery hall, after alimdesigner.com/#works.
 * Seven works hang in perspective (three down the left wall, one on the far
 * wall, three back up the right). Walk between them with scroll, arrows or
 * clicks; the one in focus can open its case study; Esc steps back.
 */
export default function WorksGallery() {
    const [focus, setFocus] = useState(-1);
    const [row, setRow] = useState(false);
    const [aboutOpen, setAboutOpen] = useState(onAboutPath);
    /** About stays on screen while it fades out; it covers the works until it starts to uncover them. */
    const [aboutMounted, setAboutMounted] = useState(onAboutPath);
    const [aboutCovering, setAboutCovering] = useState(onAboutPath);
    const [contactOpen, setContactOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [noteOpen, setNoteOpen] = useState(() => storage.get(NOTE_KEY) !== '1');
    const [announce, setAnnounce] = useState('');
    const [touch] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches);

    const engine = useRef<GalleryEngine | null>(null);
    const roomRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const viewportRef = useRef<HTMLDivElement>(null);
    const worldRef = useRef<HTMLDivElement>(null);
    const selRef = useRef<SVGPolygonElement>(null);
    const hoverRef = useRef<SVGPolygonElement>(null);
    const handleRefs = useRef<(SVGRectElement | null)[]>([]);
    const badgeRef = useRef<HTMLDivElement>(null);
    const frameRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const chipRefs = useRef<(HTMLAnchorElement | null)[]>([]);
    const focusRef = useRef(-1);
    const rowRef = useRef(false);
    /** The same as `aboutOpen`, readable at once from callbacks. */
    const aboutRef = useRef(aboutOpen);

    const overlayOpen = aboutCovering || contactOpen || menuOpen;
    /** Where the works should be when About uncovers them: its wide view, a work, or as they were. */
    const aboutTarget = useRef<'works' | number | null>(null);

    // A fixed room: the document never scrolls under the gallery.
    useEffect(() => {
        const html = document.documentElement;
        const prevOverflow = html.style.overflow;
        const prevTitle = document.title;
        html.style.overflow = 'hidden';
        document.title = `${SITE.name} / Works`;
        return () => {
            html.style.overflow = prevOverflow;
            document.title = prevTitle;
        };
    }, []);

    // About lives at /neww/about: opening it adds a history entry, so the browser's back
    // button returns to the works; leaving it any other way goes back the same way.
    const setAbout = useCallback((on: boolean) => {
        aboutRef.current = on;
        setAboutOpen(on);
        if (on) {
            setAboutMounted(true);
            setAboutCovering(true);
        }
    }, []);
    const openAbout = useCallback(() => {
        if (!onAboutPath()) window.history.pushState({ wg: 'about' }, '', ABOUT_PATH);
        setAbout(true);
    }, [setAbout]);
    const closeAbout = useCallback((target: 'works' | number | null = null) => {
        aboutTarget.current = target;
        if (onAboutPath()) {
            if ((window.history.state as { wg?: string } | null)?.wg === 'about') window.history.back();
            else window.history.replaceState(null, '', WORKS_PATH);
        }
        setAbout(false);
    }, [setAbout]);
    useEffect(() => {
        const onPop = () => setAbout(onAboutPath());
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, [setAbout]);
    useEffect(() => {
        document.title = `${SITE.name} / ${aboutOpen ? 'About' : 'Works'}`;
    }, [aboutOpen]);

    const closeNote = useCallback(() => {
        setNoteOpen(false);
        storage.set(NOTE_KEY, '1');
    }, []);

    useEffect(() => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const arrived = storage.get(ARRIVED_KEY, true) === '1';
        storage.set(ARRIVED_KEY, '1', true);
        const g = createGallery(
            {
                input: roomRef.current!,
                stage: stageRef.current!,
                viewport: viewportRef.current!,
                world: worldRef.current!,
                frames: () => frameRefs.current,
                labels: () => labelRefs.current,
                chips: () => chipRefs.current,
                selection: selRef.current!,
                hover: hoverRef.current!,
                handles: handleRefs.current.filter((h): h is SVGRectElement => !!h),
                badge: badgeRef.current,
            },
            WORKS,
            {
                onFocus: (i) => {
                    const prev = focusRef.current;
                    focusRef.current = i;
                    setFocus(i);
                    // The help note goes away once the visitor starts walking the hall.
                    if (i >= 0 && !rowRef.current) {
                        setNoteOpen(false);
                        storage.set(NOTE_KEY, '1');
                    }
                    if (i >= 0) {
                        const w = WORKS[i];
                        setAnnounce(`${w.title}, ${w.category}. ${i + 1} of ${n}.`);
                    } else {
                        setAnnounce(`Wide view of the gallery: ${n} works.`);
                    }
                    // Keyboard users on the works: keep the browser focus on the work in focus.
                    const active = document.activeElement as HTMLElement | null;
                    if (i >= 0 && prev !== i && active?.classList.contains('wg-frame')) frameRefs.current[i]?.focus({ preventScroll: true });
                },
                onOpen: (i) => {
                    const link = WORKS[i].link;
                    if (link) window.open(link.href, '_blank', 'noopener,noreferrer');
                },
                onMode: (r) => {
                    rowRef.current = r;
                    setRow(r);
                },
            },
            { reducedMotion: reduced, arrive: !arrived },
        );
        engine.current = g;
        (window as unknown as { __works?: GalleryEngine }).__works = g;
        return () => {
            g.dispose();
            engine.current = null;
        };
    }, []);

    useEffect(() => {
        engine.current?.setActive(!overlayOpen);
    }, [overlayOpen]);

    // Keyboard: ← → (and ↑ ↓) walk, Enter steps up or opens, Esc steps back. Never while typing.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.metaKey || e.ctrlKey || e.altKey) return;
            // The open menu handles its own keys (Esc, Tab).
            if (menuOpen) return;
            if (contactOpen) {
                if (e.key === 'Escape') setContactOpen(false);
                return;
            }
            if (aboutOpen) {
                if (e.key === 'Escape') closeAbout();
                return;
            }
            if (isTyping(e.target)) return;
            const g = engine.current;
            if (!g) return;
            const onControl = (e.target as HTMLElement | null)?.closest?.('button, a');
            switch (e.key) {
                case 'ArrowRight':
                case 'ArrowDown':
                    e.preventDefault();
                    g.next();
                    break;
                case 'ArrowLeft':
                case 'ArrowUp':
                    e.preventDefault();
                    g.prev();
                    break;
                case 'Escape':
                    if (noteOpen) closeNote();
                    g.back();
                    break;
                case 'Enter':
                    // On a button or link, its own action runs (a work steps up or opens).
                    if (onControl) return;
                    e.preventDefault();
                    g.activate(-1);
                    break;
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [aboutOpen, contactOpen, menuOpen, noteOpen, closeNote, closeAbout]);

    /** Is the gallery at rest already (where "works" leads)? */
    const atWorks = useCallback(() => {
        const g = engine.current;
        return !aboutRef.current && (!g || g.focusIndex() === (g.isRow() ? g.centreIndex() : -1));
    }, []);
    const atAbout = useCallback(() => aboutRef.current, []);

    const onMenuAction = useCallback(
        (a: MenuAction) => {
            if (a === 'works') {
                if (aboutRef.current) {
                    closeAbout('works');
                    return;
                }
                // The menu has just closed: let the gallery move again right away (before the re-render).
                engine.current?.setActive(true);
                engine.current?.back();
            } else if (a === 'about') openAbout();
            else setContactOpen(true);
        },
        [openAbout, closeAbout],
    );

    // About fading away: the works come back in (as the reference's projects do), onto the chosen work.
    const onAboutUncover = useCallback(() => {
        setAboutCovering(false);
        const g = engine.current;
        if (!g) return;
        g.setActive(true);
        const t = aboutTarget.current;
        aboutTarget.current = null;
        if (t === 'works') g.back();
        else if (typeof t === 'number') g.focus(t);
        g.arrive();
    }, []);
    const onAboutGone = useCallback(() => {
        setAboutMounted(false);
        // Keyboard focus was inside About: hand it to the menu pill.
        if (!document.activeElement || document.activeElement === document.body) document.querySelector<HTMLElement>('.wg-menu-open')?.focus({ preventScroll: true });
    }, []);

    // Roving tab stop: Tab lands on the work in focus (or the centre work in the wide view).
    const tabTarget = focus >= 0 ? focus : Math.floor((n - 1) / 2);

    return (
        <div className="wg" data-row={row ? 'true' : undefined}>
            <h1 className="wg-sr">
                {SITE.name}: selected works
            </h1>

            <div className="wg-room" ref={roomRef} inert={overlayOpen}>
                <div className="wg-stage" ref={stageRef}>
                    <div className="wg-viewport" ref={viewportRef}>
                        <div className="wg-world" ref={worldRef}>
                            {WORKS.map((w, i) => (
                                <button
                                    key={w.id}
                                    type="button"
                                    className="wg-frame"
                                    style={FIT_STYLES[i]}
                                    ref={(el) => {
                                        frameRefs.current[i] = el;
                                    }}
                                    tabIndex={i === tabTarget ? 0 : -1}
                                    aria-label={`${w.title}, ${w.category}. ${i !== focus ? 'Step up to it' : w.link ? `${linkLabel(w.link.type)} (opens in a new tab)` : 'In focus'}`}
                                    onClick={() => engine.current?.activate(i)}
                                    onPointerEnter={(e) => e.pointerType === 'mouse' && engine.current?.setHover(i)}
                                    onPointerLeave={() => engine.current?.setHover(-1)}
                                    onFocus={(e) => e.currentTarget.matches(':focus-visible') && engine.current?.setHover(i)}
                                    onBlur={() => engine.current?.setHover(-1)}
                                    data-focus={i === focus ? (w.link ? 'open' : 'still') : undefined}
                                >
                                    <img
                                        src={encodeURI(w.image.src)}
                                        width={w.image.width}
                                        height={w.image.height}
                                        alt={w.image.alt}
                                        decoding="async"
                                        draggable={false}
                                        fetchPriority={i === Math.floor((n - 1) / 2) ? 'high' : 'auto'}
                                    />
                                    {w.motion && <video data-src={encodeURI(w.motion.src)} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Drawn over the 3D view: selection, frame names, case study links, her name tag. */}
                <div className="wg-overlay">
                    <svg className="wg-sel" aria-hidden="true">
                        <polygon ref={hoverRef} className="wg-sel-hover" />
                        <polygon ref={selRef} className="wg-sel-box" />
                        {[0, 1, 2, 3].map((k) => (
                            <rect
                                key={k}
                                ref={(el) => {
                                    handleRefs.current[k] = el;
                                }}
                                className="wg-handle"
                                width="9"
                                height="9"
                            />
                        ))}
                    </svg>
                    {WORKS.map((w, i) => (
                        <span
                            key={w.id}
                            className="wg-label"
                            data-no-drag=""
                            hidden
                            ref={(el) => {
                                labelRefs.current[i] = el;
                            }}
                            onClick={() => engine.current?.focus(i)}
                            aria-hidden="true"
                        >
                            {w.title} <span>/ {w.kind}</span>
                        </span>
                    ))}
                    {/* Action buttons: only for works with a prototype or case study, shown in the focused view. */}
                    {WORKS.map((w, i) =>
                        w.link ? (
                            <a
                                key={w.id}
                                className="wg-chip"
                                data-no-drag=""
                                data-on="false"
                                ref={(el) => {
                                    chipRefs.current[i] = el;
                                }}
                                href={w.link.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                tabIndex={i === focus ? 0 : -1}
                                aria-label={`${linkLabel(w.link.type)}: ${w.title} (opens in a new tab)`}
                            >
                                <span className="wg-chip-in">
                                    <span>{linkLabel(w.link.type)}</span>
                                    <svg viewBox="0 0 12 12" aria-hidden="true">
                                        <path d="M3 9 9 3M4.2 3H9v4.8" />
                                    </svg>
                                </span>
                            </a>
                        ) : null,
                    )}
                    <div className="wg-badge" ref={badgeRef} hidden aria-hidden="true">
                        <svg viewBox="0 0 16 16">
                            <path d="M2 1.5 13.5 7 8 8.4 5.6 14z" />
                        </svg>
                        <span>{SITE.name.split(' ')[0]}</span>
                    </div>
                </div>

                <p className="wg-crumb">
                    <button type="button" onClick={() => engine.current?.back()} title="Back to the wide view">
                        {SITE.name}
                    </button>
                    <span> / Works</span>
                </p>

                <nav className="wg-bar" aria-label="Gallery" data-no-drag="">
                    <button type="button" className="wg-icon" aria-label="Previous work" onClick={() => engine.current?.prev()}>
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M10 3 5 8l5 5" />
                        </svg>
                    </button>
                    <span className="wg-count" aria-hidden="true">
                        <b>{focus >= 0 ? focus + 1 : '–'}</b> / {n}
                    </span>
                    <button type="button" className="wg-icon" aria-label="Next work" onClick={() => engine.current?.next()}>
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                            <path d="m6 3 5 5-5 5" />
                        </svg>
                    </button>
                    <span className="wg-sep" aria-hidden="true" />
                    <button
                        type="button"
                        className="wg-icon wg-help"
                        aria-label="How to move around"
                        aria-expanded={noteOpen}
                        onClick={() => (noteOpen ? closeNote() : setNoteOpen(true))}
                    >
                        ?
                    </button>
                </nav>

                {noteOpen && (
                    <div className="wg-note" role="note" data-no-drag="">
                        <p className="wg-note-title">How this works</p>
                        {touch ? (
                            <p>
                                <b>Swipe</b> to move from work to work. <b>Tap</b> a work to step up to it, and tap it again to open its case study.
                            </p>
                        ) : (
                            <p>
                                <b>Scroll</b> or use <kbd>←</kbd> <kbd>→</kbd> to walk from work to work. <b>Click</b> a work to step up to it; click it again or press{' '}
                                <kbd>Enter</kbd> to open its case study. <b>Drag</b> to look around, <kbd>Esc</kbd> to step back.
                            </p>
                        )}
                        <button type="button" onClick={closeNote}>
                            Got it
                        </button>
                    </div>
                )}
            </div>

            <SiteMenu onAction={onMenuAction} onOpenChange={setMenuOpen} atWorks={atWorks} atAbout={atAbout} />

            <p className="wg-sr" aria-live="polite">
                {announce}
            </p>

            {aboutMounted && (
                <About open={aboutOpen} onContact={() => setContactOpen(true)} onUncover={onAboutUncover} onGone={onAboutGone} />
            )}
            {contactOpen && <ContactPopup onClose={() => setContactOpen(false)} />}
        </div>
    );
}
