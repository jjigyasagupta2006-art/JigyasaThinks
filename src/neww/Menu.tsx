import { useCallback, useEffect, useRef, useState } from 'react';
import { menuSound } from './menuSound';
import { MENU, SITE, type MenuAction } from './site';
import './menu.css';

type Props = {
    /** A menu word was chosen (the menu is already closing). */
    onAction(action: MenuAction): void;
    /** Opened or closed: the gallery pauses while the menu is open. */
    onOpenChange(open: boolean): void;
    /** Is the gallery already where "works" leads (its wide view)? Then "works" just closes, silently. */
    atWorks(): boolean;
    /** Is About already open? Then "about" just closes the menu, silently. */
    atAbout(): boolean;
};

const SOCIALS = MENU.socials.filter((s) => s.href);
const LETTERS = [...'menu'];

/**
 * The hover "wobble" on the pill's letters (reference: GSAP, two 0.25 s phases with a
 * 0.05 s stagger; random tilt and size picked once per visit). GSAP's elastic.out(1, 0.8)
 * is sampled into a CSS linear() easing.
 */
const ELASTIC = (() => {
    const period = 0.8;
    const p3 = period / 4;
    const f = (p: number) => (p >= 1 ? 1 : Math.pow(2, -10 * p) * Math.sin(((p - p3) * 2 * Math.PI) / period) + 1);
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) pts.push(`${f(i / 40).toFixed(4)} ${((i / 40) * 100).toFixed(1)}%`);
    return `linear(${pts.join(', ')})`;
})();
const WOBBLE = LETTERS.map(() => ({ rot: Math.random() * 30 - 15, scale: 1.15 + Math.random() * 0.25 }));
const supportsLinear = typeof CSS !== 'undefined' && CSS.supports?.('transition-timing-function', 'linear(0, 1)');

function wobble(letters: (HTMLElement | null)[]) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    letters.forEach((el, i) => {
        if (!el?.animate) return;
        const w = WOBBLE[i];
        const peak = { transform: `rotate(${w.rot.toFixed(1)}deg) scale(${w.scale.toFixed(3)})`, fontWeight: 600 };
        el.getAnimations().forEach((a) => a.cancel());
        el.animate(
            [
                { transform: 'none', fontWeight: 500, offset: 0, easing: 'cubic-bezier(0.215, 0.61, 0.355, 1)' },
                { ...peak, offset: 0.25 / 0.65 },
                { ...peak, offset: 0.4 / 0.65, easing: supportsLinear ? ELASTIC : 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
                { transform: 'none', fontWeight: 500, offset: 1 },
            ],
            { duration: 650, delay: i * 50 },
        );
    });
}

