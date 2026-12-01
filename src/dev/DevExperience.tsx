import { useCallback, useEffect, useRef, useState } from 'react';
import Girl from './character/Girl';
import { startGame, type DiscoveryState, type GameHandle } from './engine/game';
import Atlas from './atlas/Atlas';
import HandOff from './atlas/HandOff';
import Entry, { type Path } from './entry/Entry';
import ProjectViewer from './ui/ProjectViewer';
import MusicToggle from './ui/MusicToggle';
import { createMusic } from './audio/music';
import { START_X, TRACK } from './worlds';
import { SITE } from './content';
import type { CompanionKind } from './world/types';
import './dev.css';

type Phase = 'entry' | 'world' | 'handoff' | 'atlas';
type Departure = { x: number; fromHub: boolean; rect: DOMRect | null };
type Viewer = { id: string; index: number } | null;

/** Flattened indices for refs, in track order. */
const signOffsets = TRACK.stages.map((_, i) => TRACK.stages.slice(0, i).reduce((n, s) => n + s.signs.length, 0));
const exhibitOffsets = TRACK.stages.map((_, i) => TRACK.stages.slice(0, i).reduce((n, s) => n + s.exhibits.length, 0));
const WORLDS = TRACK.stages.filter((s) => s.discoveries || s.finale);

const MUSIC_KEY = 'jg-dev-music';
function readMusicPref() {
    try {
        return window.localStorage.getItem(MUSIC_KEY) !== 'off';
    } catch {
        return true;
    }
}
function saveMusicPref(on: boolean) {
    try {
        window.localStorage.setItem(MUSIC_KEY, on ? 'on' : 'off');
    } catch {
        /* storage may be unavailable; the toggle still works for this visit */
    }
}

function initialPhase(): Phase {
    const q = new URLSearchParams(window.location.search);
    if (q.has('work') || q.has('atlas') || window.location.hash === '#atlas') return 'atlas';
    if (q.has('walk')) return 'world';
    return 'entry';
}

/** "#project:<id>[:<index>]" → viewer target. */
function parseProject(href: string): Viewer {
    if (!href.startsWith('#project:')) return null;
    const [, id, index] = href.split(':');
    return { id, index: Number(index ?? 0) || 0 };
}

/**
 * /dev — Jigyasa's portfolio, two ways. The entry asks how to explore: take a
 * walk through the keyboard-controlled world, or go straight to the scrollable
 * work. Either way the other path is always one click away, and the work itself
 * is always shown as the original files.
 */
