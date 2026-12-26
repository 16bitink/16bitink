import { FPS_LONG } from '../descent/frame';
import type { SceneClock } from './contract';
import { clockOf, saidAt, spansOf, type Span } from './timing';
import { SECTIONS, VIDEO_S as TRACK_S, WORDS } from './words';

/** When every scene runs, read off the narration (words.ts). */

/** The calm end screen after the last word. */
export const END_HOLD_S = 5.5;
export const LAST_WORD_S = WORDS[WORDS.length - 1]!.end;
export const VIDEO_S = Math.ceil(Math.max(TRACK_S, LAST_WORD_S + END_HOLD_S) * FPS_LONG) / FPS_LONG;

const LEAD_S = 0.45;
export const SPANS: readonly Span[] = spansOf(SECTIONS, LEAD_S, VIDEO_S);

export const spanOf = (id: number): Span => {
  const span = SPANS.find((s) => s.id === id);
  if (!span) throw new Error(`gotout: no scene ${id}`);
  return span;
};

/** Scene `id`'s clock at `videoT` seconds of the video. */
export const sceneClock = (id: number, videoT: number): SceneClock => clockOf(WORDS, spanOf(id), videoT);

/** When `phrase` is said in scene `id`, seconds of the VIDEO. */
export const said = (id: number, phrase: string, nth = 0): number => {
  const s = spanOf(id);
  return saidAt(WORDS, phrase, s.from, s.to, nth);
};
