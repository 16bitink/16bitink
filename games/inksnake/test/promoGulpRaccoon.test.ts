import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulphen/path';
import { GROW, groundAt, toScreen, viewAt } from '../dev/promo/gulpraccoon/camera';
import { onlyTailLeft, raccoonAt, raccoonPoint, tailHalf, tailSpine } from '../dev/promo/gulpraccoon/raccoonPose';
import {
  BITE_AT, FREEZE_AT, gripAt, GULP_AT, headU, HEAVES, jawsAt, LOOP_S, lumpPlace, lumpSize, mealRim, NECK_W, RAC_LEN, racBottom, racTop, rearAt, RIM_0, RIM_FULL,
  SIDE_VIEW_AT, sideView, SLURP_FROM, SPOT_AT, STRIKE_AT, swellTop, TAIL_LEN, tailIn, TOP_VIEW_AT, wrap, EAR_A, RAC_K,
} from '../dev/promo/gulpraccoon/story';
import { badgeBox } from '../dev/promo/gulpraccoon/badge';
import { pythonOutline } from '../dev/promo/gulpraccoon/python';
import { VIDEO } from '../dev/promo/short';
import { alarmAt, BADGE, badgeAt, CAPTIONS, captionAlpha, CREDIT_TEXT, FACT_LINES, FITS_OR_NOT, SOUNDS } from '../dev/promo/gulpraccoon/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

