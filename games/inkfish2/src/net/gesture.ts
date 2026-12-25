/** Browsers let a page make sound only after a touch, click or key, and Safari not after all of them. */
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;

/** Calls `fn` on each of the player's touches, clicks and keys until told to stop. */
export function onGesture(fn: () => void): () => void {
  for (const g of GESTURES) window.addEventListener(g, fn, { capture: true, passive: true });
  return () => {
    for (const g of GESTURES) window.removeEventListener(g, fn, { capture: true });
  };
}
