/** The numbers of a round with friends. Plain data, shared by the host's sea and every screen. */
import type { BiomeName } from '../engine/biomes';
import type { Shape } from '../engine/fish';
import type { FishId } from '../logic/evolve';
import { sizeOf } from '../logic/growth';

/** Goes up when an older game can no longer play with a newer one. */
export const VERSION = 19;
export const MAX_PLAYERS = 6;
/** Seconds of one round. */
export const ROUND = 240;
export const FULL = 5;
/** Points for each size. Quicker than alone: a round is short, and friends eat from the same sea. */
export const GROW_AT = [0, 8, 22, 42, 70] as const;
export const HUNTER_WORTH = 5;
export const PEARL_WORTH = 5;
/** Lantern crabs hide in their shells, and flying animals take a leap: both pay more than a fish. */
export const CRAB_WORTH = 3;
export const FLYER_WORTH = 3;
/** Seconds before anything can bite you after you come back. */
export const SAFE = 4;
/** A friend whose screen went quiet for this long cannot be bitten. */
export const ASLEEP = 3;
export const PEARL_EVERY = 20;
export const HUNTER_BACK = 25;
/** The usual hunter. A full-grown fish can eat it. */
export const HUNTER_SIZE = 0.95;

export const stepFor = (points: number): number => GROW_AT.reduce((step, at, i) => (points >= at ? i + 1 : step), 1);
export const partySize = (points: number): number => sizeOf(stepFor(points));
/** Whether a fish of size `a` can bite one of size `b`: it must be clearly bigger. */
export const bites = (a: number, b: number): boolean => b < a * 0.9;
/** What no bigger fish than you is: a meal. The same rule as alone, and as the signs on the screen. */
export const isMeal = (food: number, you: number): boolean => food <= you;
/** Small fish give one point, bigger ones more. */
export const preyWorth = (size: number): number => (size < 0.37 ? 1 : size < 0.5 ? 2 : 3);
/** Bitten: back to the start of the size below. The smallest keep half of what they have. */
export const afterBite = (points: number): number => (stepFor(points) > 1 ? GROW_AT[stepFor(points) - 2]! : Math.floor(points / 2));

export interface Paint { readonly name: string; /** What the fish is painted with. */ readonly color: string; /** A lighter shade of a deep colour, for names, dots and lamps. */ readonly light?: string }
/** The colours to choose from, easy to tell apart. None is gold: that is the pearl's. New ones go last: a device remembers the place in this list. */
export const PAINTS: readonly Paint[] = [
  { name: 'Sky', color: '#4fd8ff' }, { name: 'Pink', color: '#ff5fc8' }, { name: 'Green', color: '#6dff6a' }, { name: 'Orange', color: '#ff8a2a' },
  { name: 'Violet', color: '#b96bff' }, { name: 'Red', color: '#ff4a4a' }, { name: 'Silver', color: '#e6eeff' },
  { name: 'Blue', color: '#0a37ac', light: '#8fb0ff' }, { name: 'Teal', color: '#0a8a80', light: '#2fd0bc' }, { name: 'Lime', color: '#bcff2e' }, { name: 'Plum', color: '#8a0f5a', light: '#dc4296' },
];
/** The colour of a player's name, dot and lamp. */
export const paintOf = (i: number): string => PAINTS[i]!.light ?? PAINTS[i]!.color;
/** The colour of the fish itself. */
export const skinOf = (i: number): string => PAINTS[i]!.color;
/** The colour somebody asked for, or any other that nobody has yet. */
export function freePaint(wish: number | undefined, taken: readonly number[], random: () => number): number {
  if (wish !== undefined && !taken.includes(wish)) return wish;
  const free = PAINTS.flatMap((_, i) => (taken.includes(i) ? [] : [i]));
  return free[Math.min(free.length - 1, Math.floor(random() * free.length))] ?? 0;
}

export interface PartyFish { readonly id: FishId; readonly name: string; readonly shape: Shape; readonly biome: BiomeName; /** The level that opens it. None for the first, which everybody has. */ readonly after?: number; /** The level for friends that opens it there: the boss of a chapter. */ readonly together: number }
export const FISHES: readonly PartyFish[] = [
  { id: 'ribbonfin', name: 'Ribbonfin', shape: 'player', biome: 'reef', together: 0 },
  { id: 'skipper', name: 'Skipper', shape: 'skipper', biome: 'forest', after: 10, together: 10 },
  { id: 'icebreaker', name: 'Icebreaker', shape: 'icebreaker', biome: 'ice', after: 20, together: 20 },
  { id: 'gildfin', name: 'Gildfin', shape: 'gildfin', biome: 'city', after: 30, together: 30 },
];
export const fishOf = (id: FishId): PartyFish => FISHES.find((f) => f.id === id)!;

/** A room code: no letters or digits that look alike. */
export const isCode = (code: string): boolean => /^[A-Z2-9]{5}$/.test(code);
/** The fishes won in the levels alone, and the first. Later chapters are for owners, so their fishes are too. */
export const openFishes = (done: (level: number) => boolean, owner: boolean): FishId[] => FISHES.filter((f) => f.after === undefined || (owner && done(f.after))).map((f) => f.id);

/** The fishes you have with friends, the same in every mode: those you won alone, and one from the boss of each chapter of Puzzles, whether you have the full game or not. `done` is the last level for friends you finished. */
export const teamFishes = (done: number, alone: readonly FishId[]): FishId[] => FISHES.filter((f) => f.together <= done || alone.includes(f.id)).map((f) => f.id);

export const NAME_LONG = 14;
/** Friendly names for players who do not type one. */
export const NAMES = ['Bubbles', 'Coral', 'Finley', 'Splash', 'Pebble', 'Marlin', 'Pearl', 'Ripple', 'Skye', 'Tango'] as const;
const cleanOnce = (raw: string): string => [...raw.replace(/\s+/g, ' ').replace(/[^\p{L}\p{M}\p{N} '._-]/gu, '').normalize('NFC').replace(/ +/g, ' ').trim()].slice(0, NAME_LONG).join('').trim();
/** Keeps letters, digits and simple marks of any language, on one line. A clean name comes out unchanged: every screen checks the names it is told. */
export function cleanName(raw: string): string {
  let name = raw.slice(0, 200);
  for (let i = 0; i < 5; i++) {
    const next = cleanOnce(name);
    if (next === name) return name;
    name = next;
  }
  return '';
}
