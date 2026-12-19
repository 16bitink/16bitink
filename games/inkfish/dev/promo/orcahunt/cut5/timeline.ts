import { FPS_LONG } from '../../descent/frame';
import { END_HOLD_S, said as said12, sectionStart as s12, T } from '../timeline';
import { SECTIONS as SECTIONS12, WORDS as WORDS12 } from '../words';
import { buildSegments, matchBlock, mergeAnchors, shows, unwarp, warpAt, type Anchor, type BlockPair, type TimedWord } from './warp';
import { SECTIONS, VOICE_S, WORDS } from './words';

/**
 * When everything happens in the ~4.5-minute cut of #12, read off its own
 * narration (words.ts), and the map from the cut's clock onto #12's
 * (warp.ts): every #12 picture is drawn at the #12 moment that says the
 * cut's words. Sections follow script.md's blocks, 0-based.
 */

const bare = (s: string): string => s.toLowerCase().replace(/[^a-z0-9'-]/g, '');

/** When `text` is first said in the cut at or after `after` seconds. */
export function said(text: string, after = 0): number {
  const want = text.split(/\s+/).map(bare);
  for (let i = 0; i + want.length <= WORDS.length; i++) {
    if (WORDS[i]!.start < after) continue;
    if (want.every((w, k) => bare(WORDS[i + k]!.text) === w)) return WORDS[i]!.start;
  }
  throw new Error(`"${text}" isn't said in the cut after ${after}s`);
}

export const sectionStart = (i: number): number => SECTIONS[i]!.start;
const s = sectionStart;

export const LAST_WORD_S = Math.max(WORDS[WORDS.length - 1]!.end, VOICE_S - 0.2);
export const VIDEO_S = Math.round((LAST_WORD_S + END_HOLD_S) * FPS_LONG) / FPS_LONG;

// ------------------------------------------------------------- the map onto #12

const cutWords = (i: number): readonly TimedWord[] => WORDS.filter((w) => w.section === i);
const fullWords = (from: number, to: number): readonly TimedWord[] => WORDS12.filter((w) => w.start >= from - 0.01 && w.start < to);
const end12 = (i: number): number => SECTIONS12[i]!.end + 0.01;

/** #12's "So… is there anything on this ladder they DON'T hunt?" (the twist's question, end of block 14). */
const question12 = said12('is there anything on this ladder', s12(13)) - 1;

/** Each block of the cut and where #12 says it (#12's block numbers in the comments, 1-based). */
const PAIRS: readonly BlockPair[] = [
  { cut: cutWords(0), full: fullWords(0, end12(0)) }, // 1 · open
  { cut: cutWords(1), full: fullWords(T.step1, T.step2) }, // 2 · herring
  { cut: cutWords(2), full: fullWords(T.step4, end12(2)) }, // 3 · harbour seal
  { cut: cutWords(3), full: fullWords(T.step6, end12(4)) }, // 5 · great white
  { cut: cutWords(4), full: fullWords(T.step7, end12(5)) }, // 6 · sea lion
  { cut: cutWords(5), full: fullWords(T.antarctica, T.afraid - 1) }, // 8 · the ice
  { cut: cutWords(6), full: fullWords(T.step11, end12(12)) }, // 13 · minke
  { cut: cutWords(7), full: fullWords(T.step12, question12) }, // 14 · blue whale
  { cut: cutWords(8), full: fullWords(question12, end12(14)) }, // 14's end + 15 · the twist
  { cut: cutWords(9), full: fullWords(T.notPeople + 0.5, end12(15)) }, // 16's end · the close
];

/** Hand-placed pairs where the cut's words differ from #12's or #12's picture must be skipped. */
const MANUAL: readonly Anchor[] = [
  // Each step's "Step N" on #12's "Step M" (the numbers differ, so the words don't match by themselves).
  ...([['step two', T.step4], ['step three', T.step6], ['step four', T.step7], ['step five', T.step11], ['step six', T.step12]] as const).map(
    ([cue, at]): Anchor => ({ t5: said(cue), t12: at, blockStart: true }),
  ),
  { t5: s(8), t12: said12('so', question12), blockStart: true }, // "So which animal…" = "So… is there anything…"
  { t5: said("let's climb"), t12: T.smallest0 }, // "Let's climb." = "…the smallest." (the slam down)
  { t5: said('bonus hunt'), t12: T.onIce, blockStart: true }, // "Bonus hunt:" = "It happens on ice." (the floe cracks, ANTARCTICA)
  { t5: said('one team counted'), t12: T.counted - 0.05 }, // past the "described 2008" card, onto the tally
  { t5: said('orcas are dolphins', s(7)), t12: T.biggestDolphin - 2.6 }, // back on the ladder: blue whale + orca
];

export const ANCHORS: readonly Anchor[] = mergeAnchors(PAIRS.flatMap(matchBlock), MANUAL);
export const SEGMENTS = buildSegments(ANCHORS, WORDS12);

/** #12's moment for the cut's moment t (seconds). */
export const full = (t: number): number => warpAt(SEGMENTS, t);
/** The cut's moment(s) drawing #12's moment t12. */
export const cutAt = (t12: number): number[] => unwarp(SEGMENTS, t12);
/** Whether the cut reaches #12's beat at t12 (its tags, ghosts, cards and sounds are kept only if so). */
export const reaches = (t12: number): boolean => shows(SEGMENTS, t12);

// ------------------------------------------------------------- the cut's own beats

/** The ladder's six steps (indices into ladder.ts STEPS) and the ones the cut leaves out. */
export const KEPT_STEPS: readonly number[] = [0, 3, 5, 6, 10, 11];
export const SKIPPED_STEPS: ReadonlySet<number> = new Set([1, 2, 4, 7, 8, 9]);

const B0 = { six: said('six real hunts'), except0: said('except one'), letsClimb: said("let's climb"), andOrcas0: said('and orcas hunt'), every0: said('every animal at') } as const;
const B1 = { step1: said('step one'), norway: said("norway's") } as const;
const B2 = { step2: said('step two'), quiet: said('go', s(2)), hereOn: said('and from here on') } as const;
const B3 = {
  step3: said('step three'), describe: said('scientists describe'), liver: said('liver'), afterOrcas: said('and after orcas', s(3)), years: said('for years', s(3)),
  ocean: said("the ocean's most"),
} as const;
const B4 = { step4: said('step four'), theOrcas: said('the orcas there'), beachDay: said('beach day') } as const;
const B5 = { bonus: said('bonus hunt'), favorite: said('a favorite') } as const;
const B6 = { step5: said('step five'), until2019: said('until 2019') } as const;
const B7 = { step6: said('step six'), twelveTo: said('twelve to fourteen'), dolphins: said('orcas are dolphins', s(7)) } as const;
const B8 = { which: s(8), lookAgain: said('look again'), you: said('you', s(8) + 8), none: said('none'), butScientists: said('but scientists'), whenNo: said('and when the person'), offeredAgain: said('offered again') } as const;
const B9 = { close: s(9), start: said('if you want to start'), inkfish: said('inkfish', s(9)), site: said('16bitink', s(9)) } as const;

/** Every beat of the cut, by name (cut seconds). */
export const C = { ...B0, ...B1, ...B2, ...B3, ...B4, ...B5, ...B6, ...B7, ...B8, ...B9 } as const;
