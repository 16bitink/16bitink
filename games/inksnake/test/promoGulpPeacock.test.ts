import { describe, expect, it } from 'vitest';
import { creditAt } from '../dev/promo/credit';
import { fanOpen, FAN_AT, FEET_Y, GULPS, headPose, LOOP_S, mealAt, NECK_W, rimAt, RIM_0, RIM_FULL, RUMP, shutAt, slideAt, SNAP_AT, SNEEZE_AT, snakeEye, snoutAt, tickleAt, tiltAt, viewAt, wrap } from '../dev/promo/gulppeacock/story';
import { rigAt } from '../dev/promo/gulppeacock/rig';
import { featherAt } from '../dev/promo/gulppeacock/train';
import { CAPTIONS, captionAlpha, FACT_LINES, FITS_OR_NOT, popAt, SHOUTS, SOUNDS } from '../dev/promo/gulppeacock/words';
import { boilAt } from '../dev/promo/sprites';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

describe('promo short: the python and the peacock (no voice, InkSnake)', () => {
  it('is a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(13.5);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the last frame runs into frame 1', () => {
    const now = (t: number): readonly number[] => {
      const [s, v, h] = [snoutAt(t), viewAt(t), headPose(t)];
      return [s.x, s.y, v.x, v.y, v.zoom * 100, rimAt(t), fanOpen(t) * 100, tiltAt(t) * 100, h.a, h.h, h.crest * 100, h.turn * 100, slideAt(t), shutAt(t), tickleAt(0)];
    };
    const [a, b] = [now(END), now(0)];
    a.forEach((v, i) => expect(v, `value ${i}`).toBeCloseTo(b[i]!, 1));
    expect(snakeEye(END)).toBe(snakeEye(0));
    expect(headPose(END).face).toBe(headPose(0).face);
  });

  it('keeps the head in one piece at every frame: no step along the jaws or into the neck', () => {
    for (const t of FRAMES.filter((_, i) => i % 3 === 0)) {
      const rig = rigAt(t);
      for (const jaw of [rig.upper, rig.lower]) {
        for (let i = 1; i < jaw.length; i++) {
          const [p, q] = [jaw[i - 1]!, jaw[i]!];
          expect(Math.hypot(p.lip.x - q.lip.x, p.lip.y - q.lip.y), `lip at ${t}, ${q.d}`).toBeLessThan(18);
        }
      }
    }
  }, 60_000);

  it('holds the bird by the breast on frame 1, both jaws round it, on its feet', () => {
    expect(rimAt(0)).toBe(RIM_0);
    expect(mealAt(0, 0, 'top') + mealAt(0, 0, 'bottom')).toBeGreaterThan(NECK_W);
    expect(rigAt(0).gape).toBeGreaterThan(150);
    expect(FEET_Y).toBeGreaterThan(snoutAt(0).y);
    expect(captionAlpha(FITS_OR_NOT, 0)).toBeGreaterThan(0.9);
  });

  it('opens a fan far wider than the sweep of frame 1, folds it, then swallows in gulps', () => {
    const width = (o: number): number => featherAt(-1, o).angle - featherAt(1, o).angle;
    expect(width(1)).toBeGreaterThan(3 * width(0.3));
    expect(fanOpen(FAN_AT + 0.45)).toBeGreaterThan(0.95);
    expect(fanOpen(4.6)).toBeLessThan(0.12);
    for (const g of GULPS) expect(rimAt(g + 0.42)).toBeGreaterThan(rimAt(g - 0.02) + 40);
    expect(rimAt(6.6)).toBeGreaterThan(RUMP);
    expect(rimAt(SNAP_AT)).toBe(RIM_FULL);
    expect(shutAt(9)).toBe(1);
    expect(rimAt(SNEEZE_AT + 0.5)).toBeLessThan(RUMP);
  });

  it('shows the lump behind the head on the fact beat, wider than the neck', () => {
    const body = rigAt(10.5).body;
    const widest = body.reduce((m, s) => (s.stretch > m.stretch ? s : m));
    expect(widest.stretch).toBeGreaterThan(1.4);
    expect(widest.d).toBeGreaterThan(500);
    const v = viewAt(10.5);
    expect(540 + (widest.p.x - v.x) * v.zoom).toBeLessThan(960);
  });

  it('keeps every line inside the safe area, one caption at a time', () => {
    for (const c of CAPTIONS) {
      expect(c.y - c.size * 0.75, c.lines[0]).toBeGreaterThanOrEqual(270);
      expect(c.y + (c.lines.length - 1) * c.size, c.lines[0]).toBeLessThanOrEqual(1250);
    }
    for (const s of SHOUTS) expect(s.y - s.size * 0.7).toBeGreaterThanOrEqual(270);
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length + SHOUTS.filter((s) => popAt(s, t)).length, `at ${t}`).toBeLessThanOrEqual(1);
    expect(FACT_LINES.join(' ')).toBe('a peacock’s train: about 5 ft (1.5 m), over 60% of his length');
  });

  it('shows the credit from 40% in, gone 0.6 s before the loop point', () => {
    expect(creditAt(0.39 * LOOP_S, LOOP_S)).toBe(0);
    expect(creditAt(0.5 * LOOP_S, LOOP_S)).toBeGreaterThan(0.5);
    expect(creditAt(LOOP_S - 0.6, LOOP_S)).toBe(0);
  });

  it('plays its sounds inside the loop, the sneeze on its beat', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'strike' && Math.abs(s.t - SNEEZE_AT) < 0.05)).toBe(true);
  });
});
