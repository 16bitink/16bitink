/** Water so cold that it wears you down. A vent warms you up again. No graphics here. */

/** Seconds from warm to frozen, and what the Warm heart makes of it. */
export const FREEZE_TIME = 14;
const HEART = 1.6;
/** Seconds to thaw beside a vent, and in ordinary water. */
const VENT_TIME = 1.4;
const WATER_TIME = 4;
/** How near a vent is warm. */
export const WARM_REACH = 5;
/** Losing a life to the cold gives you this much time back. */
export const AFTER_BITE = 0.4;
/** From here on the ice at the edge of the screen says hurry. */
export const SHIVER = 0.55;

/** `chill` is 0 when you are warm and 1 when the cold bites. */
export function stepChill(chill: number, dt: number, cold: boolean, vent: boolean, heart: number): number {
  const change = vent ? -dt / VENT_TIME : cold ? dt / (FREEZE_TIME * (heart ? HEART : 1)) : -dt / WATER_TIME;
  return Math.max(0, Math.min(1, chill + change));
}
