import { describe, expect, it } from 'vitest';
import { INKFISH_FULL_CHAPTERS } from '../content/paid';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { canSwallow, PLAYER_ABILITY } from '../src/logic/abilities';
import { addGrowth, initialGrowth, playerSizeFor } from '../src/logic/growth';
import { growthPointsFor, relationTo, scoreFor } from '../src/logic/sizing';
import { SPECIES_INFO } from '../src/levels/species';
import { SOUNDS } from '../dev/promo/gulpboxfish/sounds';
import {
  BITE_AT, bonk, BONK_AT, BOX_LEN, BOX_SIZE, boxAlarm, boxAt, boxEyeWide, boxLook, boxMurk, captionAlpha, DRAWN_BOX_LEN, GOAL, GULP_AT, growthBar, HEAVES, insertion,
  LOOP_S, MEAL_POINTS, POINTS_BEFORE, pullAt, SCALE, SCORE_TEXT, SPOT_AT, SPURT, SQUARE_JAW, viewAt, viperBelly, viperEyes, viperFish, viperJaw, viperLength, VIPER_LEN,
  VIPER_SIZE, type View, type WorldFish,
} from '../dev/promo/gulpboxfish/story';
import { CAPTIONS, FITS_OR_NOT } from '../dev/promo/gulpboxfish/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FOCUS = { x: 540, y: 800 };
const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

interface P { readonly x: number; readonly y: number }
const seenAt = (p: P, v: View): P => ({ x: FOCUS.x + v.zoom * (p.x - v.x), y: FOCUS.y + v.zoom * (p.y - v.y) });
const seen = (f: WorldFish, v: View) => ({ ...seenAt(f, v), length: v.zoom * f.length });

const boxFish = (t: number): WorldFish => {
  const a = boxAt(t);
  if (a.kind === 'gone') throw new Error(`no boxfish at ${t}`);
  return a.fish;
};

function expectSameOnScreen(a: WorldFish, va: View, b: WorldFish, vb: View): void {
  const sa = seen(a, va);
  const sb = seen(b, vb);
  expect(sb.x).toBeCloseTo(sa.x, 1);
  expect(sb.y).toBeCloseTo(sa.y, 1);
  expect(sb.length).toBeCloseTo(sa.length, 1);
  expect(b.facing).toBe(a.facing);
  expect(b.tilt).toBeCloseTo(a.tilt, 3);
}

const MIDNIGHT = INKFISH_FULL_CHAPTERS.find((c) => c.id === 8)!.levels[9]!;

