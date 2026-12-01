import { describe, expect, it } from 'vitest';
import { INKFISH_FULL_CHAPTERS } from '../content/paid';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { canSwallow, PLAYER_ABILITY } from '../src/logic/abilities';
import { addGrowth, initialGrowth, playerSizeFor } from '../src/logic/growth';
import { growthPointsFor, relationTo, scoreFor } from '../src/logic/sizing';
import { SPECIES_INFO } from '../src/levels/species';
import { SOUNDS } from '../dev/promo/gulplion/sounds';
import {
  BITE_AT, captionAlpha, DRAWN_LION_LEN, GOAL, GULP_AT, growthBar, HEAVES, insertion, LION_LEN, LION_SIZE, lionAlarm, lionAt, lionEyeWide, lionLook, lionMurk, LOOP_S,
  MEAL_POINTS, OW_AT, owPop, pecFold, POINTS_BEFORE, poke, pullAt, SCALE, SCORE_TEXT, SLURP_AT, SPOT_AT, SPURT, spineFold, SUCK_FROM, tents, viewAt, viperBelly, viperEyes,
  viperFish, viperJaw, viperLength, VIPER_LEN, VIPER_SIZE, type View, type WorldFish,
} from '../dev/promo/gulplion/story';
import { CAPTIONS, FITS_OR_NOT } from '../dev/promo/gulplion/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FOCUS = { x: 540, y: 800 };
const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

interface P { readonly x: number; readonly y: number }
const seenAt = (p: P, v: View): P => ({ x: FOCUS.x + v.zoom * (p.x - v.x), y: FOCUS.y + v.zoom * (p.y - v.y) });
const seen = (f: WorldFish, v: View) => ({ ...seenAt(f, v), length: v.zoom * f.length });

