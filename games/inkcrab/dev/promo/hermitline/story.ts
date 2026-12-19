import { BOIL_FPS } from '../sprites';
import { ramp, window01 } from '../short';
import { LOOP_S, WORDS, type Word } from './words';

/**
 * "Hermit crabs line up for a new shell" (Rotjan, Chabot & Lewis, Behavioral
 * Ecology 2010: land hermit crabs, Coenobita clypeatus, in Belize). Every
 * beat is a pure function of time in seconds over a loop of LOOP_S, timed
 * from the words of the voiceover (words.ts, already in voice.mp3's time).
 *
 *   0      the big empty shell is already there, highlighted, with six crabs
 *          lined up under it, biggest to smallest; it bumps down on "turned up"
 *   1.8    "form a LINE": the crabs shuffle in towards the shell, a ticket
 *          number over each
 *   3.8    "biggest to smallest": the size ruler runs along the line
 *   5      "They wait... HOURS": a sun crosses the sky, the light turns to
 *          late afternoon, a clock whirls, dots of waiting over the crabs
 *   7.5    "the right crab moves in": the biggest slips out of its shell and
 *          into the big one; "everyone swaps up": the rest follow like dominoes
 *   10.7   "One shell... a new home": the crabs grow into roomier shells, hearts
 *          and the hop arcs, the biggest walks off, a tiny crab takes the last
 *          shell left over
 *   12.7   the [laughs]: the whole line hops; "queue": a ticket flaps in
 *   16     "watch closely, because": a wave rolls a fresh big shell in, the
 *          camera leans in and back: the line is as it began
 */
export { LOOP_S };

export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-9) % BOIL_STEPS;
/** Leg poses while walking or dashing run faster than the boil, as in the game. */
export const walkFrameAt = (t: number): number => Math.floor(t * 12 + 1e-9) % 3;

/** When a word of the voiceover begins, in voice.mp3 (`nth` for a word said more than once). */
export function said(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.start;
}
/** When a word ends. */
export function ended(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.end;
}

export const TURNED_AT = said('turned');
export const FORM_AT = said('form');
export const LINE_AT = said('LINE.');
export const BIGGEST_AT = said('Biggest');
export const SMALLEST_AT = said('smallest!');
export const WAIT_AT = said('wait…');
export const SOMETIMES_AT = said('sometimes');
export const HOURS_AT = said('HOURS.');
export const MOMENT_AT = said('moment');
export const RIGHT_AT = said('right');
export const IN_AT = said('in,');
export const EVERYONE_AT = said('everyone');
export const SWAPS_AT = said('swaps');
export const ONE_AT = said('One');
export const WHOLE_AT = said('whole');
export const HOME_AT = said('home!');
export const HONESTLY_AT = said('Honestly,');
export const QUEUE_AT = said('queue');
export const SO_AT = said('So');
export const CLOSELY_AT = said('closely,');
export const BECAUSE_AT = said('because');

// ---------------------------------------------------------------- props

/** Ticket numbers over the crabs, in on "form a LINE", out when the ruler goes. */
export const ticketsAt = (t: number): number => window01(t, FORM_AT + 0.2, BIGGEST_AT + 0.1, 0.25);
/** The size ruler along the line: drawn in from the biggest on "Biggest to smallest", gone as the wait begins. */
export const rulerAt = (t: number): number => ramp(t, BIGGEST_AT - 0.05, SMALLEST_AT + 0.55) * (1 - ramp(t, SOMETIMES_AT + 0.3, SOMETIMES_AT + 0.7));
export const biggestLabel = (t: number): number => window01(t, BIGGEST_AT - 0.05, SOMETIMES_AT + 0.5, 0.15);
export const smallestLabel = (t: number): number => window01(t, SMALLEST_AT - 0.1, SOMETIMES_AT + 0.5, 0.15);
/** "…" over the crabs as they wait. */
export const waitAt = (t: number): number => window01(t, WAIT_AT - 0.05, MOMENT_AT + 0.05, 0.2);

