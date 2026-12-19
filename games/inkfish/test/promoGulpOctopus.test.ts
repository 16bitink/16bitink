import { describe, expect, it } from 'vitest';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { SOUNDS } from '../dev/promo/gulpoctopus/sounds';
import {
  alarmAt, bulgeAt, GONE_AT, grouperAt, grouperBelly, grouperJaw, GULP_AT, INK_AT, inkSince, LOOP_S, octoAt, octoVisible, POKE_AT, POUR_AT, pokeAt, SETTLE_AT, wrap,
} from '../dev/promo/gulpoctopus/story';
import { captionAlpha, CAPTIONS, FACT } from '../dev/promo/gulpoctopus/words';

const END = LOOP_S - 1e-6;
const SLIT = { x: 500, y: 1000 };

describe('promo short: fits or not? (grouper and octopus)', () => {
  it('has a loop of whole video frames and whole line-boil cycles', () => {
    expect(LOOP_S * 30).toBeCloseTo(Math.round(LOOP_S * 30), 9);
    expect((LOOP_S * BOIL_FPS) / BOIL_FRAMES).toBeCloseTo(Math.round((LOOP_S * BOIL_FPS) / BOIL_FRAMES), 9);
  });

  it('loops: the last frame matches frame 1 (grouper, jaw, octopus, belly, caption)', () => {
    const [a, b] = [grouperAt(0), grouperAt(END)];
    expect(b.x).toBeCloseTo(a.x, 2);
    expect(b.y).toBeCloseTo(a.y, 1);
    expect(b.tilt).toBeCloseTo(a.tilt, 3);
    expect(Math.cos(b.beat)).toBeCloseTo(Math.cos(a.beat), 3);
    expect(grouperJaw(END)).toBeCloseTo(grouperJaw(0), 3);
    expect(grouperBelly(END).size).toBe(0);
    expect(grouperBelly(0).size).toBe(0);
    const [o0, o1] = [octoAt(0, SLIT), octoAt(END, SLIT)];
    expect(o0.mode).toBe('float');
    expect(o1.mode).toBe('back');
    for (const k of ['x', 'y', 'scale', 'angle', 'reach', 'gazeX', 'brow', 'flush'] as const) expect(o1[k]).toBeCloseTo(o0[k], 1);
    expect(alarmAt(END)).toBeCloseTo(alarmAt(0), 2);
    const fits = CAPTIONS.find((c) => c.text === 'fits or not?')!;
    expect(captionAlpha(fits, END)).toBeCloseTo(captionAlpha(fits, 0), 1);
    expect(captionAlpha(fits, 0)).toBe(1);
  });

  it('frame 1 shows both animals and the caption, and the octopus is not yet near the mouth', () => {
    expect(octoVisible(0)).toBe(true);
    expect(octoAt(0, SLIT).x).toBeGreaterThan(grouperAt(0).x + 380);
    expect(CAPTIONS.some((c) => c.text === 'fits or not?' && captionAlpha(c, 0) === 1)).toBe(true);
  });

  it('swallows it whole, then it leaves by the gill slit, inks, and jets off', () => {
    expect(octoAt(GULP_AT + 0.5, SLIT).mode).toBe('inside');
    expect(octoVisible(GULP_AT + 0.5)).toBe(false);
    expect(bulgeAt(GULP_AT + 1.5)).toBe(1);
    expect(bulgeAt(0)).toBe(0);
    expect(pokeAt(POKE_AT + 1)).toBeGreaterThan(0.5);
    const pour = octoAt(POUR_AT + 0.5, SLIT);
    expect(pour.mode).toBe('pour');
    expect(Math.hypot(pour.x - SLIT.x, pour.y - SLIT.y)).toBeLessThan(250);
    expect(inkSince(INK_AT)).toBe(0);
    expect(octoAt(INK_AT + 0.6, SLIT).mode).toBe('jet');
    expect(octoAt(GONE_AT + 0.1, SLIT).mode).toBe('gone');
    expect(octoAt(SETTLE_AT + 0.5, SLIT).mode).toBe('back');
  });

  it('the belly is full while it is inside and empty once it is out', () => {
    expect(grouperBelly(GULP_AT + 1).size).toBeGreaterThan(0.1);
    expect(grouperBelly(POUR_AT + 2.5).size).toBe(0);
  });

  it('the jaws are shut on the gulp and open for the strike', () => {
    expect(grouperJaw(GULP_AT + 0.3)).toBeLessThan(0.2);
    expect(grouperJaw(2.2)).toBeGreaterThan(0.8);
  });

  it('carries one fact line, with no teaser lines', () => {
    expect(FACT).toBe('An octopus can squeeze through any gap bigger than its beak.');
    const all = CAPTIONS.map((c) => c.text.replace(/\n/g, ' ')).join(' | ').toLowerCase();
    expect(all).toContain('squeeze through any gap bigger than its beak');
    for (const banned of ['wait for it', 'stay to the end', 'remember', 'hold on']) expect(all).not.toContain(banned);
  });

  it('keeps its captions in the safe area and its sound cues inside the loop', () => {
    for (const c of CAPTIONS) {
      expect(c.y).toBeGreaterThan(270);
      expect(c.y + c.text.split('\n').length * c.size * 1.02).toBeLessThan(1250);
    }
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(wrap(LOOP_S + 1)).toBeCloseTo(1, 9);
  });
});
