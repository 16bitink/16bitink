import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulphen/path';
import { GROW, groundAt, toScreen, viewAt } from '../dev/promo/gulpcoyote/camera';
import { coyoteAt, coyotePoint, onlyTailLeft, tailSpine } from '../dev/promo/gulpcoyote/coyotePose';
import { pythonOutline } from '../dev/promo/gulpcoyote/python';
import {
  BITE_AT, COY_LEN, coyBottom, coyTop, FREEZE_AT, GULP_AT, headU, HEAVES, jawsAt, LOOP_S, lumpPlace, lumpSize, mealRim, NECK_W, NEXT_AT, rearAt, RIM_0, RIM_FULL,
  SIDE_VIEW_AT, sideView, SLURP_FROM, snakeEye, SPOT_AT, STRIKE_AT, swellTop, TAIL_LEN, tailIn, TOP_VIEW_AT, wrap,
} from '../dev/promo/gulpcoyote/story';
import { VIDEO } from '../dev/promo/short';
import { alarmAt, CAPTIONS, captionAlpha, CREDIT_TEXT, FACT, FITS_OR_NOT, SOUNDS } from '../dev/promo/gulpcoyote/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

/** Where the lump is deepest behind the lips (world units along the body), at time t. */
const lumpPeak = (t: number): number => {
  let best = 0;
  let at = 0;
  for (let d = 0; d < 3000; d += 10) {
    const v = swellTop(lumpPlace(mealRim(t), d), lumpSize(t));
    if (v > best) [best, at] = [v, d];
  }
  return at;
};

