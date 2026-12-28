/** The four halls of the Warm Deep. Each remembers one of the seas above: its colour, its plants, and in the middle a great pearl that sleeps. Each pearl is woken in its own way, and none asks for good timing. Plain data and rules, no graphics. */
import type { BiomeName } from '../engine/biomes';
import type { Point } from '../levels/types';
import { put } from './wide';

export type HallKey = 'reef' | 'forest' | 'ice' | 'city';
/** Lead the lost home, chase what runs away, smash the ice, or wind it up. */
export type JobKind = 'lead' | 'chase' | 'smash' | 'wind';
export interface Hall {
  readonly key: HallKey & BiomeName;
  /** The pearl. */
  readonly name: string;
  readonly at: Point;
  /** Half of the hall: how wide and how high. */
  readonly half: Point;
  /** Its rock, and its light. */
  readonly rock: string;
  /** How bright its rock is once the pearl is awake. The violet water swallows gold most of all. */
  readonly lift: number;
  readonly light: string;
  readonly sound: 'horn' | 'song' | 'pipe' | 'ticks';
  readonly job: JobKind;
  /** How much there is to do. */
  readonly steps: number;
  /** Where its things wait, for those that have some. */
  readonly spots: readonly Point[];
  /** Said when you come in, and the line that stays. */
  readonly ask: string;
  readonly line: string;
}
/** So big is a great pearl, and so near is near enough to bring it something. */
export const PEARL = 2.6;
export const BRINGS = PEARL + 3;
/** Full turns to wind one up, counted in quarters. From farther away it does not feel you. */
const TURNS = 3;
export const WINDS = 14;
/** The runaway light flees from this near. Each time it is slower, and in the end it is too tired. */
export const FLEES = 9;
export const FLIGHT = [17, 14, 11, 8] as const;

const PLAN: readonly Hall[] = [
  { key: 'reef', name: 'Reef Pearl', at: [1511, -56], half: [44, 15], rock: '#3f8cff', lift: 1, light: '#4fd0ff', sound: 'horn', job: 'lead', steps: 3, spots: [[1499, -59.5], [1523, -52.5], [1487, -55]],
    ask: 'A great pearl, blue as the reef, fast asleep. Its three little ones are lost. Let them follow you home!', line: 'Lead the little ones home' },
  { key: 'forest', name: 'Forest Pearl', at: [1582, -53], half: [46, 16.5], rock: '#45dc90', lift: 1, light: '#8dff7a', sound: 'song', job: 'chase', steps: 5, spots: [[1573, -49.5], [1592, -56.5], [1594, -49.5], [1572, -56.5]],
    ask: 'A great pearl, green as the forest. Its light has run away! Chase it. It gets tired before you do.', line: 'Catch the runaway light' },
  { key: 'ice', name: 'Ice Pearl', at: [1612, -19], half: [46, 16.5], rock: '#d2f8ff', lift: 1.35, light: '#c8f6ff', sound: 'pipe', job: 'smash', steps: 3, spots: [],
    ask: 'A great pearl, frozen in thick ice. Dash into it!', line: 'Dash into the ice' },
  { key: 'city', name: 'City Pearl', at: [1476, -23], half: [46, 16], rock: '#ffd04a', lift: 2, light: '#ffd76a', sound: 'ticks', job: 'wind', steps: TURNS * 4, spots: [],
    ask: 'A great pearl, golden as the city. It has stopped, like an old clock. Swim round and round it to wind it up!', line: 'Swim round the pearl' },
];
/** Laid out in the sea. The halves are measured there already. */
export const HALLS: readonly Hall[] = PLAN.map((h) => ({ ...h, at: put(h.at), spots: h.spots.map(put) }));
/** 1 in the middle of a hall and less outwards, 0 at its end. */
export const insideOf = (h: Pick<Hall, 'at' | 'half'>, p: Point): number => Math.max(0, 1 - outOf(h, p));
const outOf = ({ at, half }: Pick<Hall, 'at' | 'half'>, [x, y]: Point): number => Math.hypot((x - at[0]) / half[0], (y - at[1]) / half[1]);
/** You are in a hall once you have really come in, and leave it only when you have really gone. */
const [COMES, GOES] = [0.88, 1.6];
export const hallNow = (was: Hall | undefined, p: Point): Hall | undefined => HALLS.find((h) => outOf(h, p) < COMES) ?? (was && outOf(was, p) < GOES ? was : undefined);

/** How far you have swum round it, in quarters: the lowest and highest you got to. Turning back never costs what you had. */
export interface Winding { readonly angle: number | undefined; readonly sum: number; readonly low: number; readonly high: number }
export const UNWOUND: Winding = { angle: undefined, sum: 0, low: 0, high: 0 };
export function wind(was: Winding, dx: number, dy: number): Winding {
  if (Math.hypot(dx, dy) > WINDS) return { ...was, angle: undefined };
  const angle = Math.atan2(dy, dx);
  const by = was.angle === undefined ? 0 : Math.atan2(Math.sin(angle - was.angle), Math.cos(angle - was.angle));
  const sum = was.sum + by / (Math.PI / 2);
  return { angle, sum, low: Math.min(was.low, sum), high: Math.max(was.high, sum) };
}
export const woundUp = ({ low, high }: Winding): number => high - low;
/** The next perch of the runaway light: the one farthest from you, but not where it is. */
export function fleesTo(spots: readonly Point[], from: Point, [x, y]: Point): Point {
  const others = spots.filter((s) => Math.hypot(s[0] - from[0], s[1] - from[1]) > 4);
  return [...others].sort((a, b) => Math.hypot(b[0] - x, b[1] - y) - Math.hypot(a[0] - x, a[1] - y))[0] ?? from;
}
