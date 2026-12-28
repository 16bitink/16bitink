/** What every sound is for and how loud it is. No audio here, so it can be tested without a browser. */
export type SfxId = 'bite1' | 'bite2' | 'bite3' | 'chomp' | 'dash' | 'hurt' | 'leap' | 'dive' | 'pearl' | 'grow' | 'shatter' | 'knock' | 'thunder' | 'fry' | 'lantern' | 'growl' | 'charge' | 'win' | 'tap' | 'door' | 'thump' | 'horn' | 'song' | 'pipe' | 'ticks';
export type TrackId = 'open' | 'deep' | 'chase';

interface Recipe {
  readonly gain: number;
  /** The same sound again sooner than this many seconds is left out. */
  readonly gap: number;
  /** Pitch wanders by this much either way, so a repeated sound does not grate. */
  readonly vary: number;
}
const often = (gain: number): Recipe => ({ gain, gap: 0.05, vary: 0.08 });
const once = (gain: number): Recipe => ({ gain, gap: 0.4, vary: 0 });
export const RECIPES: Readonly<Record<SfxId, Recipe>> = {
  bite1: often(0.55), bite2: often(0.8), bite3: often(0.55), chomp: often(0.85), dash: often(0.4), leap: often(0.6), dive: often(0.75),
  hurt: once(0.9), pearl: once(1.4), grow: once(0.6), shatter: once(0.85), knock: { gain: 0.6, gap: 0.5, vary: 0.05 }, thunder: { gain: 0.8, gap: 2, vary: 0.1 },
  fry: { gain: 0.5, gap: 0.2, vary: 0.08 }, lantern: once(0.6), growl: { gain: 0.9, gap: 1, vary: 0.06 }, charge: once(0.85), win: once(0.7), door: once(0.95), thump: { gain: 0.75, gap: 0.2, vary: 0.02 }, horn: once(0.75), song: once(0.7), pipe: once(0.65), ticks: once(0.7), tap: { gain: 0.3, gap: 0.05, vary: 0.04 },
};

/** Small bites have three takes, and a bigger mouth sounds deeper. */
export const biteFor = (roll: number): SfxId => (['bite1', 'bite2', 'bite3'] as const)[Math.min(2, Math.floor(roll * 3))]!;
export const bitePitch = (size: number): number => Math.max(0.72, Math.min(1.25, 1.35 - size * 0.45));

export const SOUND_KEY = 'inkfish2:sound';
/** Sound is on unless the player turned it off. Reads untrusted storage. */
export const soundIsOn = (raw: string | null | undefined): boolean => raw !== 'off';
