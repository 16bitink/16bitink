/** Jumping out of the water. It takes a run-up: drifting along the surface never throws you out. */
export const GRAVITY = 16;
/** Slower than this at the surface, you stay in. */
export const RUN_UP = 4.5;
const LIFT = 1.25;
const TOP_SPEED = 12.5;
/** Every growth size jumps a little higher. */
const PER_SIZE = 0.5;

/** What each High leap adds to the speed. Height grows with its square: about a quarter more. */
const HIGH_LEAP = 0.12;
/** A bubble spring throws every fish out this fast, whatever its size. */
export const SPRING_LEAP = 17;

/** Speed on leaving the water, or 0 when you stay in. `high` counts the High leap cards. */
export const leapSpeed = (up: number, step: number, high = 0): number => (up < RUN_UP ? 0 : Math.min(up * LIFT, TOP_SPEED + PER_SIZE * step) * (1 + high * HIGH_LEAP));
export const heightOf = (speed: number): number => (speed * speed) / (2 * GRAVITY);