describe('promo short: the Burmese python and the raccoon (no voice, InkSnake)', () => {
  it('is 12 s, a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(12);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the last frame runs into frame 1 on screen (head, jaws, grip, "!", "fits or not?", no lump)', () => {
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
    expect(gripAt(END)).toBeCloseTo(gripAt(0), 4);
    expect(alarmAt(END)).toBeCloseTo(alarmAt(0), 3);
    expect(captionAlpha(FITS_OR_NOT, END)).toBeCloseTo(captionAlpha(FITS_OR_NOT, 0), 4);
    expect(lumpSize(END)).toBe(0);
  });

  it('loops: the next raccoon stands where frame 1 finds the raccoon, frozen in the same step, tail raised the same', () => {
    const [r1, r0] = [raccoonAt(END)!, raccoonAt(0)!];
    expect(r1.alarm).toBe(true);
    expect(r0.alarm).toBe(true);
    for (const key of ['foreNear', 'foreFar', 'hindNear', 'hindFar', 'hindBack', 'bob', 'tilt'] as const) expect(r1[key], key).toBeCloseTo(r0[key], 3);
    expect(r1.tail.curl).toBeCloseTo(r0.tail.curl, 3);
    expect(r1.tail.inside).toBe(0);
    expect(r0.tail.inside).toBe(0);
    for (const a of [0, 320, RAC_LEN]) {
      const [o1, o0] = [toScreen(viewAt(END), raccoonPoint(r1, a, 0)), toScreen(viewAt(0), raccoonPoint(r0, a, 0))];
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

  it('never jumps: the head, the camera, the jaws and the raccoon move on smoothly, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(90);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(60);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(50);
      const [p, q] = [raccoonAt(t), raccoonAt(next)];
      if (p && q && next > t) {
        expect(Math.hypot(q.x - p.x, q.y - p.y), `raccoon at ${t}`).toBeLessThan(40);
        expect(Math.abs(q.hindNear - p.hindNear), `hind leg at ${t}`).toBeLessThan(0.6);
      }
    }
  });

  it('grips, never gapes, while swallowing: the jaws round the meal no wider than it is deep, the mouth in shadow', () => {
    for (let t = 0; t < GULP_AT - 0.1; t += FRAME) {
      expect(gripAt(t), `grip at ${t}`).toBe(1);
      const j = jawsAt(t);
      const rim = mealRim(t);
      // Round the head and body the tips sit on the meal's outline (with skin and the jaws' walk), not past it.
      if (rim < 560 * RAC_K) expect(j.tipTop + j.tipBottom, `gape at ${t}`).toBeLessThan(racTop(rim) + racBottom(rim) + 2 * 8 + 70);
    }
    expect(gripAt(6)).toBe(0);
    expect(gripAt(STRIKE_AT + 0.1)).toBe(0);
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
    for (const t of FRAMES.slice(1)) expect(headU(t) + 12).toBeGreaterThan(headU(t - FRAME));
  });

  it('draws a meal far too big for the snake: over 2.5 times as deep as its neck, humped highest over the hips, a bushy tail half its length', () => {
    const depth = (a: number): number => racTop(a) + racBottom(a);
    const deepest = Math.max(...Array.from({ length: RAC_LEN }, (_, a) => depth(a)));
    expect(deepest).toBeGreaterThan(2.5 * NECK_W);
    expect(racTop(460 * RAC_K)).toBeGreaterThan(racTop(250 * RAC_K) + 30);
    expect(TAIL_LEN / RAC_LEN).toBeGreaterThan(0.4);
    expect(TAIL_LEN / RAC_LEN).toBeLessThan(0.65);
    expect(2 * tailHalf(TAIL_LEN * 0.5)).toBeGreaterThan(0.6 * NECK_W);
  });

  it('leaves a raccoon-shaped lump: its ears stand up off the head through the skin, the neck pinched in behind them', () => {
    const size = 1;
    const at = (a: number): number => swellTop(a, size);
    expect(at(EAR_A - 20)).toBeGreaterThan(at(EAR_A - 110) + 15);
    expect(at(EAR_A - 20)).toBeGreaterThan(at(EAR_A + 110));
    // The lump lies just behind the hinges once it's down, the raccoon's nose furthest back.
    expect(lumpPlace(RIM_FULL, 2000)).toBeLessThan(0);
    expect(lumpPlace(RIM_FULL, 300)).toBeGreaterThan(lumpPlace(RIM_FULL, 600));
  });

  it('starts "fits or not?" before frame 1 and keeps it up through it; no other caption on frame 1 or at the seam', () => {
    expect(captionAlpha(FITS_OR_NOT, 0)).toBe(1);
    expect(FITS_OR_NOT.text).toBe('fits or not?');
    for (const c of CAPTIONS.filter((c) => c !== FITS_OR_NOT)) {
      expect(captionAlpha(c, 0), c.text).toBe(0);
      expect(captionAlpha(c, END), c.text).toBe(0);
      expect(c.from, c.text).toBeGreaterThanOrEqual(1.4);
    }
  });

  it('keeps every line of text inside the clear area, y 270..1250', () => {
    for (const c of CAPTIONS) {
      expect(c.y - c.size * 0.8, c.text).toBeGreaterThanOrEqual(270);
      expect(c.y + c.size * 0.3, c.text).toBeLessThanOrEqual(1250);
    }
    const box = badgeBox((s) => s.length * BADGE.size * 0.42);
    expect(box.top).toBeGreaterThanOrEqual(270);
    expect(box.bottom).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
  });

  it('tells the fact true to the source (Dorcas et al. 2012, PNAS: raccoons −99.3%), in two short lines on screen together for at least 2.5 s', () => {
    expect(FACT_LINES.join(' ')).toBe('Everglades raccoon sightings fell 99% after pythons spread');
    for (const line of FACT_LINES) expect(line.length).toBeLessThanOrEqual(30);
    const [a, b] = FACT_LINES.map((l) => CAPTIONS.find((c) => c.text === l)!);
    expect(a!.from).toBe(b!.from);
    expect(a!.to).toBe(b!.to);
    expect(a!.to - a!.from).toBeGreaterThanOrEqual(2.5);
    expect(a!.from).toBeGreaterThan(GULP_AT);
    expect(b!.y - a!.y).toBeGreaterThanOrEqual(a!.size);
  });

  it('shows one thing at a time: captions, the fact and the comment badge never overlap; the badge is gone by 11.2 s', () => {
    const fact = (t: number): number => (CAPTIONS.some((c) => c.text === FACT_LINES[0] && captionAlpha(c, t) > 0) ? 1 : 0);
    for (const t of FRAMES) {
      const shown = CAPTIONS.filter((c) => !FACT_LINES.includes(c.text as (typeof FACT_LINES)[number]) && captionAlpha(c, t) > 0).length + fact(t) + (badgeAt(t) > 0 ? 1 : 0);
      expect(shown, `at ${t}`).toBeLessThanOrEqual(1);
    }
    expect(CAPTIONS.find((c) => c.text === 'how did THAT fit')!.from).toBeGreaterThanOrEqual(GULP_AT);
    expect(BADGE.text).toBe('what should it swallow next?');
    expect(badgeAt(10)).toBeGreaterThan(0.9);
    expect(badgeAt(11.2)).toBe(0);
    expect(badgeAt(0)).toBe(0);
    expect(raccoonAt(10)).not.toBeNull();
  });

  it('swallows the raccoon as the beats say: head in the jaws, hauled in, only the tail, slurped last, then gone', () => {
    expect(mealRim(0)).toBe(RIM_0);
    expect(jawsAt(0).tipTop).toBeGreaterThan(racTop(RIM_0));
    expect(headU(BITE_AT)).toBeGreaterThan(headU(0));
    for (const h of HEAVES) expect(mealRim(h + 0.5)).toBeGreaterThan(mealRim(h - 0.05) + 80);
    expect(onlyTailLeft(4.4)).toBe(true);
    expect(onlyTailLeft(2)).toBe(false);
    expect(tailIn(SLURP_FROM)).toBeLessThan(0.5 * TAIL_LEN);
    for (let t = SLURP_FROM; t < GULP_AT - 0.02; t += FRAME) expect(tailIn(t + FRAME)).toBeGreaterThanOrEqual(tailIn(t));
    expect(tailIn(GULP_AT - 0.05)).toBeGreaterThan(0.9 * TAIL_LEN);
    expect(raccoonAt(5)).toBeNull();
    expect(mealRim(GULP_AT + 0.3)).toBe(RIM_FULL);
    expect(RIM_FULL).toBeGreaterThan(RAC_LEN);
    expect(lumpSize(GULP_AT + 1)).toBeGreaterThan(0.9);
    expect(lumpSize(10)).toBe(0);
  });

  it('freezes the next raccoon mid-step as the python lifts its head, then strikes', () => {
    expect(rearAt(FREEZE_AT)).toBe(1);
    expect(rearAt(STRIKE_AT)).toBe(0);
    expect(rearAt(0)).toBe(0);
    expect(sideView(FREEZE_AT)).toBe(1);
    const [a, b] = [raccoonAt(FREEZE_AT + 0.2)!, raccoonAt(STRIKE_AT)!];
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(1);
    expect(a.foreNear).toBeCloseTo(b.foreNear, 6);
    expect(alarmAt(SPOT_AT + 0.3)).toBeGreaterThan(0.9);
    expect(alarmAt(SPOT_AT - 0.1)).toBe(0);
  });

  it('plays the game’s own sounds inside the loop, the strike at the strike and the swallow on the gulp', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'strike' && Math.abs(s.t - STRIKE_AT) < 1e-9)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'swallow' && Math.abs(s.t - GULP_AT) < 1e-9)).toBe(true);
  });
});
