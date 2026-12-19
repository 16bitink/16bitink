import { describe, expect, it } from 'vitest';
import { creditAt } from '../dev/promo/credit';
import { captionAt, CREDIT, LINES, SOUNDS, TEXT } from '../dev/promo/puffercircle/script';
import {
  AT, builtAt, camAt, clockAt, CUTS, dateOutfitAt, eggAt, EGGS, femaleAt, fishAt, FISH_LEN, LOOP_S, measureAt, moodAt, OVERVIEW, shotAt, sizeAt, toScreen, wrap,
} from '../dev/promo/puffercircle/story';
import { LOOP_S as WORDS_LOOP, TEMPO, VOICE_TEMPO, WORDS } from '../dev/promo/puffercircle/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;

describe('promo short: the pufferfish that draws a circle (puffercircle, narrated)', () => {
  it('is a whole number of frames and line-boil cycles long, tempo in range, the voice ends about 0.3 s before the loop point', () => {
    expect(WORDS_LOOP).toBe(LOOP_S);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(LOOP_S).toBeLessThanOrEqual(22.5);
    expect(TEMPO).toBe(1);
    expect(VOICE_TEMPO).toBeGreaterThanOrEqual(1.05);
    expect(VOICE_TEMPO).toBeLessThanOrEqual(1.13);
    const last = WORDS[WORDS.length - 1]!.end;
    expect(LOOP_S - last).toBeGreaterThan(0.2);
    expect(LOOP_S - last).toBeLessThan(0.5);
    for (let i = 0; i < WORDS.length; i++) {
      expect(WORDS[i]!.end).toBeGreaterThan(WORDS[i]!.start);
      expect(WORDS[i]!.end).toBeLessThanOrEqual(LOOP_S);
      if (i > 0) expect(WORDS[i]!.start).toBeGreaterThanOrEqual(WORDS[i - 1]!.start);
    }
  });

  it('ends mid-sentence so the loop finishes it: "…on a date… remember, / This tiny fish built THAT!"', () => {
    expect(WORDS.slice(-2).map((w) => w.text).join(' ')).toBe('date… remember,');
    expect(WORDS.slice(0, 5).map((w) => w.text).join(' ')).toBe('This tiny fish built THAT!');
  });

  it('opens on frame 1: the finished circle big, the tiny fish clearly in its middle, only the caption written', () => {
    for (let t = 0; t < CUTS.fish; t += FRAME) {
      expect(shotAt(t)).toBe('hook');
      expect(builtAt(t)).toBe(1);
      expect(clockAt(t)).toBeNull();
      expect(measureAt(t).line).toBe(0);
      expect(sizeAt(t).bracket).toBe(0);
      expect(creditAt(t, LOOP_S)).toBe(0);
    }
    const cam = camAt(0);
    // The circle (2000 units across) fills the width, inside the clear area top and bottom.
    const [l, r] = [toScreen(cam, -1000, 0), toScreen(cam, 1000, 0)];
    expect((r.x - l.x) / 1080).toBeGreaterThan(0.8);
    expect(l.x).toBeGreaterThan(0);
    expect(r.x).toBeLessThan(1080);
    expect(toScreen(cam, 0, -1000).y).toBeGreaterThan(270);
    expect(toScreen(cam, 0, 1000).y).toBeLessThan(1250);
    // The fish is small next to the circle (about a tenth) but still a hundred-odd pixels.
    expect(FISH_LEN * cam.z).toBeGreaterThan(80);
    expect(FISH_LEN * cam.z / (r.x - l.x)).toBeLessThan(0.13);
    expect(captionAt(0.3)!.words.map((w) => w.text).join(' ')).toBe('This tiny fish');
  });

  it('loops: the last frame is frame 1 again, same camera, same fish place and mood', () => {
    expect(shotAt(END)).toBe('date');
    const [a, b] = [camAt(0), camAt(END)];
    expect(b.z).toBeCloseTo(a.z, 2);
    expect(b.x).toBeCloseTo(a.x, 3);
    expect(b.y).toBeCloseTo(a.y, 3);
    const [f0, f1] = [fishAt(0), fishAt(END)];
    expect(f1.x).toBeCloseTo(f0.x, 1);
    expect(f1.y).toBeCloseTo(f0.y, 1);
    expect(dateOutfitAt(END)).toBe(0);
    expect(femaleAt(END)).toBeNull();
    for (let i = 0; i < EGGS; i++) expect(eggAt(END, i)).toBe(0);
    const [m0, m1] = [moodAt(0), moodAt(END)];
    for (const k of ['r', 'g', 'b', 'a', 'vignette'] as const) expect(m1[k], k).toBeCloseTo(m0[k], 3);
    expect(creditAt(END, LOOP_S)).toBe(0);
  });

  it('runs the beats in order, each cut in a pause between two words', () => {
    const order = ['fish', 'build', 'tired', 'floor', 'love', 'nest', 'date'] as const;
    let prev = 0;
    for (const s of order) {
      expect(CUTS[s]).toBeGreaterThan(prev);
      prev = CUTS[s];
      for (const w of WORDS) expect(CUTS[s] <= w.start + 0.02 || CUTS[s] >= w.end - 0.02, `${s} cuts "${w.text}"`).toBe(true);
    }
    expect(shotAt(AT.pufferfish + 0.3)).toBe('fish');
    expect(shotAt(AT.week)).toBe('build');
    expect(shotAt(AT.two)).toBe('measure');
    expect(shotAt(CUTS.tired + 0.2)).toBe('tired');
    expect(shotAt(AT.fins)).toBe('floor');
    expect(shotAt(AT.female)).toBe('love');
    expect(shotAt(AT.likes)).toBe('nest');
    expect(shotAt(AT.middle)).toBe('eggs');
    expect(shotAt(AT.date)).toBe('date');
    // A new mood every beat.
    const moods = [1, 4, 6, 9, 10.8, 12.5, 15, 17.5, 18.5, 20].map((t) => JSON.stringify(moodAt(t)));
    for (let i = 1; i < moods.length; i++) expect(moods[i]).not.toBe(moods[i - 1]);
  });

  it('puts every noun and number on screen as it is said', () => {
    // "five inches", "twelve centimeters": both labels up by the end of their words.
    expect(sizeAt(AT.five + 0.5).inches).toBe(1);
    expect(sizeAt(AT.twelve + 0.6).cm).toBe(1);
    // "about a week": the day counter runs from day 1 to day 7 while the circle is swept.
    expect(clockAt(AT.week - 0.3)!.day).toBe(1);
    expect(clockAt(7.5)!.day).toBe(7);
    expect(builtAt(AT.week)).toBeGreaterThan(0);
    expect(builtAt(AT.circle + 1)).toBe(1);
    // "six feet wide", "two meters": the measure and each label by the end of the word.
    expect(measureAt(AT.six + 0.7).line).toBe(1);
    expect(measureAt(AT.six + 0.7).feet).toBe(1);
    expect(measureAt(AT.two - 0.05).metres).toBe(0);
    expect(measureAt(AT.two + 0.3).metres).toBe(1);
    // "female", "eggs": she is there, then each egg pops in as it is laid.
    expect(femaleAt(AT.female + 0.5)).not.toBeNull();
    expect(eggAt(AT.eggs - 0.05, 0)).toBe(0);
    for (let i = 0; i < EGGS; i++) expect(eggAt(AT.middle + 0.4, i)).toBeCloseTo(1, 1);
    // "a date": the bow tie is on.
    expect(dateOutfitAt(AT.date)).toBe(1);
  });

  it('keeps text inside the area the apps leave clear, captions as short phrases, the credit from 40% to before the loop point', () => {
    for (const [k, v] of Object.entries(TEXT)) {
      expect(v.y - v.size * 0.75, k).toBeGreaterThanOrEqual(270);
      expect(v.y, k).toBeLessThanOrEqual(1250);
    }
    expect(CREDIT.y).toBeLessThan(1310);
    for (const l of LINES) {
      expect(l.words.length).toBeLessThanOrEqual(4);
      expect(l.words.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(18);
      expect(l.to).toBeGreaterThan(l.from);
    }
    expect(LINES[LINES.length - 1]!.to).toBe(LOOP_S);
    expect(creditAt(0.35 * LOOP_S, LOOP_S)).toBe(0);
    expect(creditAt(0.6 * LOOP_S, LOOP_S)).toBeGreaterThan(0.5);
    expect(creditAt(LOOP_S - 0.6, LOOP_S)).toBe(0);
  });

  it('has every sound inside the loop and quiet', () => {
    for (const c of SOUNDS) {
      expect(c.t).toBeGreaterThanOrEqual(0);
      expect(c.t).toBeLessThan(LOOP_S);
      expect(c.gain).toBeLessThanOrEqual(0.12);
    }
    expect(wrap(LOOP_S + 1)).toBeCloseTo(1, 6);
    expect(OVERVIEW).toBeLessThan(1);
  });
});
