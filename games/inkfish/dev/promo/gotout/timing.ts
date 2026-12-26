import type { SceneClock } from './contract';

/** Pure timing helpers: finding spoken words, and a scene's clock. */

export interface TimedWord {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export interface TimedSection {
  readonly id: number;
  readonly start: number;
  readonly end: number;
}

export interface Span {
  readonly id: number;
  readonly from: number;
  readonly to: number;
}

const bare = (s: string): string => s.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9'-]/g, '');

/** When the nth `phrase` (one word or a few in a row) starts within [from, to), seconds of the video. */
export function saidAt(words: readonly TimedWord[], phrase: string, from: number, to: number, nth = 0): number {
  const want = phrase.split(/\s+/).map(bare);
  let seen = 0;
  for (let i = 0; i + want.length <= words.length; i++) {
    const at = words[i]!.start;
    if (at < from || at >= to) continue;
    if (want.every((w, k) => bare(words[i + k]!.text) === w) && seen++ === nth) return at;
  }
  throw new Error(`gotout: "${phrase}" (#${nth}) isn't said between ${from.toFixed(1)}s and ${to.toFixed(1)}s`);
}

/** Each scene runs from `lead` s before its section's first word to the same point of the next one; the first from 0, the last to the end. */
export function spansOf(sections: readonly TimedSection[], lead: number, videoS: number): readonly Span[] {
  return sections.map((s, i) => ({
    id: s.id,
    from: i === 0 ? 0 : startOf(sections, i, lead),
    to: i === sections.length - 1 ? videoS : startOf(sections, i + 1, lead),
  }));
}

/** Never cuts into the last word of the section before. */
const startOf = (sections: readonly TimedSection[], i: number, lead: number): number => Math.max(sections[i - 1]!.end, sections[i]!.start - lead);

export function clockOf(words: readonly TimedWord[], span: Span, videoT: number): SceneClock {
  const dur = span.to - span.from;
  const t = videoT - span.from;
  return { t, dur, u: Math.max(0, Math.min(1, t / dur)), at: (word, nth = 0) => saidAt(words, word, span.from, span.to, nth) - span.from };
}
