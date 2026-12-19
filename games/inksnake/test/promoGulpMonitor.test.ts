import { describe, expect, it } from 'vitest';
import { boilAt } from '../dev/promo/sprites';
import { VIDEO } from '../dev/promo/short';
import { HEAD_AT, SM, SP, SPINE, bodyWidths } from '../dev/promo/gulpmonitor/python';
import { monitorAt } from '../dev/promo/gulpmonitor/monitorDraw';
import {
  arriveGap, ENTER, gape, GULP_AT, headPose, HEAVES, inside, lizardHere, LOOP_S, lunge, MON_LEN, monitorPose, NOSE_IN, OPEN_AT, pulled, PULLED, seam, shake, SLURP,
  thrash, travelled, TRAVEL, TRAVEL_PX, wrap,
} from '../dev/promo/gulpmonitor/story';
import { CAPTIONS, captionAlpha, CREDIT_TEXT, creditAlpha, FACT_LINES, FITS_OR_NOT, SOUNDS } from '../dev/promo/gulpmonitor/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);

describe('promo short: the reticulated python swallows a water monitor (no voice, InkSnake)', () => {
  it('is 22.5 s, a multiple of 1.5 s, so the line boil loops too', () => {
    expect(LOOP_S).toBe(22.5);
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
    expect(seam(22)).toBeCloseTo(-0.5, 9);
  });

  it('loops: the last frame is frame 1 (lizard in place, hissing, jaws gaping, no bulge, no lump)', () => {
    const [a, b] = [monitorAt(END), monitorAt(0)];
    expect(a.x).toBeCloseTo(b.x, 3);
    expect(a.y).toBeCloseTo(b.y, 3);
    expect(a.rot).toBeCloseTo(b.rot, 3);
    expect(monitorPose(END)).toBe(monitorPose(0));
    expect(monitorPose(0)).toBe('bite');
    expect(headPose(END)).toBe('open');
    expect(headPose(0)).toBe('open');
    expect(gape(END)).toBeCloseTo(gape(0), 6);
    expect(lunge(END)).toBeCloseTo(lunge(0), 3);
    expect(pulled(END)).toBe(0);
    expect(pulled(0)).toBe(0);
    expect(arriveGap(END)).toBe(0);
    expect(lizardHere(END)).toBe(true);
    expect(lizardHere(0)).toBe(true);
    expect(thrash(END)).toBeCloseTo(thrash(0), 3);
    expect(bodyWidths(END)).toEqual(bodyWidths(0));
    expect(Math.max(...bodyWidths(0))).toBeCloseTo(Math.min(...bodyWidths(0)), 6);
    expect(shake(END).x).toBeCloseTo(shake(0).x, 6);
  });

  it('loops: "fits or not?" is on frame 1 and carries over the seam, in step with the last frame', () => {
    expect(captionAlpha(FITS_OR_NOT, 0)).toBeGreaterThan(0.99);
    expect(captionAlpha(FITS_OR_NOT, END)).toBeGreaterThan(0.99);
    expect(captionAlpha(FITS_OR_NOT, 12)).toBe(0);
    expect(FITS_OR_NOT.text).toBe('fits or not?');
    for (const c of CAPTIONS.filter((x) => x !== FITS_OR_NOT)) {
      expect(captionAlpha(c, 0), c.text).toBe(0);
      expect(captionAlpha(c, END), c.text).toBe(0);
    }
    expect(creditAlpha(0)).toBe(0);
    expect(creditAlpha(END)).toBe(0);
  });

  it('never jumps: the lizard, the jaws and the body move on smoothly, round the seam too', () => {
    for (const t of FRAMES) {
      const next = wrap(t + FRAME);
      const [a, b] = [monitorAt(t), monitorAt(next)];
      if (lizardHere(t) && lizardHere(next)) {
        expect(Math.hypot(b.x - a.x, b.y - a.y), `lizard at ${t}`).toBeLessThan(60);
        expect(Math.abs(b.rot - a.rot), `turn at ${t}`).toBeLessThan(0.2);
      }
      expect(Math.abs(lunge(next) - lunge(t)), `lunge at ${t}`).toBeLessThan(8);
      expect(Math.abs(gape(next) - gape(t)), `gape at ${t}`).toBeLessThan(0.09);
      if (t < GULP_AT) expect(Math.abs(inside(next) - inside(t)), `inside at ${t}`).toBeLessThan(8);
    }
  });

  it('swallows head first in heaves, then the tail, as the beats say', () => {
    expect(PULLED).toBeGreaterThan(NOSE_IN + MON_LEN - 1);
    expect(inside(0)).toBe(0);
    for (const [a, b, d] of HEAVES) {
      expect(pulled(b + 0.05) - pulled(a - 0.05)).toBeCloseTo(d, 1);
      expect(b - a).toBeGreaterThanOrEqual(0.8);
    }
    for (let i = 1; i < HEAVES.length; i++) expect(HEAVES[i]![0] - HEAVES[i - 1]![1]).toBeGreaterThanOrEqual(0.5);
    expect(inside(HEAVES[0]![1] + 0.1)).toBeGreaterThan(0);
    expect(inside(HEAVES[HEAVES.length - 1]![1] + 0.05)).toBeLessThan(MON_LEN - 30);
    expect(inside(SLURP[0] + 1)).toBeLessThan(inside(SLURP[1]));
    expect(inside(GULP_AT + 0.05)).toBe(MON_LEN);
    for (let t = SLURP[0]; t < SLURP[1]; t += FRAME) expect(inside(t + FRAME)).toBeGreaterThanOrEqual(inside(t));
    expect(GULP_AT).toBe(SLURP[1]);
  });

  it('opens wide for the head, then shuts on the gulp', () => {
    expect(headPose(1)).toBe('open');
    expect(headPose(GULP_AT - 0.2)).toBe('open');
    expect(headPose(GULP_AT + 1)).toBe('shut');
    expect(headPose(OPEN_AT + 0.1)).toBe('open');
    expect(gape(3)).toBeGreaterThan(1.03);
    expect(gape(GULP_AT + 1)).toBe(1);
  });

  it('shows a long bulge that swells the body, then travels back along it, round and off the frame', () => {
    const base = Math.min(...bodyWidths(0));
    const fat = (t: number): number => Math.max(...bodyWidths(t));
    expect(fat(GULP_AT + 0.1)).toBeGreaterThan(1.7 * base);
    expect(fat(5)).toBeGreaterThan(1.3 * base);
    expect(travelled(TRAVEL[0])).toBe(0);
    expect(travelled(TRAVEL[1])).toBe(TRAVEL_PX);
    const widest = (t: number): number => bodyWidths(t).findIndex((w) => w > 1.6 * base);
    expect(widest(16)).toBeGreaterThan(widest(GULP_AT + 0.1));
    // Gone off the right before the next lizard walks in.
    const onScreen = (t: number): number => bodyWidths(t).filter((w, i) => w > 1.1 * base && SPINE[i]!.x < VIDEO.width + 60 && SPINE[i]!.y > 0).length;
    expect(onScreen(TRAVEL[1] + 0.2)).toBe(0);
    expect(onScreen(ENTER[0])).toBe(0);
    expect(onScreen(14)).toBeGreaterThan(0);
  });

  it('keeps the lizard on screen, big, facing the python, over the mud and clear of the river', () => {
    const at = monitorAt(0);
    expect(at.rot).toBeCloseTo(-Math.PI / 2, 1);
    const tail = at.y + 78 * SM;
    expect(tail).toBeLessThan(1650);
    expect(78 * SM + 38 * SM).toBeGreaterThan(600);
    expect(at.y - 38 * SM).toBeGreaterThan(HEAD_AT.y);
    expect(SM).toBeGreaterThan(SP);
    expect(Math.abs(at.x - VIDEO.width / 2)).toBeLessThan(40);
  });

  it('walks the next lizard in, from below, to frame 1’s place, before the python gapes', () => {
    expect(lizardHere(GULP_AT + 0.5)).toBe(false);
    expect(lizardHere(ENTER[0])).toBe(true);
    expect(arriveGap(ENTER[0])).toBeGreaterThan(800);
    expect(arriveGap(ENTER[1])).toBe(0);
    expect(monitorPose(ENTER[0] + 0.1)).toMatch(/walk/);
    expect(monitorAt(ENTER[0]).y).toBeGreaterThan(VIDEO.height - 700);
    expect(headPose(ENTER[1] - 0.1)).toBe('shut');
    expect(OPEN_AT).toBeGreaterThan(ENTER[1]);
  });

  it('keeps every line of text inside the clear area, y 270..1250, and says the fact in both unit systems', () => {
    for (const c of CAPTIONS) {
      expect(c.y - c.size * 0.8, c.text).toBeGreaterThanOrEqual(270);
      expect(c.y + c.size * 0.3, c.text).toBeLessThanOrEqual(1250);
      expect(c.text.length * c.size * 0.37, c.text).toBeLessThan(1000);
    }
    expect(CREDIT_TEXT.y).toBeLessThanOrEqual(1250);
    expect(CREDIT_TEXT.text).toBe('InkSnake · 16bit.ink');
    expect(FACT_LINES.join(' ')).toBe('Reticulated pythons are the longest snakes on Earth: up to 23 ft 8 in (7.22 m)');
  });

  it('has no teaser lines, and says its lines one at a time', () => {
    const all = CAPTIONS.map((c) => c.text.toLowerCase()).join(' ');
    for (const teaser of ['wait for', 'stay to', 'remember', 'hold on', 'until the end']) expect(all).not.toContain(teaser);
    for (const t of FRAMES) {
      const live = CAPTIONS.filter((c) => !FACT_LINES.includes(c.text as (typeof FACT_LINES)[number]) && captionAlpha(c, t) > 0);
      expect(live.length, `at ${t}`).toBeLessThanOrEqual(2);
    }
    expect(CAPTIONS.find((c) => c.text === 'how did THAT fit')!.from).toBeGreaterThanOrEqual(GULP_AT);
  });

  it('plays the game’s own sounds inside the loop, the swallow on the gulp', () => {
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((s) => s.id === 'swallow' && Math.abs(s.t - GULP_AT) < 1e-9)).toBe(true);
    for (const [a] of HEAVES) expect(SOUNDS.some((s) => s.id === 'squeeze' && s.t === a)).toBe(true);
  });
});
