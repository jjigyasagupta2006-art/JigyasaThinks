import './bottomBlur.css';

/**
 * The page dissolving into the bottom of the window: a progressive blur fixed along the bottom
 * edge. Stacked backdrop blurs, each stronger than the last and each masked to its own band, so
 * the page goes from sharp to deeply diffused (about 24 px) over the last ~96 px, with no tint,
 * line or panel. It never takes clicks or scrolling.
 */
const LAYERS = 7;

export default function BottomBlur() {
    return (
        <div className="bottom-blur" aria-hidden="true">
            {Array.from({ length: LAYERS }, (_, i) => (
                <span key={i} />
            ))}
        </div>
    );
}
