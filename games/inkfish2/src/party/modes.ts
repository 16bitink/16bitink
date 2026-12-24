/** The ways to play a round with friends. Plain data and small rules, shared by the host's sea and every screen. */
import type { PartyMap } from './maps';
import { bites } from './rules';

export type ModeId = 'hunger' | 'feast';
export interface Mode {
  readonly id: ModeId;
  readonly name: string;
  readonly brief: string;
  /** Said when the round starts. */
  readonly hint: string;
  /** Bites you can take before you are out. 0: you always come back. */
  readonly lives: number;
  /** A fish of your own size can be bitten too, from behind. */
  readonly behind: boolean;
  /** Points for biting a friend. */
  readonly worth: number;
  /** Freezing water closes in from both sides, so the last ones have to meet. */
  readonly closes: boolean;
}
export const MODES: readonly Mode[] = [
  { id: 'hunger', name: 'Hunger Games', brief: 'The last fish wins. Three lives each. Bigger eats smaller; same size, bite from behind.', hint: 'Bigger eats smaller. Same size? Bite from behind!', lives: 3, behind: true, worth: 8, closes: true },
  { id: 'feast', name: 'Feast', brief: 'Most points after 4 minutes wins. Bitten? You come back a size smaller.', hint: 'Eat fish smaller than you. Bigger friends can bite you!', lives: 0, behind: false, worth: 4, closes: false },
];
/** What a new room starts with. */
export const DEFAULT_MODE: ModeId = 'hunger';
/** What somebody plays who is still alone. */
export const ALONE_MODE: ModeId = 'feast';
export const modeOf = (id: ModeId): Mode => MODES.find((m) => m.id === id)!;
export const isMode = (v: unknown): v is ModeId => MODES.some((m) => m.id === v);

export interface Fighter { readonly x: number; readonly dir: number; readonly size: number }
/** Whether `a` sits behind `b` and both look the same way. `slack` forgives news that is a little old. */
export const fromBehind = (a: Fighter, b: Fighter, slack = 0): boolean => a.dir === b.dir && (b.x - a.x) * a.dir > b.size * 0.4 - slack;
export const canBite = (mode: Mode, a: Fighter, b: Fighter, slack = 0): boolean =>
  bites(a.size, b.size) || (mode.behind && Math.abs(a.size - b.size) < 0.01 && fromBehind(a, b, slack));

/** When the cold starts to close in, and when it stops, in seconds. */
export const CLOSES_FROM = 75;
export const CLOSES_BY = 185;
/** What stays open at the end, to each side of the middle. */
const LAST = 11;
/** Seconds in the freezing water before it costs a life. */
export const FREEZES = 5;
export const middleOf = (map: PartyMap): number => (map.world.left + map.world.right) / 2;
/** How far from the middle the water is still warm. Nothing while all of it is. */
export function warmAt(mode: Mode, map: PartyMap, time: number): number | null {
  if (!mode.closes || time < CLOSES_FROM) return null;
  const half = (map.world.right - map.world.left) / 2;
  const k = Math.min(1, (time - CLOSES_FROM) / (CLOSES_BY - CLOSES_FROM));
  return half + (LAST - half) * k;
}
