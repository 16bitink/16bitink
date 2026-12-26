/** Stone hunters that stand still until you come close. Plain numbers, so a test can check them. */
import type { Owned } from './evolve';

/** `rouse` is the warning: its eyes light up, and it does not bite yet. */
export type StatueMood = 'asleep' | 'rouse' | 'awake';
export interface Statue { readonly mood: StatueMood; /** Seconds in this mood, or without seeing you once it is awake. */ readonly for: number }
export const SLEEPING: Statue = { mood: 'asleep', for: 0 };

const WAKES = 5;
/** Quiet fins: it has to be almost touched. */
const HUSHED = 2;
export const ROUSE = 1.1;
/** So long without you near, and it goes back to sleep. */
export const BORED = 7;
const FORGETS = 13;
export const wakesAt = (own: Owned): number => (own.hush ? HUSHED : WAKES);

/** `gap` is how far you are from its skin, `home` whether it is back in its place, `near` whether anything it could see lies between you. */
export function stepStatue(s: Statue, dt: number, { gap, seen, home, own }: { readonly gap: number; readonly seen: boolean; readonly home: boolean; readonly own: Owned }): Statue {
  if (s.mood === 'asleep') return seen && gap < wakesAt(own) ? { mood: 'rouse', for: 0 } : s;
  if (s.mood === 'rouse') return s.for + dt >= ROUSE ? { mood: 'awake', for: 0 } : { ...s, for: s.for + dt };
  const alone = seen && gap < FORGETS ? 0 : s.for + dt;
  return alone > BORED && home ? SLEEPING : { ...s, for: alone };
}
