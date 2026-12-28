/** The time of day over the open sea. Plain numbers, so a test can check them. */
export const DAY = 480;
const DUSK = 0.56;
const DARK = 0.64;
const DAWN = 0.92;
/** What is left of the daylight at night: dark enough to see things glow, never too dark to see. */
const LEFT = 0.38;
const ease = (k: number): number => {
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
};
/** 0 by day, 1 at night, for a clock in seconds. */
export function nightAt(clock: number): number {
  const at = (((clock % DAY) + DAY) % DAY) / DAY;
  return at < DAWN ? ease((at - DUSK) / (DARK - DUSK)) : ease(1 - (at - DAWN) / (1 - DAWN));
}
export const isNight = (clock: number): boolean => nightAt(clock) > 0.6;
export const daylightAt = (clock: number): number => 1 - (1 - LEFT) * nightAt(clock);
