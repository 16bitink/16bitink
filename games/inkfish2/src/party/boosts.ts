/** Power-ups of a round with friends: abilities from the main game that last a moment. They float in bubbles for anyone to take. Plain data and small rules. */
import type { AbilityId } from '../logic/evolve';
import type { MapSize } from './maps';
import { fromBehind, type Fighter } from './modes';
import { bites } from './rules';

export type BoostId = 'speed' | 'jaws' | 'shock' | 'freeze' | 'cloak';
export interface Boost { readonly id: BoostId & AbilityId; readonly name: string; /** Said when you take it. */ readonly text: string; readonly color: string; /** Seconds it stays with you. */ readonly lasts: number }
/** They travel as their place in this list, so new ones go last. */
export const BOOSTS: readonly Boost[] = [
  { id: 'speed', name: 'Quick tail', text: 'Quick tail! Swim and dash faster.', color: '#7dffb0', lasts: 9 },
  { id: 'jaws', name: 'Strong jaws', text: 'Strong jaws! Bite friends one size bigger.', color: '#ff8a2a', lasts: 10 },
  { id: 'shock', name: 'Shock skin', text: 'Shock skin! It stops the next bite.', color: '#ffe14b', lasts: 20 },
  { id: 'freeze', name: 'Cold burst', text: 'Cold burst! Your next dash freezes everyone near.', color: '#8fdcff', lasts: 20 },
  { id: 'cloak', name: 'Leaf cloak', text: 'Leaf cloak! Nobody sees you from far away.', color: '#7dff9a', lasts: 11 },
];
export const boostOf = (id: BoostId): Boost => BOOSTS.find((b) => b.id === id)!;

/** How many bubbles may float at once, and the seconds between two. */
export const BUBBLES: Readonly<Record<MapSize, number>> = { small: 2, medium: 3, large: 4 };
export const BUBBLE_EVERY = 11;
/** How long you cannot move: after biting Shock skin, and in a Cold burst. */
export const SHOCKED = 2.5;
export const CHILLED = 2;
export const FREEZE_REACH = 5;
/** A moment of peace for the one whose Shock skin worked. */
export const SPARED = 1;
/** A cloaked friend shows from this close. */
export const CLOAK_SEEN = 5;
const JAWS_REACH = 1.6;
/** Strong jaws reach one size up, never two. */
export const jawsBite = (a: Fighter, b: Fighter): boolean => bites(a.size * JAWS_REACH, b.size);

/** The leader wears the crown from this many points on. Biting them pays extra. */
export const CROWN_FROM = 8;
export const CROWN_WORTH = 6;
/** Who wears it: the one with the most points. In a tie it stays where it is. */
export function crownFor(all: readonly { readonly id: number; readonly points: number }[], now: number | null): number | null {
  if (all.length < 2) return null;
  const most = Math.max(...all.map((p) => p.points));
  if (most < CROWN_FROM) return null;
  const best = all.filter((p) => p.points === most);
  return best.some((p) => p.id === now) ? now : best.length === 1 ? best[0]!.id : null;
}

/** Team bite: two smaller fish that bite the same tail within this many seconds take a size off it. */
export const TEAM_IN = 3;
export const TEAM_WORTH = 4;
/** With fewer fish than this there is nobody to team up with. */
export const TEAM_FROM = 3;
/** Seconds before the same tail can be bitten again, and between two tries of one fish. */
export const TEAM_REST = 7;
export const NIP_EVERY = 0.8;
export const canNip = (a: Fighter, b: Fighter, slack = 0): boolean => bites(b.size, a.size) && fromBehind(a, b, slack);
