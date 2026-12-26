import { describe, expect, it } from 'vitest';
import { boaPose } from '../dev/promo/gulparmadillo/boa';
import { ARM_LEN, armBottom, armTop, BANDS, bandEdge } from '../dev/promo/gulparmadillo/meal';
import { headPose, mealPoint, mealPose } from '../dev/promo/gulparmadillo/pose';
import {
  APEX_AT, BOING_AT, CLONK_FROM, CLONKS, FALL_AT, GROUND_Y, GULP_AT, HOPS, hopAt, jawsAt, LAND_AT, LOOP_S, LUMP_D, lumpDepth, lumpPlace, NECK_W, POP_AT, RIM_0, RIM_FULL, RIM_LUNGE, rimAt, wrap,
} from '../dev/promo/gulparmadillo/story';
import { tailSpine } from '../dev/promo/gulparmadillo/tail';
import { boingAt, captionAlpha, CAPTIONS, CREDIT, FACT, PUNCH, QUESTION } from '../dev/promo/gulparmadillo/words';
import { SOUNDS, XYLOPHONE } from '../dev/promo/gulparmadillo/audio';
import { pushedLeg } from '../dev/promo/gulparmadillo/armadilloDraw';
import { wideAt } from '../dev/promo/gulparmadillo/boaFace';
import { toScreen, viewAt } from '../dev/promo/gulparmadillo/camera';
import { creditAt } from '../dev/promo/credit';
import { boilAt } from '../dev/promo/sprites';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);
const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);

