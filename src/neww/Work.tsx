import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react';
import '@fontsource/old-standard-tt/400.css';
import { SERVICES, WORK_CARDS, linkLabel, type Service, type WorkCard } from './projects';
import './work.css';

/**
 * Works (/neww), after the Work page of ondastudio.co: one project at a time, centred on
 * an endless strip, with filters. The behaviour follows the reference's own code (its
 * Splide settings, its CSS and its scripts), measured in the browser:
 *   - the strip loops; the project in the middle is the active one;
 *   - one wheel gesture over the strip moves one project (|Δy| over 20, then 500 ms of
 *     rest); dragging follows the pointer, and on release it settles on the project
 *     nearest to where the drag's momentum would carry it (a flick moves on, a slow
 *     short drag springs back); ← → move one; a move takes 400 ms on
 *     cubic-bezier(0.25, 1, 0.5, 1), and nothing new starts until it ends;
 *   - the active card changes as a move begins: its picture grows from 0.8 to full size
 *     (0.2 s), its title rises 40 px (0.4 s), its industry and role fade in (0.4 s) and a
 *     dot opens before its number; the other cards are grey;
 *   - every picture opens its project (here her case study, in a new tab);
 *   - the filters are checkboxes; with several chosen, a project in any of them shows; a
 *     change hides the strip, rebuilds it 400 ms later from its first project (numbered
 *     afresh) and fades it in (0.2 s); below 992 px they open in a full-screen panel.
 * Drawn in her /neww system: white, her ink and grey, SF Pro, her pink for chosen filters.
 * The project titles alone get a serif with character, as on the reference (work.css,
 * --wk-title-font).
 */

const SPEED = 400;
const EASE = 'cubic-bezier(0.25, 1, 0.5, 1)';
const WHEEL_MIN = 20;
const WHEEL_SLEEP = 500;
/** How far a release carries: velocity (px/ms) × this, at most one screen. */
const FLICK_POWER = 600;
const REFILTER_DELAY = 400;
/** The titles' font (work.css, --wk-title-font); the strip waits for it, at most this long, before it first shows. */
const TITLE_FONT = '400 24px "Old Standard TT"';
const FONT_WAIT = 500;
/** Touch must travel this far sideways before it drags (a tap stays a tap). */
const TOUCH_SLOP = 10;
/** A press that moved more than this is a drag, not a click. */
const CLICK_SLOP = 5;
/** Release speed is measured from a point kept at most this old (ms); a longer pause means no flick. */
const LOG_INTERVAL = 200;

const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad2 = (n: number) => String(n).padStart(2, '0');
const mod = (a: number, n: number) => ((a % n) + n) % n;
const matches = (w: WorkCard, chosen: ReadonlySet<Service>) => chosen.size === 0 || w.services.some((s) => chosen.has(s));

export type WorkState = { index: number; id: string; title: string; count: number; ids: string[]; filters: Service[]; moving: boolean; shown: boolean };
export type WorkHandle = {
    /** Back from About: show the strip again (onto this project, if given). */
    arrive(id?: string): void;
    state(): WorkState;
};

type Props = {
    /** Off while About, the menu or the contact form is over the page: no input. */
    active: boolean;
    /** Says what is in the middle (for screen readers). */
    onAnnounce?(text: string): void;
    ref?: Ref<WorkHandle>;
};

