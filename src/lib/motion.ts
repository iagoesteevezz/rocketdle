/** True unless the OS or the in-game setting asks for reduced motion. */
export function motionEnabled(): boolean {
  if (document.documentElement.classList.contains('reduce-motion')) return false;
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Per-cell stagger for the Wordle-style flip reveal. Keep in sync with CSS. */
export const REVEAL_STAGGER_MS = 230;
export const REVEAL_FLIP_MS = 500;
