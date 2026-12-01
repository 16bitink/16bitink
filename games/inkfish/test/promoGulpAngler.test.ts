import { describe, expect, it } from 'vitest';
import { INKFISH_FULL_CHAPTERS } from '../content/paid';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { canSwallow, PLAYER_ABILITY } from '../src/logic/abilities';
import { addGrowth, initialGrowth, playerSizeFor } from '../src/logic/growth';
import { growthPointsFor, relationTo, scoreFor } from '../src/logic/sizing';
import { EYE, MOUTH, NOSE_X, OUTLINE, ROD_ROOT } from '../dev/promo/gulpangler/angler';
import { bodyPoint, lureAt, poseAt, squeezeAt } from '../dev/promo/gulpangler/moves';
import { SOUNDS } from '../dev/promo/gulpangler/sounds';
import {
  ANGLER_SIZE, anglerAlarm, anglerGone, bellyGlow, BODY_UNITS, CAPTIONS, captionAlpha, depth, DESSERT_FROM, eyeTurn, eyeWide, FLASH_AT, GOAL, grip, GULP_AT, growthBar, HEAVES,
  jawTips, K_L, LIGHT_ON, LOOP_S, lureGlow, MEAL_POINTS, mouthFrame, murk, POINTS_BEFORE, poke, POKE_POP, POKE_PULL, pullAt, reach, ROD_LEFT, SCALE, SCORE_TEXT, SPURT, toWorld,
  viewAt, viperBelly, viperEyes, viperFish, viperJaw, viperLength, VIPER_LEN, VIPER_SIZE, type View, type WorldFish,
} from '../dev/promo/gulpangler/story';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
const FOCUS = { x: 540, y: 800 };
const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

interface P { readonly x: number; readonly y: number }
const seenAt = (p: P, v: View): P => ({ x: FOCUS.x + v.zoom * (p.x - v.x), y: FOCUS.y + v.zoom * (p.y - v.y) });
const seen = (f: WorldFish, v: View) => ({ ...seenAt(f, v), length: v.zoom * f.length });
/** A point of the mouth's frame (body units) on screen. */
const frameSeen = (t: number, p: P): P => seenAt(toWorld(mouthFrame(t), p), viewAt(t));
/** A point of the seadevil's body on screen. */
const bodySeen = (t: number, q: P): P => frameSeen(t, bodyPoint(poseAt(t), q));

const MIDNIGHT = INKFISH_FULL_CHAPTERS.find((c) => c.id === 8)!.levels[9]!;
const SEADEVIL_LEVELS = INKFISH_FULL_CHAPTERS.flatMap((c) => c.levels).filter((l) => l.objective.kind === 'boss' && l.objective.species === 'seadevil');