export default function Work({ active, onAnnounce, ref }: Props) {
    const [reduced] = useState(prefersReduced);
    const [chosen, setChosen] = useState<ReadonlySet<Service>>(() => new Set());
    /** The projects on the strip now (it changes 400 ms after a filter does). */
    const [shown, setShown] = useState<WorkCard[]>(WORK_CARDS);
    /** Hidden at once on a filter change, faded back in after it. */
    const [visible, setVisible] = useState(false);
    /** Which copy of a project is the active one (the strip repeats the list to loop). */
    const [activeVi, setActiveVi] = useState(-1);
    /** While true, the cards change state without transitions (when the loop jumps back). */
    const [instant, setInstant] = useState(false);
    const [sets, setSets] = useState(3);
    const [panelOpen, setPanelOpen] = useState(false);

    const trackRef = useRef<HTMLDivElement>(null);
    const railRef = useRef<HTMLDivElement>(null);
    const slideRefs = useRef<(HTMLElement | null)[]>([]);
    const pos = useRef({ x: 0, vi: 0, moving: false, lastWheel: -Infinity, centres: [] as number[] });
    const moveTimer = useRef(0);
    const filterTimer = useRef(0);
    const activeRef = useRef(active);
    const cbs = useRef({ onAnnounce });
    useEffect(() => {
        activeRef.current = active;
        cbs.current = { onAnnounce };
    });

    const n = shown.length;
    const loop = n >= 2;
    const copies = loop ? sets : 1;
    /** The middle copy holds the real cards; the others are there to loop. */
    const base = loop ? Math.floor(copies / 2) * n : 0;

    /** Filters with no project are left out, as on the reference. */
    const facets = useMemo(() => SERVICES.filter((s) => WORK_CARDS.some((w) => w.services.includes(s))), []);

    const setRail = useCallback(
        (x: number, animate: boolean) => {
            const rail = railRef.current;
            if (!rail) return;
            pos.current.x = x;
            rail.style.transition = animate && !reduced ? `transform ${SPEED}ms ${EASE}` : 'none';
            rail.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
        },
        [reduced],
    );

    /** The strip's offset that centres copy `vi` on the screen. */
    const xFor = useCallback((vi: number) => {
        const track = trackRef.current;
        const c = pos.current.centres[vi];
        if (!track || c === undefined) return pos.current.x;
        return track.clientWidth / 2 - c;
    }, []);

    const announce = useCallback(
        (vi: number) => {
            const w = shown[mod(vi, n)];
            if (w) cbs.current.onAnnounce?.(`${w.title}, ${mod(vi, n) + 1} of ${n}.`);
        },
        [shown, n],
    );

    /** Back into the middle copy once a move has run into a repeat (the same picture, so no visible change). */
    const settle = useCallback(() => {
        pos.current.moving = false;
        if (!loop) return;
        const vi = pos.current.vi;
        if (vi >= base && vi < base + n) return;
        const vr = base + mod(vi - base, n);
        pos.current.vi = vr;
        setInstant(true);
        setActiveVi(vr);
        setRail(xFor(vr), false);
        requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false)));
    }, [loop, base, n, setRail, xFor]);

    /** Move to copy `vi` (the active card changes as the move begins). */
    const goTo = useCallback(
        (vi: number, force = false) => {
            const p = pos.current;
            if (!n || (p.moving && !force)) return;
            if (!loop) vi = Math.max(0, Math.min(n - 1, vi));
            const changed = vi !== p.vi;
            p.vi = vi;
            setActiveVi(vi);
            if (changed) announce(vi);
            p.moving = !reduced;
            window.clearTimeout(moveTimer.current);
            setRail(xFor(vi), true);
            if (reduced) settle();
            else moveTimer.current = window.setTimeout(settle, SPEED);
        },
        [n, loop, announce, setRail, xFor, settle, reduced],
    );

    const step = useCallback((d: number) => goTo(pos.current.vi + d), [goTo]);

    // Where each card's centre sits on the strip (measured), and how many copies the loop needs.
    useLayoutEffect(() => {
        const measure = () => {
            const rail = railRef.current;
            const track = trackRef.current;
            if (!rail || !track) return;
            const els = slideRefs.current.slice(0, copies * n);
            pos.current.centres = els.map((el) => (el ? el.offsetLeft + el.offsetWidth / 2 : 0));
            if (loop && els[n]) {
                // One copy's length; enough copies to cover the screen on both sides of the middle one.
                const setWidth = (els[n]?.offsetLeft ?? 0) - (els[0]?.offsetLeft ?? 0);
                const need = 2 * Math.max(1, Math.ceil(track.clientWidth / Math.max(1, setWidth))) + 1;
                if (need !== sets) {
                    // Same project, in the new middle copy.
                    const oldBase = Math.floor(sets / 2) * n;
                    const newBase = Math.floor(need / 2) * n;
                    pos.current.vi = newBase + mod(pos.current.vi - oldBase, n);
                    setActiveVi((a) => (a < 0 ? a : newBase + mod(a - oldBase, n)));
                    setSets(need);
                    return;
                }
            }
            setRail(xFor(pos.current.vi), false);
        };
        measure();
        const ro = new ResizeObserver(measure);
        if (trackRef.current) ro.observe(trackRef.current);
        if (railRef.current) ro.observe(railRef.current);
        return () => ro.disconnect();
    }, [shown, copies, n, loop, sets, setRail, xFor]);

    /** Shows `list` from `startIndex`, as the reference does after a change: cards first all at rest, then the active one comes in. */
    const present = useCallback(
        (list: WorkCard[], startIndex: number) => {
            window.clearTimeout(moveTimer.current);
            pos.current.moving = false;
            const m = list.length;
            const b = m >= 2 ? Math.floor(sets / 2) * m : 0;
            pos.current.vi = b + Math.max(0, Math.min(m - 1, startIndex));
            setActiveVi(-1);
            setShown(list);
            requestAnimationFrame(() => {
                // Centre the start card (the list may be the same one, so nothing re-measures by itself).
                setRail(xFor(pos.current.vi), false);
                requestAnimationFrame(() => {
                    setVisible(true);
                    setActiveVi(pos.current.vi);
                    const w = list[mod(pos.current.vi - b, Math.max(1, m))];
                    if (w) cbs.current.onAnnounce?.(`${w.title}, ${mod(pos.current.vi - b, m) + 1} of ${m}.`);
                });
            });
        },
        [sets, setRail, xFor],
    );

    // First arrival: the strip fades in and the first project comes in, once the titles' font
    // is ready (or after half a second), so a title never changes face as it rises.
    useEffect(() => {
        let done = false;
        const show = () => {
            if (done) return;
            done = true;
            present(WORK_CARDS, 0);
        };
        const ready = document.fonts ? document.fonts.load(TITLE_FONT) : Promise.resolve();
        Promise.race([ready, new Promise((r) => window.setTimeout(r, FONT_WAIT))]).then(show, show);
        return () => {
            done = true;
        };
        // Only once.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const toggleFilter = (s: Service) => {
        const next = new Set(chosen);
        if (next.has(s)) next.delete(s);
        else next.add(s);
        setChosen(next);
        // Hide at once; rebuild after 400 ms (a quick second change restarts the wait).
        setVisible(false);
        window.clearTimeout(filterTimer.current);
        filterTimer.current = window.setTimeout(
            () => present(
                WORK_CARDS.filter((w) => matches(w, next)),
                0,
            ),
            reduced ? 0 : REFILTER_DELAY,
        );
    };

    useEffect(
        () => () => {
            window.clearTimeout(moveTimer.current);
            window.clearTimeout(filterTimer.current);
        },
        [],
    );

    // One wheel gesture, one project (only over the strip, as on the reference).
    useEffect(() => {
        const track = trackRef.current;
        if (!track) return;
        const onWheel = (e: WheelEvent) => {
            if (!activeRef.current || !loop) return;
            e.preventDefault();
            const p = pos.current;
            if (Math.abs(e.deltaY) > WHEEL_MIN && e.timeStamp - p.lastWheel > WHEEL_SLEEP) {
                p.lastWheel = e.timeStamp;
                step(e.deltaY > 0 ? 1 : -1);
            }
        };
        track.addEventListener('wheel', onWheel, { passive: false });
        return () => track.removeEventListener('wheel', onWheel);
    }, [loop, step]);

    // ← → move one (the page's other keys stay with the page).
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!activeRef.current || !loop || panelOpen || e.metaKey || e.ctrlKey || e.altKey) return;
            const t = e.target as HTMLElement | null;
            if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && (t as HTMLInputElement).type !== 'checkbox')) return;
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                step(e.key === 'ArrowRight' ? 1 : -1);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [loop, panelOpen, step]);

    // Dragging the strip.
    const drag = useRef<{ id: number; x0: number; y0: number; rail0: number; on: boolean; touch: boolean; base: [number, number]; prev: [number, number] } | null>(null);
    const suppressClick = useRef(false);
    const [dragging, setDragging] = useState(false);

    const onPointerDown = (e: React.PointerEvent) => {
        suppressClick.current = false;
        if (!activeRef.current || !loop || pos.current.moving) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const at: [number, number] = [e.timeStamp, e.clientX];
        drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, rail0: pos.current.x, on: false, touch: e.pointerType !== 'mouse', base: at, prev: at };
    };
    const onPointerMove = (e: React.PointerEvent) => {
        const d = drag.current;
        if (!d || e.pointerId !== d.id) return;
        const dx = e.clientX - d.x0;
        const dy = e.clientY - d.y0;
        if (!d.on) {
            const slop = d.touch ? TOUCH_SLOP : 0;
            if (Math.abs(dx) <= slop || (d.touch && Math.abs(dy) > Math.abs(dx))) {
                if (d.touch && Math.abs(dy) > TOUCH_SLOP) drag.current = null;
                return;
            }
            d.on = true;
            setDragging(true);
            try {
                trackRef.current?.setPointerCapture(e.pointerId);
            } catch {
                // The pointer is already gone (a cancelled touch): the drag still ends on its pointerup/cancel.
            }
        }
        if (Math.abs(dx) > CLICK_SLOP) suppressClick.current = true;
        // Keep a reference point for the release speed, renewed every 200 ms (as Splide does).
        if (e.timeStamp - d.base[0] > LOG_INTERVAL) {
            d.prev = d.base;
            d.base = [e.timeStamp, e.clientX];
        }
        setRail(d.rail0 + dx, false);
    };
    const endDrag = (e: React.PointerEvent) => {
        const d = drag.current;
        if (!d || e.pointerId !== d.id) return;
        drag.current = null;
        if (!d.on) return;
        setDragging(false);
        // The click that a drag ends with comes straight after this; only that one is swallowed.
        window.setTimeout(() => {
            suppressClick.current = false;
        }, 0);
        // Release speed since the reference point (Splide's flick); none after a long pause.
        const ref = d.base[0] === e.timeStamp ? d.prev : d.base;
        const dt = e.timeStamp - ref[0];
        const v = dt > 0 && dt < LOG_INTERVAL ? (e.clientX - ref[1]) / dt : 0;
        const track = trackRef.current;
        const carry = Math.sign(v) * Math.min(Math.abs(v) * FLICK_POWER, track ? track.clientWidth : 0);
        const dest = pos.current.x + carry;
        // The copy whose centring offset is nearest to where the momentum leads.
        let best = pos.current.vi;
        let bd = Infinity;
        pos.current.centres.forEach((_, vi) => {
            const dd = Math.abs(xFor(vi) - dest);
            if (dd < bd) {
                bd = dd;
                best = vi;
            }
        });
        goTo(best, true);
    };

    // A click right after a drag is not a click.
    const onClickCapture = (e: React.MouseEvent) => {
        if (suppressClick.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressClick.current = false;
        }
    };

    // Keyboard focus on a card's link brings that card to the middle.
    const onFocusCard = (vi: number) => (e: React.FocusEvent) => {
        if (!(e.target as HTMLElement).matches(':focus-visible') || vi === pos.current.vi) return;
        goTo(vi, true);
    };

    // Esc closes the filter panel (phones).
    useEffect(() => {
        if (!panelOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                setPanelOpen(false);
            }
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [panelOpen]);

    useImperativeHandle(
        ref,
        () => ({
            arrive(id?: string) {
                let list = shown;
                let next = chosen;
                if (id && !list.some((w) => w.id === id)) {
                    next = new Set();
                    setChosen(next);
                    list = WORK_CARDS;
                }
                const at = id ? Math.max(0, list.findIndex((w) => w.id === id)) : mod(pos.current.vi - base, Math.max(1, n));
                setVisible(false);
                present(list, at);
            },
            state() {
                const vi = pos.current.vi;
                const w = shown[mod(vi, Math.max(1, n))];
                return { index: mod(vi - base, Math.max(1, n)), id: w?.id ?? '', title: w?.title ?? '', count: n, ids: shown.map((x) => x.id), filters: [...chosen], moving: pos.current.moving, shown: visible };
            },
        }),
        [shown, chosen, base, n, present, visible],
    );

    const card = (w: WorkCard, i: number, copy: number) => {
        const vi = copy * n + i;
        const real = !loop || vi >= base && vi < base + n;
        const isActive = vi === activeVi;
        const media = w.image ? (
            <img src={encodeURI(w.image.src)} width={w.image.width} height={w.image.height} alt={w.image.alt} decoding="async" loading={real ? 'eager' : 'lazy'} draggable={false} />
        ) : (
            <span className="wk-empty">[Image to be added]</span>
        );
        return (
            <article
                key={`${copy}-${w.id}`}
                className="wk-slide"
                data-aspect={w.aspect}
                data-active={isActive ? '' : undefined}
                data-soon={w.comingSoon ? '' : undefined}
                ref={(el) => {
                    slideRefs.current[vi] = el;
                }}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${n}: ${w.title}`}
                aria-hidden={real ? undefined : true}
                inert={!real}
            >
                <div className="wk-inner">
                    <div className="wk-title-mask">
                        <h2 className="wk-title">{w.title}</h2>
                    </div>
                    {w.link && !w.comingSoon ? (
                        <a
                            className="wk-media"
                            style={w.fit}
                            href={w.link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            draggable={false}
                            onFocus={onFocusCard(vi)}
                            aria-label={`${w.title}: ${linkLabel(w.link.type)} (opens in a new tab)`}
                        >
                            {media}
                        </a>
                    ) : (
                        <div className="wk-media" style={w.fit} data-empty={w.image ? undefined : ''} tabIndex={real ? 0 : -1} onFocus={onFocusCard(vi)} aria-label={w.comingSoon ? `${w.title}: coming soon` : w.title}>
                            {media}
                        </div>
                    )}
                    <div className="wk-footer">
                        <div className="wk-order">
                            <span className="wk-dot" aria-hidden="true" />
                            <span>{pad2(i + 1)}</span>
                        </div>
                        <div className="wk-tags">
                            <p className="wk-tag">
                                <b>Industry</b>
                                <span>{w.industry}</span>
                            </p>
                            <p className="wk-tag">
                                <b>Role</b>
                                <span className="wk-roles">
                                    {w.roles.map((r) => (
                                        <span key={r} className="wk-role">
                                            {r}
                                        </span>
                                    ))}
                                </span>
                            </p>
                            {w.comingSoon && <p className="wk-tag">Coming soon</p>}
                        </div>
                    </div>
                </div>
            </article>
        );
    };

    return (
        <section className="wk" aria-label="Works">
            <div className="wk-bar">
                <p className="wk-filter-by">Filter by</p>
                <button type="button" className="wk-toggle" aria-expanded={panelOpen} aria-controls="wk-filters" onClick={() => setPanelOpen((o) => !o)}>
                    <span>Filters</span>
                    <span className="wk-count" data-on={chosen.size ? '' : undefined} aria-label={chosen.size ? `${chosen.size} chosen` : undefined}>
                        {chosen.size || ''}
                    </span>
                    <svg className="wk-plus" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 5v14M5 12h14" />
                    </svg>
                </button>
                <fieldset className="wk-filters" id="wk-filters" data-open={panelOpen ? '' : undefined}>
                    <legend className="wg-sr">Filter by</legend>
                    {facets.map((s) => (
                        <label key={s} className="wk-filter">
                            <input type="checkbox" checked={chosen.has(s)} onChange={() => toggleFilter(s)} />
                            <span>{s}</span>
                            <svg className="wk-x" width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
                                <path d="M1 1l6 6M7 1 1 7" />
                            </svg>
                        </label>
                    ))}
                </fieldset>
            </div>

            <div className="wk-list" data-shown={visible ? '' : undefined} data-instant={instant ? '' : undefined}>
                <div
                    className="wk-track"
                    ref={trackRef}
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="Works"
                    data-drag={dragging ? '' : undefined}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onClickCapture={onClickCapture}
                    onDragStart={(e) => e.preventDefault()}
                >
                    <div className="wk-rail" ref={railRef}>
                        {Array.from({ length: copies }, (_, c) => shown.map((w, i) => card(w, i, c)))}
                    </div>
                </div>
            </div>
        </section>
    );
}
