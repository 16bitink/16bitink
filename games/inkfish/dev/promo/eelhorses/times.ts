import { BOIL_FPS } from '../../../src/art/textures';
import { LOOP_S, WORDS } from './words';

export { LOOP_S };

/** The loop's clocks, and when each beat's word is said. */

export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-9) % BOIL_STEPS;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** When a word of the voiceover begins, in voice.mp3 (`nth` for a word said more than once). */
export function said(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.start;
}
export function endOf(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.end;
}

export const HORSES_AT = said('horses');
export const MULES_AT = said('mules…');
export const POOL_AT = said('pool');
export const EELS_AT = said('EELS.');
export const IN_AT = said('In');
export const EXPLORER_AT = said('explorer');
export const HUMBOLDT_AT = said('Humboldt');
export const FISHERMEN_AT = said('fishermen');
export const DRIVE_AT = said('drive');
export const EELS_POOL_AT = said("eels'");
export const MUDDY_AT = said('muddy');
export const THE_EELS_AT = said('The');
export const FLEE_AT = said('flee…');
export const ATTACKED_AT = said('ATTACKED,');
/** One shock per word: "shocking", "again", "again!". */
export const SHOCKS = [said('shocking'), said('again'), said('again!')] as const;
export const TWO_AT = said('Two');
export const DROWNED_AT = said('drowned.');
export const FOR_AT = said('For');
export const YEARS_AT = said('years,');
export const TALL_AT = said('tall');
export const THEN_AT = said('Then');
export const SCIENTIST_AT = said('scientist');
export const FILMED_AT = said('filmed');
export const LEAPING_AT = said('LEAPING');
export const WATER_AT = said('water');
export const SHOCK_AT = said('shock!');
export const SO_AT = said('So');
export const WAS_AT = said('was');
