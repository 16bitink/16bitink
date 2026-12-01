import { describe, expect, it } from 'vitest';
import { BOIL_FPS, BOIL_FRAMES } from '../src/art/textures';
import { BIRD_INFO, ZONE_BIRDS } from '../src/logic/birds';
import { stepSurface } from '../src/logic/jump';
import { relationTo, scoreFor } from '../src/logic/sizing';
import { SPECIES_INFO } from '../src/levels/species';
import { GULL_AT, wingTips } from '../dev/promo/gulpgull/gull';
import { BREACH, featherAt, gullAt, gullGone, gullPoint, splashAge, turnAt, type GullPose } from '../dev/promo/gulpgull/meal';
import { SOUNDS } from '../dev/promo/gulpgull/sounds';
import {
  ASK, askAlpha, BITE_AT, camAt, CAPTIONS, captionAlpha, DESSERT_FROM, fishAt, FISH_SIZE, gullAlarm, GULL_SIZE, GULP_AT, growthBar, HEAVES, LOOP_S, lumpAt, SCALE,
  SCORE_TEXT, SLURP_AT, SPOT_AT, SPURT, toScreen,
} from '../dev/promo/gulpgull/story';
import { fishPoint, mouthFrame } from '../dev/promo/gulpgull/trevally';

const END = LOOP_S - 1e-6;
const FRAME = 1 / 30;
interface P { readonly x: number; readonly y: number }
const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.y - b.y);
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const fishSeen = (t: number, q: P): P => toScreen(camAt(t), fishPoint(fishAt(t), q));
const gull = (t: number): GullPose => {
  const g = gullAt(t);
  if (!g) throw new Error(`no gull at ${t}`);
  return g;
};
const gullSeen = (t: number, q: P): P => toScreen(camAt(t), gullPoint(gull(t), q));
/** The gull's outline points: bill, crown, tail, the wingtips spread up. */
const GULL_PTS: readonly P[] = [GULL_AT.bill, GULL_AT.head, { x: -55, y: 0 }, { x: 0, y: 16 }, { x: -40, y: -95 }, { x: 70, y: -90 }];