describe('promo short: how did that fit (a whole anglerfish)', () => {
  it('loops: the next seadevil at the end is the first at the start, on screen where it was, scaled up by the camera’s pull-back', () => {
    expect(pullAt(END)).toBeCloseTo(pullAt(0) + 1, 6);
    const [va, vb] = [viewAt(0), viewAt(END)];
    const [a, b] = [seen(viperFish(0), va), seen(viperFish(END), vb)];
    expect(b.x).toBeCloseTo(a.x, 1);
    expect(b.y).toBeCloseTo(a.y, 1);
    expect(b.length).toBeCloseTo(a.length, 1);
    expect(wrap(viperFish(END).beat - viperFish(0).beat)).toBeCloseTo(0, 3);
    expect(viperJaw(END)).toBeCloseTo(viperJaw(0), 3);
    expect(viperBelly(END).size).toBeCloseTo(0, 6);
    expect(viperBelly(0).size).toBe(0);
    expect(viperEyes(END)).toBe(viperEyes(0));
    expect(anglerAlarm(END)).toBeCloseTo(anglerAlarm(0), 4);
    expect(murk(END)).toBe(0);
    expect(grip(END)).toBeCloseTo(grip(0), 6);
    expect(anglerGone(0)).toBe(false);
    expect(anglerGone(END)).toBe(false);
    expect(growthBar(END).alpha).toBe(0);
    expect(growthBar(0).alpha).toBe(0);
    expect(lureGlow(END)).toBeCloseTo(lureGlow(0), 3);
    // Every part of it is on screen where it was, and posed as it was.
    const [p, q] = [poseAt(0), poseAt(END)];
    for (const pt of [{ x: 0, y: 0 }, { x: NOSE_X, y: -60 }, EYE, ROD_ROOT, { x: 270, y: 140 }]) {
      const [x, y] = [bodySeen(0, pt), bodySeen(END, pt)];
      expect(y.x).toBeCloseTo(x.x, 0);
      expect(y.y).toBeCloseTo(x.y, 0);
    }
    expect(q.tailSway).toBeCloseTo(p.tailSway, 3);
    expect(q.flap).toBeCloseTo(p.flap, 3);
    expect(q.rodRise).toBeCloseTo(p.rodRise, 3);
    expect(q.rodCurl).toBeCloseTo(p.rodCurl, 3);
    expect(q.eye.turn).toBe(p.eye.turn);
    expect(q.eye.wide).toBeCloseTo(p.eye.wide, 6);
    const [la, lb] = [lureAt(0)!, lureAt(END)!];
    for (const k of ['from', 'bend', 'bulb'] as const) {
      expect(frameSeen(END, lb[k]).x).toBeCloseTo(frameSeen(0, la[k]).x, 0);
      expect(frameSeen(END, lb[k]).y).toBeCloseTo(frameSeen(0, la[k]).y, 0);
    }
    for (const x of [-100, 0, 60, 120, 300]) expect(squeezeAt(END, x)).toBeCloseTo(squeezeAt(0, x), 3);
  });

  it('opens on the jaws gripping the ball, squeezed: the face, the shut fangs and the bright lure outside, in frame, with no numbers', () => {
    expect(viperJaw(0)).toBeGreaterThan(1.5);
    expect(viperJaw(FRAME)).toBeGreaterThan(viperJaw(0));
    expect(anglerAlarm(0)).toBeGreaterThan(0.9);
    // The tail and the back of the ball are already in the jaws, squeezed to the gape; the face is out in the water.
    expect(reach(0)).toBeGreaterThan(180);
    expect(squeezeAt(0, 0)).toBeLessThan(0.95);
    expect(squeezeAt(0, 200)).toBe(1);
    expect(bodyPoint(poseAt(0), EYE).x).toBeGreaterThan(120);
    expect(eyeTurn(0)).toBe(1);
    expect(eyeWide(0)).toBe(1);
    expect(lureGlow(0)).toBeGreaterThan(0.85);
    const v = viewAt(0);
    expect(seen(viperFish(0), v).length).toBeGreaterThan(600);
    const bulb = frameSeen(0, lureAt(0)!.bulb);
    expect(bulb.x).toBeGreaterThan(650);
    expect(bulb.x).toBeLessThan(1040);
    // Below the "fits or not?" caption.
    expect(bulb.y).toBeGreaterThan(CAPTIONS[0]!.y + CAPTIONS[0]!.size);
    const nose = bodySeen(0, { x: NOSE_X, y: -60 });
    expect(nose.x).toBeGreaterThan(650);
    expect(nose.x).toBeLessThan(1000);
    expect(growthBar(0).alpha).toBe(0);
  });

  it('keeps its own mouth shut: a closed line from the jaws’ tips to the corner, inside the body', () => {
    const top = Math.min(...OUTLINE.map((p) => p.y));
    const bottom = Math.max(...OUTLINE.map((p) => p.y));
    expect(MOUTH[0]!.x).toBeGreaterThan(MOUTH[MOUTH.length - 1]!.x);
    for (const p of MOUTH) {
      expect(p.y).toBeGreaterThan(top);
      expect(p.y).toBeLessThan(bottom);
    }
    // Nothing in the pose opens a mouth: it has no jaw to open.
    expect(Object.keys(poseAt(2))).not.toContain('jaw');
  });

  it('moves smoothly on screen: no frame jumps further than a lunge, the camera, the body and the lure included', () => {
    for (let t = 0; t < LOOP_S - FRAME / 2; t += FRAME) {
      const next = (t + FRAME) % LOOP_S;
      const [v, w] = [viewAt(t), viewAt(next)];
      const [a, b] = [seen(viperFish(t), v), seen(viperFish(next), w)];
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(50);
      if (next > t) expect(Math.abs(v.zoom / w.zoom - 1)).toBeLessThan(0.03);
      const fast = (t > 4.45 && t < GULP_AT + 0.1) || t > 11.5 || t < 0.1;
      if (!anglerGone(t) && !anglerGone(next)) {
        const [e, f] = [bodySeen(t, EYE), bodySeen(next, EYE)];
        expect(Math.hypot(e.x - f.x, e.y - f.y)).toBeLessThan(fast ? 200 : 60);
      }
      const [l, m] = [lureAt(t), lureAt(next)];
      if (l && m && !(t < GULP_AT && next >= GULP_AT)) {
        const [x, y] = [frameSeen(t, l.bulb), frameSeen(next, m.bulb)];
        expect(Math.hypot(x.x - y.x, x.y - y.y)).toBeLessThan(fast || Math.abs(t - FLASH_AT) < 0.5 ? 240 : 90);
      }
    }
  });

  it('keeps the viper in frame and above the growth bar', () => {
    for (let t = 0; t < LOOP_S; t += 0.1) {
      const s = seen(viperFish(t), viewAt(t));
      expect(s.length).toBeGreaterThan(280);
      expect(s.x + s.length / 2).toBeGreaterThan(160);
      expect(s.y).toBeGreaterThan(560);
      expect(s.y).toBeLessThan(960);
    }
  });

  it('is faithful to the game: the game’s black seadevil (a boss you can eat), staged a peer only the gape can swallow, worth a stage-up', () => {
    expect(PLAYER_ABILITY.viperfish).toBe('gape');
    expect(SEADEVIL_LEVELS.length).toBeGreaterThan(0);
    expect(MIDNIGHT.playerSizes[3]).toBe(VIPER_SIZE);
    expect(MIDNIGHT.playerSizes[4]! / MIDNIGHT.playerSizes[3]!).toBeCloseTo(SCALE, 6);
    expect(MIDNIGHT.tiers[MIDNIGHT.tiers.length - 1]).toBe(GOAL);
    for (const [viper, devil] of [[VIPER_SIZE, ANGLER_SIZE], [VIPER_SIZE * SCALE, ANGLER_SIZE * SCALE]] as const) {
      expect(relationTo(viper, devil)).toBe('peer');
      expect(devil).toBeGreaterThan(viper);
      expect(canSwallow('gape', relationTo(viper, devil))).toBe(true);
      expect(canSwallow('ink', relationTo(viper, devil))).toBe(false);
    }
    const before = addGrowth(MIDNIGHT, initialGrowth, POINTS_BEFORE);
    const after = addGrowth(MIDNIGHT, before, growthPointsFor(ANGLER_SIZE));
    expect(playerSizeFor(MIDNIGHT, before.tier)).toBe(VIPER_SIZE);
    expect(playerSizeFor(MIDNIGHT, after.tier)).toBe(MIDNIGHT.playerSizes[4]);
    expect(MEAL_POINTS).toBe(growthPointsFor(ANGLER_SIZE));
    expect(SCORE_TEXT).toBe(`+${scoreFor(ANGLER_SIZE, 1)}`);
    // Most of the viper's length, and a ball nearly as deep as it is long.
    expect((BODY_UNITS * K_L) / VIPER_LEN).toBeGreaterThan(0.8);
  });

  it('goes in tail first, a heave at a time, its light on all the way down, and flashes the viper in the face', () => {
    for (const h of HEAVES) expect(depth(h + 0.3)).toBeGreaterThan(depth(h - 0.05));
    for (let t = 0; t < POKE_POP; t += 0.05) expect(lureGlow(t)).toBeGreaterThan(0.8);
    expect(lureGlow(FLASH_AT + 0.02)).toBeGreaterThan(1.5);
    expect(viperEyes(FLASH_AT - 0.05)).toBeNull();
    expect(viperEyes(FLASH_AT + 0.1)).toBe('squeeze');
    // Its face is out through the heaves, in by the gulp.
    for (const t of [0.5, 1.5, 2.4, 3.2]) expect(bodyPoint(poseAt(t), EYE).x).toBeGreaterThan(0);
    expect(bodyPoint(poseAt(GULP_AT - 0.01), { x: NOSE_X, y: -60 }).x).toBeLessThan(10);
    // The jaws squeeze it all the way in.
    for (const t of [1, 2, 3, 4]) {
      const tips = jawTips(t);
      expect(squeezeAt(t, -50) * 146).toBeLessThanOrEqual((tips.lower.y - tips.upper.y) / 2 + 1);
    }
  });

  it('swallows it whole on the gulp but for the lure, slurped in last with a pop; then the belly glows and goes dark', () => {
    expect(anglerGone(GULP_AT)).toBe(true);
    expect(viperJaw(GULP_AT - 0.01)).toBeGreaterThan(2.5);
    expect(viperJaw(GULP_AT + 0.1)).toBeLessThan(0.05);
    expect(viperBelly(GULP_AT + 0.3).size).toBeGreaterThan(1);
    expect(GULP_AT / LOOP_S).toBeGreaterThan(0.38);
    expect(GULP_AT / LOOP_S).toBeLessThan(0.5);
    expect(poke(GULP_AT - 0.01)).toBeNull();
    expect(poke(GULP_AT + 0.2)!.out).toBeGreaterThan(ROD_LEFT * 0.9);
    expect(poke(POKE_POP - 0.01)!.out).toBeLessThan(12);
    expect(poke(POKE_PULL + 0.2)!.out).toBeLessThan(poke(POKE_PULL - 0.25)!.out);
    expect(lureAt(GULP_AT + 0.3)).not.toBeNull();
    expect(lureAt(POKE_POP)).toBeNull();
    expect(lureAt(DESSERT_FROM - 0.1)).toBeNull();
    expect(lureAt(LIGHT_ON - 0.1)!.glow).toBe(0);
    expect(bellyGlow(POKE_POP - 0.2)).toBe(0);
    expect(bellyGlow(6.4)).toBeGreaterThan(0.7);
    expect(bellyGlow(7.15)).toBeLessThan(0.3);
    expect(bellyGlow(8.3)).toBe(0);
  });

  it('brings the next one out of the dark, lure first, facing away, its eye turning as it sees the teeth', () => {
    expect(lureGlow(LIGHT_ON - 0.05)).toBe(0);
    expect(lureGlow(LIGHT_ON + 0.5)).toBeGreaterThan(0.8);
    expect(murk(LIGHT_ON + 0.1)).toBe(1);
    expect(murk(10.2)).toBe(0);
    for (let t = DESSERT_FROM; t < LOOP_S - 0.05; t += 0.05) expect(reach(t + 0.05)).toBeGreaterThanOrEqual(reach(t) - 0.5);
    // Its bulb is in view once it's lit.
    for (let t = LIGHT_ON; t < LOOP_S; t += 0.1) {
      const b = frameSeen(t, lureAt(t)!.bulb);
      expect(b.x).toBeGreaterThan(60);
      expect(b.x).toBeLessThan(1060);
      expect(b.y).toBeGreaterThan(280);
    }
    expect(eyeTurn(10.8)).toBe(0);
    expect(eyeTurn(11.3)).toBe(1);
    const [ka, kb] = [mouthFrame(0).k * viewAt(0).zoom, mouthFrame(END).k * viewAt(END).zoom];
    expect(kb).toBeCloseTo(ka, 3);
  });

  it('grows one stage on the meal: SCALE times longer, as the game steps sizes', () => {
    expect(viperLength(SPURT - 0.01)).toBeCloseTo(VIPER_LEN, 6);
    expect(viperLength(SPURT + 2)).toBeCloseTo(VIPER_LEN * SCALE, 2);
  });

  it('asks "fits or not?" from frame 1, lands "how did THAT fit" at the gulp, matches either side of the loop point and keeps words in y 270-1250', () => {
    expect(CAPTIONS.map((c) => c.text)).toEqual(['fits or not?', 'how did THAT fit', 'there was a light…', 'dinner is served…\nagain']);
    const fits = CAPTIONS[0]!;
    expect(captionAlpha(fits, 0)).toBe(1);
    expect(captionAlpha(fits, 1.0)).toBe(1);
    expect(captionAlpha(fits, 1.35)).toBe(0);
    expect(fits.y).toBeGreaterThanOrEqual(300);
    expect(fits.y).toBeLessThanOrEqual(380);
    for (const c of CAPTIONS) {
      expect(captionAlpha(c, END)).toBeCloseTo(captionAlpha(c, 0), 3);
      if (c !== fits) expect(captionAlpha(c, 0)).toBe(0);
      const rows = c.text.split('\n').length;
      expect(c.y - c.size / 2).toBeGreaterThan(270);
      expect(c.y + (rows - 1) * c.size * 1.02 + c.size / 2).toBeLessThan(1250);
    }
    for (let t = 0; t < LOOP_S; t += 0.05) expect(CAPTIONS.filter((c) => captionAlpha(c, t) > 0).length).toBeLessThanOrEqual(1);
    expect(captionAlpha(CAPTIONS[1]!, GULP_AT + 0.5)).toBe(1);
    expect(captionAlpha(CAPTIONS[2]!, 7.3)).toBe(1);
  });

  it('lasts a whole number of video frames and line-boil cycles, with every sound inside the loop', () => {
    expect((LOOP_S * 30) % 1).toBe(0);
    expect((LOOP_S * BOIL_FPS) % BOIL_FRAMES).toBe(0);
    expect(LOOP_S % 1.5).toBe(0);
    for (const s of SOUNDS) {
      expect(s.t).toBeGreaterThanOrEqual(0);
      expect(s.t).toBeLessThan(LOOP_S);
      expect(s.gain).toBeLessThanOrEqual(1);
    }
    for (const [id, at] of [['eatBig', GULP_AT], ['eat', POKE_POP], ['zap', FLASH_AT], ['click', LIGHT_ON]] as const) {
      expect(SOUNDS.some((c) => c.id === id && Math.abs(c.t - at) < 0.05)).toBe(true);
    }
  });
});
