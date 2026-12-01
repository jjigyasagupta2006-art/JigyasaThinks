import { useCallback, useEffect, useRef, useState } from 'react';
import Girl from '../character/Girl';
import { SITE } from '../content';

export type Path = 'walk' | 'work';

const WALK = ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6'];

/**
 * The fork in the path: the first frame of the world, asking how to explore.
 * Two signposts stand on the dotted ground either side of her. Hovering, focusing
 * or pressing ← / → turns her toward a path; choosing sends her walking that way.
 */
export default function Entry({ onChoose }: { onChoose: (p: Path) => void }) {
    const [sel, setSel] = useState<Path | null>(null);
    const [leaving, setLeaving] = useState<Path | null>(null);
    const girlRef = useRef<SVGSVGElement>(null);
    const shown = useRef('sit');

    const show = (pose: string) => {
        const svg = girlRef.current;
        if (!svg || pose === shown.current) return;
        svg.querySelector(`[data-pose="${shown.current}"]`)?.classList.remove('on');
        svg.querySelector(`[data-pose="${pose}"]`)?.classList.add('on');
        shown.current = pose;
    };

    const choose = useCallback(
        (p: Path) => {
            if (leaving) return;
            setSel(p);
            setLeaving(p);
            window.setTimeout(() => onChoose(p), p === 'work' ? 820 : 620);
        },
        [leaving, onChoose],
    );

    // She sits until a path is in mind, then stands and faces it; leaving, she walks.
    useEffect(() => {
        if (leaving) {
            let f = 0;
            const id = window.setInterval(() => show(WALK[f++ % WALK.length]), 92);
            return () => window.clearInterval(id);
        }
        show(sel ? 'stand' : 'sit');
    }, [sel, leaving]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.metaKey || e.ctrlKey || e.altKey) return;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                e.preventDefault();
                setSel('work');
                document.getElementById('dv-entry-work')?.focus({ preventScroll: true });
            } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                e.preventDefault();
                setSel('walk');
                document.getElementById('dv-entry-walk')?.focus({ preventScroll: true });
            } else if ((e.code === 'Enter' || e.code === 'Space') && sel && !(e.target instanceof HTMLButtonElement)) {
                e.preventDefault();
                choose(sel);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [sel, choose]);

    const facing = sel === 'work' ? -1 : 1;

    return (
        <main className="dv-entry" data-sel={sel ?? undefined} data-leaving={leaving ?? undefined}>
            <div className="dv-entry-head">
                <p className="dv-entry-hello">Hi, I'm {SITE.short.charAt(0).toUpperCase() + SITE.short.slice(1)} — {SITE.role.toLowerCase()}.</p>
                <h1 className="dv-entry-q">How would you like to explore my work?</h1>
            </div>

            <span className="dv-entry-ground" aria-hidden="true" />
            <span className="dv-entry-path dv-entry-path--work" aria-hidden="true" />
            <span className="dv-entry-path dv-entry-path--walk" aria-hidden="true" />

            <button
                id="dv-entry-work"
                type="button"
                className="dv-entry-sign dv-entry-sign--work"
                onMouseEnter={() => !leaving && setSel('work')}
                onFocus={() => !leaving && setSel('work')}
                onClick={() => choose('work')}
            >
                <span className="dv-entry-plaque">
                    <span className="dv-entry-kicker">the direct route</span>
                    <span className="dv-entry-title">← Go straight to the work</span>
                    <span className="dv-entry-sub">One calm, scrollable page with every project, start to finish.</span>
                </span>
                <span className="dv-entry-post" aria-hidden="true" />
            </button>

            <div className="dv-entry-girl" aria-hidden="true" style={{ ['--face' as string]: facing }}>
                <Girl ref={girlRef} />
            </div>

            <button
                id="dv-entry-walk"
                type="button"
                className="dv-entry-sign dv-entry-sign--walk"
                onMouseEnter={() => !leaving && setSel('walk')}
                onFocus={() => !leaving && setSel('walk')}
                onClick={() => choose('walk')}
            >
                <span className="dv-entry-plaque">
                    <span className="dv-entry-kicker">the scenic route</span>
                    <span className="dv-entry-title">Take a walk →</span>
                    <span className="dv-entry-sub">Wander through six little worlds with the arrow keys. Pause by the signs; there is more tucked away.</span>
                </span>
                <span className="dv-entry-post" aria-hidden="true" />
            </button>

            <p className="dv-entry-keys" aria-hidden="true">
                <kbd>←</kbd> <kbd>→</kbd> to choose · <kbd>Enter</kbd> to go · or just click
            </p>
            <p className="dv-entry-foot">
                Prefer the classic version? <a href="/">Visit the main portfolio</a>
            </p>
        </main>
    );
}
