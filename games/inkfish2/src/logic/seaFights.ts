/** The rules of the fights with the giants of the open sea. Plain numbers, no graphics. */
export interface Den { readonly x: number; readonly y: number }

/** The Old Eel never shows its tail right beside you, and not twice in the same hole. */
export const TAIL_NEAREST = 9;
/** The bay of the Old Eel is this much wider than the eel's cave in the levels. */
export const ROOM = 1.3;
/** The hole its tail comes out of: the nearest one that is still a little way to go. */
export function pickTail<D extends Den>(dens: readonly D[], x: number, y: number, last?: D): D | undefined {
  const far = (h: D): number => Math.hypot(h.x - x, h.y - y);
  const others = dens.filter((h) => h !== last);
  const [best] = others.filter((h) => far(h) >= TAIL_NEAREST).sort((a, b) => far(a) - far(b));
  return best ?? [...others].sort((a, b) => far(b) - far(a))[0];
}
/** The Hailback turns at the ends of its water. */
export const glide = (course: number, x: number, left: number, right: number): number => (x <= left ? 1 : x >= right ? -1 : course);

/** How far the Warden's stream reaches. */
export const STREAM = 32;
/** How strongly it draws you: most before its mouth, nothing behind its head. `ahead` is how far you are in front of it. */
export const pullAt = (far: number, ahead: number, most: number): number => (ahead < -1 || far > STREAM ? 0 : most * (0.45 + 0.55 * (1 - far / STREAM)));
