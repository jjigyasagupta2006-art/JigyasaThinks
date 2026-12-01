/**
 * Music on/off, bottom-right on every view. A toggle button: its name stays
 * "Music" and aria-pressed carries the state; the visible "on" / "off" word is
 * for sighted users. M toggles it from the keyboard.
 */
export default function MusicToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
    return (
        <button
            type="button"
            className="dv-music"
            data-on={on ? 'true' : 'false'}
            aria-pressed={on}
            aria-keyshortcuts="M"
            title={`Background music is ${on ? 'on' : 'off'}. Click or press M to turn it ${on ? 'off' : 'on'}.`}
            onClick={onToggle}
        >
            <span className="dv-music-bars" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
            </span>
            <span className="dv-music-label">
                Music{' '}
                <span className="dv-music-state" aria-hidden="true">
                    {on ? 'on' : 'off'}
                </span>
            </span>
        </button>
    );
}
