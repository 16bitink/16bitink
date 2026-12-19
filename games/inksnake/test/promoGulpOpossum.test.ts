import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulphen/path';
import { GROW, groundAt, toScreen, viewAt } from '../dev/promo/gulpopossum/camera';
import { onlyTailLeft, opossumAt, opossumPoint, tailSpine } from '../dev/promo/gulpopossum/opossumPose';
import {
  BITE_AT, FREEZE_AT, GULP_AT, headU, HEAVES, jawsAt, LOOP_S, lumpSize, mealRim, NECK_W, OPO_LEN, opoBottom, opoTop, rearAt, RIM_0, RIM_FULL,
  SIDE_VIEW_AT, sideView, SLURP_FROM, STRIKE_AT, TAIL_LEN, tailIn, TOP_VIEW_AT, wrap,
} from '../dev/promo/gulpopossum/story';
import { pythonOutline } from '../dev/promo/gulpopossum/python';
import { VIDEO } from '../dev/promo/short';
import { alarmAt, CAPTIONS, captionAlpha, CREDIT_TEXT, QUESTION, SOUNDS } from '../dev/promo/gulpopossum/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

describe('promo short: the Burmese python and the opossum (no voice, InkSnake)', () => {
  it('is 12 s, a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(12);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the last frame runs into frame 1 on screen (head, jaws, "!", no lump)', () => {
    const [a, b] = [headOnScreen(END), headOnScreen(0)];
    expect(a.x).toBeCloseTo(b.x, 1);
    expect(a.y).toBeCloseTo(b.y, 1);
    expect(viewAt(END).zoom).toBeCloseTo(viewAt(0).zoom, 4);
    expect(headU(END) - PERIOD).toBeCloseTo(headU(0), 1);
    const [j1, j2] = [jawsAt(END), jawsAt(0)];
    for (const key of ['tipTop', 'tipBottom', 'hingeTop', 'hingeBottom', 'reach'] as const) expect(j1[key], key).toBeCloseTo(j2[key], 0);
    expect(sideView(END)).toBe(1);
    expect(sideView(0)).toBe(1);
    expect(rearAt(END)).toBeCloseTo(rearAt(0), 4);
    expect(alarmAt(END)).toBeCloseTo(alarmAt(0), 3);
    expect(lumpSize(END)).toBe(0);
  });

  it('loops: the next opossum stands where frame 1 finds it, on screen, in the same pose, tail curled the same', () => {
    const [r1, r0] = [opossumAt(END)!, opossumAt(0)!];
    expect(r1.alarm).toBe(true);
    expect(r0.alarm).toBe(true);
    for (const key of ['foreNear', 'foreFar', 'hindNear', 'hindFar', 'hindBack', 'bob', 'tilt'] as const) expect(r1[key], key).toBeCloseTo(r0[key], 3);
    expect(r1.tail.curl).toBeCloseTo(r0.tail.curl, 3);
    expect(r1.tail.inside).toBe(0);
    expect(r0.tail.inside).toBe(0);
    for (const a of [0, 300, OPO_LEN]) {
      const [o1, o0] = [toScreen(viewAt(END), opossumPoint(r1, a, 0)), toScreen(viewAt(0), opossumPoint(r0, a, 0))];
      expect(o1.x, `x at ${a}`).toBeCloseTo(o0.x, 0);
      expect(o1.y, `y at ${a}`).toBeCloseTo(o0.y, 0);
    }
    const [s1, s0] = [tailSpine(r1, END), tailSpine(r0, 0)];
    const [e1, e0] = [toScreen(viewAt(END), s1[s1.length - 1]!), toScreen(viewAt(0), s0[s0.length - 1]!)];
    expect(e1.x).toBeCloseTo(e0.x, 0);
    expect(e1.y).toBeCloseTo(e0.y, 0);
  });

  it('loops: the "fits or not?" caption stands on frame 1 and on the last frame', () => {
    const question = CAPTIONS.filter((c) => c.lines[0] === QUESTION);
    expect(question).toHaveLength(2);
    const alpha = (t: number): number => Math.max(...question.map((c) => captionAlpha(c, t)));
    expect(alpha(0)).toBe(1);
    expect(alpha(END)).toBe(1);
    expect(QUESTION).toBe('fits or not?');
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

  it('never jumps: the head, the camera, the jaws and the opossum move on smoothly, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(90);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(60);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(50);
      const [p, q] = [opossumAt(t), opossumAt(next)];
      if (p && q && next > t) {
        expect(Math.hypot(q.x - p.x, q.y - p.y), `opossum at ${t}`).toBeLessThan(40);
        expect(Math.abs(q.hindNear - p.hindNear), `hind leg at ${t}`).toBeLessThan(0.6);
      }
    }
  });

  /** How far behind the tip the python's outline first leaves the screen, world units (Infinity if it never does). */
  const offScreenAt = (t: number): number => {
    const v = viewAt(t);
    const o = pythonOutline(t);
    const out = (p: { x: number; y: number }): boolean => {
      const s = toScreen(v, p);
      return s.x < 0 || s.x > VIDEO.width || s.y < 0 || s.y > VIDEO.height;
    };
    const i = o.upper.findIndex((p, k) => out(p) || out(o.lower[k]!));
    return i < 0 ? Infinity : o.d0 + 4 * i;
  };

  it('keeps the lifted head joined to its body on screen until the strike', () => {
    for (let t = SIDE_VIEW_AT; t <= STRIKE_AT; t += FRAME) expect(offScreenAt(t), `at ${t}`).toBeGreaterThan(5 * NECK_W);
  });

  it('shows a good length of neck behind the jaws all through the strike, as on frame 1', () => {
    for (let t = STRIKE_AT; t < LOOP_S; t += FRAME) expect(offScreenAt(t) - jawsAt(t).reach, `at ${t}`).toBeGreaterThan(0.5 * NECK_W);
    expect(offScreenAt(0) - jawsAt(0).reach).toBeGreaterThan(1.4 * NECK_W);
  });

  it('switches between the side-on and top-down heads on one frame, never through a see-through crossfade', () => {
    for (const t of FRAMES) expect([0, 1], `at ${t}`).toContain(sideView(t));
    const switches = FRAMES.filter((t, i) => i > 0 && sideView(t) !== sideView(FRAMES[i - 1]!));
    expect(switches.length).toBe(2);
    expect(sideView(TOP_VIEW_AT - FRAME)).toBe(1);
    expect(sideView(TOP_VIEW_AT)).toBe(0);
    expect(sideView(SIDE_VIEW_AT - FRAME)).toBe(0);
    expect(sideView(SIDE_VIEW_AT)).toBe(1);
  });

  it('crawls forward only: the path repeats, moved by one drift', () => {
    const [a, b] = [pathAt(300), pathAt(300 + PERIOD)];
    expect(b.x - a.x).toBeCloseTo(DRIFT.x, 3);
    expect(b.y - a.y).toBeCloseTo(DRIFT.y, 3);
    for (const t of FRAMES.slice(1)) expect(headU(t) + 16).toBeGreaterThan(headU(t - FRAME));
  });

  it('draws a meal far too big for the snake: nearly twice as deep as its neck, the head alone shallower', () => {
    const depth = Math.max(...Array.from({ length: OPO_LEN }, (_, a) => opoTop(a) + opoBottom(a)));
    const head = Math.max(...Array.from({ length: 160 }, (_, a) => opoTop(a) + opoBottom(a)));
    expect(depth).toBeGreaterThan(2.3 * NECK_W);
    expect(head).toBeLessThan(depth * 0.65);
    expect(TAIL_LEN).toBeGreaterThan(0.7 * OPO_LEN);
  });

  it('has the question on frame 1 and no other line until 1.7 s; none after the fact until the question returns', () => {
    expect(Math.min(...CAPTIONS.filter((c) => c.lines[0] !== QUESTION).map((c) => c.from))).toBeGreaterThanOrEqual(1.7);
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0.02).length, `at ${t}`).toBeLessThanOrEqual(2);
    expect(CAPTIONS.some((c) => c.lines.join(' ').includes('wait'))).toBe(false);
  });

  it('keeps every line of text inside the clear area, y 270..1250', () => {
    for (const c of CAPTIONS) {
      expect(c.y - c.size * 0.8, c.lines[0]).toBeGreaterThanOrEqual(270);
      expect(c.y + (c.lines.length - 1) * c.size * 1.08 + c.size * 0.3, c.lines[0]).toBeLessThanOrEqual(1250);
    }
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
  });

  it('gives numbers in both systems and the venom fact after the swallow', () => {
    const lines = CAPTIONS.map((c) => c.lines.join(' '));
    expect(lines).toContain('9 lb (4 kg) opossum');
    expect(lines).toContain('14 ft (4.3 m) python');
    const fact = CAPTIONS.filter((c) => /venom/.test(c.lines.join(' ')));
    expect(fact.length).toBe(2);
    for (const c of fact) expect(c.from).toBeGreaterThan(GULP_AT);
  });

  it('swallows the opossum as the beats say: head first, hauled in, only the tail, slurped last, then gone', () => {
    expect(mealRim(0)).toBe(RIM_0);
    expect(jawsAt(0).tipTop).toBeGreaterThan(opoTop(RIM_0));
    expect(headU(BITE_AT)).toBeGreaterThan(headU(0));
    for (const h of HEAVES) expect(mealRim(h + 0.5)).toBeGreaterThan(mealRim(h - 0.05) + 80);
    expect(onlyTailLeft(4.4)).toBe(true);
    expect(onlyTailLeft(2)).toBe(false);
    expect(tailIn(SLURP_FROM)).toBeLessThan(0.5 * TAIL_LEN);
    for (let t = SLURP_FROM; t < GULP_AT - 0.02; t += FRAME) expect(tailIn(t + FRAME)).toBeGreaterThanOrEqual(tailIn(t));
    expect(tailIn(GULP_AT - 0.05)).toBeGreaterThan(0.9 * TAIL_LEN);
    expect(opossumAt(5)).toBeNull();
    expect(mealRim(GULP_AT + 0.3)).toBe(RIM_FULL);
    expect(RIM_FULL).toBeGreaterThan(OPO_LEN);
    expect(lumpSize(GULP_AT + 1)).toBeGreaterThan(0.9);
    expect(lumpSize(10)).toBe(0);
  });

  it('brings the next opossum in walking, it stops, looks up, and the python strikes', () => {
    const [a, b] = [opossumAt(8.6)!, opossumAt(9)!];
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(60);
    expect(opossumAt(FREEZE_AT + 0.05)!.bob).toBe(0);
    expect(rearAt(FREEZE_AT)).toBe(1);
    expect(rearAt(STRIKE_AT)).toBeCloseTo(0, 6);
  });

  it('has a soundtrack in order, no voice, ending with the strike', () => {
    expect(SOUNDS.length).toBeGreaterThan(20);
    for (const c of SOUNDS) {
      expect(c.t, c.id).toBeGreaterThanOrEqual(0);
      expect(c.t, c.id).toBeLessThanOrEqual(LOOP_S);
    }
    expect(Math.max(...SOUNDS.map((c) => c.t))).toBe(STRIKE_AT);
    expect(SOUNDS.some((c) => c.id === 'swallow' && c.t === GULP_AT)).toBe(true);
  });
});
