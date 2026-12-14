import { describe, expect, it } from 'vitest';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { BIRD_INFO, ZONE_BIRDS } from '../src/logic/birds';
import { growthPointsFor, relationTo, scoreFor } from '../src/logic/sizing';
import { SPECIES_INFO } from '../src/levels/species';
import { BREACH, featherAt, mealAt, mealGone, mealPoint, splashAge, turnAt, type MealPose } from '../dev/promo/gulppelican/meal';
import { pelicanPoints } from '../dev/promo/gulppelican/pelican';
import { SOUNDS } from '../dev/promo/gulppelican/sounds';
import {
  BITE_AT, camAt, CAPTIONS, captionAlpha, DESSERT_FROM, fishAt, FISH_SIZE, FISH_SIZE_WHEN_IT_CAME, GULP_AT, growthBar, HEAVES, LOOP_S, lumpAt, MEAL_POINTS,
  pelicanAlarm, PELICAN_SIZE, SCALE, SCORE_TEXT, SLURP_AT, SPOT_AT, SPURT, toScreen,
} from '../dev/promo/gulppelican/story';
import { fishPoint, mouthFrame } from '../dev/promo/gulppelican/trevally';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
interface P { readonly x: number; readonly y: number }
const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.y - b.y);
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const fishSeen = (t: number, q: P): P => toScreen(camAt(t), fishPoint(fishAt(t), q));
const meal = (t: number): MealPose => {
  const g = mealAt(t);
  if (!g) throw new Error(`no pelican at ${t}`);
  return g;
};
const seen = (t: number, q: P): P => toScreen(camAt(t), mealPoint(meal(t), q));
/** The pelican's outline points at t (own units): crown, eye, bill tip, pouch, tail, back, feet. */
const outline = (t: number): P[] => Object.values(pelicanPoints(meal(t).look.head));
const BODY: P = { x: 0, y: 0 };