export default function DevExperience() {
    const [phase, setPhase] = useState<Phase>(initialPhase);
    const [fromEntry, setFromEntry] = useState(false);
    const [stageIndex, setStageIndex] = useState(0);
    const [find, setFind] = useState<DiscoveryState>(null);
    const [keepsakes, setKeepsakes] = useState<CompanionKind[]>([]);
    const [visited, setVisited] = useState<number[]>([0]);
    const [departure, setDeparture] = useState<Departure | null>(null);
    const [resume, setResume] = useState<{ x: number; facing: 1 | -1 } | null>(null);
    const [viewer, setViewer] = useState<Viewer>(null);
    const [contactOpen, setContactOpen] = useState(false);
    const [musicOn, setMusicOn] = useState(readMusicPref);
    const [live, setLive] = useState('');

    const music = useRef(createMusic());
    const game = useRef<GameHandle | null>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const girlWrapRef = useRef<HTMLDivElement>(null);
    const girlRef = useRef<SVGSVGElement>(null);
    const haloRef = useRef<HTMLDivElement>(null);
    const promptRef = useRef<HTMLDivElement>(null);
    const alertRef = useRef<HTMLDivElement>(null);
    const hintRef = useRef<HTMLDivElement>(null);
    const flashRef = useRef<HTMLDivElement>(null);
    const bubbleRef = useRef<HTMLDivElement>(null);
    const signRefs = useRef<(HTMLElement | null)[]>([]);
    const exhibitRefs = useRef<(HTMLElement | null)[]>([]);
    const finaleRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const m = music.current;
        (window as unknown as { __devMusic?: typeof m }).__devMusic = m;
        return () => m.dispose();
    }, []);

    /** Start the music on a user gesture (choosing a path, or the toggle). */
    const wakeMusic = useCallback(() => {
        if (!musicOn) return;
        music.current.setEnabled(true);
        void music.current.start();
    }, [musicOn]);

    // Opened straight into the walk or the work (a direct link): no path was chosen,
    // so the music waits for the first click or key press anywhere else.
    const deepLinked = useRef(initialPhase() !== 'entry');
    useEffect(() => {
        if (!deepLinked.current) return;
        const wake = (e: Event) => {
            if ((e.target as Element | null)?.closest?.('.dv-music')) return; // the toggle decides for itself
            deepLinked.current = false;
            off();
            if (readMusicPref()) {
                music.current.setEnabled(true);
                void music.current.start();
            }
        };
        const off = () => {
            window.removeEventListener('pointerdown', wake, true);
            window.removeEventListener('keydown', wake, true);
        };
        window.addEventListener('pointerdown', wake, true);
        window.addEventListener('keydown', wake, true);
        return off;
    }, []);

    const toggleMusic = useCallback(() => {
        const next = !musicOn;
        setMusicOn(next);
        saveMusicPref(next);
        music.current.setEnabled(next);
        if (next) void music.current.start();
    }, [musicOn]);

    // M toggles music anywhere (except while typing).
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const t = e.target as HTMLElement | null;
            if (e.code !== 'KeyM' || e.metaKey || e.ctrlKey || e.altKey || (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
            toggleMusic();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [toggleMusic]);

    // The world never scrolls the page; the entry and atlas behave normally.
    useEffect(() => {
        const el = document.documentElement;
        const prev = el.style.overflow;
        if (phase === 'world' || phase === 'entry') {
            el.style.overflow = 'hidden';
            window.scrollTo(0, 0);
        }
        return () => {
            el.style.overflow = prev;
        };
    }, [phase]);

    useEffect(() => {
        if (!contactOpen) return;
        const onKey = (e: KeyboardEvent) => e.code === 'Escape' && setContactOpen(false);
        const onDown = (e: PointerEvent) => !(e.target as Element | null)?.closest?.('.dv-quick') && setContactOpen(false);
        window.addEventListener('keydown', onKey);
        window.addEventListener('pointerdown', onDown);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('pointerdown', onDown);
        };
    }, [contactOpen]);

    const openViewer = useCallback((v: Viewer) => {
        if (!v) return;
        setViewer(v);
        game.current?.setPaused(true);
        music.current.duck(true);
    }, []);
    const closeViewer = useCallback(() => {
        setViewer(null);
        game.current?.setPaused(false);
        music.current.duck(false);
    }, []);

    const openHref = useCallback(
        (href: string) => {
            const v = parseProject(href);
            if (v) openViewer(v);
            else window.open(href, href.startsWith('mailto:') ? '_self' : '_blank', 'noopener');
        },
        [openViewer],
    );

    useEffect(() => {
        if (phase !== 'world') return;
        const g = startGame(
            {
                root: rootRef.current!,
                stage: stageRef.current!,
                canvas: canvasRef.current!,
                girlWrap: girlWrapRef.current!,
                girl: girlRef.current!,
                halo: haloRef.current!,
                prompt: promptRef.current!,
                alert: alertRef.current!,
                hint: hintRef.current!,
                flash: flashRef.current!,
                bubble: bubbleRef.current!,
                signs: () => signRefs.current,
                exhibits: () => exhibitRefs.current,
                finale: () => finaleRef.current,
            },
            TRACK,
            {
                onStage: (i) => {
                    setStageIndex(i);
                    setVisited((v) => (v.includes(i) ? v : [...v, i]));
                    setLive(`${TRACK.stages[i].name}.`);
                    music.current.setMood(!!TRACK.stages[i].theme.dark);
                },
                onDiscovery: (d) => {
                    setFind(d);
                    if (d) setLive(`${d.name}, find ${d.index + 1} of ${d.count}: ${d.item.title}`);
                },
                onKeepsake: (k) => setKeepsakes(k),
                onAtlas: (x, fromHub) => {
                    setDeparture({ x, fromHub, rect: girlRef.current?.getBoundingClientRect() ?? null });
                    setPhase('handoff');
                },
                onOpen: openHref,
                onChime: (kind) => music.current.chime(kind),
            },
            { startX: START_X, resumeX: resume?.x, resumeFacing: resume?.facing, fromEntry },
        );
        game.current = g;
        (window as unknown as { __devGame?: GameHandle }).__devGame = g;
        return () => {
            g.dispose();
            game.current = null;
        };
    }, [phase, resume, fromEntry, openHref]);

    const choose = (p: Path) => {
        wakeMusic();
        if (p === 'walk') {
            setFromEntry(true);
            setPhase('world');
        } else {
            setDeparture({ x: START_X, fromHub: false, rect: null });
            setPhase('atlas');
        }
    };

    const enterWorld = () => {
        const fromHub = departure?.fromHub ?? false;
        setResume(departure && departure.x !== START_X ? { x: departure.x, facing: fromHub ? -1 : 1 } : null);
        setFromEntry(!departure || departure.x === START_X);
        setFind(null);
        setViewer(null);
        wakeMusic();
        setPhase('world');
        if (window.location.hash || window.location.search) history.replaceState(null, '', window.location.pathname);
    };

    const goToWork = () => {
        const st = game.current?.state();
        setDeparture({ x: st?.x ?? START_X, fromHub: false, rect: null });
        setFind(null);
        setViewer(null);
        setContactOpen(false);
        setPhase('atlas');
    };

    const music$ = <MusicToggle on={musicOn} onToggle={toggleMusic} />;
    const viewer$ = viewer && <ProjectViewer id={viewer.id} index={viewer.index} onClose={closeViewer} />;

    if (phase === 'entry') {
        return (
            <>
                <Entry onChoose={choose} />
                {music$}
            </>
        );
    }

    if (phase !== 'world') {
        return (
            <>
                <Atlas track={TRACK} keepsakes={keepsakes} visited={visited} onWalk={enterWorld} onOpenProject={(id, index) => openViewer({ id, index })} guideHidden={phase === 'handoff'} />
                {phase === 'handoff' && <HandOff from={departure?.rect ?? null} onDone={() => setPhase('atlas')} />}
                {viewer$}
                {music$}
            </>
        );
    }

    const stages = TRACK.stages;
    const hub = stages[stages.length - 1];
    const here = WORLDS.findIndex((w) => w.index === stageIndex);
    return (
        <div
            className="dv-world"
            ref={rootRef}
            data-dark="false"
            tabIndex={-1}
            onMouseDown={(e) => {
                const t = e.target as Element;
                if (t.closest('button, a') && !t.closest('.dv-viewer')) e.preventDefault();
            }}
        >
            <div className="dv-stage" ref={stageRef}>
                <canvas ref={canvasRef} className="dv-canvas" aria-hidden="true" />

                {hub.finale && (
                    <div className="dv-finale" ref={finaleRef} data-on="false">
                        <p className="dv-finale-kicker">{hub.finale.kicker}</p>
                        <h2 className="dv-finale-title">{hub.finale.title}</h2>
                        <p className="dv-finale-line">
                            <span>ACT II / THE WORK</span> {hub.finale.line}
                        </p>
                        <p className="dv-finale-hint">
                            {hub.finale.hint} <i aria-hidden="true" />
                        </p>
                        <span className="dv-finale-thread" aria-hidden="true">
                            {WORLDS.filter((w) => w.discoveries).map((w) => (
                                <b key={w.id} style={{ background: w.theme.dots[w.trail[0]] }} />
                            ))}
                        </span>
                    </div>
                )}

                {stages.flatMap((st) =>
                    st.exhibits.map((ex, k) => (
                        <button
                            key={`${st.id}-ex-${k}`}
                            ref={(el) => {
                                exhibitRefs.current[exhibitOffsets[st.index] + k] = el;
                            }}
                            type="button"
                            className="dv-exhibit"
                            data-state="off"
                            style={{ width: ex.w, height: ex.h }}
                            aria-label={`View full size: ${ex.alt}`}
                            onClick={() => openViewer({ id: ex.project, index: ex.index })}
                        >
                            {Math.abs(st.index - stageIndex) <= 1 && (
                                <img src={encodeURI(ex.src)} alt="" draggable={false} style={{ objectFit: ex.fit ?? 'cover', objectPosition: ex.position ?? 'center' }} />
                            )}
                        </button>
                    )),
                )}

                {stages.flatMap((st) =>
                    st.signs.map((sg, k) => {
                        const target = sg.enter ? parseProject(sg.enter.href) : null;
                        return (
                            <article
                                key={`${st.id}-${sg.x}`}
                                ref={(el) => {
                                    signRefs.current[signOffsets[st.index] + k] = el;
                                }}
                                className="dv-sign"
                                data-skin={st.sign}
                                data-state="hidden"
                                data-link={target ? 'true' : undefined}
                                aria-label={sg.title}
                                onClick={target ? () => openViewer(target) : undefined}
                            >
                                <div className="dv-sign-surface">
                                    <span className="dv-sign-deco" aria-hidden="true" />
                                    <p className="dv-sign-flavor">{sg.kicker}</p>
                                    <h2 className="dv-sign-name">{sg.title}</h2>
                                    <p className="dv-sign-role">{sg.tagline}</p>
                                    <div className="dv-sign-more">
                                        <div className="dv-sign-more-inner">
                                            <p className="dv-sign-desc">{sg.body}</p>
                                            {sg.meta && (
                                                <ul className="dv-sign-meta">
                                                    {sg.meta.map((m) => (
                                                        <li key={m}>{m}</li>
                                                    ))}
                                                </ul>
                                            )}
                                            {sg.enter && (
                                                <p className="dv-sign-enter">
                                                    <kbd>ENTER</kbd>
                                                    <span>{sg.enter.label}</span>
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </article>
                        );
                    }),
                )}

                <div className="dv-halo" ref={haloRef} aria-hidden="true" />
                <div className="dv-girl" ref={girlWrapRef} data-moving="false">
                    <Girl ref={girlRef} />
                </div>

                <div className="dv-say" ref={bubbleRef} data-on="false" role="status" />
                <div className="dv-alert" ref={alertRef} data-on="false" aria-hidden="true">
                    <span className="dv-alert-mark" />
                </div>
                <div className="dv-prompt" ref={promptRef} data-on="false" aria-hidden="true">
                    <span className="dv-prompt-dots">
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                    </span>
                    Press Space
                </div>
            </div>

            {/* Controls double as the key hint: hold the keycaps to walk (mouse / touch). */}
            <div className="dv-controls" ref={hintRef} data-on="false">
                {(
                    [
                        [-1, 'A', 'back', 'Walk back'],
                        [1, 'D', 'forward', 'Walk forward'],
                    ] as const
                ).map(([d, key, word, label]) => (
                    <button
                        key={key}
                        type="button"
                        className={`dv-key dv-key--${word}`}
                        aria-label={label}
                        onPointerDown={(e) => {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            game.current?.press(d, true);
                        }}
                        onPointerUp={() => game.current?.press(d, false)}
                        onPointerCancel={() => game.current?.press(d, false)}
                        onLostPointerCapture={() => game.current?.press(d, false)}
                        onContextMenu={(e) => e.preventDefault()}
                    >
                        {d < 0 && <span className="dv-key-word">{word} ⟵</span>}
                        <kbd>{key}</kbd>
                        {d > 0 && <span className="dv-key-word">⟶ {word}</span>}
                    </button>
                ))}
            </div>
            <div className="dv-actions">
                <button type="button" className="dv-act dv-act--space" onClick={() => game.current?.action()}>
                    <kbd>Space</kbd> Look closer
                </button>
                <button type="button" className="dv-act dv-act--enter" onClick={() => game.current?.enter()}>
                    <kbd>Enter</kbd> Open the project
                </button>
            </div>

            {find && (
                <aside className="dv-find" key={`${find.stage}-${find.index}`}>
                    <p className="dv-find-kicker">
                        {find.name} · find {find.index + 1} of {find.count}
                    </p>
                    {find.intro && <p className="dv-find-intro">{find.intro}</p>}
                    {find.item.image ? (
                        <button type="button" className="dv-find-media" onClick={() => find.item.href && openHref(find.item.href)} aria-label={`View full size: ${find.item.title}`}>
                            <img src={encodeURI(find.item.image)} alt={find.item.title} />
                        </button>
                    ) : (
                        <span className="dv-find-note" aria-hidden="true" />
                    )}
                    <h3 className="dv-find-title">{find.item.title}</h3>
                    {find.item.href && (
                        <p className="dv-find-enter">
                            <kbd>ENTER</kbd> {find.item.hrefLabel ?? 'Open'}
                        </p>
                    )}
                    <p className="dv-find-next">
                        <kbd>Space</kbd> Another find · walk on to close
                    </p>
                </aside>
            )}

            <header className="dv-top">
                <a className="dv-top-name" href="/" title="The main portfolio">
                    {SITE.name.toLowerCase()}
                </a>
                <nav className="dv-progress" aria-label="Your walk — jump to a world">
                    <span className="dv-progress-line" aria-hidden="true">
                        <i />
                    </span>
                    <ol>
                        {WORLDS.map((w, k) => (
                            <li key={w.id}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        game.current?.travelTo(w.index);
                                        rootRef.current?.focus({ preventScroll: true });
                                    }}
                                    aria-current={w.index === stageIndex ? 'step' : undefined}
                                    data-seen={visited.includes(w.index) ? 'true' : undefined}
                                    aria-label={`Go to ${w.name} (${k + 1} of ${WORLDS.length})`}
                                >
                                    <span className="dv-progress-dot" />
                                    <span className="dv-progress-name">{w.name}</span>
                                </button>
                            </li>
                        ))}
                    </ol>
                    <span className="dv-progress-now" aria-live="polite">
                        {here >= 0 ? `${here + 1} / ${WORLDS.length} · ${WORLDS[here].name}` : ''}
                        {keepsakes.length > 0 && <span className="dv-progress-keep"> · {keepsakes.length} found</span>}
                    </span>
                </nav>
                <nav className="dv-quick" aria-label="Quick links">
                    <button type="button" onClick={goToWork}>
                        Straight to the work
                    </button>
                    <a href={SITE.resume.href} target="_blank" rel="noopener noreferrer">
                        {SITE.resume.label} ↗
                    </a>
                    <button type="button" aria-expanded={contactOpen} aria-controls="dv-contact" onClick={() => setContactOpen((v) => !v)}>
                        Contact
                    </button>
                    {contactOpen && (
                        <div className="dv-contact" id="dv-contact">
                            <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
                            {SITE.links.map((l) => (
                                <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">
                                    {l.label} ↗
                                </a>
                            ))}
                        </div>
                    )}
                </nav>
            </header>

            <div className="dv-flash" ref={flashRef} aria-hidden="true" />
            <p className="dv-sr" aria-live="polite">
                {live}
            </p>
            <p className="dv-sr">
                A walkable portfolio. Walk with A and D, the arrow keys, the on-screen buttons, or by clicking where you want to go. Pause near a
                sign to read it and press Enter to open the project. Press Space to look closer. Use the progress bar to jump between worlds, or go
                straight to the work at any time.
            </p>
            {viewer$}
            {music$}
        </div>
    );
}
