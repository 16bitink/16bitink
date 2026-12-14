import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulpfrog/path';
import { GROW, groundAt, toScreen, viewAt } from '../dev/promo/gulpfrog/camera';
import { SAND } from '../dev/promo/gulpfrog/ground';
import { alarmAt, biggerAt, CAPTIONS, captionAlpha, croakTextAt, CREDIT_TEXT, muffledAt, SCORE_TEXT, SOUNDS } from '../dev/promo/gulpfrog/words';
import { bodyHalf, frogTop, freeGape, insideShown, jawLen, jawsAt, sacPlace, swellBottom, swellTop } from '../dev/promo/gulpfrog/jaws';
import {
  BALL_A, BALL_RY, BITE_AT, CROAK_IN_AT, frogAt, GULP_AT, headU, HEAVES, KICKS, LOOP_S, lumpSize, mealRim, NECK_W, NEXT_FROG_AT, onlyLegsLeft, RIM_0, sacAt, sideView, wrap,
} from '../dev/promo/gulpfrog/story';
import { EYE_FRONT } from '../dev/promo/gulpfrog/frogArt';
import { JUNGLE_PREY } from '../src/logic/chapters/junglePrey';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

/** The snake's head on screen. */
const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

describe('promo short: the king cobra and the croaking bullfrog (no voice, InkSnake)', () => {
  it('is 12 s, a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(12);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the last frame runs into frame 1 on screen', () => {
    const [a, b] = [headOnScreen(END), headOnScreen(0)];
    expect(a.x).toBeCloseTo(b.x, 1);
    expect(a.y).toBeCloseTo(b.y, 1);
    expect(viewAt(END).zoom).toBeCloseTo(viewAt(0).zoom, 4);
    expect(headU(END) - PERIOD).toBeCloseTo(headU(0), 1);
    expect(jawLen(END)).toBeCloseTo(jawLen(0), 3);
    const [j1, j2] = [jawsAt(END), jawsAt(0)];
    for (const key of ['tipTop', 'tipBottom', 'hingeTop', 'hingeBottom', 'reach'] as const) expect(j1[key], key).toBeCloseTo(j2[key], 0);
    expect(sideView(END)).toBe(1);
    expect(sideView(0)).toBe(1);
    expect(alarmAt(END)).toBeCloseTo(alarmAt(0), 3);
    expect(lumpSize(END)).toBe(0);
  });

  it('loops: the next frog stands where frame 1 finds the first, on screen, in the same pose, sacs as full', () => {
    const [c1, c0] = [frogAt(END)!, frogAt(0)!];
    const [p1, p0] = [toScreen(viewAt(END), c1), toScreen(viewAt(0), c0)];
    expect(p1.x).toBeCloseTo(p0.x, 1);
    expect(p1.y).toBeCloseTo(p0.y, 1);
    expect(c1.tilt).toBeCloseTo(c0.tilt, 3);
    expect(c1.neck).toBeCloseTo(c0.neck, 3);
    expect(c1.alarm).toBe(c0.alarm);
    expect(c1.sac).toBeCloseTo(c0.sac, 2);
    for (const k of ['armNear', 'armFar', 'legNear', 'legFar', 'kickNear', 'kickFar', 'air', 'shadow'] as const) expect(c1[k], k).toBeCloseTo(c0[k], 1);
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

  it('never shows the end of the jungle floor, which is neither mirrored nor repeated', () => {
    for (const t of FRAMES) {
      const layers = groundAt(t);
      layers.forEach((g, i) => {
        if (g.alpha < 0.04 || (i === 0 && layers[1].alpha > 0.96)) return;
        expect(-g.x / g.zoom, `left at ${t}`).toBeGreaterThan(SAND.x);
        expect((1080 - g.x) / g.zoom, `right at ${t}`).toBeLessThan(SAND.x + SAND.w);
        expect(-g.y / g.zoom, `top at ${t}`).toBeGreaterThan(SAND.y);
        expect((1920 - g.y) / g.zoom, `bottom at ${t}`).toBeLessThan(SAND.y + SAND.h);
      });
    }
  });

  it('never jumps: the head, camera, jaws and sacs move on smoothly, frame to frame, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(90);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(60);
      expect(Math.abs(jawsAt(next).tipBottom - jawsAt(t).tipBottom), `lower gape at ${t}`).toBeLessThan(60);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(50);
      expect(Math.abs(jawLen(next) - jawLen(t)), `jaw length at ${t}`).toBeLessThan(15);
      expect(Math.abs(sacAt(next) - sacAt(t)), `sac at ${t}`).toBeLessThan(0.4);
    }
  });

  it('crawls forward only: the path repeats, moved by one drift', () => {
    const [a, b] = [pathAt(300), pathAt(300 + PERIOD)];
    expect(b.x - a.x).toBeCloseTo(DRIFT.x, 3);
    expect(b.y - a.y).toBeCloseTo(DRIFT.y, 3);
    for (const t of FRAMES.slice(1)) expect(headU(t) + 20).toBeGreaterThan(headU(t - FRAME));
  });

  it('has no caption on frame 1; the first starts at 0.15 s or later', () => {
    for (const c of CAPTIONS) expect(captionAlpha(c, 0), c.text).toBe(0);
    expect(Math.min(...CAPTIONS.map((c) => c.from))).toBeGreaterThanOrEqual(0.15);
    for (const c of CAPTIONS) expect(captionAlpha(c, END), c.text).toBe(0);
    expect(croakTextAt(0)).toBeNull();
  });

  it('keeps every line of text inside the clear area, y 270..1250', () => {
    for (const c of CAPTIONS) {
      expect(c.y - c.size * 0.8, c.text).toBeGreaterThanOrEqual(270);
      expect(c.y + c.size * 0.3, c.text).toBeLessThanOrEqual(1250);
    }
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
  });

  it('says the three lines at their beats, one at a time, and scores the game’s 12 for a bullfrog', () => {
    expect(CAPTIONS.map((c) => c.text)).toEqual(['that’s a whole bullfrog', 'how did THAT fit', 'he called for backup']);
    expect(CAPTIONS[1]!.from).toBeGreaterThanOrEqual(GULP_AT);
    expect(CAPTIONS[2]!.from).toBeGreaterThanOrEqual(NEXT_FROG_AT);
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length, `at ${t}`).toBeLessThanOrEqual(1);
    expect(JUNGLE_PREY.bullfrog!.name).toBe('Indian bullfrog');
    expect(SCORE_TEXT).toBe(`+${JUNGLE_PREY.bullfrog!.points}`);
    expect(biggerAt(GULP_AT)).toBeNull();
  });

  it('frame 1: the jaws clamped shut on the frog’s snout, nothing of the mouth showing, its eye outside the lips, its sacs let down', () => {
    for (const t of [0, 0.3, LOOP_S - 0.034]) {
      const j = jawsAt(t);
      // Gripping, not gaping: the tips sit on the frog's own outline, the lips meet at the hinges, the pink is hidden.
      expect(j.tipTop, `top at ${t}`).toBeLessThan(frogTop(headU(wrap(t)) - (t > 6 ? PERIOD : 0)) + 20);
      expect(j.clamp, `clamp at ${t}`).toBeGreaterThan(0.95);
      expect(insideShown(t), `inside at ${t}`).toBe(0);
      expect(sacAt(t), `sacs at ${t}`).toBeLessThan(0.12);
    }
    expect(RIM_0).toBeGreaterThan(30);
    expect(EYE_FRONT).toBeGreaterThan(RIM_0);
    expect(EYE_FRONT).toBeGreaterThan(headU(0.3));
  });

  it('croaks before every heave, louder each time, the sacs ballooning right at the lips', () => {
    for (const h of HEAVES) {
      expect(sacAt(h - 0.05), `croak before ${h}`).toBeGreaterThan(0.95);
      expect(sacAt(h - 0.5), `let down before ${h}`).toBeLessThan(0.3);
    }
    expect(sacAt(HEAVES[2] - 0.05)).toBeGreaterThan(sacAt(HEAVES[0] - 0.05));
    for (const h of HEAVES.slice(0, 2)) {
      const sac = sacPlace(sacAt(h - 0.05));
      expect(sac.a - sac.r, `sac at the lips at ${h}`).toBeLessThan(headU(h - 0.05) + 30);
    }
    expect(croakTextAt(HEAVES[1])).not.toBeNull();
  });

  it('swallows the frog as the beats say: the head, then the body, then only the long legs, kicking, then gone', () => {
    expect(headU(BITE_AT)).toBeGreaterThan(headU(0));
    expect(headU(HEAVES[2] + 0.5)).toBeGreaterThan(headU(HEAVES[0]));
    for (const k of KICKS) expect(onlyLegsLeft(k + 0.1), `kick ${k}`).toBe(true);
    expect(onlyLegsLeft(2)).toBe(false);
    expect(frogAt(KICKS[0] + 0.12)!.kickNear).not.toBe(0);
    expect(frogAt(5)).toBeNull();
    expect(freeGape(6.5)).toBe(0);
  });

  it('leaves a long lump, which hiccups at the muffled croak and is gone before the strike', () => {
    const t = GULP_AT + 1.2;
    for (const a of [-0.6, 0, 0.6]) {
      const [top, bottom] = [swellTop(BALL_A + a * 200, t), swellBottom(BALL_A + a * 200, t)];
      expect(top).toBeCloseTo(bottom, 6);
      expect(top).toBeGreaterThan(NECK_W / 2);
    }
    expect(2 * bodyHalf(BALL_A)).toBeCloseTo(2 * BALL_RY, 6);
    expect(2 * BALL_RY).toBeGreaterThan(1.8 * NECK_W);
    expect(mealRim(t) - BALL_A).toBeGreaterThan(500);
    expect(lumpSize(CROAK_IN_AT + 0.1)).toBeGreaterThan(lumpSize(CROAK_IN_AT - 0.05));
    expect(muffledAt(CROAK_IN_AT + 0.3)!.alpha).toBe(1);
    expect(lumpSize(END)).toBe(0);
  });

  it('uses the game’s own sound effects, on the loop', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'swallow' && s.t === GULP_AT)).toBe(true);
    expect(SOUNDS.filter((s) => s.id === 'growl').length).toBeGreaterThanOrEqual(6);
  });
});