describe('promo short: how did that fit a whole boxfish', () => {
  it('loops: the next boxfish at the end is the first at the start, fins and all', () => {
    expect(pullAt(END)).toBeCloseTo(pullAt(0) + 1, 6);
    const [va, vb] = [viewAt(0), viewAt(END)];
    expectSameOnScreen(viperFish(0), va, viperFish(END), vb);
    expectSameOnScreen(boxFish(0), va, boxFish(END), vb);
    expect(boxAt(0).kind).toBe('swimming');
    expect(boxAt(END).kind).toBe('swimming');
    expect(viperJaw(END)).toBeCloseTo(viperJaw(0), 3);
    expect(viperBelly(END).size).toBeCloseTo(0, 6);
    expect(viperEyes(END)).toBe(viperEyes(0));
    expect(boxAlarm(END)).toBeCloseTo(boxAlarm(0), 4);
    expect(boxMurk(END)).toBe(0);
    expect(boxEyeWide(END)).toBeCloseTo(boxEyeWide(0), 6);
    const [la, lb] = [boxLook(0), boxLook(END)];
    expect(wrap(lb.buzz - la.buzz)).toBeCloseTo(0, 3);
    expect(lb.frantic).toBeCloseTo(la.frantic, 3);
    expect(lb.tail).toBeCloseTo(la.tail, 3);
    expect(growthBar(END).alpha).toBe(0);
    expect(growthBar(0).alpha).toBe(0);
  });

  it('opens on the squared jaws round the front of the box, its eye outside, its "!" up and "fits or not?" readable', () => {
    expect(viperJaw(0)).toBeGreaterThan(1.5);
    expect(SQUARE_JAW).toBeGreaterThan(0.5);
    expect(boxAlarm(0)).toBeGreaterThan(0.9);
    expect(boxEyeWide(0)).toBe(1);
    const v = viewAt(0);
    const you = seen(viperFish(0), v);
    const it = seen(boxFish(0), v);
    expect(boxFish(0).facing).toBe(-1);
    const nose = it.x - it.length / 2;
    const lips = you.x + you.length * 0.47;
    // The snout just inside the lips, the eye (17% back) outside them, and the whole box in frame.
    expect(nose).toBeLessThan(lips);
    expect(nose + it.length * 0.17).toBeGreaterThan(lips);
    expect(it.x + it.length / 2).toBeLessThan(1080);
    // Meal and head fill most of the width.
    expect(it.x + it.length / 2 - (you.x + you.length * 0.2)).toBeGreaterThan(0.6 * 1080);
    expect(captionAlpha(FITS_OR_NOT, 0)).toBe(1);
    expect(captionAlpha(FITS_OR_NOT, 1.0)).toBe(1);
    expect(captionAlpha(FITS_OR_NOT, 1.4)).toBe(0);
    expect(FITS_OR_NOT.y).toBeGreaterThanOrEqual(300);
    expect(FITS_OR_NOT.y).toBeLessThanOrEqual(380);
  });

  it('moves smoothly on screen: no frame jumps further than a lunge', () => {
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const next = (t + FRAME) % LOOP_S;
      const [v, w] = [viewAt(t), viewAt(next)];
      const a = seen(viperFish(t), v);
      const b = seen(viperFish(next), w);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(64);
      const fa = boxAt(t);
      const fb = boxAt(next);
      if (fa.kind !== 'gone' && fb.kind !== 'gone') {
        const p = seen(fa.fish, v);
        const q = seen(fb.fish, w);
        expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(72);
      }
    }
  });

  it('is faithful to the game: a boxfish (no ability of its own) the viper can swallow, worth a stage-up', () => {
    expect(PLAYER_ABILITY.viperfish).toBe('gape');
    expect(SPECIES_INFO.boxfish).toBeDefined();
    expect(JSON.stringify(SPECIES_INFO.boxfish)).toContain('A swimming box');
    // The reef chapter spawns boxfish at 24 to 36 (content/paid.ts): the biggest of them.
    expect(BOX_SIZE).toBe(36);
    expect(canSwallow('gape', relationTo(VIPER_SIZE, BOX_SIZE))).toBe(true);
    expect(MIDNIGHT.playerSizes[3]).toBe(VIPER_SIZE);
    // Drawn bigger than the game's own, so it only just fits the gape.
    expect(DRAWN_BOX_LEN).toBeGreaterThan(BOX_LEN);
    const before = addGrowth(MIDNIGHT, initialGrowth, POINTS_BEFORE);
    const after = addGrowth(MIDNIGHT, before, growthPointsFor(BOX_SIZE));
    expect(playerSizeFor(MIDNIGHT, after.tier)).toBe(MIDNIGHT.playerSizes[4]);
    expect(MEAL_POINTS).toBe(growthPointsFor(BOX_SIZE));
    expect(SCORE_TEXT).toBe(`+${scoreFor(BOX_SIZE, 1)}`);
    expect(MIDNIGHT.tiers[MIDNIGHT.tiers.length - 1]).toBe(GOAL);
  });

  it('bonks the corners on the lips at each heave, then sits in the belly as a square lump', () => {
    expect(insertion(BITE_AT + 0.5)).toBeGreaterThan(0.2);
    expect(BONK_AT).toHaveLength(HEAVES.length);
    for (const h of HEAVES) {
      expect(bonk(h + 0.1)).toBeGreaterThanOrEqual(0);
      expect(viperEyes(h + 0.1)).toBe('squeeze');
    }
    expect(bonk(1.0)).toBeLessThan(0);
    // A box going down: flat-sided all the way, and about as deep as itself in the belly.
    expect(viperBelly(3.0).box).toBe(1);
    expect(viperBelly(3.0).size).toBeGreaterThan(0);
    expect(boxAt(GULP_AT).kind).toBe('gone');
    expect(viperBelly(GULP_AT + 0.3).box).toBe(1);
    expect(viperBelly(GULP_AT + 0.3).size).toBeGreaterThan(1);
    expect(viperBelly(9.7).size).toBeCloseTo(0, 6);
    expect(GULP_AT / LOOP_S).toBeGreaterThan(0.38);
    expect(GULP_AT / LOOP_S).toBeLessThan(0.5);
  });

  it('brings the next one out of the dark, eyes wide only as it sees the teeth, the whole box in frame', () => {
    expect(boxMurk(8.4)).toBe(1);
    expect(boxMurk(10.3)).toBe(0);
    expect(boxEyeWide(SPOT_AT - 0.1)).toBe(0);
    expect(boxEyeWide(SPOT_AT + 0.2)).toBe(1);
    // In plain view from 10.2 (it swims in through the murk before that).
    for (let t = 10.0; t < 11.7; t += 0.1) {
      const it = seen(boxFish(t), viewAt(t));
      expect(it.x - it.length / 2).toBeGreaterThan(0);
      expect(it.x + it.length / 2).toBeLessThan(1080);
    }
  });

  it('grows one stage on the meal', () => {
    expect(viperLength(SPURT - 0.01)).toBeCloseTo(VIPER_LEN, 6);
    expect(viperLength(SPURT + 2)).toBeCloseTo(VIPER_LEN * SCALE, 2);
  });

  it('keeps the words in the safe area, one caption at a time, the same either side of the loop point', () => {
    for (const c of CAPTIONS) {
      expect(captionAlpha(c, END)).toBeCloseTo(captionAlpha(c, 0), 3);
      const rows = c.text.split('\n').length;
      expect(c.y - c.size / 2).toBeGreaterThan(270);
      expect(c.y + (rows - 1) * c.size * 1.02).toBeLessThan(560);
    }
    for (let t = 0; t < LOOP_S; t += 0.05) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length).toBeLessThanOrEqual(1);
    const fit = CAPTIONS.find((c) => c.text === 'how did THAT fit')!;
    expect(fit.from).toBeGreaterThanOrEqual(GULP_AT);
    expect(fit.from).toBeLessThanOrEqual(GULP_AT + 0.2);
    expect(CAPTIONS.some((c) => c.text.includes('BOX'))).toBe(true);
  });

  it('lasts a whole number of video frames and line-boil cycles, with every sound inside the loop', () => {
    expect((LOOP_S * 30) % 1).toBe(0);
    expect((LOOP_S * BOIL_FPS) % BOIL_FRAMES).toBe(0);
    expect(LOOP_S % 1.5).toBe(0);
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
    }
    expect(SOUNDS.some((c) => c.id === 'eatBig' && c.t === GULP_AT)).toBe(true);
    expect(SOUNDS.filter((c) => c.id === 'clang').length).toBeGreaterThanOrEqual(HEAVES.length);
  });
});
