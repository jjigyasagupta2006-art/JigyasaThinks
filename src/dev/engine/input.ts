/**
 * Keyboard input for the walkable world, matched on `event.code` like the
 * reference: A/← and D/→ walk (held), Space and Enter are edge-triggered
 * actions, Esc closes / skips, and Tab locks movement until the walk keys are
 * released (so tabbing to a link never leaves her walking). Game keys call
 * preventDefault so the page never scrolls under the character.
 */

export type Input = {
    left: boolean;
    right: boolean;
    /** Direction of a fresh (non-repeat) walk keydown since the last call, else 0. */
    consumePulse(): number;
    consumeAction(): boolean;
    consumeEnter(): boolean;
    consumeEscape(): boolean;
    /** Time (ms) of the last key activity, for idle detection. */
    lastActivity: number;
    /** Whether a walk key has been used yet. */
    used: boolean;
    /** On-screen walk buttons (mouse/touch) feed the same held state as A/D. */
    setVirtual(dir: -1 | 1, down: boolean): void;
    /** Tap targets for Space / Enter (mouse/touch). */
    queueAction(): void;
    queueEnter(): void;
    clear(): void;
    dispose(): void;
};

const LEFT = new Set(['KeyA', 'ArrowLeft']);
const RIGHT = new Set(['KeyD', 'ArrowRight']);

export function createInput(isActive: () => boolean): Input {
    const held = new Set<string>();
    const virtual = { left: false, right: false };
    let pulse = 0;
    let action = false;
    let enter = false;
    let escape = false;
    let locked = false;

    const sync = () => {
        input.left = !locked && ([...held].some((c) => LEFT.has(c)) || virtual.left);
        input.right = !locked && ([...held].some((c) => RIGHT.has(c)) || virtual.right);
    };

    const input: Input = {
        left: false,
        right: false,
        lastActivity: performance.now(),
        used: false,
        consumePulse() {
            const v = pulse;
            pulse = 0;
            return v;
        },
        consumeAction() {
            const v = action;
            action = false;
            return v;
        },
        consumeEnter() {
            const v = enter;
            enter = false;
            return v;
        },
        consumeEscape() {
            const v = escape;
            escape = false;
            return v;
        },
        setVirtual(dir, down) {
            const key = dir < 0 ? 'left' : 'right';
            if (down && !virtual[key]) pulse = dir;
            virtual[key] = down;
            if (down) input.used = true;
            input.lastActivity = performance.now();
            sync();
        },
        queueAction() {
            action = true;
            input.lastActivity = performance.now();
        },
        queueEnter() {
            enter = true;
            input.lastActivity = performance.now();
        },
        clear() {
            held.clear();
            virtual.left = virtual.right = false;
            pulse = 0;
            action = enter = escape = false;
            sync();
        },
        dispose() {
            window.removeEventListener('keydown', onDown);
            window.removeEventListener('keyup', onUp);
            window.removeEventListener('blur', onBlur);
            document.removeEventListener('visibilitychange', onBlur);
        },
    };

    const onControl = (e: KeyboardEvent) => {
        const t = e.target as HTMLElement | null;
        return !!t && t !== document.body && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY)$/.test(t.tagName));
    };

    function onDown(e: KeyboardEvent) {
        if (!isActive() || e.metaKey || e.ctrlKey || e.altKey) return;
        const c = e.code;
        if (LEFT.has(c) || RIGHT.has(c)) {
            if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '')) return;
            e.preventDefault();
            if (!e.repeat && !locked) pulse = LEFT.has(c) ? -1 : 1;
            held.add(c);
            input.used = true;
        } else if (c === 'Space' || c === 'Enter') {
            if (onControl(e)) return; // let a focused link/button activate normally
            e.preventDefault();
            if (e.repeat) return;
            if (c === 'Space') action = true;
            else enter = true;
        } else if (c === 'Escape') {
            escape = true;
        } else if (c === 'Tab') {
            // Focus moves on; movement stays locked until the walk keys are released.
            locked = true;
        } else return;
        input.lastActivity = performance.now();
        sync();
    }

    function onUp(e: KeyboardEvent) {
        held.delete(e.code);
        if (locked && ![...held].some((k) => LEFT.has(k) || RIGHT.has(k))) locked = false;
        input.lastActivity = performance.now();
        sync();
    }

    // Released keys are never seen while the window is unfocused; drop held state.
    function onBlur() {
        input.clear();
    }

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onBlur);
    return input;
}
