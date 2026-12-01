import { describe, expect, it } from 'vitest';
import { FLOODED_PREY } from '../src/logic/chapters/floodedPrey';
import { boilAt } from '../dev/promo/sprites';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulphen/path';
import { GROW, toScreen } from '../dev/promo/gulpcapy/camera';
import { groundAt, pullAt, viewAt } from '../dev/promo/gulppiranha/camera';
import { bodyBottom, bodyTop, PIRANHA_LEN, piranhaBottom, piranhaTop } from '../dev/promo/gulppiranha/shape';
import {
  BITE_AT, CHOMP_AT, CHOMP_RIM, fishAt, freeGape, GULP_AT, headU, HEAVES, jawLen, jawsAt, jawsOverAt, LET_GO_AT, LOOP_S, lumpSize, mouthAt, NECK_W, onlyHeadLeft, RIM_0,
  roundAt, sideView, snakeEye, swellBottom, swellTop, TWIST_AT, wrap,
} from '../dev/promo/gulppiranha/story';
import { alarmAt, CAPTIONS, captionAlpha, chompAt, CREDIT_TEXT, dropsAt, knockAt, SCORE_TEXT, SOUNDS, splashAt } from '../dev/promo/gulppiranha/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

/** The snake's head on screen. */
const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

describe('promo short: the green anaconda and the red-bellied piranha (no voice, InkSnake)', () => {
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
    for (const key of ['tipTop', 'tipBottom', 'hingeTop', 'hingeBottom', 'reach', 'lead'] as const) expect(j1[key], key).toBeCloseTo(j2[key], 0);
    expect(sideView(END)).toBe(1);
    expect(sideView(0)).toBe(1);
    expect(alarmAt(END)).toBeCloseTo(alarmAt(0), 3);
    expect(splashAt(END)).toBeCloseTo(splashAt(0), 2);
    expect(lumpSize(END)).toBe(0);
  });

  it('loops: the next piranha is where frame 1 finds the first, on screen, in the same pose', () => {
    const [c1, c0] = [fishAt(END)!, fishAt(0)!];
    const [p1, p0] = [toScreen(viewAt(END), c1), toScreen(viewAt(0), c0)];
    expect(p1.x).toBeCloseTo(p0.x, 1);
    expect(p1.y).toBeCloseTo(p0.y, 1);
    expect(c1.tilt).toBeCloseTo(c0.tilt, 3);
    expect(c1.alarm).toBe(c0.alarm);
    expect(c1.biting).toBe(c0.biting);
    for (const key of ['facing', 'mouth', 'sweep', 'fold', 'pec', 'under', 'flash', 'lifted'] as const) expect(c1[key], key).toBeCloseTo(c0[key], 1);
  });

  it('loops: the water drops thrown at the strike land where they were on frame 1', () => {
    const [a, b] = [dropsAt(END), dropsAt(0)];
    expect(a.length).toBe(b.length);
    expect(b.length).toBeGreaterThan(2);
    a.forEach((d, i) => {
      const [s1, s0] = [toScreen(viewAt(END), d), toScreen(viewAt(0), b[i]!)];
      expect(s1.x, `drop ${i}`).toBeCloseTo(s0.x, 0);
      expect(s1.y, `drop ${i}`).toBeCloseTo(s0.y, 0);
    });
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

  it('never jumps: the head, the camera and the jaws move on smoothly, frame to frame, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(90);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(75);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(50);
      expect(Math.abs(jawsAt(next).lead - jawsAt(t).lead), `lead at ${t}`).toBeLessThan(40);
      expect(Math.abs(jawLen(next) - jawLen(t)), `jaw length at ${t}`).toBeLessThan(15);
    }
  });

  it('swims forward, slipping back only a little before each heave; the path repeats, moved by one drift', () => {
    const [a, b] = [pathAt(300), pathAt(300 + PERIOD)];
    expect(b.x - a.x).toBeCloseTo(DRIFT.x, 3);
    expect(b.y - a.y).toBeCloseTo(DRIFT.y, 3);
    for (const t of FRAMES.slice(1)) expect(headU(t) + 12, `at ${t}`).toBeGreaterThan(headU(t - FRAME));
  });

  it('runs the beats in order: bite, three heaves, the chomp, the slurp, the gulp, the strike', () => {
    const beats = [BITE_AT, ...HEAVES, TWIST_AT, CHOMP_AT, LET_GO_AT, GULP_AT];
    for (let i = 1; i < beats.length; i++) expect(beats[i]!).toBeGreaterThan(beats[i - 1]!);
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
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
  });

  it('says the three lines at their beats, one at a time, and scores the game’s 10', () => {
    expect(CAPTIONS.map((c) => c.text)).toEqual(['that’s a whole piranha', 'how did THAT fit', 'he had teeth though']);
    expect(CAPTIONS[1]!.from).toBeGreaterThanOrEqual(GULP_AT);
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length, `at ${t}`).toBeLessThanOrEqual(1);
    expect(FLOODED_PREY.piranha!.points).toBe(10);
    expect(SCORE_TEXT).toBe('+10');
  });

  it('goes in tail first, its mouth shut on frame 1, and bites the lip once its head is all that is left', () => {
    expect(jawsAt(0).tipTop).toBeGreaterThan(piranhaTop(RIM_0) + 100);
    expect(fishAt(0)!.mouth).toBe(0);
    expect(fishAt(0)!.biting).toBe(false);
    expect(fishAt(0)!.facing).toBe(1);
    expect(splashAt(0)).toBeGreaterThan(0.3);
    expect(headU(BITE_AT)).toBeGreaterThan(headU(0));
    expect(onlyHeadLeft(CHOMP_AT)).toBe(true);
    expect(onlyHeadLeft(2)).toBe(false);
    expect(Math.abs(headU(CHOMP_AT) - CHOMP_RIM)).toBeLessThan(5);
    // It opens up as it twists, and snaps shut on the lip: CHOMP, the knock lines, the snake winces.
    expect(mouthAt(CHOMP_AT - 0.06)).toBeGreaterThan(0.5);
    expect(mouthAt(CHOMP_AT)).toBe(0);
    expect(fishAt(CHOMP_AT + 0.05)!.biting).toBe(true);
    expect(jawsAt(CHOMP_AT).lead).toBeGreaterThan(100);
    expect(jawsOverAt(CHOMP_AT)).toBe(1);
    expect(jawsOverAt(1)).toBe(0);
    expect(chompAt(CHOMP_AT + 0.15)).toBeGreaterThan(0.8);
    expect(chompAt(CHOMP_AT + 0.6)).toBe(0);
    expect(knockAt(CHOMP_AT + 0.1)).not.toBeNull();
    expect(knockAt(1)).toBeNull();
    expect(snakeEye(CHOMP_AT + 0.1)).toBe('squeeze');
    expect(fishAt(5)).toBeNull();
  });

  it('is a huge, deep-bodied meal, and leaves a deep lump', () => {
    expect(bodyTop(470) + bodyBottom(470)).toBeGreaterThan(2 * NECK_W);
    expect(piranhaTop(PIRANHA_LEN + 1)).toBe(0);
    expect(piranhaBottom(-1)).toBe(0);
    expect(lumpSize(GULP_AT + 1)).toBeGreaterThan(0.9);
    expect(swellTop(470, 1)).toBeGreaterThan(2 * swellTop(60, 1));
    expect(freeGape(6.5)).toBe(0);
    // Once down, it settles into one round bulge 1.6–1.8 necks deep, tapering short both ends.
    expect(roundAt(GULP_AT - 0.2)).toBe(0);
    expect(roundAt(5.6)).toBe(1);
    const deep = (swellTop(330, 1, 1) + swellBottom(330, 1, 1)) / NECK_W;
    expect(deep).toBeGreaterThanOrEqual(1.6);
    expect(deep).toBeLessThanOrEqual(1.8);
    expect(swellTop(80, 1, 1)).toBeCloseTo(NECK_W / 2, 6);
    expect(swellTop(600, 1, 1)).toBeCloseTo(NECK_W / 2, 6);
    // The camera pulls back for it and is the series' own again by the seam.
    expect(pullAt(0)).toBe(0);
    expect(pullAt(END)).toBe(0);
    expect(pullAt(5.6)).toBe(1);
  });

  it('the next one flashes its red belly under the water, then surfaces for frame 1', () => {
    expect(fishAt(9)!.under).toBe(1);
    expect(Math.max(...FRAMES.filter((t) => t > 10 && t < 11).map((t) => fishAt(t)!.flash))).toBeGreaterThan(0.9);
    expect(fishAt(END)!.under).toBe(0);
    expect(fishAt(END)!.flash).toBeCloseTo(0, 3);
  });

  it('uses the game’s own sound effects, on the loop', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'swallow' && s.t === GULP_AT)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'nip' && Math.abs(s.t - CHOMP_AT) < 0.05)).toBe(true);
  });
});
