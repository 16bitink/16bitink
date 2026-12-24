/** Jumping out of the water. It takes a run-up: drifting along the surface never throws you out. */
export const GRAVITY = 16;
/** Slower than this at the surface, you stay in. */
export const RUN_UP = 4.5;
const LIFT = 1.25;
const TOP_SPEED = 12.5;
/** Every growth size jumps a little higher. */
const PER_SIZE = 0.5;

/** Speed on leaving the water, or 0 when you stay in. */
export const leapSpeed = (up: number, step: number): number => (up < RUN_UP ? 0 : Math.min(up * LIFT, TOP_SPEED + PER_SIZE * step));
export const heightOf = (speed: number): number => (speed * speed) / (2 * GRAVITY);
