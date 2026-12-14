import { LOOP_S, WORDS } from './words';

export { LOOP_S };

/** The loop's clock, and when each beat's word is said. */

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** The loop's clock round the seam: negative in the last half, so the hook is one motion across the loop point. */
export const pOf = (t: number): number => {
  const u = wrap(t);
  return u > LOOP_S / 2 ? u - LOOP_S : u;
};

function wordOf(text: string, nth: number): { readonly start: number; readonly end: number } {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w;
}
/** When a word of the voiceover begins, in voice.mp3 (`nth` for a word said more than once). */
export const said = (text: string, nth = 1): number => wordOf(text, nth).start;
export const endOf = (text: string, nth = 1): number => wordOf(text, nth).end;

export const MOBY_AT = said('Moby-Dick!');
export const YEAR_AT = said('1820,');
export const PACIFIC_AT = said('Pacific.');
export const HUGE_AT = said('huge');
export const RAMMED_AT = said('rammed');
export const ESSEX_AT = said('Essex…');
export const TURNED_AT = said('turned');
export const AROUND_AT = said('around…');
export const AND_AGAIN_AT = said('and', 2);
export const AGAIN_AT = said('AGAIN!');
export const WENT_AT = said('The');
export const DOWN_AT = said('down,');
export const CREW_AT = said('crew');
export const DRIFTED_AT = said('drifted');
export const MONTHS_AT = said('months');
export const BOATS_AT = said('tiny');
export const MATE_AT = said('The', 2);
export const WROTE_AT = said('wrote');
export const THIRTY_AT = said('thirty');
export const LATER_END = endOf('later,');
export const HERMAN_AT = said('Herman');
export const TURNED_INTO_AT = said('turned', 2);
export const FAMOUS_AT = said('famous');
export const EVER_AT = said('EVER!');
export const SO_AT = said('So');
export const REAL_MOBY_AT = said('Moby-Dick');
export const WAS_AT = said('was');
