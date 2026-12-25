/** Jumping out of the water. Swim up, hold up at the surface, or dash there. Drifting along the surface never throws you out. */
export const GRAVITY = 16;
/** Slower than this at the surface, you stay in. */
export const RUN_UP = 3;
/** Every leap is worth it: never slower than this. */
const LEAST = 7;
const LIFT = 1.25;
const TOP_SPEED = 12.5;
/** Every growth size jumps a little higher. */
const PER_SIZE = 0.5;

/** What each High leap adds to the speed. Height grows with its square: about a quarter more. */
const HIGH_LEAP = 0.12;
/** A bubble spring throws every fish out this fast, whatever its size. */
export const SPRING_LEAP = 17;

/** Speed on leaving the water, or 0 when you stay in. `high` counts the High leap cards. */
export const leapSpeed = (up: number, step: number, high = 0): number => (up < RUN_UP ? 0 : Math.min(Math.max(LEAST, up * LIFT), TOP_SPEED + PER_SIZE * step) * (1 + high * HIGH_LEAP));

/** Holding up at the surface for this many seconds is a leap too. */
export const HOLD_UP = 0.12;
/** A dash this soon after leaving the water still makes it a high leap. */
export const LATE_DASH = 0.25;
/** Whether you want to go up, and not just along the surface. */
export const wantsUp = (x: number, y: number): boolean => y >= RUN_UP && y > Math.hypot(x, y) * 0.45;

/** A dash this close under the surface becomes a leap: right under it unless you aim down, a little deeper only if you aim up. */
export function dashLeaps(depth: number, x: number, y: number): boolean {
  const up = y / (Math.hypot(x, y) || 1);
  return (depth < 1 && up > -0.3) || (depth < 3 && up > 0.25);
}
export const heightOf = (speed: number): number => (speed * speed) / (2 * GRAVITY);
