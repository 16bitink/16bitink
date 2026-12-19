import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { pythonAt } from '../dev/promo/gulpbadger/python';
import {
  badgerAt, BADGER_X, CLOSE_AT, CONTACT_AT, GONE_AT, headPose, headTurn, insAt, LANE_Y, LIP_REST, lipAt, LOOP_S, BACK_OUT_AT, MAX_INS, POP_AT, RETURN_AT, STAND_AT, tongue, wrap,
} from '../dev/promo/gulpbadger/story';
import { CAPTIONS, captionAlpha, CREDIT_TEXT, puzzleAt, SOUNDS } from '../dev/promo/gulpbadger/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

describe('promo short: the rock python and the honey badger (no voice, InkSnake)', () => {
  it('is 18 s, a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(18);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the badger trots back to its frame-1 spot, facing the python, in the same pose', () => {
    const [a, b] = [badgerAt(END), badgerAt(0)];
    expect(a.x).toBeCloseTo(b.x, 1);
    expect(a.y).toBeCloseTo(b.y, 1);
    expect(a.rot).toBeCloseTo(b.rot, 3);
    expect(a.pose).toBe(b.pose);
    expect(a.stretch).toBe(b.stretch);
    expect(b.x).toBe(BADGER_X);
    expect(b.y).toBe(LANE_Y);
  });

  it('loops: the python ends on frame 1: head up, mouth shut, lip at rest, nothing inside', () => {
    const [a, b] = [pythonAt(END), pythonAt(0)];
    expect(a.pose).toBe('shut');
    expect(b.pose).toBe('shut');
    expect(lipAt(END)).toBeCloseTo(LIP_REST, 3);
    expect(lipAt(0)).toBeCloseTo(LIP_REST, 3);
    expect(a.origin.x).toBeCloseTo(b.origin.x, 1);
    expect(a.origin.y).toBeCloseTo(b.origin.y, 1);
    expect(a.heading).toBeCloseTo(b.heading, 3);
    expect(headTurn(END)).toBeCloseTo(0, 9);
    expect(insAt(END)).toBe(0);
    expect(insAt(0)).toBe(0);
    expect(tongue(END)).toBe(0);
    expect(a.widths.every((w, i) => Math.abs(w - b.widths[i]!) < 1e-6)).toBe(true);
  });

  it('shows "fits or not?" on frame 1 and on the last frame, and nothing else then', () => {
    expect(captionAlpha(CAPTIONS[0]!, 0)).toBe(1);
    expect(captionAlpha(CAPTIONS[0]!, END)).toBe(1);
    for (const c of CAPTIONS.slice(1)) {
      expect(captionAlpha(c, 0), c.lines[0]).toBe(0);
      expect(captionAlpha(c, END), c.lines[0]).toBe(0);
    }
    expect(CAPTIONS[0]!.lines).toEqual(['fits or not?']);
  });

  it('never jumps: the badger and the python’s lip move on smoothly, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [badgerAt(t), badgerAt(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `badger at ${t}`).toBeLessThan(60);
      expect(Math.abs(lipAt(next) - lipAt(t)), `lip at ${t}`).toBeLessThan(40);
    }
  });

  it('the python strikes, takes the badger’s head and shoulders, the bulge starts', () => {
    expect(headPose(0)).toBe('shut');
    expect(headPose(CONTACT_AT + 0.5)).toBe('open');
    expect(insAt(CONTACT_AT - 0.1)).toBe(0);
    expect(insAt(4.6)).toBeGreaterThan(0.6 * MAX_INS);
    const wide = Math.max(...pythonAt(4.6).widths);
    const base = pythonAt(0).widths[40]!;
    expect(wide).toBeGreaterThan(2 * base);
  });

  it('then the badger gets out: backs out, a pop on POP_AT, the python left gaping with a "?"', () => {
    expect(insAt(POP_AT - 0.5)).toBeGreaterThan(40);
    expect(insAt(POP_AT + 0.01)).toBe(0);
    for (let t = BACK_OUT_AT; t < POP_AT; t += FRAME) expect(insAt(t + FRAME)).toBeLessThanOrEqual(insAt(t) + 12);
    expect(headPose(POP_AT + 1)).toBe('open');
    expect(headPose(CLOSE_AT + 1)).toBe('shut');
    expect(puzzleAt(POP_AT + 1.5)).not.toBeNull();
    expect(puzzleAt(POP_AT)).toBeNull();
  });

  it('the badger then trots off to the right, out of frame, and later in again from the right', () => {
    expect(badgerAt(GONE_AT).x).toBeGreaterThan(1300);
    expect(badgerAt(GONE_AT).rot).toBe(0);
    expect(badgerAt(RETURN_AT + 0.01).x).toBeGreaterThan(1300);
    expect(badgerAt(RETURN_AT + 1).x).toBeLessThan(badgerAt(RETURN_AT + 0.5).x);
    expect(badgerAt(STAND_AT).x).toBeCloseTo(BADGER_X, 3);
  });

  it('keeps every line of text inside the clear area, y 270..1250', () => {
    for (const c of CAPTIONS) {
      expect(c.y - c.size * 0.8, c.lines[0]).toBeGreaterThanOrEqual(270);
      expect(c.y + (c.lines.length - 1) * c.size * 1.1 + c.size * 0.3, c.lines[0]).toBeLessThanOrEqual(900);
      for (const l of c.lines) expect(l.length * c.size * 0.37, l).toBeLessThan(1000);
    }
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
  });

  it('has no teaser lines, and the fact line (Begg et al. 2003: Kalahari honey badgers eat puff adders and Cape cobras)', () => {
    const text = CAPTIONS.flatMap((c) => c.lines).join(' ').toLowerCase();
    for (const bad of ['wait for', 'stay to', 'remember', 'hold on']) expect(text).not.toContain(bad);
    expect(text).toContain('honey badgers hunt snakes');
    expect(text).toContain('puff adders');
  });

  it('shows one caption at a time', () => {
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length, `at ${t}`).toBeLessThanOrEqual(2);
  });

  it('plays the game’s own sounds inside the loop', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'strike')).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'swallow')).toBe(true);
  });
});
