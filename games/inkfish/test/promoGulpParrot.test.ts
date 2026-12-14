import { describe, expect, it } from 'vitest';
import { INKFISH_FULL_CHAPTERS } from '../content/paid';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { canSwallow, PLAYER_ABILITY } from '../src/logic/abilities';
import { addGrowth, initialGrowth, playerSizeFor } from '../src/logic/growth';
import { growthPointsFor, relationTo, scoreFor } from '../src/logic/sizing';
import { SPECIES_INFO } from '../src/levels/species';
import { SOUNDS } from '../dev/promo/gulpparrot/sounds';
import {
  BEAK_BITE_AT, BITE_AT, captionAlpha, crunch, DRAWN_PARROT_LEN, GOAL, GRIP_JAW, GULP_AT, growthBar, HEAVES, insertion, LOOP_S, MEAL_POINTS, PARROT_LEN,
  PARROT_SIZE, parrotAlarm, parrotAt, parrotJaw, parrotMurk, parrotSquash, POINTS_BEFORE, pullAt, sandPuff, SCALE, SCORE_TEXT, SPURT, viewAt, viperBelly,
  viperEyes, viperFish, viperJaw, viperLength, VIPER_LEN, VIPER_SIZE, type View, type WorldFish,
} from '../dev/promo/gulpparrot/story';
import { CAPTIONS } from '../dev/promo/gulpparrot/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FOCUS = { x: 540, y: 800 };

interface P { readonly x: number; readonly y: number }
const seenAt = (p: P, v: View): P => ({ x: FOCUS.x + v.zoom * (p.x - v.x), y: FOCUS.y + v.zoom * (p.y - v.y) });
const seen = (f: WorldFish, v: View) => ({ ...seenAt(f, v), length: v.zoom * f.length });

