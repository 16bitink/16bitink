import { describe, expect, it } from 'vitest';
import { INKFISH_FULL_CHAPTERS } from '../content/paid';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { canSwallow, PLAYER_ABILITY } from '../src/logic/abilities';
import { addGrowth, initialGrowth, playerSizeFor } from '../src/logic/growth';
import { growthPointsFor, relationTo, scoreFor } from '../src/logic/sizing';
import { SOUNDS } from '../dev/promo/gulpcoela/sounds';
import {
  bellyKicks, BITE_AT, captionAlpha, caught, COEL_LEN, COEL_SIZE, coelAlarm, coelAt, coelMurk, coelSquash, DRAWN_COEL_LEN, GOAL, GULP_AT, growthBar, heaveKick, HEAVES,
  insertion, LOOP_S, MEAL_POINTS, NOSE_SHARE, paddleAt, POINTS_BEFORE, pullAt, SCALE, SCORE_TEXT, SLURP_AT, SPOT_AT, SPURT, SUCK_FROM, viewAt, viperBelly, viperEyes,
  viperFish, viperJaw, viperLength, VIPER_LEN, VIPER_SIZE, type View, type WorldFish,
} from '../dev/promo/gulpcoela/story';
import { CAPTIONS } from '../dev/promo/gulpcoela/words';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FOCUS = { x: 540, y: 800 };
const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

interface P { readonly x: number; readonly y: number }
const seenAt = (p: P, v: View): P => ({ x: FOCUS.x + v.zoom * (p.x - v.x), y: FOCUS.y + v.zoom * (p.y - v.y) });
const seen = (f: WorldFish, v: View) => ({ ...seenAt(f, v), length: v.zoom * f.length });

const coelFish = (t: number): WorldFish => {
  const a = coelAt(t);
  if (a.kind === 'gone') throw new Error(`no coelacanth at ${t}`);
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
  expect(wrap(b.beat - a.beat)).toBeCloseTo(0, 3);
}

/** Chapter 8's last level (the viper's sizes) and chapter 7, where the coelacanths live. */
const MIDNIGHT = INKFISH_FULL_CHAPTERS.find((c) => c.id === 8)!.levels[9]!;
const TWILIGHT = INKFISH_FULL_CHAPTERS.find((c) => c.id === 7)!;