describe('promo short: how did that fit (a whole seagull)', () => {
  it('loops: the fish, the gull and the camera end where they began, scaled up by the growth and pulled back', () => {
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
    for (const q of GULL_PTS) expect(dist(gullSeen(0, q), gullSeen(END, q))).toBeLessThan(2);
    const [ga, gb] = [gull(0).look, gull(END).look];
    expect(gb.wings).toBeCloseTo(ga.wings, 3);
    expect(gb.beat).toBeCloseTo(ga.beat, 2);
    expect(gb.alarm).toBeCloseTo(ga.alarm, 3);
    expect(gullAlarm(END)).toBeCloseTo(gullAlarm(0), 4);
    expect(growthBar(0).alpha).toBe(0);
    expect(growthBar(END).alpha).toBe(0);
    // The breach's splash is the same splash either side of the seam.
    expect(splashAge(BREACH, 0)).toBeCloseTo(0.45, 3);
    expect(splashAge(BREACH, END)).toBeCloseTo(0.45, 3);
  });

  it('opens mid-leap: jaws gaping round the whole gull, its wings wide, its eye wide, the "!" up, nothing else written', () => {
    const f = fishAt(0);
    const g = gull(0);
    expect(f.jaw).toBe(1);
    expect(f.tilt).toBeGreaterThan(0.8);
    expect(g.held).toBe(true);
    expect(g.look.wings).toBe(1);
    expect(g.look.alarm).toBe(1);
    expect(gullAlarm(0)).toBeGreaterThan(0.9);
    // The nose out of the water, the tail still in it.
    const sea = camAt(0).sea;
    expect(fishSeen(0, { x: 480, y: 24 }).y).toBeLessThan(sea - 250);
    expect(fishSeen(0, { x: -560, y: 0 }).y).toBeGreaterThan(sea);
    // The gull's belly is at the lips; its head out past them, in front of the mouth.
    const m = mouthFrame(f);
    const lips = toScreen(camAt(0), m.origin);
    expect(dist(gullSeen(0, GULL_AT.body), lips)).toBeLessThan(130);
    const head = gullSeen(0, GULL_AT.head);
    expect(head.x).toBeGreaterThan(lips.x);
    // Fish and gull fill 60-85% of the width.
    const xs = [...GULL_PTS.map((q) => gullSeen(0, q).x), ...[{ x: -570, y: -238 }, { x: -570, y: 238 }, { x: 480, y: 24 }].map((q) => fishSeen(0, q).x)];
    const width = (Math.min(1080, Math.max(...xs)) - Math.max(0, Math.min(...xs))) / 1080;
    expect(width).toBeGreaterThan(0.6);
    expect(width).toBeLessThan(0.85);
    for (const c of CAPTIONS) expect(captionAlpha(c, 0)).toBe(0);
    expect(askAlpha(0)).toBe(0);
  });

  it('keeps the beats in the series’ order, the gulp about 41% in', () => {
    const beats = [BITE_AT, ...HEAVES, SLURP_AT, GULP_AT, SPURT, DESSERT_FROM, ASK.from, ASK.to, SPOT_AT];
    for (let i = 1; i < beats.length; i++) expect(beats[i]).toBeGreaterThan(beats[i - 1]!);
    expect(GULP_AT / LOOP_S).toBeGreaterThan(0.38);
    expect(GULP_AT / LOOP_S).toBeLessThan(0.45);
    expect(fishAt(BITE_AT + 0.05).jaw).toBeLessThan(0.7);
    expect(fishAt(GULP_AT + 0.15).jaw).toBeLessThan(0.05);
    expect(turnAt(1.0)).toBeLessThan(turnAt(2.5));
    expect(turnAt(2.5)).toBe(1);
    // The wings are folded once it is under; then only the tail and the kicking feet are out; then it is gone, a gull-shaped lump.
    expect(gull(2.5).look.wings).toBe(0);
    expect(gull(4.2).look.trail).toBe(1);
    expect(gullGone(GULP_AT)).toBe(true);
    expect(gullGone(DESSERT_FROM)).toBe(false);
    expect(lumpAt(GULP_AT + 0.5)).toBeGreaterThan(1);
    expect(featherAt(GULP_AT + 1)).not.toBeNull();
    expect(featherAt(DESSERT_FROM)).toBeNull();
    expect(fishAt(SPURT + 1).k / fishAt(SPURT - 0.05).k).toBeCloseTo(SCALE, 3);
    // The next gull glides in over the water; the fish's eye turns up before the "!".
    expect(gull(9.5).held).toBe(false);
    expect(gullSeen(9.5, GULL_AT.body).y).toBeLessThan(camAt(9.5).sea - 60);
    expect(fishAt(10.5).look).toBe(0);
    expect(fishAt(SPOT_AT).look).toBe(1);
    expect(gullAlarm(SPOT_AT - 0.05)).toBe(0);
  });

  it('moves smoothly: no frame jumps for the fish or the gull, the seam included', () => {
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const next = (t + FRAME) % LOOP_S;
      expect(dist(fishSeen(t, { x: 0, y: 0 }), fishSeen(next, { x: 0, y: 0 }))).toBeLessThan(70);
      expect(Math.abs(camAt(t).sea - camAt(next).sea)).toBeLessThan(30);
      if (gullGone(t) || gullGone(next) || t > SLURP_AT - 0.1 && t < GULP_AT) continue;
      expect(dist(gullSeen(t, GULL_AT.body), gullSeen(next, GULL_AT.body))).toBeLessThan(90);
    }
  });

  it('keeps every word in y 270-1250, the question gone before the loop comes round and clear of the gliding gull', () => {
    for (const c of [...CAPTIONS, ASK]) {
      const rows = c.text.split('\n').length;
      expect(c.y - 0.75 * c.size).toBeGreaterThan(270);
      expect(c.y + (rows - 1) * c.size * 1.02 + c.size * 0.3).toBeLessThan(1250);
    }
    expect(askAlpha(11.2)).toBe(0);
    expect(askAlpha(10.3)).toBe(1);
    const bottom = ASK.y + ASK.size * 1.02 + ASK.size * 0.3;
    for (let t = ASK.from; t <= ASK.to; t += 0.1) {
      for (const q of [GULL_AT.head, GULL_AT.bill, ...wingTips(gull(t).look)]) expect(gullSeen(t, q).y).toBeGreaterThan(bottom - 30);
    }
    expect(captionAlpha(CAPTIONS[0]!, GULP_AT + 0.5)).toBe(1);
  });

  it('is faithful to the game: a gull is a snack you leap for, over the zones where gulls fly, and the jack is real', () => {
    expect(SPECIES_INFO.jack).toBeDefined();
    const [lo, hi] = BIRD_INFO.gull.scale;
    expect(GULL_SIZE / FISH_SIZE).toBeGreaterThanOrEqual(lo);
    expect(GULL_SIZE / FISH_SIZE).toBeLessThanOrEqual(hi);
    expect(relationTo(FISH_SIZE, GULL_SIZE)).toBe('prey');
    expect(relationTo(FISH_SIZE * SCALE, GULL_SIZE * SCALE)).toBe('prey');
    expect(Object.values(ZONE_BIRDS).filter((z) => z?.kinds.includes('gull')).length).toBeGreaterThanOrEqual(4);
    expect(SCORE_TEXT).toBe(`+${scoreFor(GULL_SIZE, 1)}`);
    expect(typeof stepSurface).toBe('function');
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
