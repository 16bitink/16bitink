import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import {
  ARRIVE_AT, ballLocal, camX, CONTACT_AT, flightAt, headD, HEAVES, hogAt, LOOP_S, nextHogAt, NOPE_AT, pyPose, SPIT_AT, SPOT, shake, tongue, UNROLL_AT, wrap,
} from '../dev/promo/gulphedgehog/story';
import { pythonShape } from '../dev/promo/gulphedgehog/python';
import { CAPTIONS, captionAlpha, CREDIT_TEXT, SOUNDS } from '../dev/promo/gulphedgehog/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

describe('promo short: the rock python and the hedgehog (no voice, InkSnake)', () => {
  it('is a multiple of 1.5 s, so the line boil loops too, and 20–30 s long', () => {
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(LOOP_S).toBeGreaterThanOrEqual(20);
    expect(LOOP_S).toBeLessThanOrEqual(30);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the last frame is frame 1 (python, jaws, hedgehog, question)', () => {
    expect(headD(END)).toBeCloseTo(headD(0), 3);
    expect(shake(END)).toBe(shake(0));
    expect(pyPose(END)).toBe('shut');
    expect(pyPose(0)).toBe('shut');
    expect(camX(END)).toBeCloseTo(camX(0), 6);
    expect(tongue(END)).toBe(0);
    const [a, b] = [pythonShape(END), pythonShape(0)];
    expect(a.head.x).toBeCloseTo(b.head.x, 3);
    expect(a.head.y).toBeCloseTo(b.head.y, 3);
    const [h1, h0] = [nextHogAt(END)!, hogAt(0)!];
    for (const key of ['x', 'y', 'facing', 'ball', 'spin', 'step', 'squash', 'lift', 'tilt'] as const) expect(h1[key], key).toBeCloseTo(h0[key], 6);
    const q = CAPTIONS.filter((c) => c.lines[0] === 'fits or not?');
    expect(q.map((c) => captionAlpha(c, 0))).toContain(1);
    expect(q.map((c) => captionAlpha(c, END))).toContain(1);
  });

  it('puts the hedgehog at its spot and the next one back there before the loop ends', () => {
    expect(hogAt(0)).toMatchObject({ x: SPOT.x, y: SPOT.y });
    expect(nextHogAt(ARRIVE_AT + 0.5)).toMatchObject({ x: SPOT.x, y: SPOT.y });
    expect(hogAt(13.5)).toBeNull();
  });

  it('never jumps: the head, the hedgehogs and the ball move on smoothly, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      if (next < t) continue;
      expect(Math.abs(headD(next) - headD(t)), `head at ${t}`).toBeLessThan(80);
      const [p, q] = [hogAt(t), hogAt(next)];
      if (p && q) {
        expect(Math.hypot(q.x - p.x, q.y - p.y), `hog at ${t}`).toBeLessThan(40);
        expect(Math.abs(q.facing - p.facing), `facing at ${t}`).toBeLessThan(0.7);
      }
      const [n, m] = [nextHogAt(t), nextHogAt(next)];
      if (n && m) {
        expect(Math.hypot(m.x - n.x, m.y - n.y), `next hog at ${t}`).toBeLessThan(40);
        expect(Math.abs(m.facing - n.facing), `next facing at ${t}`).toBeLessThan(0.5);
      }
    }
  });

  it('swallows the ball half way: in the jaws from the lunge, a little deeper after each heave, then spat out', () => {
    expect(headD(CONTACT_AT)).toBeGreaterThan(200);
    expect(ballLocal(HEAVES[2] + 1)).toBeLessThan(ballLocal(CONTACT_AT));
    expect(ballLocal(HEAVES[2] + 1)).toBeGreaterThan(15);
    expect(headD(SPIT_AT + 0.2)).toBeLessThan(headD(SPIT_AT) - 100);
    expect(NOPE_AT).toBeLessThan(SPIT_AT);
    expect(flightAt(SPIT_AT - 0.01)).toBeNull();
    expect(flightAt(SPIT_AT + 0.2)!.z).toBeGreaterThan(50);
    expect(flightAt(SPIT_AT + 1.5)!.z).toBe(0);
    expect(hogAt(UNROLL_AT + 0.6)!.ball).toBe(0);
  });

  it('says its words: the question, "NOPE" at the spit, the spine fact, no teaser lines', () => {
    expect(CAPTIONS.map((c) => c.lines.join(' '))).toEqual(['fits or not?', 'it fits… kind of', 'NOPE', 'A hedgehog has about 5,000 spines', 'fits or not?']);
    for (const c of CAPTIONS.slice(1, 4)) expect(captionAlpha(c, 0), c.lines.join(' ')).toBe(0);
    for (const c of CAPTIONS) expect(c.lines.join(" ")).not.toMatch(/wait|stay|remember/i);
  });

  it('keeps every line of text inside the clear area, y 270..1250', () => {
    for (const c of CAPTIONS) {
      expect(c.y - c.size * 0.8, c.lines.join(' ')).toBeGreaterThanOrEqual(270);
      expect(c.y + (c.lines.length - 1) * c.size + c.size * 0.3, c.lines.join(' ')).toBeLessThanOrEqual(1250);
    }
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
  });

  it('plays the game’s own sounds inside the loop, the spit on its beat', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'strike')).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'miss' && Math.abs(s.t - SPIT_AT) < 1e-9)).toBe(true);
  });
});
