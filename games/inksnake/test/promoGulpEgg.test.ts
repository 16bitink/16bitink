import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { DRIFT, pathAt, PERIOD } from '../dev/promo/gulphen/path';
import { GROW, groundAt, toScreen, viewAt } from '../dev/promo/gulpegg/camera';
import {
  BITE_AT, CRACK_AT, EGG, EGG_CX, EGG_LEN, EGG_WIDEST, eggAt, eggHalf, GULP_AT, headU, HEAVES, jawLen, jawsAt, LOOP_S, lumpAt, mealRim, NECK_W, NEXT_EGG_AT, RIM_0, RIM_FULL,
  shellAt, SIDE_VIEW_AT, sideView, SPIT_AT, STRIKE_AT, swell, TOP_VIEW_AT, wrap,
} from '../dev/promo/gulpegg/story';
import { badgeBox } from '../dev/promo/gulpegg/badge';
import { VIDEO } from '../dev/promo/short';
import { BADGE, badgeAt, CAPTIONS, captionAlpha, CREDIT_TEXT, SCORE_TEXT, SOUNDS } from '../dev/promo/gulpegg/words';
import { SAVANNA_RULES } from '../src/logic/chapters/savanna';
import { SNAKE_SPECS as SPECIES } from '../src/logic/species';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

const onScreen = (t: number, p: { x: number; y: number }, margin = 0): boolean => {
  const s = toScreen(viewAt(t), p);
  return s.x > -margin && s.x < VIDEO.width + margin && s.y > -margin && s.y < VIDEO.height + margin;
};
const headOnScreen = (t: number): { x: number; y: number } => toScreen(viewAt(t), pathAt(headU(t)));

