import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulphen/path';
import { gritAt, onlyTailLeft, swAt, swSpine } from '../dev/promo/gulprattle/meal';
import { RATTLE_A, SW_LEN, swHalf } from '../dev/promo/gulprattle/profile';
import {
  alarmAt, BITE_AT, BUZZES, GRIP, gripAt, insideShown, CAPTIONS, captionAlpha, CREDIT_TEXT, freeGape, groundAt, GULP_AT, headU, HEAVES, jawsAt, LOOP_S, lumpSize, mealRim, muffledAt, NECK_W, RATTLES,
  rattleAt, RIM_0, RIM_FULL, SOUNDS, sideView, SPOT_AT, swell, swPlaceAt, thrashAt, toScreen, viewAt, wrap,
} from '../dev/promo/gulprattle/story';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

describe('promo short: the kingsnake and the sidewinder (no voice, InkSnake)', () => {
  it('is 12 s, a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(12);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the last frame runs into frame 1 on screen', () => {
    const [a, b] = [headOnScreen(END), headOnScreen(0)];
    expect(a.x).toBeCloseTo(b.x, 1);
    expect(a.y).toBeCloseTo(b.y, 1);
    expect(viewAt(END).zoom).toBeCloseTo(viewAt(0).zoom, 4);
    expect(headU(END) - PERIOD).toBeCloseTo(headU(0), 1);
    const [j1, j2] = [jawsAt(END), jawsAt(0)];
    for (const key of ['tipTop', 'tipBottom', 'hingeTop', 'hingeBottom', 'reach'] as const) expect(j1[key], key).toBeCloseTo(j2[key], 0);
    expect(sideView(END)).toBe(1);
    expect(sideView(0)).toBe(1);
    expect(alarmAt(END)).toBeCloseTo(alarmAt(0), 3);
    expect(lumpSize(END)).toBe(0);
    expect(rattleAt(END)).toBeCloseTo(rattleAt(0), 6);
    expect(thrashAt(END)).toBeCloseTo(thrashAt(0), 3);
  });

  it('loops: the next sidewinder lies where frame 1 finds the sidewinder, on screen, in the same pose', () => {
    const [p1, p0] = [swAt(END)!, swAt(0)!];
    expect(p1.tipU - PERIOD).toBeCloseTo(p0.tipU, 1);
    expect(p1.rim).toBeCloseTo(p0.rim, 1);
    expect(p1.lift).toBeCloseTo(p0.lift, 1);
    expect(p1.eye).toBe(p0.eye);
    expect(p1.alpha).toBe(1);
    const [s1, s0] = [swSpine(p1), swSpine(p0)];
    for (const a of [0, 400, 1000, SW_LEN]) {
      const [q1, q0] = [s1.find((q) => q.a >= a)!, s0.find((q) => q.a >= a)!];
      const [o1, o0] = [toScreen(viewAt(END), q1), toScreen(viewAt(0), q0)];
      expect(o1.x, `x at ${a}`).toBeCloseTo(o0.x, 0);
      expect(o1.y, `y at ${a}`).toBeCloseTo(o0.y, 0);
    }
  });

  it('loops: the ground ends as it starts, the shifted copy faded right in', () => {
    const [[a0], [, b1]] = [groundAt(0), groundAt(END)];
    expect(a0.alpha).toBe(1);
    expect(b1.alpha).toBeCloseTo(1, 6);
    expect(groundAt(0)[1].alpha).toBe(0);
    expect(b1.zoom).toBeCloseTo(a0.zoom, 3);
    expect(b1.x).toBeCloseTo(a0.x, 0);
    expect(b1.y).toBeCloseTo(a0.y, 0);
  });

  it('never jumps: the head, the camera and the sidewinder move on smoothly, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(90);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(60);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(50);
      const [p, q] = [swAt(t), swAt(next)];
      if (p && q && next > t) expect(Math.abs(q.rim - p.rim), `sidewinder at ${t}`).toBeLessThan(60);
    }
  });

  it('keeps the sidewinder’s body in one piece as it thrashes: no step between neighbouring spine points', () => {
    for (const t of [0, 0.3, 1, 1.5, 2.2, 3.3, 9, 11.5, END]) {
      const p = swAt(t);
      if (!p) continue;
      const s = swSpine(p);
      for (let i = 1; i < s.length; i++) expect(Math.hypot(s[i]!.x - s[i - 1]!.x, s[i]!.y - s[i - 1]!.y), `at ${t}, a ${s[i]!.a}`).toBeLessThan(14);
    }
  });

  it('crawls forward only: the path repeats, moved by one drift', () => {
    const [a, b] = [pathAt(300), pathAt(300 + PERIOD)];
    expect(b.x - a.x).toBeCloseTo(DRIFT.x, 3);
    expect(b.y - a.y).toBeCloseTo(DRIFT.y, 3);
    for (const t of FRAMES.slice(1)) expect(headU(t) + 12).toBeGreaterThan(headU(t - FRAME));
  });

  it('has no caption on frame 1; the first starts at 0.15 s or later', () => {
    for (const c of CAPTIONS) expect(captionAlpha(c, 0), c.text).toBe(0);
    expect(Math.min(...CAPTIONS.map((c) => c.from))).toBeGreaterThanOrEqual(0.15);
    for (const c of CAPTIONS) expect(captionAlpha(c, END), c.text).toBe(0);
  });

  it('keeps every line of text inside the clear area, y 270..1250, and narrow enough for the frame', () => {
    for (const c of CAPTIONS) {
      expect(c.y - c.size * 0.8, c.text).toBeGreaterThanOrEqual(270);
      expect(c.y + c.size * 0.3, c.text).toBeLessThanOrEqual(1250);
      expect(c.text.length * c.size * 0.38, c.text).toBeLessThan(1000);
    }
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
  });

  it('says the four lines at their beats, one at a time; no score, since the game gives none', () => {
    expect(CAPTIONS.map((c) => c.text)).toEqual(['that’s a whole rattlesnake', 'venom? no thanks', 'how did THAT fit', 'it’s still rattling…']);
    expect(CAPTIONS[2]!.from).toBeGreaterThanOrEqual(GULP_AT);
    const still = CAPTIONS[3]!;
    expect(BUZZES.some(([a, d]) => a < still.to && a + d > still.from)).toBe(true);
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length, `at ${t}`).toBeLessThanOrEqual(1);
  });

  it('swallows the sidewinder as the beats say: snout in the jaws, hauled in, only the tail, the rattle last, then gone', () => {
    expect(mealRim(0)).toBe(RIM_0);
    expect(freeGape(0)).toBe(0);
    // Frame 1: the lips clamped onto the snout, a third of the gape that would only ring it, the pink inside hidden.
    expect(jawsAt(0).tipTop).toBeCloseTo(GRIP * (swHalf(RIM_0) + 8), 0);
    expect(jawsAt(0).tipTop).toBeLessThan(swHalf(RIM_0) * 0.5);
    expect(insideShown(0)).toBe(0);
    expect(gripAt(2)).toBe(1);
    expect(insideShown(2)).toBe(1);
    expect(insideShown(LOOP_S - 0.4)).toBe(1);
    expect(headU(BITE_AT)).toBeGreaterThan(headU(0));
    for (const h of HEAVES) expect(mealRim(h + 0.5)).toBeGreaterThan(mealRim(h - 0.05) + 100);
    expect(onlyTailLeft(4.3)).toBe(true);
    expect(onlyTailLeft(2)).toBe(false);
    expect(mealRim(GULP_AT - 0.1)).toBeLessThan(SW_LEN);
    expect(mealRim(GULP_AT - 0.1)).toBeGreaterThan(RATTLE_A - 120);
    expect(swAt(4.3)!.curl).toBeGreaterThan(0.5);
    expect(swAt(5)).toBeNull();
    expect(mealRim(GULP_AT + 0.3)).toBe(RIM_FULL);
    expect(lumpSize(GULP_AT + 1)).toBeGreaterThan(0.9);
    expect(freeGape(6.5)).toBe(0);
  });

  it('rattles the whole way down, then muffled from inside the lump, then the next one from its "!" over the seam', () => {
    for (const t of [0, 1, 2.5, 4, GULP_AT - 0.05]) expect(rattleAt(t), `at ${t}`).toBe(1);
    for (const t of [GULP_AT + 0.1, 7, 10]) expect(rattleAt(t), `at ${t}`).toBe(0);
    expect(rattleAt(SPOT_AT + 0.2)).toBe(1);
    for (const [a, d] of BUZZES) expect(muffledAt(a + d / 2)).toBe(1);
    expect(muffledAt(2)).toBe(0);
    for (const [a, d] of BUZZES) expect(lumpSize(a + d)).toBeGreaterThan(0.2);
    const loud = RATTLES.find((r) => !r.muffled)!;
    expect(loud.t).toBeCloseTo(SPOT_AT, 6);
    expect(loud.t + loud.dur - LOOP_S).toBeLessThan(GULP_AT);
    expect(loud.t + loud.dur - LOOP_S).toBeGreaterThan(GULP_AT - 0.2);
  });

  it('makes a long lump about 1.3 times the neck, tapering at both ends', () => {
    const t = 5.3;
    const depth = (d: number): number => swell(swPlaceAt(mealRim(t), d), lumpSize(t)) / (NECK_W / 2);
    const ds = Array.from({ length: 400 }, (_, i) => i * 5);
    const peak = Math.max(...ds.map(depth));
    expect(peak).toBeGreaterThan(1.2);
    expect(peak).toBeLessThan(1.55);
    expect(depth(250)).toBeLessThan(1.1);
    expect(depth(1700)).toBeLessThan(1.05);
    const deep = Array.from({ length: SW_LEN }, (_, a) => swHalf(a)).filter((h) => h > NECK_W / 2);
    expect(deep.length).toBeGreaterThan(900);
  });

  it('kicks up sand on the heaves and the gulp only', () => {
    expect(gritAt(HEAVES[1] + 0.3).length).toBeGreaterThan(1);
    expect(gritAt(GULP_AT + 0.2).length).toBeGreaterThan(1);
    expect(gritAt(0).length).toBe(0);
    expect(gritAt(8).length).toBe(0);
  });

  it('uses the game’s own sound effects, on the loop', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'swallow' && s.t === GULP_AT)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'strike')).toBe(true);
  });
});
