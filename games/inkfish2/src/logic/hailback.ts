/** What the Hailback decides. Plain numbers, so a test can check them. */
import type { Field } from '../levels/field';
import type { LevelDef } from '../levels/types';

/** The depth it swims at: under the hanging rock, over the seabed. */
export const DEEPEST = -9;
export const SHALLOWEST = -4.5;
const MIDDLE = -6.5;
/** It needs this much water on every side. */
const GIRTH = 2.4;
const ROOM = 1.2;

/** The stretch of open sea it can turn around in, from left to right. */
export function arenaOf(level: LevelDef, field: Field): { readonly left: number; readonly right: number } {
  const open = (x: number): boolean => field.solid(x, MIDDLE) > GIRTH && field.solid(x, DEEPEST) > ROOM && field.solid(x, SHALLOWEST) > ROOM;
  let [left, right] = [0, 0];
  while (left > level.world.left && open(left - 0.5)) left -= 0.5;
  while (right < level.world.right && open(right + 0.5)) right += 0.5;
  return { left, right };
}

/** Whether a blow knocks its ice off: only while it is frozen, and only at the speed of a dash. */
export const cracks = (frozen: boolean, speed: number): boolean => frozen && speed > 7.5;
