import { SPECK, type CellDesign, type PlacedPart } from '../design';

/**
 * Sensible carried-over designs for the paid chapters: what a player could
 * wear at the start of chapter N with everything earned in the chapters
 * before (docs/inkcell-design.md "New for the editor" tables). The lab and
 * tests run chapter N's levels from chapterStart(N), plus the level's
 * `expects` parts (tier I, where they fit) on top. Hand-placed so every
 * part fits (test/presets.test.ts validates them). Body size follows the boss drops: II from chapter 3
 * (Captain Zoe, L20), III from chapter 4 (Mossy, L30).
 */

const one = (kind: PlacedPart['kind'], tier: PlacedPart['tier'], angle: number): PlacedPart => ({ kind, tier, angle });
const pair = (kind: PlacedPart['kind'], tier: PlacedPart['tier'], angle: number): PlacedPart => ({ kind, tier, angle, mirror: true });

/** End of chapter 1: filter II and jaws II side by side, whip II, cilia III, a pair of spikes II, eyespots II. */
export const CH2_START: CellDesign = {
  ...SPECK,
  parts: [one('filter', 2, -0.42), one('jaws', 2, 0.4), pair('cilia', 3, 1.6), one('whip', 2, Math.PI), pair('spike', 2, 2.6), pair('eyespot', 2, 0.42)],
};

/** End of chapter 2: tier III mouths, whip III, shell plates III on both sides, jet II, one spike III. */
export const CH3_START: CellDesign = {
  ...SPECK,
  size: 2, // Captain Zoe (L20) drops body size II
  parts: [
    one('filter', 3, -0.46), one('jaws', 3, 0.44), pair('cilia', 2, 1.55), one('whip', 3, Math.PI), one('jet', 2, 2.6),
    one('spike', 3, -2.6), pair('plates', 3, 1.57), pair('eyespot', 3, 0.42),
  ],
};

/** End of chapter 3: + jet III and shock III (the spike makes room for the shock); sucker III is owned but this build keeps jaws. */
export const CH4_START: CellDesign = {
  ...SPECK,
  size: 3, // Mossy (L30) drops body size III
  parts: [
    one('filter', 3, -0.46), one('jaws', 3, 0.44), pair('cilia', 1, 1.45), one('whip', 3, Math.PI), one('jet', 3, 2.45),
    one('shock', 3, -2.45), pair('plates', 3, 1.57), pair('eyespot', 3, 0.42),
  ],
};

/**
 * Chapter 4's first half: CH4_START rearranged the way a player makes room for the chapter's new parts
 * (mouths spread to the sides of the front, one cilia instead of a pair, the shock moved off the back): the
 * front centre is free for feelers and the back left of the whip for a toxin gland. The level's `expects`
 * then adds them there (L31's ring gives feelers, L33's toxin). CH4_START itself stays as it was: chapter 3's
 * late levels (26-30) run on it.
 */
export const CH4_OPEN: CellDesign = {
  ...SPECK,
  size: 3,
  parts: [
    one('filter', 3, -0.74), one('jaws', 3, 0.7), one('cilia', 1, 1.6), one('whip', 3, Math.PI), one('jet', 3, 2.56),
    one('shock', 3, -1.75), pair('plates', 3, 1.57), pair('eyespot', 3, 0.42),
  ],
};

/** End of chapter 4 (every part reaches tier III by L39): feelers III between the mouths, toxin III left of the whip. Chapter 5 adds no parts. */
export const CH5_START: CellDesign = {
  ...SPECK,
  size: 3,
  parts: [
    one('filter', 3, -0.76), one('feelers', 3, 0), one('jaws', 3, 0.72), one('cilia', 1, 1.6), one('whip', 3, Math.PI), one('jet', 3, 2.56),
    one('toxin', 3, -2.56), one('shock', 3, -1.72), pair('plates', 3, 1.57), pair('eyespot', 3, 0.42),
  ],
};

/**
 * The design a player could carry into chapter `n` (1 = Speck, 2-4 = the end of the chapter before, 5+ = the
 * end of chapter 4). `roomy` (chapter 4 only) = CH4_OPEN, the same parts rearranged for toxin and feelers.
 */
export function chapterStart(n: number, opts: { roomy?: boolean } = {}): CellDesign {
  if (n <= 1) return SPECK;
  if (n === 4 && opts.roomy) return CH4_OPEN;
  return n === 2 ? CH2_START : n === 3 ? CH3_START : n === 4 ? CH4_START : CH5_START;
}

/**
 * The colony a player has earned before level `n` (design table, chapter 5 rewards): L41 → 1 sister, L42 → 2,
 * L43 → they copy your look, L45 → 3, L46 → your parts at tier I, L49 → your parts at full tier.
 */
export function colonyBefore(n: number): { size: number; look: boolean; parts: 'none' | 'tier1' | 'full' } {
  return { size: n > 45 ? 3 : n > 42 ? 2 : n > 41 ? 1 : 0, look: n > 43, parts: n > 49 ? 'full' : n > 46 ? 'tier1' : 'none' };
}
