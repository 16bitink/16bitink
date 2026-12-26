/** How the hunters of a level for friends go after somebody who smells sweet, and home again. Runs on the host's device. */
import type { Field } from '../levels/field';
import { pushFishOut } from '../levels/push';
import { lean } from '../party/crowd';

interface Chaser { x: number; y: number; vx: number; vy: number; dir: number; want: number; readonly home: { readonly x: number; readonly y: number } }
/** Units a second. You swim 6.6. */
const CHASES = 4.7;
const RETURNS = 3.2;
const EASE = 4;
/** They go no farther from home than this. */
const LEASH = 40;
/** This near to it they are home. */
const AT_HOME = 3;

export const withinLeash = (h: Chaser): boolean => Math.hypot(h.x - h.home.x, h.y - h.home.y) < LEASH;
export const isAtHome = (h: Chaser): boolean => Math.hypot(h.x - h.home.x, h.y - h.home.y) < AT_HOME;
/** One step towards a place. `bait`: it is a meal, so the mouth opens near it. */
export function swimAfter(h: Chaser, to: { readonly x: number; readonly y: number }, dt: number, field: Pick<Field, 'solid'>, surface: number, size: number, bait: boolean): void {
  const [dx, dy] = [to.x - h.x, to.y - h.y];
  const far = Math.hypot(dx, dy) || 0.01;
  const pace = Math.min(bait ? CHASES : RETURNS, far * 3);
  if (Math.abs(dx) > 1) h.dir = Math.sign(dx);
  h.vx += ((dx / far) * pace - h.vx) * Math.min(1, dt * EASE);
  h.vy += ((dy / far) * pace - h.vy) * Math.min(1, dt * EASE);
  h.want = bait ? Math.max(0, Math.min(1, 1 - (far - 2.6) / 3.3)) : 0;
  h.x += h.vx * dt;
  h.y = Math.min(surface - 0.3 - size, h.y + h.vy * dt);
  pushFishOut(field.solid, h, h.dir, lean(h), size);
}
