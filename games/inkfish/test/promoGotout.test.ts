import { describe, expect, it } from 'vitest';
import { depthOf, pointAt, STATIONS } from '../dev/promo/gotout/art/tract';
import { DOT, hudSounds, LEVELS, stampLeft } from '../dev/promo/gotout/hudCues';
import { END_HOLD_S, LAST_WORD_S, sceneClock, spanOf, SPANS, VIDEO_S, said } from '../dev/promo/gotout/timeline';
import { clockOf, saidAt, spansOf } from '../dev/promo/gotout/timing';

const words = [['The', 1], ['mouth.', 1.5], ['The', 3], ['mouth…', 3.4], ['OUT!', 5]].map(([text, start]) => ({ text: String(text), start: Number(start), end: Number(start) + 0.3 }));

describe('long-form 14, timing helpers', () => {
  it('finds a word or phrase whatever its case and punctuation, and the nth of them', () => {
    expect(saidAt(words, 'the mouth', 0, 9)).toBe(1);
    expect(saidAt(words, 'The mouth', 0, 9, 1)).toBe(3);
    expect(saidAt(words, 'out', 0, 9)).toBe(5);
  });

  it('only looks inside the window, and says so when a word isn’t there', () => {
    expect(saidAt(words, 'mouth', 2, 9)).toBe(3.4);
    expect(() => saidAt(words, 'out', 0, 4)).toThrow(/isn't said/);
    expect(() => saidAt(words, 'whale', 0, 9)).toThrow(/whale/);
  });

  it('starts each scene a little before its words, never inside the last word before', () => {
    const spans = spansOf([{ id: 1, start: 0, end: 4 }, { id: 2, start: 5, end: 8 }, { id: 3, start: 8.1, end: 9 }], 0.45, 12);
    expect(spans.map((s) => s.from)).toEqual([0, 4.55, 8]);
    expect(spans.map((s) => s.to)).toEqual([4.55, 8, 12]);
  });

  it('gives a scene its own clock', () => {
    const c = clockOf(words, { id: 1, from: 2, to: 6 }, 4);
    expect(c).toMatchObject({ t: 2, dur: 4, u: 0.5 });
    expect(c.at('out')).toBe(3);
  });
});

describe('long-form 14, the cut', () => {
  it('has ten scenes back to back over the whole video, with the end-screen hold after the last word', () => {
    expect(SPANS.map((s) => s.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    SPANS.slice(1).forEach((s, i) => expect(s.from).toBe(SPANS[i]!.to));
    expect(SPANS[9]!.to).toBe(VIDEO_S);
    expect(VIDEO_S - LAST_WORD_S).toBeGreaterThanOrEqual(END_HOLD_S - 0.01);
    expect(sceneClock(2, spanOf(2).from).t).toBe(0);
  });

  it('goes down the gauge, station by station', () => {
    const depths = STATIONS.map(depthOf);
    expect(depths[0]).toBe(0);
    expect(depths[3]).toBeCloseTo(1);
    depths.slice(1).forEach((d, i) => expect(d).toBeGreaterThan(depths[i]!));
    LEVELS.slice(1).forEach((l, i) => expect(depthOf(l.station)).toBeGreaterThanOrEqual(depthOf(LEVELS[i]!.station)));
    expect(pointAt(1).y).toBeGreaterThan(pointAt(0).y);
  });

  it('cues every level’s card, dot, stamp and way out inside its own scene', () => {
    for (const l of LEVELS) {
      const { from, to } = spanOf(l.scene);
      for (const at of [...l.card, l.card[0] + DOT.after + DOT.takes, l.out, l.stamp.at]) {
        expect(at).toBeGreaterThanOrEqual(from);
        expect(at).toBeLessThan(to);
      }
    }
    expect(LEVELS.map((l) => l.n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(hudSounds().every((c) => c.at >= 0 && c.at < VIDEO_S)).toBe(true);
  });

  it('takes FILMED off before the throat facts, and leaves the other stamps up', () => {
    const [first, ...rest] = LEVELS;
    const throat = said(2, 'he was never');
    expect(stampLeft(first!, first!.stamp.at + 0.2)).toBe(1);
    expect(stampLeft(first!, throat - 0.225)).toBeCloseTo(0.5);
    expect(stampLeft(first!, throat - 0.1)).toBe(0);
    for (const l of rest) expect(stampLeft(l, spanOf(l.scene).to)).toBe(1);
  });
});
