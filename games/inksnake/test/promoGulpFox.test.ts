import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulphen/path';
import { GROW, groundAt, toScreen, viewAt } from '../dev/promo/gulpfox/camera';
import { foxAt, foxPoint, onlyTailLeft, tailHalf, tailSpine } from '../dev/promo/gulpfox/foxPose';
import {
  BITE_AT, CROUCH_AT, FOX_LEN, foxBottom, foxTop, FREEZE_AT, GULP_AT, headU, HEAVES, jawsAt, KICK_LEAD, kickAt, LEAP_AT, LOOP_S, lumpSize, mealRim, NECK_W, rearAt, RIM_0, RIM_FULL,
  SIDE_VIEW_AT, sideView, SLURP_FROM, snakeEye, SPOT_AT, STRIKE_AT, TAIL_LEN, tailIn, TOP_VIEW_AT, wrap,
} from '../dev/promo/gulpfox/story';
import { pythonOutline } from '../dev/promo/gulpfox/python';
import { VIDEO } from '../dev/promo/short';
import { alarmAt, CAPTIONS, captionAlpha, captionLines, CREDIT_TEXT, FITS_OR_NOT, SOUNDS } from '../dev/promo/gulpfox/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

describe('promo short: the African rock python and the red fox (no voice, InkSnake)', () => {
  it('is 12 s, a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(12);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the last frame runs into frame 1 on screen (head, jaws, "!", no lump, "fits or not?")', () => {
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
    expect(captionAlpha(FITS_OR_NOT, END)).toBeCloseTo(captionAlpha(FITS_OR_NOT, 0), 6);
  });

  it('loops: the next fox stands where frame 1 finds the fox, on screen, in the same pose, brush held the same', () => {
    const [r1, r0] = [foxAt(END)!, foxAt(0)!];
    expect(r1.alarm).toBe(true);
    expect(r0.alarm).toBe(true);
    for (const key of ['foreNear', 'foreFar', 'hindNear', 'hindFar', 'hindBack', 'bob', 'tilt'] as const) expect(r1[key], key).toBeCloseTo(r0[key], 3);
    expect(r1.tail.curl).toBeCloseTo(r0.tail.curl, 3);
    expect(r1.tail.inside).toBe(0);
    expect(r0.tail.inside).toBe(0);
    for (const a of [0, 300, FOX_LEN]) {
      const [o1, o0] = [toScreen(viewAt(END), foxPoint(r1, a, 0)), toScreen(viewAt(0), foxPoint(r0, a, 0))];
      expect(o1.x, `x at ${a}`).toBeCloseTo(o0.x, 0);
      expect(o1.y, `y at ${a}`).toBeCloseTo(o0.y, 0);
    }
    const [s1, s0] = [tailSpine(r1, END), tailSpine(r0, 0)];
    const [e1, e0] = [toScreen(viewAt(END), s1[s1.length - 1]!), toScreen(viewAt(0), s0[s0.length - 1]!)];
    expect(e1.x).toBeCloseTo(e0.x, 0);
    expect(e1.y).toBeCloseTo(e0.y, 0);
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

  it('never jumps: the head, the camera, the jaws and the fox move on smoothly, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(90);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(60);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(50);
      const [p, q] = [foxAt(t), foxAt(next)];
      if (p && q && next > t) {
        expect(Math.hypot(q.x - p.x, q.y - p.y), `fox at ${t}`).toBeLessThan(40);
        // A pounce leaves the ground fast: up to 70 a frame, never a cut.
        expect(Math.abs(q.bob - p.bob), `leap at ${t}`).toBeLessThan(70);
        expect(Math.abs(q.tilt - p.tilt), `tilt at ${t}`).toBeLessThan(0.15);
        expect(Math.abs(q.hindNear - p.hindNear), `hind leg at ${t}`).toBeLessThan(0.6);
        expect(Math.abs(q.foreNear - p.foreNear), `fore leg at ${t}`).toBeLessThan(0.6);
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

  it('keeps the lifted head joined to its body on screen until the strike: six necks and more of it in frame', () => {
    for (let t = SIDE_VIEW_AT; t <= STRIKE_AT; t += FRAME) expect(offScreenAt(t), `at ${t}`).toBeGreaterThan(6 * NECK_W);
  });

  it('shows a good length of neck behind the jaws all through the strike, as on frame 1', () => {
    for (let t = STRIKE_AT; t < LOOP_S; t += FRAME) expect(offScreenAt(t) - jawsAt(t).reach, `at ${t}`).toBeGreaterThan(2 * NECK_W);
    expect(offScreenAt(0) - jawsAt(0).reach).toBeGreaterThan(2 * NECK_W);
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

  it('is too big a meal by far: over twice as deep as the neck, the head alone deeper than the neck, the brush long and bushy', () => {
    const depth = Math.max(...Array.from({ length: FOX_LEN }, (_, a) => foxTop(a) + foxBottom(a)));
    const head = Math.max(...Array.from({ length: 200 }, (_, a) => foxTop(a) + foxBottom(a)));
    expect(depth).toBeGreaterThan(2.2 * NECK_W);
    expect(head).toBeGreaterThan(1.3 * NECK_W);
    expect(TAIL_LEN).toBeGreaterThan(0.6 * FOX_LEN);
    expect(Math.max(...Array.from({ length: TAIL_LEN }, (_, s) => 2 * tailHalf(s)))).toBeGreaterThan(NECK_W);
  });

  it('asks "fits or not?" on frame 1, across the seam; no other caption there', () => {
    expect(captionAlpha(FITS_OR_NOT, 0)).toBe(1);
    expect(captionAlpha(FITS_OR_NOT, END)).toBeGreaterThan(0.9);
    for (const c of CAPTIONS.filter((x) => x !== FITS_OR_NOT)) {
      expect(captionAlpha(c, 0), c.text).toBe(0);
      expect(captionAlpha(c, END), c.text).toBe(0);
    }
  });

  it('keeps every line of text inside the clear area, y 270..1250', () => {
    for (const c of CAPTIONS) {
      const lines = captionLines(c);
      expect(lines[0]!.y - c.size * 0.8, c.text).toBeGreaterThanOrEqual(270);
      expect(lines[lines.length - 1]!.y + c.size * 0.3, c.text).toBeLessThanOrEqual(1250);
      for (const l of lines) expect(l.text.length * c.size * 0.37, l.text).toBeLessThan(1000);
    }
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
  });

  it('says its lines at their beats, one at a time, the fact on the pounce', () => {
    expect(CAPTIONS.map((c) => c.text)).toEqual(['fits or not?', 'that’s a WHOLE fox', 'saving the FLUFF\nfor last', 'how did THAT fit', 'foxes pounce best\nfacing NORTH-EAST']);
    expect(CAPTIONS[3]!.from).toBeGreaterThanOrEqual(GULP_AT);
    expect(CAPTIONS[2]!.to).toBeLessThanOrEqual(GULP_AT);
    const fact = CAPTIONS[4]!;
    expect(fact.from).toBeLessThan(LEAP_AT);
    expect(fact.to).toBeGreaterThan(FREEZE_AT + 1);
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length, `at ${t}`).toBeLessThanOrEqual(1);
  });

  it('scrabbles back for grip before every heave, the python squeezing its eyes shut with the effort', () => {
    for (const h of HEAVES) {
      const kick = h - KICK_LEAD + 0.2;
      expect(kickAt(kick), `scrabble before ${h}`).toBeGreaterThan(0.9);
      expect(snakeEye(h + 0.1)).toBe('squeeze');
    }
  });

  it('swallows the fox as the beats say: head and shoulders in the jaws, hauled in, only the brush, the white tip slurped last, then gone', () => {
    expect(mealRim(0)).toBe(RIM_0);
    expect(jawsAt(0).tipTop).toBeGreaterThan(foxTop(RIM_0));
    // Gripping, the jaws open no wider than the fox is deep at the lips.
    for (const t of [0.2, 1, 2, 3]) expect(jawsAt(t).tipTop + jawsAt(t).tipBottom, `gape at ${t}`).toBeLessThan(foxTop(mealRim(t)) + foxBottom(mealRim(t)) + 60);
    expect(headU(BITE_AT)).toBeGreaterThan(headU(0));
    for (const h of HEAVES) expect(mealRim(h + 0.5)).toBeGreaterThan(mealRim(h - 0.05) + 80);
    expect(onlyTailLeft(4.4)).toBe(true);
    expect(onlyTailLeft(2)).toBe(false);
    expect(tailIn(SLURP_FROM)).toBeLessThan(0.5 * TAIL_LEN);
    for (let t = SLURP_FROM; t < GULP_AT - 0.02; t += FRAME) expect(tailIn(t + FRAME)).toBeGreaterThanOrEqual(tailIn(t));
    expect(tailIn(GULP_AT - 0.05)).toBeGreaterThan(0.9 * TAIL_LEN);
    expect(foxAt(5)).toBeNull();
    expect(mealRim(GULP_AT + 0.3)).toBe(RIM_FULL);
    expect(RIM_FULL).toBeGreaterThan(FOX_LEN);
    expect(lumpSize(GULP_AT + 1)).toBeGreaterThan(0.9);
    expect(lumpSize(10)).toBe(0);
  });

  it('brings the next fox in at a trot, crouches, pounces high, lands nose down, then sees the snake, which strikes', () => {
    expect(foxAt(8.5)!.tilt).toBeCloseTo(foxAt(8.3)!.tilt, 3);
    const s = (LEAP_AT + FREEZE_AT) / 2;
    expect(foxAt(s)!.bob).toBeGreaterThan(120);
    expect(foxAt(FREEZE_AT - 0.03)!.tilt).toBeLessThan(foxAt(CROUCH_AT + 0.2)!.tilt - 0.6);
    expect(foxAt(CROUCH_AT + 0.2)!.bob).toBeLessThan(0);
    expect(rearAt(FREEZE_AT)).toBe(1);
    expect(rearAt(STRIKE_AT)).toBe(0);
    expect(rearAt(0)).toBe(0);
    const [a, b] = [foxAt(FREEZE_AT + 0.4)!, foxAt(STRIKE_AT)!];
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(1);
    expect(a.foreNear).toBeCloseTo(b.foreNear, 6);
    expect(a.bob).toBeCloseTo(0, 6);
    expect(alarmAt(SPOT_AT + 0.3)).toBeGreaterThan(0.9);
    expect(alarmAt(SPOT_AT - 0.1)).toBe(0);
  });

  it('plays the game’s own sounds inside the loop, the strike, the pounce and the swallow on their beats', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'strike' && Math.abs(s.t - STRIKE_AT) < 1e-9)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'swallow' && Math.abs(s.t - GULP_AT) < 1e-9)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'pounce' && Math.abs(s.t - LEAP_AT) < 1e-9)).toBe(true);
  });
});
