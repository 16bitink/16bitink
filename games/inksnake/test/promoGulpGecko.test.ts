import { describe, expect, it } from 'vitest';
import { RAINFOREST_PREY } from '../src/logic/chapters/rainforestPrey';
import { boilAt } from '../dev/promo/sprites';
import { backdropShift, STRIP_W } from '../dev/promo/gulpgecko/backdrop';
import { GROW, toScreen, viewAt } from '../dev/promo/gulpgecko/camera';
import { geckoAt, snoutAt, toesStuck } from '../dev/promo/gulpgecko/geckoPose';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulpgecko/path';
import { GECKO_LEN, geckoBottom, geckoTop, LEGS } from '../dev/promo/gulpgecko/shape';
import {
  BITE_AT, drag, freeGape, FREE_AT, GULP_AT, headU, HEAVES, jawLen, jawsAt, LOOP_S, lumpSize, NECK_W, onlyTailLeft, POPS, RIM_0, rimOn, swellTop, wrap,
} from '../dev/promo/gulpgecko/story';
import { alarmAt, CAPTIONS, captionAlpha, CREDIT_TEXT, SCORE_TEXT, SOUNDS } from '../dev/promo/gulpgecko/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

/** The snake's head on screen. */
const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

describe('promo short: the paradise flying snake and the tokay gecko (no voice, InkSnake)', () => {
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
    expect(jawLen(END)).toBeCloseTo(jawLen(0), 3);
    const [j1, j2] = [jawsAt(END), jawsAt(0)];
    for (const key of ['tipTop', 'tipBottom', 'hingeTop', 'hingeBottom', 'reach'] as const) expect(j1[key], key).toBeCloseTo(j2[key], 0);
    expect(alarmAt(END)).toBeCloseTo(alarmAt(0), 3);
    expect(lumpSize(END)).toBe(0);
  });

  it('loops: the next tokay grips the branch where frame 1 finds the first, on screen, in the same pose', () => {
    const [g1, g0] = [geckoAt(END)!, geckoAt(0)!];
    const [p1, p0] = [toScreen(viewAt(END), snoutAt(g1)), toScreen(viewAt(0), snoutAt(g0))];
    expect(p1.x).toBeCloseTo(p0.x, 1);
    expect(p1.y).toBeCloseTo(p0.y, 1);
    expect(g1.alarm).toBe(g0.alarm);
    expect(g1.head).toBeCloseTo(g0.head, 3);
    expect(g1.tail).toBeCloseTo(g0.tail, 3);
    for (const leg of LEGS) {
      const [f1, f0] = [g1.feet[leg], g0.feet[leg]];
      expect(f1.at.a, leg).toBeCloseTo(f0.at.a, 1);
      expect(f1.at.h, leg).toBeCloseTo(f0.at.h, 1);
      expect(f1.lift, leg).toBeCloseTo(f0.lift, 3);
      expect(f1.splay, leg).toBeCloseTo(f0.splay, 3);
      f1.toes.forEach((k, i) => expect(k, `${leg} toe ${i}`).toBeCloseTo(f0.toes[i]!, 3));
    }
  });

  it('loops: the far forest slides one strip a loop and ends where it starts', () => {
    const [a, b] = [backdropShift(0), backdropShift(END)];
    expect(Math.abs(b.x - a.x)).toBeCloseTo(STRIP_W, 0);
    expect(b.y).toBeCloseTo(a.y, 1);
    expect(GROW).toBeGreaterThan(1);
  });

  it('never jumps: the head and camera move on smoothly, frame to frame, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(90);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(75);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(50);
      expect(Math.abs(jawLen(next) - jawLen(t)), `jaw length at ${t}`).toBeLessThan(15);
    }
  });

  it('the path repeats along the branch, moved by one drift; the jaws only ever walk on along the gecko', () => {
    const [a, b] = [pathAt(300), pathAt(300 + PERIOD)];
    expect(b.x - a.x).toBeCloseTo(DRIFT.x, 3);
    expect(b.y - a.y).toBeCloseTo(DRIFT.y, 3);
    for (const t of FRAMES.slice(1)) if (t < 6) expect(rimOn(t) + 1, `at ${t}`).toBeGreaterThan(rimOn(t - FRAME));
  });

  it('has no caption on frame 1; the first starts at 0.15 s or later', () => {
    for (const c of CAPTIONS) expect(captionAlpha(c, 0), c.text).toBe(0);
    expect(Math.min(...CAPTIONS.map((c) => c.from))).toBeGreaterThanOrEqual(0.15);
    for (const c of CAPTIONS) expect(captionAlpha(c, END), c.text).toBe(0);
  });

  it('keeps every line of text inside the clear area, y 270..1250', () => {
    for (const c of CAPTIONS) {
      expect(c.y - c.size * 0.8, c.text).toBeGreaterThanOrEqual(270);
      expect(c.y + c.size * 0.3, c.text).toBeLessThanOrEqual(1250);
    }
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
  });

  it('says the three lines at their beats, one at a time, and scores the game’s 30', () => {
    expect(CAPTIONS.map((c) => c.text)).toEqual(['that’s a whole gecko', 'how did THAT fit', 'it held ON though']);
    expect(CAPTIONS[1]!.from).toBeGreaterThanOrEqual(GULP_AT);
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length, `at ${t}`).toBeLessThanOrEqual(1);
    expect(SCORE_TEXT).toBe(`+${RAINFOREST_PREY.tokay!.points}`);
  });

  it('frame 1: the jaws gape round its head, every toe still stuck to the bark', () => {
    expect(jawsAt(0).tipTop).toBeGreaterThan(geckoTop(RIM_0) + 80);
    expect(jawsAt(0).tipBottom).toBeGreaterThan(geckoBottom(RIM_0));
    expect(toesStuck(0)).toBe(20);
    expect(toesStuck(END)).toBe(20);
  });

  it('it holds on: dragged while its feet stay put, then the toes peel off one by one, front feet first', () => {
    expect(drag(1.45)).toBeGreaterThan(25);
    expect(rimOn(HEAVES[0] - 0.05)).toBeLessThan(rimOn(BITE_AT) + 10);
    // Toe by toe: never two of one foot at once.
    for (const times of Object.values(POPS)) for (let i = 1; i < times.length; i++) expect(times[i]! - times[i - 1]!).toBeGreaterThan(0.05);
    expect(Math.max(...POPS.foreNear)).toBeLessThan(FREE_AT.foreNear);
    expect(Math.max(...POPS.hindNear)).toBeLessThan(FREE_AT.hindNear);
    expect(FREE_AT.foreNear).toBeLessThan(Math.min(...POPS.hindNear));
    expect(toesStuck(1.4)).toBe(20);
    expect(toesStuck(1.62)).toBeLessThan(20);
    expect(toesStuck(2.2)).toBe(10);
    expect(toesStuck(3)).toBe(0);
  });

  it('then goes in head first, the tail last, and leaves a lump twice the neck', () => {
    expect(rimOn(HEAVES[2] + 0.4)).toBeGreaterThan(450);
    expect(onlyTailLeft(4.3)).toBe(true);
    expect(onlyTailLeft(2)).toBe(false);
    expect(geckoAt(4.3)!.tail).toBeGreaterThan(0.3);
    expect(geckoAt(5)).toBeNull();
    expect(rimOn(GULP_AT + 0.1)).toBeGreaterThan(GECKO_LEN);
    expect(lumpSize(GULP_AT + 1)).toBeGreaterThan(0.9);
    expect(swellTop(320, 1) * 2).toBeGreaterThan(2 * NECK_W);
    expect(freeGape(6.5).top).toBe(0);
  });

  it('uses the game’s own sound effects, on the loop, with a pop for every toe', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'swallow' && s.t === GULP_AT)).toBe(true);
    const pops = SOUNDS.filter((s) => s.id === 'plop').length;
    expect(pops).toBe(20);
  });
});