describe('promo short: how did that fit a whole coelacanth', () => {
  it('loops: the next coelacanth at the end is the first at the start, scaled up by the camera’s pull-back', () => {
    expect(pullAt(END)).toBeCloseTo(pullAt(0) + 1, 6);
    const [va, vb] = [viewAt(0), viewAt(END)];
    expectSameOnScreen(viperFish(0), va, viperFish(END), vb);
    expectSameOnScreen(coelFish(0), va, coelFish(END), vb);
    expect(coelAt(0).kind).toBe('swimming');
    expect(coelAt(END).kind).toBe('swimming');
    expect(viperJaw(END)).toBeCloseTo(viperJaw(0), 3);
    expect(viperBelly(END).size).toBeCloseTo(0, 6);
    expect(viperBelly(0).size).toBe(0);
    expect(viperEyes(END)).toBe(viperEyes(0));
    expect(coelAlarm(END)).toBeCloseTo(coelAlarm(0), 4);
    expect(coelMurk(END)).toBeCloseTo(0, 6);
    expect(coelSquash(END)).toBe(coelSquash(0));
    expect(bellyKicks(END)).toEqual([0, 0]);
    expect(bellyKicks(0)).toEqual([0, 0]);
    expect(growthBar(END).alpha).toBe(0);
    expect(growthBar(0).alpha).toBe(0);
    // Its lobed fins (and the tail they drive) are mid-stroke where they were.
    const [pa, pb] = [paddleAt(0), paddleAt(END)];
    expect(wrap(pb.phase - pa.phase)).toBeCloseTo(0, 3);
    expect(wrap(0.5 * pb.phase - 0.5 * pa.phase)).toBeCloseTo(0, 3);
    expect(pb.effort).toBeCloseTo(pa.effort, 3);
    expect(pb.bend).toBeCloseTo(pa.bend, 3);
  });

  it('opens on the jaws gripping its snout, its eye and whole body beside the lips, its "!" up, and no numbers', () => {
    expect(viperJaw(0)).toBeGreaterThan(1.5);
    expect(viperJaw(FRAME)).toBeGreaterThan(viperJaw(0));
    expect(coelAlarm(0)).toBeGreaterThan(0.9);
    const v = viewAt(0);
    const you = seen(viperFish(0), v);
    const it = seen(coelFish(0), v);
    expect(coelFish(0).facing).toBe(-1);
    const nose = it.x - it.length * NOSE_SHARE;
    const lips = you.x + you.length * 0.47;
    // The snout is between the jaws, its eye (0.11 of its length back) at the lips.
    expect(nose).toBeLessThan(lips - it.length * 0.05);
    expect(nose).toBeGreaterThan(lips - it.length * 0.16);
    // The whole coelacanth, tail tip included, is in frame, and it is big: well over a third of the width.
    expect(nose + it.length).toBeLessThan(1080);
    expect(it.length).toBeGreaterThan(0.55 * 1080);
    expect(lips).toBeGreaterThan(330);
    expect(lips).toBeLessThan(520);
    expect(you.length).toBeGreaterThan(600);
    expect(caught(0)).toBeGreaterThan(0.9);
    expect(growthBar(0).alpha).toBe(0);
  });

  it('moves smoothly on screen: no frame jumps further than a lunge, the camera included', () => {
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const next = (t + FRAME) % LOOP_S;
      const [v, w] = [viewAt(t), viewAt(next)];
      const a = seen(viperFish(t), v);
      const b = seen(viperFish(next), w);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(56);
      expect(Math.hypot(v.zoom * v.x - w.zoom * w.x, v.zoom * v.y - w.zoom * w.y)).toBeLessThan(56);
      const fa = coelAt(t);
      const fb = coelAt(next);
      if (fa.kind !== 'gone' && fb.kind !== 'gone') {
        const p = seen(fa.fish, v);
        const q = seen(fb.fish, w);
        expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(63);
      }
    }
  });

  it('keeps the viper big, its head in frame (all of it for the belly), and between the captions and the growth bar', () => {
    for (let t = 0; t < LOOP_S; t += 0.1) {
      const s = seen(viperFish(t), viewAt(t));
      expect(s.length).toBeGreaterThan(600);
      expect(s.x + s.length / 2).toBeLessThan(1080);
      expect(s.x + s.length * 0.3).toBeGreaterThan(0);
      if (t > GULP_AT && t < 7.5) expect(s.x - s.length / 2).toBeGreaterThan(-20);
      expect(s.y).toBeGreaterThan(620);
      expect(s.y).toBeLessThan(960);
    }
  });

  it('is faithful to the game: chapter 7’s coelacanth, a peer of the viper, that only the gape can swallow, worth a stage-up', () => {
    expect(PLAYER_ABILITY.viperfish).toBe('gape');
    expect(MIDNIGHT.playerSizes[3]).toBe(VIPER_SIZE);
    expect(MIDNIGHT.playerSizes[4]! / MIDNIGHT.playerSizes[3]!).toBeCloseTo(SCALE, 6);
    expect(MIDNIGHT.tiers[MIDNIGHT.tiers.length - 1]).toBe(GOAL);
    // Chapter 7's levels spawn coelacanths from 48 (Lights Out) to 84: this one is inside that range.
    const spawned = TWILIGHT.levels.flatMap((l) => l.spawns).filter((s) => s.species === 'coelacanth');
    expect(spawned.length).toBeGreaterThan(0);
    expect(Math.min(...spawned.map((s) => s.size[0]))).toBeLessThanOrEqual(COEL_SIZE);
    expect(Math.max(...spawned.map((s) => s.size[1]))).toBeGreaterThanOrEqual(COEL_SIZE);
    for (const [viper, coel] of [[VIPER_SIZE, COEL_SIZE], [VIPER_SIZE * SCALE, COEL_SIZE * SCALE]] as const) {
      expect(relationTo(viper, coel)).toBe('peer');
      expect(coel).toBeGreaterThan(viper);
      expect(canSwallow('gape', relationTo(viper, coel))).toBe(true);
      expect(canSwallow('ink', relationTo(viper, coel))).toBe(false);
    }
    // Drawn a little longer than the game draws it, never shorter.
    expect(DRAWN_COEL_LEN).toBeGreaterThan(COEL_LEN);
    expect(DRAWN_COEL_LEN / VIPER_LEN).toBeLessThan(1.25);
    const before = addGrowth(MIDNIGHT, initialGrowth, POINTS_BEFORE);
    const after = addGrowth(MIDNIGHT, before, growthPointsFor(COEL_SIZE));
    expect(playerSizeFor(MIDNIGHT, before.tier)).toBe(VIPER_SIZE);
    expect(playerSizeFor(MIDNIGHT, after.tier)).toBe(MIDNIGHT.playerSizes[4]);
    expect(MEAL_POINTS).toBe(growthPointsFor(COEL_SIZE));
    expect(SCORE_TEXT).toBe(`+${scoreFor(COEL_SIZE, 1)}`);
    expect(SCORE_TEXT).toBe('+560');
  });

  it('swallows it whole, head first, tail last: dragged in, its fins kicking at every heave, a big belly that it kicks from inside', () => {
    const before = coelFish(SUCK_FROM - 1e-6);
    const after = coelFish(SUCK_FROM);
    expect(Math.hypot(before.x - after.x, before.y - after.y)).toBeLessThan(1);
    expect(insertion(BITE_AT + 0.5)).toBeGreaterThan(0.2);
    expect(insertion(GULP_AT - 1e-6)).toBeGreaterThan(0.95);
    expect(insertion(SLURP_AT - 0.01)).toBeLessThan(0.6);
    for (const h of HEAVES) {
      expect(heaveKick(h + 0.15)).toBeGreaterThan(0.9);
      expect(paddleAt(h + 0.15).effort).toBeGreaterThan(paddleAt(h - 0.3).effort);
    }
    // Paddling harder in the jaws than free.
    expect(paddleAt(2.4).effort).toBeGreaterThan(paddleAt(9.5).effort);
    expect(coelAt(GULP_AT).kind).toBe('gone');
    expect(viperJaw(GULP_AT - 0.01)).toBeGreaterThan(2.5);
    expect(viperJaw(GULP_AT + 0.1)).toBeLessThan(0.05);
    expect(viperBelly(GULP_AT + 0.3).size).toBeGreaterThan(1.5);
    // The kicks alternate: one fin, then the other.
    const kicks = Array.from({ length: 60 }, (_, i) => bellyKicks(GULP_AT + 0.4 + i * 0.03));
    expect(Math.max(...kicks.map((k) => k[0]))).toBeGreaterThan(0.9);
    expect(Math.max(...kicks.map((k) => k[1]))).toBeGreaterThan(0.9);
    for (const k of kicks) expect(Math.min(k[0], k[1])).toBeLessThan(0.05);
    expect(bellyKicks(8)).toEqual([0, 0]);
    expect(GULP_AT / LOOP_S).toBeGreaterThan(0.38);
    expect(GULP_AT / LOOP_S).toBeLessThan(0.5);
  });

  it('brings the next coelacanth out of the dark, facing the viper, and keeps it in frame from the "!" to the strike', () => {
    expect(coelMurk(8.2)).toBe(0);
    expect(coelMurk(8.4)).toBe(1);
    expect(coelMurk(10.5)).toBe(0);
    expect(coelFish(9).facing).toBe(-1);
    for (let t = 10.3; t < 11.7; t += 0.1) {
      const it = seen(coelFish(t), viewAt(t));
      expect(it.x - it.length * NOSE_SHARE).toBeGreaterThan(0);
      expect(it.x - it.length * 0.2).toBeLessThan(1000);
    }
    expect(coelAlarm(SPOT_AT - 0.05)).toBe(0);
    expect(coelAlarm(SPOT_AT + 0.2)).toBeGreaterThan(0.9);
  });

  it('grows one stage on the meal: SCALE times longer, as the game steps sizes', () => {
    expect(viperLength(SPURT - 0.01)).toBeCloseTo(VIPER_LEN, 6);
    expect(viperLength(SPURT + 2)).toBeCloseTo(VIPER_LEN * SCALE, 2);
  });

  it('shows one phrase at a time, the same either side of the loop point, the first fully up on frame 1, all in y 270..1250', () => {
    for (const c of CAPTIONS) {
      expect(captionAlpha(c, END)).toBeCloseTo(captionAlpha(c, 0), 3);
      const rows = c.text.split('\n').length;
      expect(c.y - c.size * 0.6).toBeGreaterThan(270);
      expect(c.y + (rows - 1) * c.size * 1.02).toBeLessThan(560);
      expect(c.text.split(' ').length).toBeGreaterThan(1);
    }
    // Frame 1 has a readable line at full strength, and so do the frames either side of the seam.
    const first = CAPTIONS.find((c) => c.text === 'survived the dinosaurs…')!;
    for (const t of [0, 0.3, END]) expect(captionAlpha(first, t)).toBe(1);
    expect(captionAlpha(CAPTIONS.find((c) => c.text === '…not this guy')!, 2.85)).toBe(1);
    expect(CAPTIONS.map((c) => c.text)).toEqual(expect.arrayContaining(['survived the dinosaurs…', '…not this guy', 'how did THAT fit']));
    const on = CAPTIONS.find((c) => c.text === 'how did THAT fit')!;
    expect(on.from).toBeLessThanOrEqual(GULP_AT + 0.2);
    expect(on.from).toBeGreaterThanOrEqual(GULP_AT);
    for (let t = 0; t < LOOP_S; t += 0.05) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length).toBeLessThanOrEqual(1);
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
