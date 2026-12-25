/**
 * Keeps two fingers from zooming the page: one steers while the other dashes, and that looks like a pinch.
 * iPhones ignore the page's own "no zoom" and do not always heed `touch-action`, so the gesture itself is refused.
 * Keyboard zoom still works.
 */
export function blockPinchZoom(on: EventTarget): void {
  const refuse = (e: Event): void => {
    if (e.cancelable) e.preventDefault();
  };
  const active = { passive: false };
  // Safari, on phones and trackpads.
  for (const g of ['gesturestart', 'gesturechange']) on.addEventListener(g, refuse, active);
  // One finger may still scroll a long panel.
  on.addEventListener('touchmove', (e) => {
    if ((e as TouchEvent).touches.length > 1) refuse(e);
  }, active);
  // Other browsers send a trackpad pinch as a wheel with Ctrl held.
  on.addEventListener('wheel', (e) => {
    if ((e as WheelEvent).ctrlKey) refuse(e);
  }, active);
}
