/** The numbers of a root eel: it looks out, warns, strikes in a straight line, and slowly draws back. */
export type EelMood = 'hide' | 'watch' | 'warn' | 'strike' | 'hold' | 'back';
/** They travel as their place in this list. */
export const EEL_MOODS: readonly EelMood[] = ['hide', 'watch', 'warn', 'strike', 'hold', 'back'];
export const EEL_SIZE = 1.7;
export const REACH = 5.2;
/** How far its nose is out of the hole while it hides, while it looks out, and just before it strikes. */
export const DEEP = -2.9;
export const PEEK = -0.25;
export const DRAWN = -0.9;
export const WARNING = 0.75;
export const HOLD = 0.25;
export const REST = 2.4;
export const STRIKE_SPEED = 21;
export const BACK_SPEED = 3.4;
/** You wake it from this far, and it strikes when you are this near its line. */
export const NOTICE = 11;
export const BESIDE = 1.9;
/** Where the nose goes in each mood, and how fast. */
export const headFor = (mood: EelMood, reach: number): { readonly to: number; readonly speed: number } =>
  ({ hide: { to: DEEP, speed: BACK_SPEED }, watch: { to: PEEK, speed: 4 }, warn: { to: DRAWN, speed: 2 }, strike: { to: reach, speed: STRIKE_SPEED }, hold: { to: reach, speed: 0 }, back: { to: DEEP, speed: BACK_SPEED } })[mood];
export const nearer = (from: number, to: number, by: number): number => from + Math.sign(to - from) * Math.min(Math.abs(to - from), by);
