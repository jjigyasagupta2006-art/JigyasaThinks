/**
 * The "Curiosity" opening plays every time the portfolio loads (including reloads).
 * Moving between Works and About doesn't reload the page, so it doesn't replay then.
 * Automated checks can turn it off with `window.__noIntro = true` before the page runs.
 */
export function shouldPlayIntro() {
    if (typeof window === 'undefined') return false;
    return !(window as unknown as { __noIntro?: boolean }).__noIntro;
}
