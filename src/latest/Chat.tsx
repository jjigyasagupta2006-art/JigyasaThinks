import { useEffect, useRef, useState, type FormEvent } from 'react';
import './chat.css';
import { GREETING, parts, reply } from './chatBrain';

/**
 * "Chat with Jigyasa", after cyze.dev's "Chat with Blake": her face peeking in at the
 * bottom-right corner. It turns up once the intro's links are scrolled past, swinging in
 * from the corner; it peeks from the edge (hover: a little further out); a tap or a pull
 * brings out the round badge (after a minute with nothing happening, it peeks again);
 * "Ask me anything" shows once a visit; a small button tucks
 * it back to the edge. The badge opens a chat window that can be dragged by her face or
 * its title bar and flung to any corner (or off the side to hide it). Her two drawings
 * are its faces: smiling, and curious when it arrives or is hovered. No sound.
 * The replies come from chatBrain.ts (her portfolio's own words, not an AI).
 */

type Corner = 'br' | 'bl' | 'tr' | 'tl';
type View = 'tag' | 'window';
type Msg = { me?: boolean; text: string };

const STATE_KEY = 'jg-float';
const LOG_KEY = 'jg-chat-log';
const NUDGED_KEY = 'jg-nudged';
const PEEK_KEY = 'jg-peek';
const ARRIVED_KEY = 'jg-arrived';
const INSET = 16;
const DRAG_START = 6;
const FLING = 1.4;
const EDGE = 24;
const PULL = 24;
const NUDGE_AFTER = 8000;
const NUDGE_FOR = 5000;
const LONG_PRESS = 500;
/** No activity for this long while the badge is out: it goes back to peeking. */
const IDLE_PEEK = 60000;
const SPRING = 'cubic-bezier(0.2, 1.1, 0.4, 1)';
const OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const IN_OUT = 'cubic-bezier(0.4, 0, 0.6, 1)';
const FACE = '/neww/about/me-full.png';
const FACE_CURIOUS = '/neww/about/me.png';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ss = {
    get: (k: string) => {
        try {
            return sessionStorage.getItem(k);
        } catch {
            return null;
        }
    },
    set: (k: string, v: string) => {
        try {
            sessionStorage.setItem(k, v);
        } catch {
            /* fine */
        }
    },
};

function readState(): { view: View; corner: Corner } {
    const d = { view: 'tag' as View, corner: 'br' as Corner };
    try {
        const s = JSON.parse(localStorage.getItem(STATE_KEY) ?? '{}');
        let view: View = s.view === 'window' ? 'window' : 'tag';
        if (window.matchMedia('(max-width: 639px)').matches) view = 'tag';
        return { view, corner: (['br', 'bl', 'tr', 'tl'] as Corner[]).includes(s.corner) ? s.corner : d.corner };
    } catch {
        return d;
    }
}