describe('promo short: the boa and the armadillo (no voice, InkSnake)', () => {
  it('is 13.5 s, a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(13.5);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the head, the jaws, the body and the tail end where frame 1 finds them', () => {
    expect(dist(headPose(END).p, headPose(0).p)).toBeLessThan(0.5);
    expect(rimAt(END)).toBeCloseTo(RIM_0, 1);
    const [j1, j0] = [jawsAt(END), jawsAt(0)];
    for (const key of ['tipTop', 'tipBottom', 'hingeTop', 'hingeBottom', 'reach'] as const) expect(j1[key], key).toBeCloseTo(j0[key], 0);
    const [b1, b0] = [boaPose(END), boaPose(0)];
    b0.upper.slice(0, 220).forEach((p, i) => expect(dist(p, b1.upper[i]!), `upper ${i}`).toBeLessThan(1));
    b0.lower.slice(0, 220).forEach((p, i) => expect(dist(p, b1.lower[i]!), `lower ${i}`).toBeLessThan(1));
    expect(dist(tailSpine(END)[298]!, tailSpine(0)[298]!)).toBeLessThan(0.5);
  });

  it('loops: the armadillo stands as frame 1 finds it', () => {
    const [m1, m0] = [mealPose(END)!, mealPose(0)!];
    expect(m1.face).toBe(m0.face);
    for (const key of ['tall', 'ear', 'fore', 'hind', 'tail'] as const) expect(m1[key], key).toBeCloseTo(m0[key], 2);
    for (const a of [0, 300, ARM_LEN]) expect(dist(mealPoint(m1, a, 0), mealPoint(m0, a, 0)), `at ${a}`).toBeLessThan(1);
  });

  it('grips the armadillo on frame 1, a meal far deeper than the snake', () => {
    expect(rimAt(0)).toBe(RIM_0);
    expect(jawsAt(0).tipTop).toBeGreaterThan(armTop(RIM_0));
    expect(jawsAt(0).tipBottom).toBeGreaterThan(armBottom(RIM_0));
    expect(armTop(400) + armBottom(400)).toBeGreaterThan(2.4 * NECK_W);
  });

  it('slips back over the nine bands, one clonk and one bar of the xylophone each', () => {
    expect(CLONKS).toHaveLength(9);
    expect(BANDS).toBe(9);
    expect(XYLOPHONE).toHaveLength(9);
    expect(rimAt(CLONK_FROM - 0.06)).toBeCloseTo(RIM_LUNGE, 0);
    CLONKS.forEach((c, k) => expect(rimAt(c + 0.04), `clonk ${k}`).toBeCloseTo(bandEdge(BANDS - 1 - k) + 4, 0));
    XYLOPHONE.slice(1).forEach((hz, k) => expect(hz).toBeLessThan(XYLOPHONE[k]!));
  });

  it('jumps straight up, hangs there and falls nose first into the open mouth', () => {
    const mid = (t: number): { x: number; y: number } => mealPoint(mealPose(t)!, 330, 0);
    expect(mid(BOING_AT + 0.2).x).toBeCloseTo(mid(BOING_AT).x, 5);
    expect(mid(BOING_AT).y - mid(APEX_AT).y).toBeGreaterThan(1300);
    expect(FALL_AT - APEX_AT).toBeGreaterThan(1);
    const [m, h] = [mealPose(LAND_AT - 1e-6)!, headPose(LAND_AT)];
    expect(dist(m.nose, h.p)).toBeLessThan(5);
    expect(dist(m.nose, mealPose(LAND_AT)!.nose)).toBeLessThan(5);
    expect(h.e.y).toBeLessThan(-0.95);
    const j = jawsAt(LAND_AT);
    expect(j.tipTop + j.tipBottom).toBeGreaterThan(2 * NECK_W);
  });

  it('keeps the camera on it all the way up and down, and moves it without a jump', () => {
    for (const t of FRAMES) {
      const m = mealPose(t);
      // Going in or coming out, its rump is what shows.
      if (!m || (rimAt(t) ?? 0) > 400) continue;
      const at = toScreen(viewAt(t), mealPoint(m, 400, 0));
      expect(at.x, `x at ${t}`).toBeGreaterThan(0);
      expect(at.x, `x at ${t}`).toBeLessThan(1080);
      expect(at.y, `y at ${t}`).toBeGreaterThan(150);
      expect(at.y, `y at ${t}`).toBeLessThan(1250);
      expect(Math.abs(viewAt(t + FRAME).y - viewAt(t).y), `camera at ${t}`).toBeLessThan(170);
    }
    const [a, b] = [viewAt(END), viewAt(0)];
    for (const key of ['x', 'y', 'zoom'] as const) expect(a[key], key).toBeCloseTo(b[key], 3);
  });

  it('pushes the legs back ahead of the lips, never past them on the lunge', () => {
    for (const joint of [268, 306, 522, 560]) {
      expect(pushedLeg(joint, 0, RIM_LUNGE).a).toBeGreaterThan(RIM_LUNGE);
      expect(pushedLeg(joint, 0.2, 0)).toEqual({ a: joint, rot: 0.2 });
    }
  });

  it('holds BOING for 0.8 s or more, and widens the eyes at the boing inside', () => {
    expect(FRAMES.filter((t) => (boingAt(t)?.alpha ?? 0) > 0.3).length * FRAME).toBeGreaterThanOrEqual(0.8);
    expect(wideAt(HOPS[0]!.at - 0.1)).toBeCloseTo(1, 5);
    expect(wideAt(HOPS[0]!.at + 0.4)).toBeGreaterThan(1.35);
  });

  it('lies whole inside as a lump with the bands behind the jaws, then hops off the ground', () => {
    expect(rimAt(9)).toBe(RIM_FULL);
    expect(mealPose(9)).toBeNull();
    expect(lumpDepth(RIM_FULL, ARM_LEN)).toBeGreaterThan(jawsAt(9).reach);
    for (const a of [10, 300, 650]) expect(lumpPlace(RIM_FULL, lumpDepth(RIM_FULL, a))).toBeCloseTo(a, 6);
    const last = HOPS[HOPS.length - 1]!;
    const mid = last.at + last.dur / 2;
    expect(hopAt(mid, LUMP_D)).toBeGreaterThan(300);
    expect(Math.max(...boaPose(mid).lower.map((p) => p.y))).toBeLessThan(GROUND_Y - 100);
    expect(last.at + last.dur).toBeLessThanOrEqual(POP_AT);
  });

  it('never tears: head, jaws and body edges move on smoothly from frame to frame', () => {
    for (const t of FRAMES.slice(0, -1)) {
      expect(dist(headPose(t).p, headPose(t + FRAME).p), `head at ${t}`).toBeLessThan(110);
      const pose = boaPose(t);
      const from = Math.round(pose.j.reach / 5);
      for (const [name, edge] of [['upper', pose.upper], ['lower', pose.lower]] as const) {
        edge.slice(from, 250).forEach((p, i, all) => {
          if (i > 0) expect(dist(p, all[i - 1]!), `${name} edge ${from + i} at ${t.toFixed(2)}`).toBeLessThan(45);
        });
      }
    }
  });

  it('asks the question on frame 1 and on the last, with nothing else beside it', () => {
    for (const t of [0, END]) {
      const on = CAPTIONS.filter((c) => captionAlpha(c, t) > 0.01);
      expect(on.map((c) => c.lines[0])).toEqual([QUESTION]);
      expect(captionAlpha(on[0]!, t)).toBe(1);
    }
    expect(CAPTIONS.map((c) => c.lines[0])).toContain(PUNCH);
  });

  it('keeps the captions inside the clear area, y 270..1250, one at a time', () => {
    for (const c of CAPTIONS) {
      expect(c.y - c.size * 0.8).toBeGreaterThanOrEqual(270);
      expect(c.y + (c.lines.length - 1) * c.size + c.size * 0.3).toBeLessThanOrEqual(1250);
    }
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0.02).length, `at ${t}`).toBeLessThanOrEqual(1);
  });

  it('tells the jump fact in both systems, long enough to read, while the lump lies there', () => {
    expect(FACT.join(' ')).toBe('a startled armadillo can jump 3–4 ft (about 1 m) straight up');
    const fact = CAPTIONS.find((c) => c.lines === FACT)!;
    expect(fact.from).toBeGreaterThan(GULP_AT);
    expect(fact.to - fact.from).toBeGreaterThan(2.5);
  });

  it('shows the credit once the camera is back on the ground, to 0.6 s before the loop point', () => {
    expect(CREDIT.from).toBeGreaterThan(0.4 * LOOP_S);
    expect(creditAt(CREDIT.from - 0.01, LOOP_S, CREDIT.from)).toBe(0);
    expect(creditAt(0.6 * LOOP_S, LOOP_S, CREDIT.from)).toBeGreaterThan(0.5);
    expect(creditAt(LOOP_S - 0.6, LOOP_S, CREDIT.from)).toBe(0);
  });

  it('has its sounds inside the loop', () => {
    for (const c of SOUNDS) {
      expect(c.t, c.id).toBeGreaterThanOrEqual(0);
      expect(c.t, c.id).toBeLessThan(LOOP_S);
    }
  });
});