describe('promo short: the python and the coyote (no voice, InkSnake)', () => {
  it('is 21 s (inside 20–30 s), a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(21);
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
    expect(snakeEye(END)).toBe(snakeEye(0));
    expect(lumpSize(END)).toBe(0);
  });

  it('loops: the next coyote stands where frame 1 finds the coyote, on screen, in the same pose, tail hanging the same', () => {
    const [r1, r0] = [coyoteAt(END)!, coyoteAt(0)!];
    expect(r1.alarm).toBe(true);
    expect(r0.alarm).toBe(true);
    for (const key of ['foreNear', 'foreFar', 'hindNear', 'hindFar', 'bob', 'tilt'] as const) expect(r1[key], key).toBeCloseTo(r0[key], 3);
    expect(r1.tail.droop).toBeCloseTo(r0.tail.droop, 3);
    expect(r1.tail.inside).toBe(0);
    expect(r0.tail.inside).toBe(0);
    for (const a of [0, 400, COY_LEN]) {
      const [o1, o0] = [toScreen(viewAt(END), coyotePoint(r1, a, 0)), toScreen(viewAt(0), coyotePoint(r0, a, 0))];
      expect(o1.x, `x at ${a}`).toBeCloseTo(o0.x, 0);
      expect(o1.y, `y at ${a}`).toBeCloseTo(o0.y, 0);
    }
    const [s1, s0] = [tailSpine(r1, END), tailSpine(r0, 0)];
    const [e1, e0] = [toScreen(viewAt(END), s1[s1.length - 1]!), toScreen(viewAt(0), s0[s0.length - 1]!)];
    expect(e1.x).toBeCloseTo(e0.x, -1);
    expect(e1.y).toBeCloseTo(e0.y, -1);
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

  it('never jumps: the head, the camera, the jaws and the coyote move on smoothly, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(90);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(60);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(50);
      const [p, q] = [coyoteAt(t), coyoteAt(next)];
      if (p && q && next > t) {
        expect(Math.hypot(q.x - p.x, q.y - p.y), `coyote at ${t}`).toBeLessThan(40);
        expect(Math.abs(q.foreNear - p.foreNear), `foreleg at ${t}`).toBeLessThan(0.6);
        expect(Math.abs(q.hindNear - p.hindNear), `hind leg at ${t}`).toBeLessThan(0.6);
      }
    }
  });

  /** How far behind the tip the snake's outline first leaves the screen, world units (Infinity if it never does). */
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

  it('keeps the lifted head joined to its body on screen until the strike, and a length of neck behind the jaws through it', () => {
    for (let t = SIDE_VIEW_AT; t <= STRIKE_AT; t += FRAME) expect(offScreenAt(t), `at ${t}`).toBeGreaterThan(5 * NECK_W);
    for (let t = STRIKE_AT; t < LOOP_S; t += FRAME) expect(offScreenAt(t) - jawsAt(t).reach, `at ${t}`).toBeGreaterThan(2 * NECK_W);
    expect(offScreenAt(0) - jawsAt(0).reach).toBeGreaterThan(2 * NECK_W);
  });

  it('shows the whole coyote on frame 1, big: nose, rump and feet inside the frame, over half the frame wide', () => {
    const r = coyoteAt(0)!;
    const v = viewAt(0);
    const [nose, rump, foot] = [toScreen(v, coyotePoint(r, 0, 0)), toScreen(v, coyotePoint(r, COY_LEN, 0)), toScreen(v, coyotePoint(r, 500, 342))];
    for (const p of [nose, rump, foot]) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(VIDEO.width);
      expect(p.y).toBeGreaterThan(270);
      expect(p.y).toBeLessThan(VIDEO.height);
    }
    expect(nose.x - rump.x).toBeGreaterThan(VIDEO.width / 2);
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

  it('draws a meal far too big for the snake: over twice as deep as its neck, its head alone deeper than the neck', () => {
    const depth = Math.max(...Array.from({ length: Math.floor(COY_LEN) }, (_, a) => coyTop(a) + coyBottom(a)));
    const head = Math.max(...Array.from({ length: 330 }, (_, a) => coyTop(a) + coyBottom(a)));
    expect(depth).toBeGreaterThan(2.3 * NECK_W);
    expect(head).toBeGreaterThan(1.2 * NECK_W);
  });

  it('asks "fits or not?" at full strength on frame 1 and on the last frame, then takes it down before the first heave', () => {
    expect(captionAlpha(FITS_OR_NOT, 0)).toBe(1);
    expect(captionAlpha(FITS_OR_NOT, END)).toBeCloseTo(1, 6);
    expect(captionAlpha(FITS_OR_NOT, HEAVES[0])).toBe(0);
    for (const c of CAPTIONS.filter((x) => x !== FITS_OR_NOT)) {
      expect(captionAlpha(c, 0), c.text).toBe(0);
      expect(captionAlpha(c, END), c.text).toBe(0);
    }
  });

  it('keeps every line of text inside the clear area, y 270..1250, one caption at a time', () => {
    for (const c of CAPTIONS) {
      const rows = c.text.split('\n');
      expect(c.y - c.size * 0.8, c.text).toBeGreaterThanOrEqual(270);
      expect(c.y + (rows.length - 1) * c.size * 1.0 + c.size * 0.3, c.text).toBeLessThanOrEqual(1250);
      for (const row of rows) expect(row.length * c.size * 0.37, row).toBeLessThan(1000);
    }
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length, `at ${t}`).toBeLessThanOrEqual(1);
  });

  it('shows one true fact after the swallow, long enough to read, and no teaser lines', () => {
    expect(FACT.from).toBeGreaterThan(GULP_AT);
    expect(FACT.to - FACT.from).toBeGreaterThanOrEqual(4.5);
    expect(FACT.text.replace(/\n/g, ' ')).toBe('coyotes now live in every US state except Hawaii, even in Chicago and New York City');
    for (const c of CAPTIONS) expect(c.text.toLowerCase()).not.toMatch(/wait for it|stay to the end|remember|watch till/);
    expect(CAPTIONS.find((c) => c.text === 'how did THAT fit')!.from).toBeGreaterThanOrEqual(GULP_AT);
  });

  it('swallows the coyote in clear stages: muzzle in the jaws, hauled in at four heaves, the tail slurped last, then gone', () => {
    expect(mealRim(0)).toBe(RIM_0);
    expect(jawsAt(0).tipTop).toBeGreaterThan(coyTop(RIM_0));
    expect(headU(BITE_AT)).toBeGreaterThan(headU(0));
    expect(HEAVES).toHaveLength(4);
    for (const h of HEAVES) expect(mealRim(h + 0.7)).toBeGreaterThan(mealRim(h - 0.05) + 100);
    expect(onlyTailLeft(7.6)).toBe(true);
    expect(onlyTailLeft(3)).toBe(false);
    expect(tailIn(SLURP_FROM)).toBeLessThan(0.5 * TAIL_LEN);
    for (let t = SLURP_FROM; t < GULP_AT - 0.02; t += FRAME) expect(tailIn(t + FRAME)).toBeGreaterThanOrEqual(tailIn(t));
    expect(tailIn(GULP_AT - 0.05)).toBeGreaterThan(0.9 * TAIL_LEN);
    expect(coyoteAt(GULP_AT + 0.5)).toBeNull();
    expect(mealRim(GULP_AT + 0.3)).toBe(RIM_FULL);
    expect(RIM_FULL).toBeGreaterThan(COY_LEN);
    expect(lumpSize(GULP_AT + 1)).toBeGreaterThan(0.9);
    expect(lumpSize(18.5)).toBe(0);
  });

  it('unhinges the jaws wider as the heaves reach the deep chest, far wider than its own neck', () => {
    const gape = (t: number): number => jawsAt(t).tipTop + jawsAt(t).tipBottom;
    expect(gape(HEAVES[0] + 0.7)).toBeGreaterThan(gape(BITE_AT + 0.2));
    expect(gape(HEAVES[1] + 0.7)).toBeGreaterThan(gape(HEAVES[0] + 0.7));
    expect(gape(HEAVES[1] + 0.7)).toBeGreaterThan(2.5 * NECK_W);
  });

  it('sends the coyote-shaped bulge travelling down the body after the gulp', () => {
    const [a, b, c] = [lumpPeak(GULP_AT + 0.5), lumpPeak(12.5), lumpPeak(16.5)];
    expect(b).toBeGreaterThan(a + 250);
    expect(c).toBeGreaterThan(b + 250);
    expect(swellTop(lumpPlace(mealRim(14), lumpPeak(14)), lumpSize(14))).toBeGreaterThan(0.85 * NECK_W);
  });

  it('brings the next coyote in at a trot, stops it, then it sees the snake, which strikes', () => {
    expect(coyoteAt(NEXT_AT + 0.5)).not.toBeNull();
    const step = coyoteAt(NEXT_AT + 0.6)!;
    expect(Math.abs(step.foreNear - step.foreFar)).toBeGreaterThan(0.2);
    expect(coyoteAt(FREEZE_AT + 0.05)!.bob).toBe(0);
    expect(rearAt(FREEZE_AT)).toBe(1);
    expect(rearAt(STRIKE_AT)).toBe(0);
    expect(rearAt(0)).toBe(0);
    const [a, b] = [coyoteAt(FREEZE_AT + 0.2)!, coyoteAt(STRIKE_AT)!];
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(1);
    expect(alarmAt(SPOT_AT + 0.3)).toBeGreaterThan(0.9);
    expect(alarmAt(SPOT_AT - 0.1)).toBe(0);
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
