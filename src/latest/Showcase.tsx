import { useEffect, useRef, type CSSProperties, type PointerEvent } from 'react';
import { GRID_W, type Placed, type Tile as TileData, type WorkLayout } from './showcaseData';
import type { LatestWork } from './works';

/**
 * One project, as her original portfolio showed it (ProjectsShowcase.tsx): the bento of white
 * tiles, each a link to the project, wobbling toward the pointer on hover (the original's
 * parallax: the tile follows, its content leans the other way and grows a touch), then the
 * title and description. It fades up as it scrolls into view, as on the original.
 */
export default function Showcase({ work, layout }: { work: LatestWork; layout: WorkLayout }) {
    const ref = useRef<HTMLElement>(null);
    useEffect(() => {
        const el = ref.current!;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            el.classList.add('is-in');
            return;
        }
        const io = new IntersectionObserver(
            ([e]) => {
                if (e?.isIntersecting) {
                    el.classList.add('is-in');
                    io.disconnect();
                }
            },
            { threshold: 0.05 },
        );
        io.observe(el);
        return () => io.disconnect();
    }, []);

    return (
        <article className="sc" ref={ref} data-id={work.id}>
            <div className="sc-bento" style={{ aspectRatio: `${GRID_W} / ${layout.height}` }}>
                {layout.tiles.map((t, i) => (
                    <Tile key={i} t={t} gridH={layout.height} href={work.href} title={work.title} />
                ))}
            </div>
            {/* Phones: her original mobile layout, one main frame and two small ones side by side. */}
            <div className="sc-mob">
                <MobileFrame t={layout.mobile.main} h={layout.mobile.mainH} w={358} href={work.href} />
                {layout.mobile.small && (
                    <div className="sc-mob-row">
                        {layout.mobile.small.map((t, i) => (
                            <MobileFrame key={i} t={t} h={layout.mobile.smallH!} w={174} href={work.href} />
                        ))}
                    </div>
                )}
            </div>
            <div className="sc-text">
                <h3 className="sc-title">{work.title}</h3>
                <p className="sc-cat">{work.tag}</p>
                <p className="sc-desc">{layout.description}</p>
            </div>
        </article>
    );
}

function Tile({ t, gridH, href, title }: { t: Placed; gridH: number; href: string; title: string }) {
    const pos: CSSProperties = {
        left: `${(t.x / GRID_W) * 100}%`,
        top: `${(t.y / gridH) * 100}%`,
        width: `${(t.w / GRID_W) * 100}%`,
        height: `${(t.h / gridH) * 100}%`,
        ['--ar' as string]: `${t.w} / ${t.h}`,
    };
    // The original's wobble, calmer: the tile drifts a little toward the pointer.
    const move = (e: PointerEvent<HTMLAnchorElement>) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        // A gentle drift (a third of the original's /20), eased by the CSS transition.
        e.currentTarget.style.setProperty('--wx', `${((e.clientX - (r.left + r.width / 2)) / 60).toFixed(2)}px`);
        e.currentTarget.style.setProperty('--wy', `${((e.clientY - (r.top + r.height / 2)) / 60).toFixed(2)}px`);
    };
    const leave = (e: PointerEvent<HTMLAnchorElement>) => {
        e.currentTarget.style.setProperty('--wx', '0px');
        e.currentTarget.style.setProperty('--wy', '0px');
    };
    return (
        <a
            className={`sc-tile sc-tile--${t.kind}`}
            style={pos}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.kind === 'arrow' ? `${title}: see the project (opens in a new tab)` : undefined}
            tabIndex={t.kind === 'arrow' ? 0 : -1}
            onPointerMove={move}
            onPointerLeave={leave}
        >
            <span className="sc-inner">
                <Content t={t} />
            </span>
        </a>
    );
}

/** A white frame on phones, at the original's proportions (w × h at its 358 px card width). */
function MobileFrame({ t, w, h, href }: { t: TileData; w: number; h: number; href: string }) {
    return (
        <a className={`sc-mtile sc-tile--${t.kind}`} style={{ aspectRatio: `${w} / ${h}` }} href={href} target="_blank" rel="noopener noreferrer" tabIndex={-1}>
            <Content t={t} />
        </a>
    );
}

function Content({ t }: { t: TileData }) {
    switch (t.kind) {
        case 'video':
            return <LazyVideo src={t.src} />;
        case 'img':
            return <img className="sc-media" src={encodeURI(t.src)} alt={t.alt} loading="lazy" decoding="async" style={{ objectPosition: t.pos ?? 'center', objectFit: t.fit ?? 'cover' }} />;
        case 'pair':
            return (
                <span className="sc-pair">
                    <img src={encodeURI(t.a)} alt={t.alt} loading="lazy" style={{ objectPosition: 'right' }} />
                    <img src={encodeURI(t.b)} alt="" loading="lazy" style={{ objectPosition: 'left' }} />
                </span>
            );
        case 'vstack':
            return (
                <span className="sc-vstack">
                    <img className="sc-vstack-top" src={encodeURI(t.top)} alt={t.alt} loading="lazy" />
                    <img className="sc-vstack-bottom" src={encodeURI(t.bottom)} alt="" loading="lazy" />
                </span>
            );
        case 'greens':
            return (
                <span className="sc-greens">
                    <img src={encodeURI(t.a)} alt={t.alt} loading="lazy" />
                    <img src={encodeURI(t.b)} alt="" loading="lazy" />
                </span>
            );
        case 'text':
            return (
                <span className={`sc-words${t.style === 'apple' ? ' sc-words--apple' : ''}`}>
                    <span className="sc-words-1">{t.line1}</span>
                    <span className="sc-words-2">{t.line2}</span>
                </span>
            );
        case 'logo':
            return (
                <span className="sc-logo" style={{ background: t.bg }}>
                    <img src={encodeURI(t.src)} alt={t.alt} loading="lazy" />
                </span>
            );
        case 'arrow':
            return (
                <span className="sc-arrow">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M7 17L17 7M7 7h10v10" />
                    </svg>
                </span>
            );
    }
}

/** A looping, silent video that only loads and plays while it's near the screen. */
function LazyVideo({ src }: { src: string }) {
    const ref = useRef<HTMLVideoElement>(null);
    useEffect(() => {
        const v = ref.current!;
        const io = new IntersectionObserver(
            ([e]) => {
                if (e?.isIntersecting) {
                    if (!v.src) v.src = encodeURI(src);
                    void v.play().catch(() => {});
                } else v.pause();
            },
            { rootMargin: '300px 0px' },
        );
        io.observe(v);
        return () => io.disconnect();
    }, [src]);
    return <video ref={ref} className="sc-media" loop muted playsInline preload="none" />;
}
