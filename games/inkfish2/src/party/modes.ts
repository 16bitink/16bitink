/** The ways to play a round with friends. Plain data and small rules, shared by the host's sea and every screen. */
import { bites } from './rules';

export type ModeId = 'hunger' | 'feast' | 'hunt' | 'together';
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
  /** Everybody helps each other through a level. Nobody bites a friend. */
  readonly team?: true;
  /** A team with one thing to hunt, in no order. */
  readonly hunts?: true;
}
export const MODES: readonly Mode[] = [
  { id: 'hunger', name: 'Hunger Games', brief: 'The last fish wins. Three lives each. Bigger eats smaller; same size, bite from behind.', hint: 'Same size? Bite from behind!', lives: 3, behind: true, worth: 8 },
  { id: 'feast', name: 'Feast', brief: 'Most points after 4 minutes wins. Bitten? You come back a size smaller.', hint: 'Eat fish smaller than you!', lives: 0, behind: false, worth: 4 },
  { id: 'hunt', name: 'Hunt', brief: 'Hunt together, or be hunted.', hint: 'Bite them in the tail!', lives: 0, behind: false, worth: 0, team: true, hunts: true },
  { id: 'together', name: 'Puzzles', brief: 'Help each other through a level.', hint: 'Stay close and help each other!', lives: 0, behind: false, worth: 0, team: true },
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
  !mode.team && (bites(a.size, b.size) || (mode.behind && Math.abs(a.size - b.size) < 0.01 && fromBehind(a, b, slack)));