const parrot = (t: number): WorldFish => {
  const a = parrotAt(t);
  if (a.kind === 'gone') throw new Error(`no parrotfish at ${t}`);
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

describe('promo short: how did that fit a whole parrotfish', () => {
  it('loops: the next parrotfish at the end is the first at the start', () => {
    expect(pullAt(END)).toBeCloseTo(pullAt(0) + 1, 6);
    const [va, vb] = [viewAt(0), viewAt(END)];
    expectSameOnScreen(viperFish(0), va, viperFish(END), vb);
    expectSameOnScreen(parrot(0), va, parrot(END), vb);
    expect(parrotAt(0).kind).toBe('swimming');
    expect(parrotAt(END).kind).toBe('swimming');
    expect(viperJaw(END)).toBeCloseTo(viperJaw(0), 3);
    expect(viperBelly(END).size).toBeCloseTo(0, 6);
    expect(viperEyes(END)).toBe(viperEyes(0));
    expect(parrotAlarm(END)).toBeCloseTo(parrotAlarm(0), 4);
    expect(parrotSquash(END)).toBeCloseTo(parrotSquash(0), 4);
    expect(parrotJaw(END)).toBe(0);
    expect(parrotMurk(END)).toBe(0);
    expect(sandPuff(END)).toBe(0);
    expect(growthBar(END).alpha).toBe(0);
    expect(growthBar(0).alpha).toBe(0);
  });

  it('opens on the jaws gripping its beak and brow, its eye outside, its own beak shut, the whole fish big and in frame', () => {
    expect(viperJaw(0)).toBeGreaterThan(1.5);
    expect(viperJaw(0)).toBeLessThanOrEqual(GRIP_JAW + 1e-9);
    expect(viperJaw(0.3)).toBeLessThanOrEqual(GRIP_JAW + 1e-9);
    expect(parrotAlarm(0)).toBeGreaterThan(0.9);
    for (const t of [0, 0.3, 0.75, 1.5]) expect(parrotJaw(t)).toBe(0);
    const v = viewAt(0);
    const you = seen(viperFish(0), v);
    const it = seen(parrot(0), v);
    expect(parrot(0).facing).toBe(-1);
    const nose = it.x - it.length / 2;
    const lips = you.x + you.length * 0.47;
    // The beak just inside the lips, the eye (14% back) outside them, and the whole fish in frame.
    expect(nose).toBeLessThan(lips);
    expect(nose + it.length * 0.14).toBeGreaterThan(lips);
    expect(it.x + it.length * 0.62).toBeLessThan(1080);
    // The meal is big: over a third of the frame's width on its own, and with the head it fills most of it.
    expect(it.length).toBeGreaterThan(0.35 * 1080);
    expect(it.x + it.length / 2 - (you.x + you.length * 0.2)).toBeGreaterThan(0.6 * 1080);
  });

  it('moves smoothly on screen: no frame jumps further than a lunge', () => {
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const next = (t + FRAME) % LOOP_S;
      const [v, w] = [viewAt(t), viewAt(next)];
      const a = seen(viperFish(t), v);
      const b = seen(viperFish(next), w);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(64);
      const fa = parrotAt(t);
      const fb = parrotAt(next);
      if (fa.kind !== 'gone' && fb.kind !== 'gone') {
        const p = seen(fa.fish, v);
        const q = seen(fb.fish, w);
        expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(72);
      }
    }
  });

  it('is faithful to the game: a parrotfish the viper can swallow, worth a stage-up', () => {
    expect(PLAYER_ABILITY.viperfish).toBe('gape');
    expect(SPECIES_INFO.parrotfish.note).toContain('Beaked');
    // The reef chapter spawns parrotfish at 32 to 46 (content/paid.ts): the biggest of them, a peer of the 51 viper.
    expect(PARROT_SIZE).toBe(46);
    expect(relationTo(VIPER_SIZE, PARROT_SIZE)).toBe('peer');
    expect(canSwallow('gape', relationTo(VIPER_SIZE, PARROT_SIZE))).toBe(true);
    expect(MIDNIGHT.playerSizes[3]).toBe(VIPER_SIZE);
    expect(DRAWN_PARROT_LEN).toBeGreaterThan(PARROT_LEN);
    const before = addGrowth(MIDNIGHT, initialGrowth, POINTS_BEFORE);
    const after = addGrowth(MIDNIGHT, before, growthPointsFor(PARROT_SIZE));
    expect(playerSizeFor(MIDNIGHT, after.tier)).toBe(MIDNIGHT.playerSizes[4]);
    expect(MEAL_POINTS).toBe(growthPointsFor(PARROT_SIZE));
    expect(SCORE_TEXT).toBe(`+${scoreFor(PARROT_SIZE, 1)}`);
    expect(MIDNIGHT.tiers[MIDNIGHT.tiers.length - 1]).toBe(GOAL);
  });

  it('bites back once at the first heave and holds on, then goes down in two heaves and a slurp', () => {
    expect(BEAK_BITE_AT).toBeCloseTo(HEAVES[0] + 0.02, 6);
    expect(crunch(BEAK_BITE_AT + 0.1)).toBeGreaterThanOrEqual(0);
    expect(crunch(HEAVES[1] + 0.1)).toBeLessThan(0);
    expect(parrotJaw(BEAK_BITE_AT - 0.05)).toBeGreaterThan(0.2);
    expect(parrotJaw(BEAK_BITE_AT + 0.01)).toBe(0);
    expect(viperEyes(BEAK_BITE_AT + 0.1)).toBe('squeeze');
    // Holding on: no further in after the first heave than before it.
    expect(insertion(HEAVES[1] - 0.05)).toBeLessThanOrEqual(insertion(HEAVES[0] - 0.05));
    expect(insertion(HEAVES[2] + 0.4)).toBeGreaterThan(insertion(HEAVES[1] - 0.05) + 0.3);
    // The jaws stretch wider as its deep middle comes to the lips.
    expect(viperJaw(HEAVES[2] + 0.5)).toBeGreaterThan(viperJaw(1.5) + 0.5);
    expect(insertion(BITE_AT + 0.5)).toBeGreaterThan(0);
    expect(parrotAt(GULP_AT).kind).toBe('gone');
    expect(viperBelly(GULP_AT + 0.3).size).toBeGreaterThan(1);
    expect(viperBelly(9.7).size).toBeCloseTo(0, 6);
    expect(GULP_AT / LOOP_S).toBeGreaterThan(0.38);
    expect(GULP_AT / LOOP_S).toBeLessThan(0.5);
  });

  it('brings the next one out of the dark with a puff of white sand behind it, the whole fish in frame', () => {
    expect(parrotMurk(8.4)).toBe(1);
    expect(parrotMurk(9.8)).toBe(0);
    expect(sandPuff(10.0)).toBeGreaterThan(0.9);
    for (let t = 9.6; t < 11.7; t += 0.1) {
      const it = seen(parrot(t), viewAt(t));
      expect(it.x - it.length / 2).toBeGreaterThan(0);
      expect(it.x + it.length * 0.62).toBeLessThan(1080);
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
      expect(c.y + (rows - 1) * c.size * 1.02 + c.size / 2).toBeLessThan(1250);
      expect(c.y + (rows - 1) * c.size * 1.02).toBeLessThan(560);
    }
    for (let t = 0; t < LOOP_S; t += 0.05) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length).toBeLessThanOrEqual(1);
    const fit = CAPTIONS.find((c) => c.text === 'how did THAT fit')!;
    expect(fit.from).toBeGreaterThanOrEqual(GULP_AT);
    expect(fit.from).toBeLessThanOrEqual(GULP_AT + 0.2);
    expect(captionAlpha(CAPTIONS[0]!, 0.3)).toBe(1);
    expect(CAPTIONS.some((c) => c.text.includes('beach'))).toBe(true);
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
    expect(SOUNDS.some((c) => c.id === 'smash' && c.t === BEAK_BITE_AT)).toBe(true);
  });
});
