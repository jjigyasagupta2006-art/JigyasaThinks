import { useEffect, useRef, useState } from 'react';
import { gallery } from '../content';

/**
 * The project viewer: her work at full quality — the original images and video,
 * in their own colours, as large as the screen allows — with her copy beside it
 * and the real Behance / Figma link. Esc closes, ← / → move through the media.
 */
export default function ProjectViewer({ id, index = 0, onClose }: { id: string; index?: number; onClose: () => void }) {
    const g = gallery(id);
    const count = g?.media.length ?? 0;
    const [i, setI] = useState(() => Math.min(Math.max(0, index), Math.max(0, count - 1)));
    const closeRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        closeRef.current?.focus({ preventScroll: true });
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                onClose();
            } else if (e.key === 'ArrowRight' && count > 1) {
                e.preventDefault();
                setI((v) => (v + 1) % count);
            } else if (e.key === 'ArrowLeft' && count > 1) {
                e.preventDefault();
                setI((v) => (v - 1 + count) % count);
            }
        };
        window.addEventListener('keydown', onKey, true);
        return () => {
            window.removeEventListener('keydown', onKey, true);
            previous?.focus?.({ preventScroll: true });
        };
    }, [count, onClose]);

    if (!g) return null;
    const m = g.media[i];
    const link = m.href ? { href: m.href, label: 'View the project on Behance' } : g.link;

    return (
        <div
            className="dv-viewer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dv-viewer-title"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="dv-viewer-sheet">
                <figure className="dv-viewer-figure">
                    <div className="dv-viewer-stage">
                        {m.kind === 'video' ? (
                            <video key={m.src} src={encodeURI(m.src)} autoPlay muted loop playsInline aria-label={m.alt} />
                        ) : (
                            <img key={m.src} src={encodeURI(m.src)} alt={m.alt} />
                        )}
                    </div>
                    <figcaption>
                        <span>{m.caption ?? m.alt}</span>
                        {count > 1 && (
                            <span className="dv-viewer-nav">
                                <button type="button" aria-label="Previous" onClick={() => setI((v) => (v - 1 + count) % count)}>
                                    ←
                                </button>
                                <span aria-live="polite">
                                    {i + 1} / {count}
                                </span>
                                <button type="button" aria-label="Next" onClick={() => setI((v) => (v + 1) % count)}>
                                    →
                                </button>
                            </span>
                        )}
                    </figcaption>
                    {count > 1 && (
                        <ul className="dv-viewer-thumbs">
                            {g.media.map((t, k) => (
                                <li key={t.src}>
                                    <button type="button" aria-label={`Show: ${t.alt}`} aria-current={k === i ? 'true' : undefined} onClick={() => setI(k)}>
                                        {t.kind === 'video' ? <span className="dv-viewer-thumb-video">▶ video</span> : <img src={encodeURI(t.src)} alt="" loading="lazy" />}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </figure>
                <div className="dv-viewer-text">
                    <p className="dv-viewer-kicker">{g.kicker}</p>
                    <h2 id="dv-viewer-title">{g.title}</h2>
                    <p className="dv-viewer-tagline">{g.tagline}</p>
                    {g.body.map((b) => (
                        <p key={b} className="dv-viewer-body">
                            {b}
                        </p>
                    ))}
                    {g.meta && (
                        <ul className="dv-viewer-meta">
                            {g.meta.map((x) => (
                                <li key={x}>{x}</li>
                            ))}
                        </ul>
                    )}
                    {link && (
                        <a className="dv-viewer-link" href={link.href} target="_blank" rel="noopener noreferrer">
                            {link.label} ↗
                        </a>
                    )}
                    <button ref={closeRef} type="button" className="dv-viewer-close" onClick={onClose}>
                        Close <kbd>Esc</kbd>
                    </button>
                </div>
            </div>
        </div>
    );
}
