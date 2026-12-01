import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulphen/path';
import { GROW, groundAt, toScreen, viewAt } from '../dev/promo/gulpbat/camera';
import { batAt, batPoint } from '../dev/promo/gulpbat/batPose';
import { BAT_K, RUMP, wingAt } from '../dev/promo/gulpbat/batShape';
import {
  BAT_LEN, batBottom, batTop, BITE_AT, fanAt, FREEZE_AT, flapUp, foldAt, GULP_AT, headU, HEAVES, jawsAt, LAST_WING, LOOP_S, lumpSize, MEAL_U, mealRim, NECK_W,
  onlyWingtipsLeft, rearAt, RIM_0, RIM_FULL, rimOnMeal, SIDE_VIEW_AT, sideView, SLURP_FROM, SPOT_AT, STRIKE_AT, TOP_VIEW_AT, wingIn, wrap,
} from '../dev/promo/gulpbat/story';
import { badgeBox } from '../dev/promo/gulpbat/badge';
import { snakeOutline } from '../dev/promo/gulpbat/snake';
import { VIDEO } from '../dev/promo/short';
import { alarmAt, BADGE, badgeAt, CAPTIONS, captionAlpha, CREDIT_TEXT, SCORE_TEXT, SOUNDS } from '../dev/promo/gulpbat/words';
import { RAINFOREST_PREY as PREY } from '../src/logic/chapters/rainforestPrey';
import { FLYING_ART } from '../src/art/chapters/rainforestSnake';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

