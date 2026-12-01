import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulpegret/path';
import { GROW, groundAt, toScreen, viewAt } from '../dev/promo/gulpegret/camera';
import { legBones, frameOf } from '../dev/promo/gulpegret/legs';
import { egretAt, TARSUS, TIBIA } from '../dev/promo/gulpegret/pose';
import { EGRET_BODY, egretBottom, egretTop, MEAL_LEN } from '../dev/promo/gulpegret/shape';
import {
  BITE_AT, freeGape, GULP_AT, headU, HEAVES, jawLen, jawsAt, LOOP_S, lumpSize, NECK_W, onlyLegsLeft, PUFF_AT, RIM_0, SCISSORS_AT, sideView, SLURP_AT, swellTop, wrap,
} from '../dev/promo/gulpegret/story';
import { alarmAt, CAPTIONS, captionAlpha, CREDIT_TEXT, SCORE_TEXT, SOUNDS, tuftAt } from '../dev/promo/gulpegret/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

/** The snake's head on screen. */
const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

describe('promo short: the green anaconda and the great egret (no voice, InkSnake)', () => {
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

  it('loops: the next egret stands where frame 1 finds the first, on screen, in the same pose', () => {
    const [c1, c0] = [egretAt(END)!, egretAt(0)!];
    const [p1, p0] = [toScreen(viewAt(END), c1), toScreen(viewAt(0), c0)];
    expect(p1.x).toBeCloseTo(p0.x, 1);
    expect(p1.y).toBeCloseTo(p0.y, 1);
    expect(c1.tilt).toBeCloseTo(c0.tilt, 3);
    expect(c1.alarm).toBe(c0.alarm);
    for (const key of ['wing', 'flap', 'lifted', 'shadow'] as const) expect(c1[key], key).toBeCloseTo(c0[key], 2);
    expect(c1.neck.ang).toBeCloseTo(c0.neck.ang, 2);
    for (const part of ['c1', 'c2', 'head'] as const) {
      expect(c1.neck[part].a, part).toBeCloseTo(c0.neck[part].a, 0);
      expect(c1.neck[part].h, part).toBeCloseTo(c0.neck[part].h, 0);
    }
    for (const leg of ['near', 'far'] as const) {
      for (const key of ['tibia', 'tarsus', 'foot', 'eaten'] as const) expect(c1[leg][key], `${leg} ${key}`).toBeCloseTo(c0[leg][key], 2);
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

  it('never jumps: the head, camera and egret move on smoothly, frame to frame, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(90);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(75);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(50);
      expect(Math.abs(jawLen(next) - jawLen(t)), `jaw length at ${t}`).toBeLessThan(15);
      const [e0, e1] = [egretAt(t), egretAt(next)];
      if (e0 && e1 && next > t) {
        expect(Math.abs(e1.neck.head.h - e0.neck.head.h), `neck at ${t}`).toBeLessThan(60);
        expect(Math.abs(e1.near.tarsus - e0.near.tarsus), `leg at ${t}`).toBeLessThan(0.8);
      }
    }
  });

  it('crawls forward but for a small slip before each heave; the path repeats, moved by one drift', () => {
    const [a, b] = [pathAt(300), pathAt(300 + PERIOD)];
    expect(b.x - a.x).toBeCloseTo(DRIFT.x, 3);
    expect(b.y - a.y).toBeCloseTo(DRIFT.y, 3);
    for (const t of FRAMES.slice(1)) expect(headU(t) + 12, `at ${t}`).toBeGreaterThan(headU(t - FRAME));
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

  it('says the three lines at their beats, one at a time, and scores the game’s 25', () => {
    expect(CAPTIONS.map((c) => c.text)).toEqual(['that’s a whole bird', 'how did THAT fit', 'he was mostly legs though']);
    expect(CAPTIONS[1]!.from).toBeGreaterThanOrEqual(GULP_AT);
    for (const t of FRAMES) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length, `at ${t}`).toBeLessThanOrEqual(1);
    expect(SCORE_TEXT).toBe('+25');
  });

  it('swallows it as the beats say: round its body, the neck folded back, then only the legs, slurped in, then gone', () => {
    // Frame 1: the jaws already round its body, from behind; its neck up and its bill pointing away.
    expect(RIM_0).toBeGreaterThan(150);
    expect(RIM_0).toBeLessThan(EGRET_BODY / 2);
    expect(jawsAt(0).tipTop).toBeGreaterThanOrEqual(egretTop(RIM_0));
    const first = egretAt(0)!;
    expect(first.neck.head.h).toBeGreaterThan(350);
    expect(first.wing).toBeGreaterThan(0.5);
    expect(first.alarm).toBe(true);
    expect(headU(BITE_AT)).toBeGreaterThan(headU(0));
    // Heaves: in three steps; by the second the neck has folded down onto its back.
    for (const h of HEAVES) expect(headU(h + 0.35), `heave ${h}`).toBeGreaterThan(headU(h - 0.1) + 80);
    expect(egretAt(HEAVES[1])!.neck.head.h).toBeLessThan(200);
    expect(egretAt(HEAVES[1])!.wing).toBe(0);
    // Then only the legs stick out; they scissor, and are slurped.
    expect(onlyLegsLeft(SCISSORS_AT + 0.1)).toBe(true);
    expect(onlyLegsLeft(2)).toBe(false);
    const kick = (t: number): number => egretAt(t)!.near.tarsus - egretAt(t)!.far.tarsus;
    expect(Math.abs(kick(SCISSORS_AT + 0.1) - kick(SCISSORS_AT + 0.3))).toBeGreaterThan(0.4);
    const f = frameOf(egretAt(SCISSORS_AT + 0.1)!);
    expect(legBones(f, egretAt(SCISSORS_AT + 0.1)!.near).bones.length).toBeGreaterThan(0);
    expect(egretAt(GULP_AT - 0.05)!.near.eaten).toBeGreaterThanOrEqual(TIBIA + TARSUS);
    expect(headU(GULP_AT - 0.05)).toBeGreaterThan(headU(SLURP_AT) + 100);
    expect(egretAt(GULP_AT + 0.1)).toBeNull();
    // The tuft of down at the lips, then puffed away.
    expect(tuftAt(GULP_AT + 0.2)!.out).toBe(0);
    expect(tuftAt(PUFF_AT + 0.4)!.out).toBeGreaterThan(80);
    expect(tuftAt(PUFF_AT + 1)).toBeNull();
    expect(tuftAt(0)).toBeNull();
  });

  it('is a long meal that leaves a lump: the body, the folded neck and the bill, then legs as thin as spaghetti', () => {
    expect(egretTop(420) + egretBottom(420)).toBeGreaterThan(1.8 * NECK_W);
    expect(egretTop(MEAL_LEN + 1)).toBe(0);
    expect(egretTop(800)).toBeLessThan(40);
    expect(lumpSize(GULP_AT + 1)).toBeGreaterThan(0.9);
    expect(swellTop(420, 1)).toBeGreaterThan(2 * swellTop(820, 1));
    expect(freeGape(6.5)).toBe(0);
  });

  it('keeps its own bill shut and its legs jointed: the shin, the ankle, the shank, the foot', () => {
    const c = egretAt(0)!;
    const bones = legBones(frameOf(c), c.near);
    expect(bones.bones.length).toBe(2);
    expect(bones.ankle).not.toBeNull();
    expect(bones.foot).toBe(1);
  });

  it('uses the game’s own sound effects, on the loop', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'swallow' && s.t === GULP_AT)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'strike')).toBe(true);
  });
});
