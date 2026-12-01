import { forwardRef } from 'react';
import { POSE_SVGS, VIEW_H, VIEW_W } from './rig';

/**
 * The /dev girl: every pose is pre-rendered as its own <g>, and the game loop
 * shows one at a time by toggling `.on` — the same stacked-pose approach the
 * reference uses with its SVG frames. Colours come from CSS variables so each
 * world can re-ink her (paper fill hides the far limbs behind the dress).
 */
const Girl = forwardRef<SVGSVGElement>(function Girl(_, ref) {
    return (
        <svg ref={ref} className="girl" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} aria-hidden="true">
            {Object.entries(POSE_SVGS).map(([name, p]) => (
                <g key={name} data-pose={name} className={name === 'sit' ? 'on' : undefined}>
                    {p.back.map((d, i) => (
                        <path key={`b${i}`} d={d} className="girl-line" />
                    ))}
                    {p.body.map((d, i) => (
                        <path key={`d${i}`} d={d} className="girl-body" />
                    ))}
                    <path d={p.hair} className="girl-hair" />
                    {p.front.map((d, i) => (
                        <path key={`f${i}`} d={d} className="girl-line" />
                    ))}
                    <path d={p.lily} className="girl-lily" />
                </g>
            ))}
        </svg>
    );
});

export default Girl;
