import { useEffect, useState } from 'react';
import Guide from './Guide';
import MemoryMap from './MemoryMap';
import type { Track } from '../world/track';
import type { CompanionKind } from '../world/types';
import { ELYSIAN, PROCESS, PROJECTS, SIDE_QUESTS, SITE, UPCOMING } from '../content';

/**
 * The work, as a scrollable page — the conventional way through the same
 * portfolio. It reads top to bottom for someone short on time (hello → projects →
 * side quests → how I work → about → craft → in progress → contact), shows every
 * project with its original images, and always offers the walk.
 */

const CHAPTERS = [
    { id: 'hello', name: 'hello' },
    { id: 'work', name: 'work' },
    { id: 'quests', name: 'side quests' },
    { id: 'process', name: 'how I work' },
    { id: 'about', name: 'about' },
    { id: 'craft', name: 'what I bring' },
    { id: 'progress', name: 'in progress' },
    { id: 'contact', name: 'contact' },
];

type Props = {
    track: Track;
    keepsakes: CompanionKind[];
    visited: number[];
    onWalk: () => void;
    onOpenProject: (id: string, index: number) => void;
    guideHidden: boolean;
};

export default function Atlas({ track, keepsakes, visited, onWalk, onOpenProject, guideHidden }: Props) {
    const [active, setActive] = useState(0);
    const worlds = track.stages.filter((s) => s.discoveries);
    const found = worlds.filter((s) => s.companion && keepsakes.includes(s.companion));
    const walked = found.length > 0 || visited.length > 1;
    const spine = worlds.map((w) => w.theme.dots[w.trail[0]]).join(', ');

    // Start at the top; the active chapter is the last section whose top passed 46% of the view.
    useEffect(() => {
        window.scrollTo(0, 0);
        const sections = CHAPTERS.map((c) => document.getElementById(`atlas-${c.id}`));
        const onScroll = () => {
            const line = window.innerHeight * 0.46;
            let idx = 0;
            sections.forEach((s, i) => {
                if (s && s.getBoundingClientRect().top < line) idx = i;
            });
            setActive(idx);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // W/↑ and S/↓ scroll.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const t = e.target as HTMLElement | null;
            if (e.metaKey || e.ctrlKey || e.altKey || (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
            if (document.querySelector('.dv-viewer')) return;
            const up = e.code === 'KeyW' || e.code === 'ArrowUp';
            const down = e.code === 'KeyS' || e.code === 'ArrowDown';
            if (!up && !down) return;
            e.preventDefault();
            const step = e.repeat ? 58 : Math.min(320, window.innerHeight * 0.38);
            window.scrollBy({ top: up ? -step : step, behavior: e.repeat ? 'auto' : 'smooth' });
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const list = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

    return (
        <main className="dv-atlas">
            <span className="dv-spine" style={{ background: `linear-gradient(to bottom, transparent, ${spine}, transparent)` }} aria-hidden="true" />

            <nav className="dv-rail" aria-label="Sections">
                <p className="dv-rail-now">
                    <span>{String(active).padStart(2, '0')}</span> {CHAPTERS[active].name}
                </p>
                <ol>
                    {CHAPTERS.map((c, i) => (
                        <li key={c.id}>
                            <a href={`#atlas-${c.id}`} aria-current={i === active ? 'true' : undefined}>
                                {c.name}
                            </a>
                        </li>
                    ))}
                </ol>
            </nav>
            <Guide hidden={guideHidden} />
            <button type="button" className="dv-guide-cta" onClick={onWalk}>
                Walk with her →
            </button>
            <p className="dv-scrollcue" aria-hidden="true">
                <kbd>W</kbd> ↑ <kbd>S</kbd> ↓
            </p>

            <div className="dv-atlas-content">
                <header className="dv-atlas-head">
                    <a className="dv-atlas-mark" href="#atlas-hello">
                        {SITE.name}
                    </a>
                    <nav className="dv-atlas-nav" aria-label="Quick links">
                        <a href={SITE.resume.href} target="_blank" rel="noopener noreferrer">
                            {SITE.resume.label} ↗
                        </a>
                        <a href="#atlas-contact">Contact</a>
                        <button type="button" className="dv-walk-btn" onClick={onWalk}>
                            Take a walk →
                        </button>
                    </nav>
                </header>

                <section className="dv-section dv-section--hello" id="atlas-hello" aria-labelledby="atlas-hello-h">
                    <p className="dv-kicker">{walked ? 'THE WALK, IN KEEPSAKES' : 'THE WORK'}</p>
                    <h1 id="atlas-hello-h">
                        {SITE.name} — {SITE.role.toLowerCase()}.
                    </h1>
                    <p className="dv-lede">{SITE.tagline}</p>
                    {walked ? (
                        <>
                            <p className="dv-lede">
                                {found.length
                                    ? `You picked up keepsakes in ${list(found.map((s) => s.name))}. Walk back in and they will keep you company.`
                                    : 'Press Space as you walk, and what you find will gather here.'}
                            </p>
                            <MemoryMap track={track} keepsakes={keepsakes} visited={visited} />
                        </>
                    ) : (
                        <MemoryMap track={track} keepsakes={keepsakes} visited={visited} />
                    )}
                    <div className="dv-cta">
                        <div>
                            <button type="button" className="dv-cta-main" onClick={onWalk}>
                                {walked ? 'Walk back into the world →' : 'Or take a walk through it →'}
                            </button>
                            <span className="dv-cta-sub">Six little worlds, the same work — explored with the arrow keys.</span>
                        </div>
                        <a className="dv-cta-alt" href="#atlas-work">
                            See the projects ↓
                        </a>
                    </div>
                </section>

                <section className="dv-section dv-section--tall" id="atlas-work" aria-labelledby="atlas-work-h">
                    <p className="dv-kicker">WORK / FOUR PROJECTS</p>
                    <h2 id="atlas-work-h">Four projects, four kinds of mess made clear.</h2>
                    <ul className="dv-rows">
                        {PROJECTS.map((p) => {
                            const world = worlds.find((w) => w.id === p.id);
                            return (
                                <li className="dv-row" key={p.id} id={`work-${p.id}`}>
                                    <div className="dv-row-head">
                                        <span className="dv-emblem" style={{ ['--emblem' as string]: world?.theme.dots[world.trail[0]] }} aria-hidden="true" />
                                        <h3>
                                            <button type="button" onClick={() => onOpenProject(p.id, 0)}>
                                                {p.title}
                                            </button>
                                        </h3>
                                        <p className="dv-row-meta">{p.kicker}</p>
                                    </div>
                                    <div className="dv-row-body">
                                        <p className="dv-row-tagline">{p.tagline}</p>
                                        {p.body.map((b) => (
                                            <p key={b}>{b}</p>
                                        ))}
                                        {p.link && (
                                            <a className="dv-row-link" href={p.link.href} target="_blank" rel="noopener noreferrer">
                                                {p.link.label} ↗
                                            </a>
                                        )}
                                    </div>
                                    <ul className="dv-gallery" aria-label={`${p.title} — images`}>
                                        {p.media.map((m, i) => (
                                            <li key={m.src}>
                                                <button type="button" onClick={() => onOpenProject(p.id, i)} aria-label={`View full size: ${m.alt}`}>
                                                    {m.kind === 'video' ? (
                                                        <video src={encodeURI(m.src)} muted loop playsInline autoPlay preload="metadata" aria-hidden="true" />
                                                    ) : (
                                                        <img src={encodeURI(m.src)} alt={m.alt} loading="lazy" />
                                                    )}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </li>
                            );
                        })}
                    </ul>
                </section>

                <section className="dv-section" id="atlas-quests" aria-labelledby="atlas-quests-h">
                    <p className="dv-kicker">SIDE QUESTS / POSTERS, MARKS, MOTION</p>
                    <h2 id="atlas-quests-h">The bits that did not fit inside a case study.</h2>
                    <ul className="dv-prints">
                        {[...SIDE_QUESTS.map((q) => ({ src: q.src, alt: q.alt, title: q.title, medium: q.medium })), { src: ELYSIAN.media[0].src, alt: ELYSIAN.media[0].alt, title: ELYSIAN.title, medium: 'Website design' }].map((q, i) => (
                            <li key={q.src}>
                                <button type="button" onClick={() => onOpenProject('quests', i)} aria-label={`View full size: ${q.alt}`}>
                                    <img src={encodeURI(q.src)} alt={q.alt} loading="lazy" />
                                </button>
                                <p>
                                    <strong>{q.title}</strong> · {q.medium}
                                </p>
                            </li>
                        ))}
                    </ul>
                    <p className="dv-links">
                        <a href={SITE.links[0].href} target="_blank" rel="noopener noreferrer">
                            Everything else lives on Behance ↗
                        </a>
                    </p>
                </section>

                <section className="dv-section" id="atlas-process" aria-labelledby="atlas-process-h">
                    <p className="dv-kicker">HOW I WORK</p>
                    <h2 id="atlas-process-h">{PROCESS.tagline}</h2>
                    <p className="dv-lede">{PROCESS.body}</p>
                </section>

                <section className="dv-section" id="atlas-about" aria-labelledby="atlas-about-h">
                    <p className="dv-kicker">ABOUT</p>
                    <h2 id="atlas-about-h">{SITE.about[0]}</h2>
                    <p className="dv-lede">
                        {SITE.about[1]} {SITE.meaning.gloss} <span lang="hi">{SITE.meaning.word}</span>, {SITE.meaning.say}.
                    </p>
                    <p className="dv-links">
                        {SITE.links.map((l) => (
                            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">
                                {l.label} ↗
                            </a>
                        ))}
                    </p>
                </section>

                <section className="dv-section" id="atlas-craft" aria-labelledby="atlas-craft-h">
                    <p className="dv-kicker">WHAT I BRING</p>
                    <h2 id="atlas-craft-h">What I bring to the table</h2>
                    <ul className="dv-rows dv-rows--compact">
                        <li className="dv-row">
                            <div className="dv-row-head">
                                <h3>Disciplines</h3>
                            </div>
                            <div className="dv-row-body">
                                <p>{SITE.disciplines.slice(0, 5).join(' · ')}</p>
                            </div>
                        </li>
                        <li className="dv-row">
                            <div className="dv-row-head">
                                <h3>On every project</h3>
                            </div>
                            <div className="dv-row-body">
                                <p>{SITE.brings.join(' · ')}</p>
                            </div>
                        </li>
                        <li className="dv-row">
                            <div className="dv-row-head">
                                <h3>{SITE.availability.label}</h3>
                            </div>
                            <div className="dv-row-body">
                                {SITE.availability.month ? <p>{SITE.availability.month}</p> : <span className="dv-placeholder-tag">Placeholder — month to confirm</span>}
                            </div>
                        </li>
                    </ul>
                </section>

                <section className="dv-section" id="atlas-progress" aria-labelledby="atlas-progress-h">
                    <p className="dv-kicker">IN PROGRESS</p>
                    <h2 id="atlas-progress-h">More work, notes to come</h2>
                    <p className="dv-lede">Projects named for this site whose write-ups have not been added yet.</p>
                    <ul className="dv-rows dv-rows--compact">
                        {UPCOMING.map((u) => (
                            <li className="dv-row" key={u.title}>
                                <div className="dv-row-head">
                                    <h3>{u.title}</h3>
                                    <p className="dv-row-meta">{u.note}</p>
                                </div>
                                <div className="dv-row-body">
                                    <span className="dv-placeholder-tag">Placeholder — details to add</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="dv-section dv-section--now" id="atlas-contact" aria-labelledby="atlas-contact-h">
                    <p className="dv-kicker">CONTACT</p>
                    <h2 id="atlas-contact-h" className="dv-now-line">
                        Stay curious. Say hi — <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
                    </h2>
                    <p className="dv-links">
                        {SITE.links.map((l) => (
                            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">
                                {l.label} ↗
                            </a>
                        ))}
                        <a href={SITE.resume.href} target="_blank" rel="noopener noreferrer">
                            {SITE.resume.label} ↗
                        </a>
                    </p>
                    <div className="dv-cta">
                        <button type="button" className="dv-cta-main" onClick={onWalk}>
                            Take a walk through it all →
                        </button>
                    </div>
                    <p className="dv-foot">
                        {SITE.copyright} · <a href="/">Main portfolio</a>
                    </p>
                </section>
            </div>
        </main>
    );
}