describe('promo short: the egg-eater and the guineafowl egg (no voice, InkSnake)', () => {
  it('is 12 s, a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(12);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
  });

  it('loops: the last frame runs into frame 1 on screen (head, jaws, the egg in them)', () => {
    const [a, b] = [headOnScreen(END), headOnScreen(0)];
    expect(a.x).toBeCloseTo(b.x, 1);
    expect(a.y).toBeCloseTo(b.y, 1);
    expect(viewAt(END).zoom).toBeCloseTo(viewAt(0).zoom, 4);
    expect(headU(END) - PERIOD).toBeCloseTo(headU(0), 1);
    const [j1, j2] = [jawsAt(END), jawsAt(0)];
    for (const key of ['tipTop', 'tipBottom', 'hingeTop', 'hingeBottom', 'reach'] as const) expect(j1[key], key).toBeCloseTo(j2[key], 0);
    expect(sideView(END)).toBe(1);
    expect(sideView(0)).toBe(1);
    expect(mealRim(END)).toBeCloseTo(mealRim(0), 1);
    expect(lumpAt(END)).toEqual(lumpAt(0));
    expect(eggAt(END)!.u0 - PERIOD).toBe(eggAt(0)!.u0);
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

  it('never jumps: the head, the camera and the jaws move on smoothly, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [headOnScreen(t), headOnScreen(next)];
      expect(Math.hypot(b.x - a.x, b.y - a.y), `head at ${t}`).toBeLessThan(110);
      expect(Math.abs(Math.log(viewAt(next).zoom / viewAt(t).zoom)), `zoom at ${t}`).toBeLessThan(0.1);
      expect(Math.abs(jawsAt(next).tipTop - jawsAt(t).tipTop), `gape at ${t}`).toBeLessThan(60);
      expect(Math.abs(jawsAt(next).reach - jawsAt(t).reach), `reach at ${t}`).toBeLessThan(50);
    }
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

  it('keeps the side-on head joined to a neck on screen from the cut back to the strike and through it', () => {
    for (let t = SIDE_VIEW_AT; t < LOOP_S; t += FRAME) {
      expect(onScreen(t, pathAt(headU(t))), `tip at ${t}`).toBe(true);
      expect(onScreen(t, pathAt(headU(t) - jawLen(t) - NECK_W)), `neck at ${t}`).toBe(true);
    }
  });

  it('crawls forward only: the path repeats, moved by one drift', () => {
    const [a, b] = [pathAt(300), pathAt(300 + PERIOD)];
    expect(b.x - a.x).toBeCloseTo(DRIFT.x, 3);
    expect(b.y - a.y).toBeCloseTo(DRIFT.y, 3);
    for (const t of FRAMES.slice(1)) expect(headU(t) + 12).toBeGreaterThan(headU(t - FRAME));
  });

  it('is a real game meal: the egg-eater eats guineafowl eggs, scoring their 36, and the game has it spit the shell', () => {
    const egg = SAVANNA_RULES.prey?.['guinea-egg'];
    expect(egg?.name).toBe('guineafowl egg');
    expect(SCORE_TEXT).toBe(`+${egg?.points}`);
    expect(SPECIES.eggeater.diet).toContain('guinea-egg');
  });

  it('draws the egg far wider than the head: over three neck widths, within the game\'s gape', () => {
    const widest = 2 * Math.max(...Array.from({ length: Math.round(EGG_LEN) }, (_, a) => eggHalf(a)));
    expect(widest / NECK_W).toBeGreaterThan(3);
    expect(widest / NECK_W).toBeLessThanOrEqual((SPECIES.eggeater.gape ?? 0) + 0.05);
    expect(EGG_LEN / (2 * EGG.ry)).toBeGreaterThan(1.2);
    expect(EGG_CX).toBeGreaterThan(EGG_LEN / 2);
  });

  it('grips the egg on frame 1: the jaws round its front half, the hinges spread on it, the rest of it out in front', () => {
    expect(mealRim(0)).toBe(RIM_0);
    expect(RIM_0).toBeGreaterThan(0.4 * EGG_LEN);
    expect(RIM_0).toBeLessThan(0.6 * EGG_LEN);
    const j = jawsAt(0);
    expect(j.tipTop).toBeGreaterThan(eggHalf(RIM_0));
    expect(j.tipTop).toBeLessThan(eggHalf(RIM_0) + 25);
    expect(j.hingeTop).toBeGreaterThan(1.6 * (NECK_W / 2));
  });

  it('swallows, cracks and spits in that order: heaves walk on, the gulp shuts, the lump crumples, the shell comes up and out', () => {
    expect(headU(BITE_AT)).toBeGreaterThan(headU(0));
    for (const h of HEAVES) expect(mealRim(h + 0.45)).toBeGreaterThan(mealRim(h - 0.12) + 50);
    expect(eggAt(GULP_AT - 0.1)).not.toBeNull();
    expect(eggAt(GULP_AT + 0.5)!.u0).toBe(PERIOD);
    expect(mealRim(GULP_AT + 0.3)).toBe(RIM_FULL);
    expect(RIM_FULL).toBeGreaterThan(EGG_LEN + jawLen(GULP_AT + 0.3));
    expect(lumpAt(CRACK_AT - 0.05).crush).toBe(0);
    expect(lumpAt(CRACK_AT + 0.3).crush).toBe(1);
    expect(swell(EGG_WIDEST, lumpAt(CRACK_AT + 0.3))).toBeGreaterThan(0.75 * NECK_W);
    expect(mealRim(SPIT_AT - 0.01)).toBeLessThan(mealRim(CRACK_AT + 0.3) - 200);
    expect(lumpAt(SPIT_AT + 0.1).size).toBe(0);
    expect(shellAt(SPIT_AT - 0.01)).toBeNull();
    expect(shellAt(SPIT_AT + 0.6)).not.toBeNull();
    expect(jawsAt(SPIT_AT).tipTop).toBeGreaterThan(50);
  });

  it('brings the next egg in off screen, and leaves the shell behind off screen by the loop\'s end', () => {
    // The egg's whole box: its middle, give or take its half length and half height, all off the frame's edges.
    const v = viewAt(NEXT_EGG_AT);
    const c = toScreen(v, pathAt(PERIOD + EGG_CX));
    expect(c.x + (EGG_LEN / 2 + 40) * v.zoom < 0 || c.y + (EGG.ry + 40) * v.zoom < 0).toBe(true);
    expect(onScreen(10.2, pathAt(PERIOD + EGG_CX))).toBe(true);
    const shell = shellAt(END)!;
    const s = toScreen(viewAt(END), shell);
    expect(s.y - 70 * viewAt(END).zoom).toBeGreaterThan(VIDEO.height);
  });

  it('has no caption on frame 1; the first starts at 0.15 s or later, and none runs over the seam', () => {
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

  it('says its lines at their beats, one block at a time; the comment badge sits over the next egg and is gone by 11.2 s', () => {
    expect(CAPTIONS.map((c) => c.text)).toEqual(['that’s a whole egg', 'how did THAT fit', '…and returned', 'the packaging']);
    expect(CAPTIONS[1]!.from).toBeGreaterThanOrEqual(GULP_AT);
    expect(CAPTIONS[2]!.from).toBeGreaterThanOrEqual(SPIT_AT);
    const block = (text: string): number => (text === 'the packaging' ? 0 : 1);
    for (const t of FRAMES) {
      const shown = CAPTIONS.filter((c) => captionAlpha(c, t) > 0).reduce((n, c) => n + block(c.text), 0);
      expect(shown + (badgeAt(t) > 0 ? 1 : 0), `at ${t}`).toBeLessThanOrEqual(1);
    }
    expect(BADGE.text).toBe('what should it swallow next?');
    expect(badgeAt(9.5)).toBe(0);
    expect(badgeAt(10)).toBeGreaterThan(0.9);
    expect(badgeAt(11.2)).toBe(0);
    expect(badgeAt(0)).toBe(0);
    expect(eggAt(10)).not.toBeNull();
  });

  it('cues its sounds inside the loop, in time order, and strikes on the strike', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'strike' && s.t === STRIKE_AT)).toBe(true);
    expect(SOUNDS.some((s) => s.id === 'swallow' && s.t === GULP_AT)).toBe(true);
    expect(SOUNDS.some((s) => s.t === CRACK_AT)).toBe(true);
    expect(SOUNDS.some((s) => s.t === SPIT_AT)).toBe(true);
  });
});
