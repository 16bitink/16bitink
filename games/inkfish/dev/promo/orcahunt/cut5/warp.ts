/**
 * The cut's clock mapped onto #12's: the ~4.5-minute cut says a subset of
 * #12's lines, so every moment of the cut (t5) is drawn as the moment of
 * #12 (t12) where the same words are said. Anchors pair a word's start in
 * the cut with the same word's start in #12 (matched in runs of two or more
 * words, block by block, plus a few hand-placed pairs); between two anchors
 * the clock runs straight when #12 says nothing more in between, and jumps
 * over #12's extra lines when it does: it runs on (slowed, if needed) until
 * just before #12's next, skipped word, then lands a beat before the next
 * kept word. Nothing in #12 changes: this is a lookup.
 */

export interface TimedWord {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

/** One straight piece of the map: [a5, b5) of the cut → [a12, b12) of #12. */
export interface Segment {
  readonly a5: number;
  readonly b5: number;
  readonly a12: number;
  readonly b12: number;
}

export interface Anchor {
  readonly t5: number;
  readonly t12: number;
  /** The first word of a block: land earlier, so the next prey's glide shows whole. */
  readonly blockStart?: boolean;
}

/** A block of the cut and the stretch of #12 that says the same thing. */
export interface BlockPair {
  readonly cut: readonly TimedWord[];
  readonly full: readonly TimedWord[];
}

const bare = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Index pairs of a longest common subsequence of the two word lists. */
function lcs(a: readonly string[], b: readonly string[]): [number, number][] {
  const n = a.length;
  const m = b.length;
  const len = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i]![j] = a[i] === b[j] ? len[i + 1]![j + 1]! + 1 : Math.max(len[i + 1]![j]!, len[i]![j + 1]!);
  const out: [number, number][] = [];
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (a[i] === b[j]) out.push([i++, j++]);
    else if (len[i + 1]![j]! >= len[i]![j + 1]!) i++;
    else j++;
  }
  return out;
}

/** Anchors from matched words; lone matches (a stray "and") are dropped, runs of two or more kept. */
export function matchBlock(pair: BlockPair): Anchor[] {
  const pairs = lcs(pair.cut.map((w) => bare(w.text)), pair.full.map((w) => bare(w.text)));
  const inRun = (k: number): boolean => {
    const [i, j] = pairs[k]!;
    const prev = pairs[k - 1];
    const next = pairs[k + 1];
    return (!!prev && prev[0] === i - 1 && prev[1] === j - 1) || (!!next && next[0] === i + 1 && next[1] === j + 1);
  };
  return pairs.filter((_, k) => inRun(k)).map(([i, j]) => ({ t5: pair.cut[i]!.start, t12: pair.full[j]!.start, blockStart: i === 0 }));
}

/** Hand-placed anchors win: automatic ones too close to one, or out of order with it, go. */
export function mergeAnchors(auto: readonly Anchor[], manual: readonly Anchor[]): Anchor[] {
  const clash = (a: Anchor, m: Anchor): boolean => Math.abs(a.t5 - m.t5) < 0.3 || (a.t5 - m.t5) * (a.t12 - m.t12) <= 0;
  const kept = auto.filter((a) => !manual.some((m) => clash(a, m)));
  return [...kept, ...manual].sort((x, y) => x.t5 - y.t5);
}

/** How much longer #12 may take between two anchors before it counts as skipped lines. */
const JUMP_S = 0.6;
/** How far before the next kept word a jump lands (a block's first word: longer, for the prey's glide). */
const LAND_S = 0.25;
const LAND_BLOCK_S = 0.8;
/** How close the run-on may get to #12's first skipped word. */
const SKIP_GUARD_S = 0.7;

/**
 * The map's straight pieces. `full` is #12's every word in order (to find
 * the first skipped word after an anchor).
 */
export function buildSegments(anchors: readonly Anchor[], full: readonly TimedWord[]): Segment[] {
  const out: Segment[] = [];
  const pts = anchors[0] && anchors[0].t5 <= 0 ? anchors : [{ t5: 0, t12: 0 }, ...anchors];
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k]!;
    const b = pts[k + 1]!;
    const d5 = b.t5 - a.t5;
    const d12 = b.t12 - a.t12;
    if (d5 <= 0 || d12 <= 0) throw new Error(`anchors out of order at ${a.t5.toFixed(2)}s / ${a.t12.toFixed(2)}s`);
    if (d12 - d5 <= JUMP_S) {
      out.push({ a5: a.t5, b5: b.t5, a12: a.t12, b12: b.t12 });
      continue;
    }
    const lead = Math.min(b.blockStart ? LAND_BLOCK_S : LAND_S, d5 / 2);
    const jump5 = b.t5 - lead;
    const nextWord = full.find((w) => w.start > a.t12 + 0.01)?.start ?? b.t12;
    const runOn = Math.min(jump5 - a.t5, Math.max(nextWord - SKIP_GUARD_S - a.t12, Math.min(0.3, jump5 - a.t5)));
    out.push({ a5: a.t5, b5: jump5, a12: a.t12, b12: a.t12 + runOn });
    out.push({ a5: jump5, b5: b.t5, a12: b.t12 - lead, b12: b.t12 });
  }
  const last = pts[pts.length - 1]!;
  out.push({ a5: last.t5, b5: Infinity, a12: last.t12, b12: Infinity });
  return out;
}

/** #12's moment for the cut's moment t5. */
export function warpAt(segments: readonly Segment[], t5: number): number {
  const s = segments.find((g) => t5 < g.b5) ?? segments[segments.length - 1]!;
  if (s.b5 === Infinity) return s.a12 + (t5 - s.a5);
  return s.a12 + ((t5 - s.a5) / (s.b5 - s.a5)) * (s.b12 - s.a12);
}

/** The cut's moment(s) at which #12's moment t12 is drawn (none if the cut skips it). */
export function unwarp(segments: readonly Segment[], t12: number): number[] {
  return segments
    .filter((s) => t12 >= s.a12 && t12 < s.b12)
    .map((s) => (s.b5 === Infinity ? s.a5 + (t12 - s.a12) : s.a5 + ((t12 - s.a12) / (s.b12 - s.a12)) * (s.b5 - s.a5)));
}

/** Whether the cut shows #12's moment t12 (a beat's start); a little slack before a shown stretch. */
export const shows = (segments: readonly Segment[], t12: number, slack = 0.15): boolean => segments.some((s) => t12 >= s.a12 - slack && t12 <= s.b12);