describe('promo short: the paradise flying snake and the fruit bat (no voice, InkSnake)', () => {
  it('is 12 s, a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(12);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the last frame runs into frame 1 on screen (head, jaws, wings, "!")', () => {
    const [a, b] = [headOnScreen(END), headOnScreen(0)];
    expect(a.x).toBeCloseTo(b.x, 1);
    expect(a.y).toBeCloseTo(b.y, 1);
    expect(viewAt(END).zoom).toBeCloseTo(viewAt(0).zoom, 4);
    expect(headU(END) - PERIOD).toBeCloseTo(headU(0), 1);
    const [j1, j2] = [jawsAt(END), jawsAt(0)];
    for (const key of ['tipTop', 'tipBottom', 'hingeTop', 'hingeBottom', 'reach'] as const) expect(j1[key], key).toBeCloseTo(j2[key], 0);
    expect(sideView(END)).toBe(1);
    expect(sideView(0)).toBe(1);
    expect(alarmAt(END)).toBeCloseTo(alarmAt(0), 3);
    expect(lumpSize(END)).toBe(0);
  });

  it('loops: the next bat flutters where frame 1 finds the bat, on screen, wings spread in the same beat', () => {
    const [b1, b0] = [batAt(END)!, batAt(0)!];
    expect(b1.alarm && b0.alarm).toBe(true);
    for (const key of ['fold', 'up', 'lift', 'tilt', 'rim', 'gape'] as const) expect(b1[key], key).toBeCloseTo(b0[key], 2);
    expect(b0.fold).toBe(0);
    expect(flapUp(0)).toBeCloseTo(0, 6);
    for (const p of [{ x: 0, y: 0 }, { x: -RUMP, y: 0 }, wingAt(1, 0, b0.up, 0).d3, wingAt(-1, 0, b0.up, 0).d3]) {
      const [o1, o0] = [toScreen(viewAt(END), batPoint(b1, p)), toScreen(viewAt(0), batPoint(b0, p))];
      expect(o1.x, `x at ${p.x},${p.y}`).toBeCloseTo(o0.x, 0);
      expect(o1.y, `y at ${p.x},${p.y}`).toBeCloseTo(o0.y, 0);
    }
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

  it('never jumps: the head, the camera, the jaws and the bat move on smoothly, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(90);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(60);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(50);
      const [p, q] = [batAt(t), batAt(next)];
      if (p && q && next > t) {
        expect(Math.hypot(q.x - p.x, q.y - p.y), `bat at ${t}`).toBeLessThan(50);
        expect(Math.abs(q.fold - p.fold), `fold at ${t}`).toBeLessThan(0.12);
      }
    }
  });

  /** How far behind the tip the snake's outline first leaves the screen, world units (Infinity if it never does). */
  const offScreenAt = (t: number): number => {
    const v = viewAt(t);
    const o = snakeOutline(t);
    const out = (p: { x: number; y: number }): boolean => {
      const s = toScreen(v, p);
      return s.x < 0 || s.x > VIDEO.width || s.y < 0 || s.y > VIDEO.height;
    };
    const i = o.upper.findIndex((p, k) => out(p) || out(o.lower[k]!));
    return i < 0 ? Infinity : o.d0 + 4 * i;
  };

  it('keeps the head joined to its body on screen: a good length of neck behind the jaws at every moment', () => {
    for (const t of FRAMES) expect(offScreenAt(t) - jawsAt(t).reach, `at ${t}`).toBeGreaterThan(2 * NECK_W);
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

  it('swallows on the path’s straight row, the coils clear behind it', () => {
    expect(MEAL_U - 3 * NECK_W).toBeGreaterThan(-120 + NECK_W);
    expect(MEAL_U + BAT_LEN).toBeLessThan(1180);
  });

  it('is a real game meal: the bat, the flying snake’s catch in chapter 5, scoring its 16', () => {
    expect(PREY.bat?.name).toBe('bat');
    expect(SCORE_TEXT).toBe(`+${PREY.bat?.points}`);
    expect(FLYING_ART?.head).toBeDefined();
  });

  it('draws the joke: spread, the wings are many times as wide as the snake; folded, the bat fits the gape', () => {
    const spread = wingAt(1, 0, 0, 0).d3.y * 2 * BAT_K;
    expect(spread / NECK_W).toBeGreaterThan(10);
    const folded = Math.max(...[1, -1].map((s) => Math.max(...Object.values(wingAt(s, 1, 0, 0)).map((p) => Math.abs(p.y))))) * BAT_K;
    const body = Math.max(...Array.from({ length: BAT_LEN }, (_, a) => batTop(a)));
    expect(folded).toBeLessThan(body + 8);
    expect(batTop(100)).toBe(batBottom(100));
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
    const box = badgeBox((s) => s.length * BADGE.size * 0.42);
    expect(box.top).toBeGreaterThanOrEqual(270);
    expect(box.bottom).toBeLessThanOrEqual(1250);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(VIDEO.width);
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
  });

  it('says its lines at their beats, one at a time; the comment badge sits over the next bat and is gone by 11.2 s', () => {
    expect(CAPTIONS.map((c) => c.text)).toEqual(['that’s a whole bat', 'how did THAT fit', 'it had WINGS though']);
    expect(CAPTIONS[1]!.from).toBeGreaterThanOrEqual(GULP_AT);
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length + (badgeAt(t) > 0 ? 1 : 0), `at ${t}`).toBeLessThanOrEqual(1);
    expect(BADGE.text).toBe('what should it swallow next?');
    expect(badgeAt(9.5)).toBe(0);
    expect(badgeAt(10)).toBeGreaterThan(0.9);
    expect(badgeAt(11.2)).toBe(0);
    expect(badgeAt(0)).toBe(0);
    expect(batAt(10)).not.toBeNull();
  });

  it('swallows the bat as the beats say: head and shoulders in the jaws, wings folding at each heave, a wingtip last, then gone', () => {
    expect(mealRim(0)).toBeCloseTo(RIM_0, 6);
    expect(jawsAt(0).tipTop).toBeGreaterThan(batTop(RIM_0));
    expect(rimOnMeal(BITE_AT)).toBeGreaterThan(rimOnMeal(0));
    for (const h of HEAVES) {
      expect(mealRim(h + 0.5), `rim at ${h}`).toBeGreaterThan(mealRim(h - 0.05) + 40);
      expect(foldAt(h + 0.4), `fold at ${h}`).toBeGreaterThan(foldAt(h - 0.1) + 0.15);
    }
    expect(foldAt(0)).toBe(0);
    expect(foldAt(4)).toBeCloseTo(1, 3);
    expect(onlyWingtipsLeft(4.4)).toBe(true);
    expect(onlyWingtipsLeft(2)).toBe(false);
    expect(fanAt(4.2, LAST_WING)).toBeGreaterThan(0.9);
    // The other wing goes in first; the last one's tip is still out after it.
    const other = (-LAST_WING) as -1 | 1;
    for (let t = SLURP_FROM; t < GULP_AT - 0.02; t += FRAME) expect(wingIn(t + FRAME, LAST_WING)).toBeGreaterThanOrEqual(wingIn(t, LAST_WING) - 1e-6);
    const left = (t: number, side: -1 | 1, tip: number): number => tip * BAT_K - wingIn(t, side) - rimOnMeal(t);
    expect(left(4.7, other, 23.4)).toBeLessThan(0);
    expect(left(4.7, LAST_WING, 28.4)).toBeGreaterThan(0);
    expect(left(GULP_AT - 0.03, LAST_WING, 28.4)).toBeLessThan(0);
    expect(batAt(5)).toBeNull();
    expect(mealRim(GULP_AT + 0.4)).toBe(RIM_FULL);
    expect(RIM_FULL).toBeGreaterThan(BAT_LEN);
    expect(lumpSize(GULP_AT + 1)).toBeGreaterThan(0.9);
    expect(lumpSize(10)).toBe(0);
  });

  it('keeps the bat back up (seen from its back) and its mouth shut: it is drawn the same way up all through', () => {
    for (const t of FRAMES) {
      const b = batAt(t);
      if (b) expect(b.tilt, `at ${t}`).toBeCloseTo(batAt(0)!.tilt, 9);
    }
  });

  it('has the next bat flutter on the spot, then the reared snake strikes', () => {
    expect(rearAt(FREEZE_AT)).toBe(1);
    expect(rearAt(STRIKE_AT)).toBe(0);
    expect(rearAt(0)).toBe(0);
    expect(sideView(FREEZE_AT)).toBe(1);
    const [a, b] = [batAt(FREEZE_AT + 0.2)!, batAt(STRIKE_AT)!];
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(1);
    expect(alarmAt(SPOT_AT + 0.3)).toBeGreaterThan(0.9);
    expect(alarmAt(SPOT_AT - 0.1)).toBe(0);
  });

  it('plays the game’s own sounds in time order inside the loop', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'strike' && Math.abs(s.t - STRIKE_AT) < 1e-9)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'swallow' && Math.abs(s.t - GULP_AT) < 1e-9)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'flap')).toBe(true);
  });
});