const lionFish = (t: number): WorldFish => {
  const a = lionAt(t);
  if (a.kind === 'gone') throw new Error(`no lionfish at ${t}`);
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

describe('promo short: how did that fit a whole lionfish', () => {
  it('loops: the next lionfish at the end is the first at the start, fins and all', () => {
    expect(pullAt(END)).toBeCloseTo(pullAt(0) + 1, 6);
    const [va, vb] = [viewAt(0), viewAt(END)];
    expectSameOnScreen(viperFish(0), va, viperFish(END), vb);
    expectSameOnScreen(lionFish(0), va, lionFish(END), vb);
    expect(lionAt(0).kind).toBe('swimming');
    expect(lionAt(END).kind).toBe('swimming');
    expect(viperJaw(END)).toBeCloseTo(viperJaw(0), 3);
    expect(viperBelly(END).size).toBeCloseTo(0, 6);
    expect(viperEyes(END)).toBe(viperEyes(0));
    expect(lionAlarm(END)).toBeCloseTo(lionAlarm(0), 4);
    expect(lionMurk(END)).toBe(0);
    expect(lionEyeWide(END)).toBeCloseTo(lionEyeWide(0), 6);
    const [la, lb] = [lionLook(0), lionLook(END)];
    expect(lb.fold).toBeCloseTo(la.fold, 6);
    expect(lb.pec).toBeCloseTo(la.pec, 6);
    expect(wrap(lb.flutter - la.flutter)).toBeCloseTo(0, 3);
    expect(lb.tail).toBeCloseTo(la.tail, 3);
    expect(tents(END)).toBe(0);
    expect(growthBar(END).alpha).toBe(0);
    expect(growthBar(0).alpha).toBe(0);
  });

  it('opens on the jaws round its snout, its spines and fins splayed wide, its "!" up and "fits or not?" readable', () => {
    expect(viperJaw(0)).toBeGreaterThan(1.5);
    expect(lionAlarm(0)).toBeGreaterThan(0.9);
    expect(lionEyeWide(0)).toBe(1);
    expect(lionLook(0).fold).toBe(0);
    expect(lionLook(0).pec).toBe(0);
    const v = viewAt(0);
    const you = seen(viperFish(0), v);
    const it = seen(lionFish(0), v);
    expect(lionFish(0).facing).toBe(-1);
    const nose = it.x - it.length / 2;
    const lips = you.x + you.length * 0.47;
    // The snout just inside the lips, the eye (15% back) outside them, and the whole lionfish in frame.
    expect(nose).toBeLessThan(lips);
    expect(nose + it.length * 0.15).toBeGreaterThan(lips);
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
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(56);
      const fa = lionAt(t);
      const fb = lionAt(next);
      if (fa.kind !== 'gone' && fb.kind !== 'gone') {
        const p = seen(fa.fish, v);
        const q = seen(fb.fish, w);
        expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(63);
      }
    }
  });

  it('is faithful to the game: a lionfish (no ability of its own) the viper can swallow, worth a stage-up', () => {
    expect(PLAYER_ABILITY.viperfish).toBe('gape');
    expect(SPECIES_INFO.lionfish).toBeDefined();
    expect(SPECIES_INFO.lionfish.spiky).toBe(true);
    // The reef chapter spawns lionfish at 30 to 46 (content/paid.ts): the biggest of them.
    expect(LION_SIZE).toBe(46);
    expect(canSwallow('gape', relationTo(VIPER_SIZE, LION_SIZE))).toBe(true);
    expect(MIDNIGHT.playerSizes[3]).toBe(VIPER_SIZE);
    // Drawn bigger than the game's own, so the fins read as too much to swallow.
    expect(DRAWN_LION_LEN).toBeGreaterThan(LION_LEN);
    const before = addGrowth(MIDNIGHT, initialGrowth, POINTS_BEFORE);
    const after = addGrowth(MIDNIGHT, before, growthPointsFor(LION_SIZE));
    expect(playerSizeFor(MIDNIGHT, after.tier)).toBe(MIDNIGHT.playerSizes[4]);
    expect(MEAL_POINTS).toBe(growthPointsFor(LION_SIZE));
    expect(SCORE_TEXT).toBe(`+${scoreFor(LION_SIZE, 1)}`);
    expect(MIDNIGHT.tiers[MIDNIGHT.tiers.length - 1]).toBe(GOAL);
  });

  it('folds the spines a little more at each heave (with an "ow!"), closes the pectorals last, then tents the belly', () => {
    expect(insertion(BITE_AT + 0.5)).toBeGreaterThan(0.2);
    let last = spineFold(BITE_AT + 0.3);
    for (const h of HEAVES) {
      const after = spineFold(h + 0.3);
      expect(after).toBeGreaterThan(last + 0.15);
      last = after;
      expect(viperEyes(h + 0.1)).toBe('squeeze');
      expect(owPop(h + 0.2)).not.toBeNull();
    }
    expect(spineFold(GULP_AT - 0.04)).toBeGreaterThan(0.95);
    // The pectorals stay fanned through the heaves and close on the last slurp.
    expect(pecFold(SLURP_AT - 0.05)).toBeLessThan(0.3);
    expect(pecFold(GULP_AT - 0.02)).toBeGreaterThan(0.95);
    expect(lionAt(GULP_AT).kind).toBe('gone');
    expect(viperBelly(GULP_AT + 0.3).size).toBeGreaterThan(1.3);
    expect(tents(GULP_AT + 0.4)).toBeGreaterThan(0.8);
    expect(poke(OW_AT[OW_AT.length - 1]! + 0.2)).toBeGreaterThan(0.5);
    expect(tents(9)).toBe(0);
    expect(GULP_AT / LOOP_S).toBeGreaterThan(0.38);
    expect(GULP_AT / LOOP_S).toBeLessThan(0.5);
  });

  it('brings the next one out of the dark, eyes wide only as it sees the teeth', () => {
    expect(lionMurk(8.4)).toBe(1);
    expect(lionMurk(10.3)).toBe(0);
    expect(lionEyeWide(SPOT_AT - 0.1)).toBe(0);
    expect(lionEyeWide(SPOT_AT + 0.2)).toBe(1);
    for (let t = 9.6; t < 11.7; t += 0.1) {
      const it = seen(lionFish(t), viewAt(t));
      expect(it.x - it.length / 2).toBeGreaterThan(0);
      expect(it.x).toBeLessThan(1000);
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
    for (const at of OW_AT) expect(at).toBeGreaterThan(SUCK_FROM);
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
  });
});