export default function Chat() {
    const rootRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const tagRef = useRef<HTMLButtonElement>(null);
    const tuckRef = useRef<HTMLButtonElement>(null);
    const faceRef = useRef<HTMLDivElement>(null);
    const headRef = useRef<HTMLElement>(null);
    const logRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const [initial] = useState(readState);
    const state = useRef(initial);
    const [view, setView] = useState<View>(initial.view);
    const [corner, setCorner] = useState<Corner>(initial.corner);
    const [msgs, setMsgs] = useState<Msg[]>(() => {
        try {
            const m = JSON.parse(sessionStorage.getItem(LOG_KEY) ?? 'null');
            if (Array.isArray(m) && m.length) return m;
        } catch {
            /* fresh */
        }
        return [{ text: GREETING }];
    });
    const [typing, setTyping] = useState(false);
    const [text, setText] = useState('');

    useEffect(() => {
        try {
            sessionStorage.setItem(LOG_KEY, JSON.stringify(msgs));
        } catch {
            /* fine */
        }
        const log = logRef.current;
        if (log) log.scrollTop = log.scrollHeight;
    }, [msgs, typing]);

    // ── Everything that moves, imperatively (as on the reference) ─────────────
    const api = useRef<{ open(): void; hide(how?: string): void } | null>(null);
    useEffect(() => {
        const root = rootRef.current!;
        const panel = panelRef.current!;
        const tag = tagRef.current!;
        const tuck = tuckRef.current!;
        const face = faceRef.current!;
        const head = headRef.current!;
        const timers = new Set<number>();
        const later = (fn: () => void, ms: number) => {
            const t = window.setTimeout(() => {
                timers.delete(t);
                fn();
            }, ms);
            timers.add(t);
            return t;
        };
        const save = () => {
            try {
                localStorage.setItem(STATE_KEY, JSON.stringify(state.current));
            } catch {
                /* fine */
            }
        };
        const place = (c: Corner) => {
            const s = panel.style;
            s.left = s.top = s.right = s.bottom = '';
            s[c.endsWith('l') ? 'left' : 'right'] = `calc(${INSET}px + env(safe-area-inset-${c.endsWith('l') ? 'left' : 'right'}))`;
            s[c.startsWith('t') ? 'top' : 'bottom'] = `calc(${INSET}px + env(safe-area-inset-${c.startsWith('t') ? 'top' : 'bottom'}))`;
            root.dataset.corner = c;
            setCorner(c);
        };
        const tagCentre = () => {
            const was = tag.hidden;
            tag.hidden = false;
            const r = tag.getBoundingClientRect();
            tag.hidden = was;
            const p = panel.getBoundingClientRect();
            return `${r.left + r.width / 2 - p.left}px ${r.top + r.height / 2 - p.top}px`;
        };

        // Settled: the tuck button may show (after the badge has come to rest).
        let settleT = 0;
        const settle = (ms = 0) => {
            delete root.dataset.settled;
            window.clearTimeout(settleT);
            settleT = later(() => (root.dataset.settled = ''), reduced() ? 0 : ms);
        };

        /** Set below, once the idle clock exists. */
        let restartIdle = () => {};
        // Peek: tucked at the edge, tilted. "peeked" drops the badge's disc, "peekBare" its mask.
        let peeking = false;
        let peekTimers: number[] = [];
        const peek = (on: boolean, how = '') => {
            if (on === peeking) return;
            peeking = on;
            peekTimers.forEach((t) => window.clearTimeout(t));
            peekTimers = [];
            root.toggleAttribute('data-peek', on);
            if (!on) {
                delete root.dataset.peeked;
                delete root.dataset.peekBare;
            } else {
                const now = !how || reduced();
                const mark = (k: string, ms: number) => (now ? (root.dataset[k] = '') : peekTimers.push(later(() => (root.dataset[k] = ''), ms)));
                mark('peeked', 450);
                mark('peekBare', 850);
            }
            delete root.dataset.tuckShown;
            if (!on) {
                settle(520);
                restartIdle();
            }
            ss.set(PEEK_KEY, on ? '1' : '0');
        };

        // "Ask me anything", once a visit, a while after the badge shows.
        let nudgeT = 0;
        const nudge = () => {
            window.clearTimeout(nudgeT);
            if (ss.get(NUDGED_KEY)) return;
            nudgeT = later(() => {
                if (tag.hidden || document.hidden) return;
                ss.set(NUDGED_KEY, '1');
                tag.dataset.nudge = '';
                nudgeT = later(() => delete tag.dataset.nudge, NUDGE_FOR);
            }, NUDGE_AFTER);
        };

        const setV = (v: View, animate = true) => {
            state.current = { ...state.current, view: v };
            save();
            root.dataset.view = v;
            panel.hidden = v === 'tag';
            tag.hidden = tuck.hidden = v !== 'tag';
            setView(v);
            if (v === 'tag') {
                settle(animate ? 300 : 0);
                nudge();
                return;
            }
            peek(false);
        };

        // Open: the window grows out of the badge; her face pops in.
        const open = () => {
            setV('window', false);
            requestAnimationFrame(() => {
                const log = logRef.current;
                if (log) log.scrollTop = log.scrollHeight;
            });
            inputRef.current?.focus({ preventScroll: true });
            if (reduced()) return;
            tag.hidden = false;
            const a = tag.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.6)' }], { duration: 160, easing: IN_OUT, fill: 'forwards' });
            const done = () => {
                if (state.current.view === 'window') tag.hidden = true;
                a.cancel();
            };
            a.finished.then(done, done);
            panel.style.transformOrigin = tagCentre();
            panel.animate([{ transform: 'scale(0.35)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: OUT });
            face.animate([{ transform: 'translateY(10px) scale(0.92)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: 120, easing: OUT, fill: 'backwards' });
        };

        // Hide: it shrinks back into the badge.
        const hide = () => {
            if (reduced() || panel.hidden) return setV('tag');
            panel.style.transformOrigin = tagCentre();
            const a = panel.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(0.35)', opacity: 0 }], { duration: 260, easing: IN_OUT, fill: 'forwards' });
            tag.hidden = false;
            tag.animate([{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: 130, easing: OUT, fill: 'backwards' });
            const done = () => {
                setV('tag');
                a.cancel();
            };
            a.finished.then(done, done);
        };

        // Flung off a side: it leaves that way, and the badge slides in at that corner.
        const fling = (c: Corner) => {
            state.current = { ...state.current, corner: c };
            const done = () => {
                place(c);
                setV('tag');
                if (!reduced()) tag.animate([{ transform: `translateX(${c.endsWith('l') ? -100 : 100}%)` }, { transform: 'none' }], { duration: 260, easing: OUT });
            };
            if (reduced() || panel.hidden) return done();
            const r = panel.getBoundingClientRect();
            const dx = c.endsWith('l') ? -(r.right + 20) : innerWidth - r.left + 20;
            panel.animate([{ transform: 'none' }, { transform: `translateX(${dx}px)`, opacity: 0.6 }], { duration: 240, easing: IN_OUT }).finished.then(done, done);
        };

        // Dropped somewhere: it glides to the nearest corner.
        const snap = (c: Corner) => {
            const from = panel.getBoundingClientRect();
            state.current = { ...state.current, corner: c };
            place(c);
            save();
            if (reduced()) return;
            const to = panel.getBoundingClientRect();
            panel.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }], { duration: 380, easing: SPRING });
        };

        api.current = { open, hide };

        // Drag the window by her face or its title bar.
        const offs: (() => void)[] = [];
        for (const handle of [face, head]) {
            let d: { x: number; y: number; left: number; top: number; id: number } | null = null;
            let moving = false;
            let v = { x: 0, y: 0 };
            let last = { x: 0, y: 0, t: 0 };
            const down = (e: PointerEvent) => {
                if (e.button !== 0 || (e.target as Element).closest('button')) return;
                const r = panel.getBoundingClientRect();
                d = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, id: e.pointerId };
                last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
                v = { x: 0, y: 0 };
                moving = false;
                try {
                    handle.setPointerCapture(e.pointerId);
                } catch {
                    /* fine */
                }
            };
            const move = (e: PointerEvent) => {
                if (!d || e.pointerId !== d.id) return;
                const dx = e.clientX - d.x;
                const dy = e.clientY - d.y;
                if (!moving && Math.hypot(dx, dy) > DRAG_START) {
                    moving = true;
                    root.dataset.dragging = '';
                    panel.getAnimations().forEach((a) => a.cancel());
                    panel.style.right = panel.style.bottom = '';
                }
                if (!moving) return;
                panel.style.left = `${d.left + dx}px`;
                panel.style.top = `${d.top + dy}px`;
                const dt = Math.max(1, e.timeStamp - last.t);
                v = { x: v.x * 0.6 + ((e.clientX - last.x) / dt) * 0.4, y: v.y * 0.6 + ((e.clientY - last.y) / dt) * 0.4 };
                last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
            };
            const up = (e: PointerEvent) => {
                if (!d || e.pointerId !== d.id) return;
                d = null;
                delete root.dataset.dragging;
                if (!moving) {
                    // A tap on her face: a curious look for a moment.
                    if (handle === face) {
                        root.dataset.poke = '';
                        later(() => delete root.dataset.poke, 900);
                        if (!reduced()) face.animate([{ transform: 'none' }, { transform: 'scale(0.94) rotate(-4deg)' }, { transform: 'scale(1.04) rotate(3deg)' }, { transform: 'none' }], { duration: 420, easing: OUT });
                    }
                    return;
                }
                moving = false;
                const r = handle.getBoundingClientRect();
                const cx = r.left + r.width / 2;
                const vert = r.top + r.height / 2 < innerHeight / 2 ? 't' : 'b';
                if (cx < 0 || (v.x < -FLING && r.left < EDGE)) return fling(`${vert}l` as Corner);
                if (cx > innerWidth || (v.x > FLING && r.right > innerWidth - EDGE)) return fling(`${vert}r` as Corner);
                snap(`${vert}${cx < innerWidth / 2 ? 'l' : 'r'}` as Corner);
            };
            handle.addEventListener('pointerdown', down);
            handle.addEventListener('pointermove', move);
            handle.addEventListener('pointerup', up);
            handle.addEventListener('pointercancel', up);
            offs.push(() => {
                handle.removeEventListener('pointerdown', down);
                handle.removeEventListener('pointermove', move);
                handle.removeEventListener('pointerup', up);
                handle.removeEventListener('pointercancel', up);
            });
        }

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && state.current.view === 'window') hide();
        };
        window.addEventListener('keydown', onKey);

        // The badge: tap (or pull out) to bring it from the edge; then tap to open the chat,
        // or swipe it outwards to tuck it away. A long press on touch shows the tuck button.
        let press: { x: number; id: number } | null = null;
        let handled = false;
        let longT = 0;
        const tDown = (e: PointerEvent) => {
            press = { x: e.clientX, id: e.pointerId };
            handled = false;
            try {
                tag.setPointerCapture(e.pointerId);
            } catch {
                /* fine */
            }
            window.clearTimeout(longT);
            if (e.pointerType !== 'mouse' && !peeking)
                longT = later(() => {
                    handled = true;
                    root.dataset.tuckShown = '';
                }, LONG_PRESS);
        };
        const tMove = (e: PointerEvent) => {
            if (!press || e.pointerId !== press.id) return;
            const pulled = state.current.corner.endsWith('l') ? e.clientX - press.x : press.x - e.clientX;
            if (Math.abs(pulled) > DRAG_START) window.clearTimeout(longT);
            if (pulled > PULL) {
                press = null;
                handled = true;
                if (peeking) peek(false, 'pulled');
                else open();
            } else if (pulled < -PULL && !peeking) {
                press = null;
                handled = true;
                peek(true, 'swiped');
            }
        };
        const tUp = () => {
            press = null;
            window.clearTimeout(longT);
        };
        const tClick = () => {
            if (handled) return;
            if (peeking) peek(false, 'tapped');
            else open();
        };
        const tuckClick = () => peek(true, 'x');
        const outside = (e: PointerEvent) => {
            if (!root.contains(e.target as Node)) delete root.dataset.tuckShown;
        };
        // Out as a badge and nothing happening for a minute: it tucks back to peeking at the edge.
        let idleT = 0;
        const idle = () => {
            window.clearTimeout(idleT);
            if (peeking || state.current.view !== 'tag') return;
            idleT = later(() => {
                if (!peeking && state.current.view === 'tag' && !root.matches(':hover')) peek(true, 'idle');
                else idle();
            }, IDLE_PEEK);
        };
        const activity = ['pointermove', 'pointerdown', 'keydown', 'scroll', 'wheel', 'touchstart'] as const;
        activity.forEach((t) => window.addEventListener(t, idle, { passive: true }));
        restartIdle = idle;
        idle();

        // "talk to the AI version of me" (and any [data-summon-chat] link) opens the chat.
        const summon = (e: MouseEvent) => {
            const a = (e.target as Element | null)?.closest?.('[data-summon-chat]');
            if (!a || e.metaKey || e.ctrlKey) return;
            e.preventDefault();
            arrived(false);
            peek(false);
            if (state.current.view === 'tag') open();
            else inputRef.current?.focus({ preventScroll: true });
        };
        document.addEventListener('click', summon, true);
        tag.addEventListener('pointerdown', tDown);
        tag.addEventListener('pointermove', tMove);
        tag.addEventListener('pointerup', tUp);
        tag.addEventListener('click', tClick);
        tuck.addEventListener('click', tuckClick);
        document.addEventListener('pointerdown', outside);

        // Arrival: it waits until the intro's links are scrolled past, then swings in.
        let swing: Animation | null = null;
        const arrive = (delay = 0) => {
            if (state.current.view !== 'tag' || reduced()) return;
            const dir = state.current.corner.endsWith('r') ? 1 : -1;
            swing?.cancel();
            if (peeking) {
                const origin = dir > 0 ? '100% 100%' : '0% 100%';
                swing = tag.animate(
                    [
                        { transform: `rotate(${dir * 100}deg)`, transformOrigin: origin, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' },
                        { transform: `rotate(${-dir * 9}deg)`, transformOrigin: origin, offset: 0.62, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' },
                        { transform: 'none', transformOrigin: origin },
                    ],
                    { duration: 720, delay, fill: 'backwards' },
                );
            } else swing = tag.animate([{ transform: 'translateY(140%) scale(0.6)' }, { transform: 'none' }], { duration: 520, delay, easing: SPRING, fill: 'backwards' });
            settle(delay + 720);
            later(() => (root.dataset.surprised = ''), delay);
            swing.finished.then(
                () => later(() => delete root.dataset.surprised, 250),
                () => delete root.dataset.surprised,
            );
        };
        let io: IntersectionObserver | null = null;
        const arrived = (animate = true, delay = 0) => {
            io?.disconnect();
            io = null;
            delete root.dataset.waiting;
            if (ss.get(ARRIVED_KEY) === '1') return;
            ss.set(ARRIVED_KEY, '1');
            if (animate) arrive(delay);
        };
        const links = document.querySelector('.lt-links');
        if (ss.get(ARRIVED_KEY) === '1') arrived(false);
        else if (!links || reduced()) arrived(true, 700);
        else {
            root.dataset.waiting = '';
            io = new IntersectionObserver(([e]) => {
                if (e && !e.isIntersecting && e.boundingClientRect.bottom < 0) arrived();
            });
            io.observe(links);
        }

        place(state.current.corner);
        root.dataset.view = state.current.view;
        panel.hidden = state.current.view === 'tag';
        tag.hidden = tuck.hidden = state.current.view !== 'tag';
        if (state.current.view === 'tag' && ss.get(PEEK_KEY) !== '0') peek(true);
        if (!root.hasAttribute('data-waiting')) settle();
        if (state.current.view === 'tag') nudge();
        root.dataset.ready = '';

        return () => {
            timers.forEach((t) => window.clearTimeout(t));
            peekTimers.forEach((t) => window.clearTimeout(t));
            io?.disconnect();
            offs.forEach((f) => f());
            window.removeEventListener('keydown', onKey);
            tag.removeEventListener('pointerdown', tDown);
            tag.removeEventListener('pointermove', tMove);
            tag.removeEventListener('pointerup', tUp);
            tag.removeEventListener('click', tClick);
            tuck.removeEventListener('click', tuckClick);
            document.removeEventListener('pointerdown', outside);
            activity.forEach((t) => window.removeEventListener(t, idle));
            document.removeEventListener('click', summon, true);
        };
    }, []);

    const send = (e?: FormEvent) => {
        e?.preventDefault();
        const q = text.trim();
        if (!q || typing) return;
        setText('');
        setMsgs((m) => [...m, { me: true, text: q }]);
        setTyping(true);
        const answer = reply(q);
        window.setTimeout(() => {
            setTyping(false);
            setMsgs((m) => [...m, { text: answer }]);
        }, 650 + Math.min(900, answer.length * 6));
    };

    const left = corner.endsWith('l');
    return (
        <div className="jc" ref={rootRef} data-corner={corner} data-view={view}>
            <div className="jc-panel" ref={panelRef} hidden>
                <section className="jc-window" aria-label="Chat with Jigyasa">
                    <header className="jc-head" ref={headRef}>
                        <button type="button" className="jc-title" aria-label="Hide Chat with Jigyasa" onClick={() => api.current?.hide()}>
                            Chat with Jigyasa
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={left ? { rotate: '180deg' } : undefined}>
                                <path d="M9 6l6 6-6 6" />
                            </svg>
                        </button>
                    </header>
                    <div className="jc-log" ref={logRef} aria-live="polite">
                        {msgs.map((m, i) => (
                            <p key={i} className={`jc-msg${m.me ? ' jc-me' : ''}`}>
                                {parts(m.text).map((p, j) =>
                                    p.href ? (
                                        <a key={j} href={p.href} {...(p.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                                            {p.text}
                                        </a>
                                    ) : (
                                        <span key={j}>{p.text}</span>
                                    ),
                                )}
                            </p>
                        ))}
                        {typing && (
                            <div className="jc-msg jc-dots" aria-label="Typing">
                                <span />
                                <span />
                                <span />
                            </div>
                        )}
                    </div>
                    <form className="jc-composer" onSubmit={send}>
                        <div className="jc-field" onClick={() => inputRef.current?.focus()}>
                            <textarea
                                ref={inputRef}
                                rows={1}
                                value={text}
                                placeholder="Ask me anything…"
                                aria-label="Message Jigyasa"
                                onChange={(e) => setText(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        send();
                                    }
                                }}
                            />
                        </div>
                        <button type="submit" aria-label="Send" disabled={!text.trim() || typing}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M12 19V5M6 11l6-6 6 6" />
                            </svg>
                        </button>
                    </form>
                </section>
                <div className="jc-face" ref={faceRef} aria-hidden="true">
                    <img className="jc-face-img" src={FACE} alt="" draggable={false} />
                    <img className="jc-face-img jc-face-curious" src={FACE_CURIOUS} alt="" draggable={false} />
                </div>
            </div>
            <button type="button" className="jc-tag" ref={tagRef} aria-label="Chat with Jigyasa">
                <span className="jc-nudge" aria-hidden="true">
                    Ask me anything
                </span>
                <span className="jc-tag-face" aria-hidden="true">
                    <img src={FACE} alt="" draggable={false} />
                    <img className="jc-tag-face-curious" src={FACE_CURIOUS} alt="" draggable={false} />
                </span>
            </button>
            <button type="button" className="jc-tuck" ref={tuckRef} aria-label="Tuck Jigyasa to the side">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                </svg>
            </button>
        </div>
    );
}