/** The round social marks (white on black; drawn here, sized as in the reference). */
function SocialMark({ id }: { id: string }) {
    if (id === 'instagram') {
        return (
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <rect x="1.25" y="1.25" width="13.5" height="13.5" rx="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="8" cy="8" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="11.9" cy="4.1" r="0.95" fill="currentColor" />
            </svg>
        );
    }
    if (id === 'linkedin') {
        return (
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <rect width="16" height="16" rx="2.4" fill="currentColor" />
                <g fill="var(--soc-bg)">
                    <circle cx="4.5" cy="4.4" r="1.3" />
                    <rect x="3.4" y="6.4" width="2.2" height="6.4" rx="0.2" />
                    <path d="M7.3 6.4h2.1v.9c.4-.7 1.2-1.1 2.2-1.1 1.7 0 2.6 1.1 2.6 3.1v3.5H12V9.5c0-1-.4-1.5-1.1-1.5-.8 0-1.4.6-1.4 1.6v3.2H7.3z" />
                </g>
            </svg>
        );
    }
    if (id === 'behance') {
        return (
            <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" fill="currentColor">
                <path
                    fillRule="evenodd"
                    d="M1 4.6h4.4c1.7 0 2.7.8 2.7 2.1 0 .9-.5 1.5-1.2 1.8 1 .3 1.6 1 1.6 2.1 0 1.5-1.2 2.6-3 2.6H1zm2 1.6v2h2.1c.7 0 1.1-.4 1.1-1s-.4-1-1.1-1zm0 3.5v2.3h2.3c.8 0 1.3-.4 1.3-1.15S6.1 9.7 5.3 9.7z"
                />
                <rect x="11.1" y="4.9" width="4.6" height="1.1" rx="0.2" />
                <path
                    fillRule="evenodd"
                    d="M13.4 7.3c-1.9 0-3.2 1.4-3.2 3.3 0 2 1.3 3.3 3.3 3.3 1.5 0 2.5-.7 2.9-2h-1.7c-.2.4-.6.6-1.2.6-.9 0-1.4-.5-1.5-1.4h4.5c.2-2.2-1-3.8-3.1-3.8zm-1.4 2.6c.1-.8.6-1.2 1.3-1.2.8 0 1.2.4 1.3 1.2z"
                />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 16 15" width="16" height="15" aria-hidden="true" fill="currentColor">
            <path d="M12.2 0h2.4L9.4 6l6.1 9h-4.8L7 9.5 2.7 15H.3l5.6-6.4L0 0h4.9l3.4 5zm-.8 13.4h1.3L4.2 1.5H2.8z" />
        </svg>
    );
}

/** Sound on/off: bottom-right, like the reference's speaker button. Remembered on this device. */
function SoundToggle() {
    const [muted, setMuted] = useState(() => menuSound.isMuted());
    useEffect(() => menuSound.subscribe(setMuted), []);
    return (
        <button
            type="button"
            className="wg-sound"
            aria-pressed={!muted}
            aria-label={muted ? 'Menu sounds are off. Turn on' : 'Menu sounds are on. Turn off'}
            title={muted ? 'Sound off' : 'Sound on'}
            data-no-drag=""
            onClick={() => {
                menuSound.setMuted(!muted);
                // As in the reference, the button clicks (heard when sound is being turned on).
                menuSound.play('toggle');
            }}
        >
            <span className="wg-sound-bg" aria-hidden="true" />
            <svg key={muted ? 'off' : 'on'} className="wg-sound-icon" viewBox="0 0 16 16" aria-hidden="true">
                <path className="wg-sound-body" d="M2 5.8h2.3L7.6 3v10L4.3 10.2H2z" />
                {muted ? (
                    <path className="wg-sound-wave" d="M10.2 6.2l3.6 3.6m0-3.6l-3.6 3.6" />
                ) : (
                    <>
                        <path className="wg-sound-wave" d="M9.9 6.1a2.8 2.8 0 0 1 0 3.8" />
                        <path className="wg-sound-wave" d="M11.9 4.2a5.5 5.5 0 0 1 0 7.6" />
                    </>
                )}
            </svg>
        </button>
    );
}

/**
 * The top-right menu, recreated from pacomepertant.com: a "menu •" pill grows into a
 * tall rounded card; its dot becomes the black × close button; three big words, her
 * email and round social buttons come in after it. The page behind is dimmed.
 *
 * Added for keyboard users (the reference has none of these): Esc closes, Tab stays
 * inside while open, focus goes in on open and back to the pill on close, and the
 * hidden menu can't be reached while closed.
 */
export default function SiteMenu({ onAction, onOpenChange, atWorks, atAbout }: Props) {
    const [open, setOpen] = useState(false);
    /** The same as `open`, readable at once: each change fires its sound and callback exactly once. */
    const openRef = useRef(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const openBtnRef = useRef<HTMLButtonElement>(null);
    const firstRef = useRef<HTMLButtonElement>(null);
    const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
    /** Was the menu opened from the keyboard? Then focus goes straight to the first word. */
    const viaKeyboard = useRef(false);

    const setMenu = useCallback(
        (next: boolean, sound: 'open' | 'close' | null) => {
            if (openRef.current === next) return;
            openRef.current = next;
            if (!next && rootRef.current?.contains(document.activeElement)) openBtnRef.current?.focus({ preventScroll: true });
            setOpen(next);
            if (sound) menuSound.play(sound);
            onOpenChange(next);
        },
        [onOpenChange],
    );

    // Opening moves focus into the menu: to the first word from the keyboard, else to the card itself.
    useEffect(() => {
        if (!open) return;
        const id = requestAnimationFrame(() => {
            if (viaKeyboard.current) firstRef.current?.focus({ preventScroll: true });
            else contentRef.current?.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(id);
    }, [open]);

    // While open: Esc closes; Tab and Shift+Tab stay inside the menu.
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopImmediatePropagation();
                setMenu(false, 'close');
                return;
            }
            if (e.key !== 'Tab' || !rootRef.current) return;
            const items = [...rootRef.current.querySelectorAll<HTMLElement>('button:not([tabindex="-1"]), a[href]')];
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            const active = document.activeElement as HTMLElement | null;
            const inside = !!active && items.includes(active);
            if (!inside) {
                e.preventDefault();
                (e.shiftKey ? last : first).focus();
            } else if (e.shiftKey && active === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && active === last) {
                e.preventDefault();
                first.focus();
            }
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [open, setMenu]);

    const choose = (action: MenuAction) => {
        // As in the reference: a word closes the menu quietly; it chimes only when it
        // takes you somewhere else ("works" from a work in focus, "about"). Contact: no sound.
        if (action === 'works' && !atWorks()) menuSound.play('works');
        if (action === 'about' && !atAbout()) menuSound.play('about');
        setMenu(false, null);
        onAction(action);
    };

    return (
        <>
            <SoundToggle />
            <div className="wg-menu-overlay" data-open={open ? 'true' : 'false'} onClick={() => setMenu(false, null)} aria-hidden="true" />
            <div
                className="wg-menu"
                ref={rootRef}
                data-open={open ? 'true' : 'false'}
                role={open ? 'dialog' : undefined}
                aria-modal={open ? true : undefined}
                aria-label={open ? 'Menu' : undefined}
                data-no-drag=""
            >
                <div className="wg-menu-bg" aria-hidden="true" />
                <div className="wg-menu-clip">
                    <div className="wg-menu-content" id="wg-menu-content" ref={contentRef} tabIndex={-1} inert={!open} aria-hidden={!open}>
                        <nav className="wg-menu-links" aria-label="Main">
                            {MENU.items.map((item, i) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    ref={i === 0 ? firstRef : undefined}
                                    className="wg-menu-link"
                                    style={{ '--i': i, '--ri': MENU.items.length - 1 - i } as React.CSSProperties}
                                    onClick={() => choose(item.id)}
                                    aria-haspopup={item.id === 'works' ? undefined : 'dialog'}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </nav>
                        <div className="wg-menu-foot">
                            <a className="wg-menu-mail" href={`mailto:${SITE.email}`}>
                                {SITE.email}
                            </a>
                            <div className="wg-menu-socials">
                                {SOCIALS.map((s) => (
                                    <a key={s.id} className="wg-menu-social" href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.label} (opens in a new tab)`}>
                                        <span className="wg-menu-social-in">
                                            <SocialMark id={s.id} />
                                        </span>
                                    </a>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
                <button
                    type="button"
                    ref={openBtnRef}
                    className="wg-menu-open"
                    aria-expanded={open}
                    aria-controls="wg-menu-content"
                    aria-label="Menu"
                    tabIndex={open ? -1 : 0}
                    onPointerEnter={() => wobble(letterRefs.current)}
                    onPointerDown={() => (viaKeyboard.current = false)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') viaKeyboard.current = true;
                    }}
                    onClick={(e) => {
                        if (openRef.current) return; // as in the reference: only opens
                        if (e.detail === 0) viaKeyboard.current = true; // a keyboard "click"
                        setMenu(true, 'open');
                    }}
                >
                    <span className="wg-menu-word" aria-hidden="true">
                        {LETTERS.map((l, i) => (
                            <span
                                key={i}
                                className="wg-menu-letter"
                                ref={(el) => {
                                    letterRefs.current[i] = el;
                                }}
                            >
                                {l}
                            </span>
                        ))}
                    </span>
                </button>
                <button
                    type="button"
                    className="wg-menu-close"
                    aria-label="Close menu"
                    tabIndex={open ? 0 : -1}
                    aria-hidden={!open}
                    onClick={() => setMenu(false, 'close')}
                >
                    {/* The label slides out from behind the circle, so the circle comes after it. */}
                    <span className="wg-menu-close-text" aria-hidden="true">
                        close
                    </span>
                    <span className="wg-menu-close-dot" aria-hidden="true">
                        <svg viewBox="0 0 10 10">
                            <path d="M1.5 1.5l7 7m0-7l-7 7" />
                        </svg>
                    </span>
                </button>
            </div>
        </>
    );
}