describe('promo short: how did that fit (a whole pelican)', () => {
  it('loops: the fish, the pelican and the camera end where they began, scaled up by the growth and pulled back', () => {
    const [ca, cb] = [camAt(0), camAt(END)];
    expect(cb.sea).toBeCloseTo(ca.sea, 3);
    expect(cb.zoom * SCALE).toBeCloseTo(ca.zoom, 4);
    for (const q of [{ x: 0, y: 0 }, { x: 480, y: 24 }, { x: -560, y: -230 }]) {
      expect(dist(fishSeen(0, q), fishSeen(END, q))).toBeLessThan(1);
    }
    const [fa, fb] = [fishAt(0), fishAt(END)];
    expect(fb.jaw).toBeCloseTo(fa.jaw, 3);
    expect(fb.tilt).toBeCloseTo(fa.tilt, 3);
    expect(wrap(fb.sweep - fa.sweep)).toBeCloseTo(0, 3);
    expect(fb.look).toBeCloseTo(fa.look, 3);
    expect(lumpAt(0)).toBe(0);
    expect(lumpAt(END)).toBeCloseTo(0, 6);
    const [pa, pb] = [outline(0), outline(END)];
    pa.forEach((q, i) => expect(dist(seen(0, q), seen(END, pb[i]!))).toBeLessThan(2));
    const [ga, gb] = [meal(0).look, meal(END).look];
    expect(gb.head.alarm).toBeCloseTo(ga.head.alarm, 3);
    expect(gb.head.a).toBeCloseTo(ga.head.a, 3);
    expect(wrap(gb.legs[0] - ga.legs[0])).toBeCloseTo(0, 2);
    expect(wrap(gb.legs[1] - ga.legs[1])).toBeCloseTo(0, 2);
    expect(pelicanAlarm(END)).toBeCloseTo(pelicanAlarm(0), 4);
    expect(growthBar(0).alpha).toBe(0);
    expect(growthBar(END).alpha).toBe(0);
    // The breach's splash is the same splash either side of the seam.
    expect(splashAge(BREACH, 0)).toBeCloseTo(0.45, 3);
    expect(splashAge(BREACH, END)).toBeCloseTo(0.45, 3);
  });

  it('opens mid-leap: jaws round the whole pelican, bill shut, eye wide, the "!" up, big in the frame, nothing written', () => {
    const f = fishAt(0);
    const g = meal(0);
    expect(f.jaw).toBe(1);
    expect(f.tilt).toBeGreaterThan(0.6);
    expect(g.held).toBe(true);
    expect(g.flip).toBe(1);
    expect(g.look.head.gape).toBe(0);
    expect(g.look.head.alarm).toBe(1);
    expect(pelicanAlarm(0)).toBeGreaterThan(0.9);
    // The nose out of the water, the tail still in it.
    const sea = camAt(0).sea;
    expect(fishSeen(0, { x: 480, y: 24 }).y).toBeLessThan(sea - 250);
    expect(fishSeen(0, { x: -560, y: 0 }).y).toBeGreaterThan(sea);
    // Gripped: the body's middle and tail inside the lips, between the jaws (within the gape's width), its head and bill out in front, back up.
    const mf = mouthFrame(f);
    const lips = toScreen(camAt(0), mf.origin);
    const local = (q: P): P => {
      const s = mealPoint(g, q);
      const [dx, dy] = [s.x - mf.origin.x, s.y - mf.origin.y];
      return { x: (dx * mf.ex.x + dy * mf.ex.y) / mf.k, y: (dx * mf.ey.x + dy * mf.ey.y) / mf.k };
    };
    expect(local(BODY).x).toBeLessThan(0);
    expect(local(pelicanPoints(g.look.head).tail).x).toBeLessThan(0);
    expect(Math.abs(local(BODY).y)).toBeLessThan(120);
    const p = pelicanPoints(g.look.head);
    expect(seen(0, p.eye).x).toBeGreaterThan(lips.x);
    expect(seen(0, p.billTip).x).toBeGreaterThan(lips.x);
    expect(seen(0, p.crown).y).toBeLessThan(seen(0, p.feet).y);
    // The pelican alone is over 35% of the width, inside the frame; with the fish 60-95%.
    const px = outline(0).map((q) => seen(0, q).x);
    expect((Math.max(...px) - Math.min(...px)) / 1080).toBeGreaterThan(0.35);
    expect(Math.max(...px)).toBeLessThan(1080);
    const xs = [...px, ...[{ x: -570, y: -238 }, { x: -570, y: 238 }, { x: 480, y: 24 }].map((q) => fishSeen(0, q).x)];
    const width = (Math.min(1080, Math.max(...xs)) - Math.max(0, Math.min(...xs))) / 1080;
    expect(width).toBeGreaterThan(0.6);
    expect(width).toBeLessThan(0.97);
    for (const c of CAPTIONS) expect(captionAlpha(c, 0)).toBe(0);
  });

  it('keeps the beats in the series’ order, the gulp about 41% in, the pelican back up and tail first', () => {
    const beats = [BITE_AT, ...HEAVES, SLURP_AT, GULP_AT, SPURT, DESSERT_FROM, SPOT_AT];
    for (let i = 1; i < beats.length; i++) expect(beats[i]).toBeGreaterThan(beats[i - 1]!);
    expect(GULP_AT / LOOP_S).toBeGreaterThan(0.38);
    expect(GULP_AT / LOOP_S).toBeLessThan(0.45);
    expect(fishAt(BITE_AT + 0.05).jaw).toBeLessThan(0.7);
    expect(fishAt(GULP_AT + 0.15).jaw).toBeLessThan(0.05);
    expect(turnAt(1.0)).toBeLessThan(turnAt(2.5));
    expect(turnAt(2.5)).toBe(1);
    // Never mirrored, never belly-up; the bill never opens.
    for (let t = 0; t < LOOP_S; t += 0.05) {
      const g = mealAt(t);
      if (!g) continue;
      expect(g.flip).toBe(1);
      expect(g.look.head.gape).toBe(0);
      expect(Math.abs(wrap(g.rot))).toBeLessThan(Math.PI / 2);
    }
    // At the last heave only the face and bill are out: the body's middle is inside the lips, the bill tip outside.
    const t3 = HEAVES[2] + 0.3;
    const m = mouthFrame(fishAt(t3));
    const out = (q: P): number => {
      const s = mealPoint(meal(t3), q);
      return (s.x - m.origin.x) * m.ex.x + (s.y - m.origin.y) * m.ex.y;
    };
    expect(out(BODY)).toBeLessThan(0);
    expect(out(pelicanPoints(meal(t3).look.head).billTip)).toBeGreaterThan(0);
    expect(mealGone(GULP_AT)).toBe(true);
    expect(mealGone(DESSERT_FROM)).toBe(false);
    expect(lumpAt(GULP_AT + 0.5)).toBeGreaterThan(1);
    expect(featherAt(GULP_AT + 1)).not.toBeNull();
    expect(featherAt(DESSERT_FROM)).toBeNull();
    expect(fishAt(SPURT + 1).k / fishAt(SPURT - 0.05).k).toBeCloseTo(SCALE, 3);
    // The next pelican rests on the sea, the fish well under it, its eye turning up before the "!".
    for (const t of [9.5, 10.5]) {
      expect(meal(t).held).toBe(false);
      const sea = camAt(t).sea;
      expect(seen(t, pelicanPoints(meal(t).look.head).crown).y).toBeLessThan(sea);
      expect(seen(t, BODY).y).toBeLessThan(sea + 10);
      expect(fishSeen(t, { x: 0, y: -248 }).y).toBeGreaterThan(sea + 60);
    }
    expect(fishAt(10.5).look).toBe(0);
    expect(fishAt(SPOT_AT).look).toBe(1);
    expect(pelicanAlarm(SPOT_AT - 0.05)).toBe(0);
  });

  it('moves smoothly: no frame jumps for the fish or the pelican, the seam included', () => {
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const next = (t + FRAME) % LOOP_S;
      expect(dist(fishSeen(t, { x: 0, y: 0 }), fishSeen(next, { x: 0, y: 0 }))).toBeLessThan(70);
      expect(Math.abs(camAt(t).sea - camAt(next).sea)).toBeLessThan(30);
      if (mealGone(t) || mealGone(next) || t > SLURP_AT - 0.1 && t < GULP_AT) continue;
      expect(dist(seen(t, BODY), seen(next, BODY))).toBeLessThan(90);
    }
  });

  it('keeps every caption a phrase in y 270-1250, off frame 1 and clear of the pelican afloat', () => {
    expect(CAPTIONS.length).toBeGreaterThanOrEqual(3);
    expect(CAPTIONS.length).toBeLessThanOrEqual(4);
    for (const c of CAPTIONS) {
      expect(c.text.split(/\s+/).length).toBeGreaterThanOrEqual(2);
      const rows = c.text.split('\n').length;
      expect(c.y - 0.75 * c.size).toBeGreaterThan(270);
      expect(c.y + (rows - 1) * c.size * 1.02 + c.size * 0.3).toBeLessThan(1250);
      expect(captionAlpha(c, 0)).toBe(0);
      expect(captionAlpha(c, END)).toBe(0);
      const bottom = c.y + (rows - 1) * c.size * 1.02 + c.size * 0.3;
      for (let t = Math.max(c.from, DESSERT_FROM); t <= c.to; t += 0.1) {
        if (!mealAt(t)) continue;
        for (const q of outline(t)) expect(seen(t, q).y).toBeGreaterThan(bottom - 20);
      }
    }
    expect(captionAlpha(CAPTIONS.find((c) => c.text.includes('THAT'))!, GULP_AT + 0.5)).toBe(1);
  });

  it('is faithful to the game: a pelican comes in as a hunter, you outgrow it, and then it is a snack; the jack is real', () => {
    expect(SPECIES_INFO.jack).toBeDefined();
    const [lo, hi] = BIRD_INFO.pelican.scale;
    const when = PELICAN_SIZE / FISH_SIZE_WHEN_IT_CAME;
    expect(when).toBeGreaterThanOrEqual(lo - 1e-9);
    expect(when).toBeLessThanOrEqual(hi);
    expect(relationTo(FISH_SIZE_WHEN_IT_CAME, PELICAN_SIZE)).toBe('predator');
    expect(relationTo(FISH_SIZE, PELICAN_SIZE)).toBe('prey');
    expect(relationTo(FISH_SIZE * SCALE, PELICAN_SIZE * SCALE)).toBe('prey');
    expect(Object.values(ZONE_BIRDS).filter((z) => z?.kinds.includes('pelican')).length).toBeGreaterThanOrEqual(3);
    expect(SCORE_TEXT).toBe(`+${scoreFor(PELICAN_SIZE, 1)}`);
    expect(MEAL_POINTS).toBe(growthPointsFor(PELICAN_SIZE));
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
    for (const [id, at] of [['eatBig', GULP_AT], ['eat', BITE_AT], ['splash', 1.42], ['spotted', SPOT_AT]] as const) {
      expect(SOUNDS.some((c) => c.id === id && Math.abs(c.t - at) < 0.05)).toBe(true);
    }
  });
});
