import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { VIDEO } from '../dev/promo/short';
import { GROW, groundAt, toScreen, viewAt } from '../dev/promo/gulphornbill/camera';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulphornbill/path';
import { hornbillAt } from '../dev/promo/gulphornbill/pose';
import { hbBottom, hbTop, MEAL_LEN, PER } from '../dev/promo/gulphornbill/shape';
import {
  BITE_AT, GULP_AT, headU, HEAVES, jawsAt, LOOP_S, lumpSize, mealRim, NECK_W, onlyBillLeft, RIM_0, RIM_FULL, seam, sideView, SLURP_AT, snakeEye, STRIKE_AT, wrap,
} from '../dev/promo/gulphornbill/story';
import { alarmAt, CAPTIONS, captionAlpha, CREDIT_TEXT, FACT_LINES, SOUNDS } from '../dev/promo/gulphornbill/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

describe('promo short: the Burmese python and the rhinoceros hornbill (no voice, InkSnake)', () => {
  it('is 12 s, a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(12);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the last frame runs into frame 1 on screen (head, jaws, the python still on its strike)', () => {
    const [a, b] = [headOnScreen(END), headOnScreen(0)];
    expect(a.x).toBeCloseTo(b.x, 1);
    expect(a.y).toBeCloseTo(b.y, 1);
    expect(viewAt(END).zoom).toBeCloseTo(viewAt(0).zoom, 4);
    expect(headU(END) - PERIOD).toBeCloseTo(headU(0), 1);
    const [j1, j2] = [jawsAt(END), jawsAt(0)];
    for (const key of ['tipTop', 'tipBottom', 'hingeTop', 'hingeBottom', 'reach'] as const) expect(j1[key], key).toBeCloseTo(j2[key], 0);
    expect(sideView(END)).toBe(1);
    expect(sideView(0)).toBe(1);
    expect(snakeEye(END)).toBe(snakeEye(0));
    expect(lumpSize(END)).toBe(0);
  });

  it('loops: the next hornbill hangs where frame 1 finds the first, wings out, tail in the jaws, on screen, in the same pose', () => {
    const [b1, b0] = [hornbillAt(END)!, hornbillAt(0)!];
    expect(['fly0', 'fly1']).toContain(b1.sprite);
    expect(['fly0', 'fly1']).toContain(b0.sprite);
    expect(b1.tilt).toBeCloseTo(b0.tilt, 6);
    expect(b1.lifted).toBeCloseTo(b0.lifted, 1);
    expect(b1.rock).toBeCloseTo(b0.rock, 1);
    expect(b1.jerk).toBeCloseTo(b0.jerk, 0);
    expect(b1.alarm).toBe(true);
    expect(b0.alarm).toBe(true);
    for (const a of [0, 500, MEAL_LEN]) {
      const [p1, p0] = [toScreen(viewAt(END), { x: b1.x - a * Math.cos(b1.tilt), y: b1.y + a * Math.sin(b1.tilt) }), toScreen(viewAt(0), { x: b0.x - a * Math.cos(b0.tilt), y: b0.y + a * Math.sin(b0.tilt) })];
      expect(p1.x, `x at ${a}`).toBeCloseTo(p0.x, 0);
      expect(p1.y, `y at ${a}`).toBeCloseTo(p0.y, 0);
    }
    expect(alarmAt(END)).toBeCloseTo(alarmAt(0), 3);
    expect(b0.x).toBe(0);
    expect(b1.x).toBe(DRIFT.x);
  });

  it('loops: the ground ends as it starts, the bigger copy faded right in', () => {
    const [[a0], [, b1]] = [groundAt(0), groundAt(END)];
    expect(a0.alpha).toBe(1);
    expect(b1.alpha).toBeCloseTo(1, 6);
    expect(groundAt(0)[1].alpha).toBe(0);
    expect(b1.zoom).toBeCloseTo(a0.zoom, 3);
    expect(b1.x).toBeCloseTo(a0.x, 0);
    expect(b1.y).toBeCloseTo(a0.y, 0);
    expect(GROW).toBeGreaterThan(1);
  });

  it('never jumps: the head, the camera and the jaws move on smoothly, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(90);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(70);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(60);
    }
  });

  it('keeps the whole bird on screen on frame 1: bill tip, wings and tail', () => {
    const b = hornbillAt(0)!;
    const v = viewAt(0);
    for (const [a, h] of [[0, 0], [MEAL_LEN, 0], [500, 480], [500, -480]] as const) {
      const p = toScreen(v, { x: b.x - a * Math.cos(b.tilt) - h * Math.sin(b.tilt), y: b.y + a * Math.sin(b.tilt) - h * Math.cos(b.tilt) });
      expect(p.x, `x at ${a},${h}`).toBeGreaterThan(0);
      expect(p.x, `x at ${a},${h}`).toBeLessThan(VIDEO.width);
    }
  });

  it('draws a meal far too big for the snake: its body wider than the neck, the head and casque nearly as wide', () => {
    const widest = Math.max(...Array.from({ length: Math.round(MEAL_LEN) }, (_, a) => hbTop(a) + hbBottom(a)));
    const casque = hbTop(0.82 * MEAL_LEN) + hbBottom(0.82 * MEAL_LEN);
    expect(widest).toBeGreaterThan(1.6 * NECK_W);
    expect(casque).toBeGreaterThan(0.9 * NECK_W);
    expect(MEAL_LEN).toBeGreaterThan(5 * NECK_W);
    expect(PER).toBeGreaterThan(0);
  });

  it('has "fits or not?" on frame 1 and at the seam; no other caption there', () => {
    const fits = CAPTIONS.find((c) => c.text === 'fits or not?')!;
    expect(captionAlpha(fits, 0)).toBeGreaterThan(0.9);
    expect(captionAlpha(fits, END)).toBeGreaterThan(0.9);
    for (const c of CAPTIONS.filter((x) => x !== fits)) {
      expect(captionAlpha(c, 0), c.text).toBe(0);
      expect(captionAlpha(c, END), c.text).toBe(0);
    }
  });

  it('keeps every line of text inside the clear area, y 270..1250', () => {
    for (const c of CAPTIONS) {
      expect(c.y - c.size * 0.8, c.text).toBeGreaterThanOrEqual(270);
      expect(c.y + c.size * 0.3, c.text).toBeLessThanOrEqual(1250);
      expect(c.text.length * c.size * 0.37, c.text).toBeLessThan(1000);
    }
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
  });

  it('says its lines at their beats, one at a time, the fact true and without a teaser', () => {
    expect(CAPTIONS.map((c) => c.text)).toEqual(['fits or not?', 'that’s a whole HORNBILL', 'how did THAT fit', ...FACT_LINES]);
    expect(CAPTIONS[2]!.from).toBeGreaterThanOrEqual(GULP_AT);
    expect(FACT_LINES.join(' ')).toBe('female hornbills seal themselves in a tree hole with mud to nest');
    for (const c of CAPTIONS) expect(c.text, c.text).not.toMatch(/wait|stay|remember|hold on/i);
    const live = (t: number): number => CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length;
    for (const t of FRAMES) expect(live(t), `at ${t}`).toBeLessThanOrEqual(2);
    for (const t of FRAMES.filter((x) => x > 1.5 && x < 7.3)) expect(live(t), `at ${t}`).toBeLessThanOrEqual(1);
  });

  it('swallows the bird as the beats say: tail in the jaws, hauled in, the head and casque, the bill last, then gone', () => {
    expect(mealRim(0)).toBe(RIM_0);
    expect(hornbillAt(0)!.sprite === 'fly0' || hornbillAt(0)!.sprite === 'fly1').toBe(true);
    expect(headU(BITE_AT)).toBeGreaterThan(headU(0));
    for (const h of HEAVES) expect(mealRim(h + 0.5)).toBeGreaterThan(mealRim(h - 0.05) + 80);
    expect(hornbillAt(2.5)!.sprite).toBe('stand');
    expect(onlyBillLeft(SLURP_AT)).toBe(true);
    expect(onlyBillLeft(2)).toBe(false);
    for (let t = SLURP_AT; t < GULP_AT - 0.02; t += FRAME) expect(headU(t + FRAME)).toBeGreaterThanOrEqual(headU(t));
    expect(hornbillAt(5)).toBeNull();
    expect(mealRim(GULP_AT + 0.3)).toBe(RIM_FULL);
    expect(RIM_FULL).toBeGreaterThan(MEAL_LEN);
    expect(lumpSize(GULP_AT + 1)).toBeGreaterThan(0.9);
    expect(lumpSize(10)).toBe(0);
  });

  it('brings the next hornbill in, pecking in the leaf litter, then it hears the python, hops, and is seized', () => {
    expect(hornbillAt(7.9)).toBeNull();
    expect(hornbillAt(8.1)!.sprite).toBe('stand');
    expect(hornbillAt(SPOT_AT_PLUS)!.sprite).toBe('hop');
    expect(alarmAt(SPOT_AT_PLUS)).toBeGreaterThan(0.9);
    expect(alarmAt(10)).toBe(0);
    expect(seam(STRIKE_AT)).toBeLessThan(0);
  });

  it('plays the game’s own sounds inside the loop, the strike and the swallow on their beats', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'strike' && Math.abs(s.t - STRIKE_AT) < 1e-9)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'swallow' && Math.abs(s.t - GULP_AT) < 1e-9)).toBe(true);
  });
});

const SPOT_AT_PLUS = 11.45;
