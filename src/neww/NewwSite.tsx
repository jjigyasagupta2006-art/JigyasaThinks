import { useCallback, useEffect, useRef, useState } from 'react';
import ContactPopup from '../components/ContactPopup';
import About from './About';
import Intro from './Intro';
import { shouldPlayIntro } from './introGate';
import SiteMenu from './Menu';
import Work, { type WorkHandle } from './Work';
import { SITE, type MenuAction } from './site';
import './site.css';

/** Works and About (About is a real address, so the back button and links work). */
const WORKS_PATH = '/neww';
const ABOUT_PATH = '/neww/about';
const onAboutPath = () => typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === ABOUT_PATH;

/**
 * /neww: Works (after ondastudio.co/work, Work.tsx), with the menu, the sound
 * button, About (/neww/about) and the contact form. Everything here but Works is
 * as it was around the earlier gallery hall (WorksGallery.tsx, kept but no longer used).
 */
export default function NewwSite() {
    const [aboutOpen, setAboutOpen] = useState(onAboutPath);
    /** About stays on screen while it fades out; it covers the works until it starts to uncover them. */
    const [aboutMounted, setAboutMounted] = useState(onAboutPath);
    const [aboutCovering, setAboutCovering] = useState(onAboutPath);
    const [contactOpen, setContactOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [announce, setAnnounce] = useState('');
    /** The "Curiosity" opening, once per visit (Intro.tsx). */
    const [intro, setIntro] = useState(shouldPlayIntro);
    const [introCovering, setIntroCovering] = useState(intro);

    const workRef = useRef<WorkHandle>(null);
    /** The same as `aboutOpen`, readable at once from callbacks. */
    const aboutRef = useRef(aboutOpen);
    /** Where Works should be when About uncovers it: as it was ("works", or null), or on a project (its id). */
    const aboutTarget = useRef<string | null>(null);

    const overlayOpen = aboutCovering || contactOpen || menuOpen || introCovering;

    // A fixed page: the document never scrolls under it.
    useEffect(() => {
        const html = document.documentElement;
        const prevOverflow = html.style.overflow;
        const prevTitle = document.title;
        html.style.overflow = 'hidden';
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
    const closeAbout = useCallback(
        (target: string | null = null) => {
            aboutTarget.current = target;
            if (onAboutPath()) {
                if ((window.history.state as { wg?: string } | null)?.wg === 'about') window.history.back();
                else window.history.replaceState(null, '', WORKS_PATH);
            }
            setAbout(false);
        },
        [setAbout],
    );
    useEffect(() => {
        const onPop = () => setAbout(onAboutPath());
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, [setAbout]);
    useEffect(() => {
        document.title = `${SITE.name} / ${aboutOpen ? 'About' : 'Works'}`;
    }, [aboutOpen]);

    // Esc closes the contact form, then About. (Works handles its own keys.)
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.metaKey || e.ctrlKey || e.altKey || menuOpen) return;
            if (e.key !== 'Escape') return;
            if (contactOpen) setContactOpen(false);
            else if (aboutOpen) closeAbout();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [aboutOpen, contactOpen, menuOpen, closeAbout]);

    /** On Works already (where the menu's "works" leads)? */
    const atWorks = useCallback(() => !aboutRef.current, []);
    const atAbout = useCallback(() => aboutRef.current, []);

    const onMenuAction = useCallback(
        (a: MenuAction) => {
            if (a === 'works') {
                if (aboutRef.current) closeAbout('works');
            } else if (a === 'about') openAbout();
            else setContactOpen(true);
        },
        [openAbout, closeAbout],
    );

    // About fading away: Works comes back in, onto the chosen project.
    const onAboutUncover = useCallback(() => {
        setAboutCovering(false);
        const t = aboutTarget.current;
        aboutTarget.current = null;
        workRef.current?.arrive(t && t !== 'works' ? t : undefined);
    }, []);
    const onAboutGone = useCallback(() => {
        setAboutMounted(false);
        // Keyboard focus was inside About: hand it to the menu pill.
        if (!document.activeElement || document.activeElement === document.body) document.querySelector<HTMLElement>('.wg-menu-open')?.focus({ preventScroll: true });
    }, []);

    // For checks in the browser: what Works shows.
    useEffect(() => {
        (window as unknown as { __work?: { state(): unknown } }).__work = { state: () => workRef.current?.state() };
    }, []);

    return (
        <div className="wg">
            <h1 className="wg-sr">{SITE.name}: selected works</h1>

            <div className="wg-page" inert={overlayOpen}>
                <Work ref={workRef} active={!overlayOpen} onAnnounce={setAnnounce} />
            </div>

            <div style={{ display: 'contents' }} inert={introCovering}>
                <SiteMenu onAction={onMenuAction} onOpenChange={setMenuOpen} atWorks={atWorks} atAbout={atAbout} />
            </div>

            <p className="wg-sr" aria-live="polite">
                {announce}
            </p>

            {aboutMounted && (
                <About open={aboutOpen} onContact={() => setContactOpen(true)} onUncover={onAboutUncover} onGone={onAboutGone} />
            )}
            {contactOpen && <ContactPopup onClose={() => setContactOpen(false)} />}
            {intro && (
                <Intro
                    onReveal={() => {
                        setIntroCovering(false);
                        // The page comes in as the blue layer slides away (About, if opened there, is already up).
                        if (!aboutRef.current) workRef.current?.arrive();
                    }}
                    onDone={() => setIntro(false)}
                />
            )}
        </div>
    );
}