/** The sun crossing the sky: 0 .. 1 of its way, from "sometimes" to the end of "HOURS". */
export const sunAt = (t: number): number => ramp(t, WAIT_AT + 0.1, HOURS_AT + 0.7);
export const sunShows = (t: number): number => window01(t, WAIT_AT - 0.1, MOMENT_AT + 0.1, 0.3);
/** Late-afternoon light over everything: warms through the wait, gone on "The moment". */
export const dimAt = (t: number): number => window01(t, WAIT_AT + 0.1, MOMENT_AT + 0.25, 0.5);
export const clockAt = (t: number): number => window01(t, SOMETIMES_AT - 0.15, MOMENT_AT + 0.1, 0.25);
export const clockTurnsAt = (t: number): number => 0.3 * Math.max(0, t - SOMETIMES_AT);

/** The hops drawn as solid arcs, one by one down the line from "One shell". */
export function chainArcAt(slot: number, t: number): number {
  const from = ONE_AT + (slot - 1) * 0.16;
  return ramp(t, from, from + 0.3) * (1 - ramp(t, HOME_AT + 0.5, HONESTLY_AT));
}
/** Hearts over the crabs in their roomier shells, from "a new home!". */
export const heartsAt = (t: number): number => window01(t, HOME_AT - 0.4, HONESTLY_AT + 0.5, 0.3);

/** The ticket that flaps in on "queue". */
export const ticketAt = (t: number): number => window01(t, QUEUE_AT - 0.15, SO_AT - 0.1, 0.25);
/** The jolly hop of the whole line on the laugh, from the end of "home!". */
export const LAUGH_FROM = ended('home!') + 0.05;
export const LAUGH_TO = HONESTLY_AT - 0.05;
/** How far the camera leans in on "watch closely": 0 .. 1 and back to 0 by the loop's end. */
export const leanAt = (t: number): number => ramp(t, SO_AT, CLOSELY_AT + 0.2) * (1 - ramp(t, BECAUSE_AT, LOOP_S - 0.1));

// ---------------------------------------------------------------- captions

export interface Line {
  readonly words: readonly Word[];
  /** Shown from its first word until the next line takes over. */
  readonly from: number;
  readonly to: number;
}

/** The caption lines, each at most 4 words and 18 characters. */
export const LINE_TEXTS: readonly string[] = [
  'A BIG new shell', 'just turned up…', 'and the hermit', 'crabs form a LINE.', 'Biggest', 'to smallest!', 'They wait…', 'sometimes for', 'HOURS.',
  'The moment', 'the right crab', 'moves in,', 'everyone swaps up!', 'One shell…', 'and the whole line', 'gets a new home!', 'Honestly, better',
  'than any queue', "I've ever been in.", 'So watch closely,', 'because',
];

/** The voiceover cut into those lines. */
export const LINES: readonly Line[] = (() => {
  let at = 0;
  const groups = LINE_TEXTS.map((text) => {
    const g = WORDS.slice(at, at + text.split(' ').length);
    at += g.length;
    if (g.map((w) => w.text).join(' ') !== text) throw new Error(`caption "${text}" doesn't match the words "${g.map((w) => w.text).join(' ')}"`);
    return g;
  });
  if (at !== WORDS.length) throw new Error(`caption lines take ${at} of ${WORDS.length} words`);
  return groups.map((g, i) => ({
    words: g,
    // The first line is up from the first frame: the hook is on screen before its first word lands.
    from: i === 0 ? 0 : g[0]!.start,
    to: i + 1 < groups.length ? groups[i + 1]![0]!.start : LOOP_S,
  }));
})();

/** The line on screen at time t, and the word being spoken in it (-1: none yet). */
export function captionAt(t: number): { readonly line: Line; readonly word: number } | null {
  const line = LINES.find((l) => t >= l.from && t < l.to);
  if (!line) return null;
  let word = line === LINES[0] ? 0 : -1;
  line.words.forEach((w, i) => {
    if (t >= w.start) word = i;
  });
  return { line, word };
}
