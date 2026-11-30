import { describe, expect, it } from 'vitest';
import { SPECIES, SPECK, type CellDesign } from '../src/design';
import { levelByNumber, validateLevel, type LevelDef } from '../src/level';
import { botDesign } from '../src/sim/bot';
import { MEAL, PLANT_R, RAIN } from '../src/sim/constants';
import { createSim } from '../src/sim/sim';
import { newCell, type World } from '../src/sim/state';
import { IDLE_INPUT, STEP, type RainView, type SimEvent, type SimInput } from '../src/sim/types';

type TestSim = ReturnType<typeof createSim> & { world: World };
const sim = (level: LevelDef, design: CellDesign = SPECK, seed = 1): TestSim => createSim(level, design, seed) as TestSim;

/** An empty drop with rain (no plants, no cells) so only the crest moves things. */
const rainy = (pollen = 3, strength = 5): LevelDef => ({
  id: 'test-rain', number: 1, chapter: 1, name: 'Rain test', intro: 'test', goal: { kind: 'survive', seconds: 900 }, startStep: 0,
  twists: [{ kind: 'rain', every: 15, strength, pollen }],
  steps: [
    { drop: 400, grow: 999, plants: 0, populations: [] },
    { drop: 500, grow: 3, plants: 0, populations: [] },
  ],
});

function stepUntil(s: TestSim, done: (r: RainView | null | undefined) => boolean, input: SimInput = IDLE_INPUT, max = 60): SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = 0; i < max / STEP && !done(s.view.rain); i++) out.push(...s.step(input));
  return out;
}

const travel = (r: RainView): { x: number; y: number } => ({ x: -r.from.x, y: -r.from.y });

describe('rain', () => {
  it('telegraphs first (warn ~1.5 s with an arrow direction), then a crest; never two at once', () => {
    const s = sim(rainy());
    const ev = stepUntil(s, (r) => r?.phase === 'warn');
    expect(ev.some((e) => e.type === 'rain' && e.what === 'warn')).toBe(true);
    const warnAt = s.view.t;
    expect(Math.hypot(s.view.rain!.from.x, s.view.rain!.from.y)).toBeCloseTo(1, 5);
    stepUntil(s, (r) => r?.phase === 'crest');
    expect(s.view.t - warnAt).toBeCloseTo(RAIN.warn, 1);
    // the crest starts off the screen: further from you than the view radius
    const r = s.view.rain!;
    expect(Math.hypot(s.view.player.x - r.cx, s.view.player.y - r.cy) - r.r).toBeGreaterThan(s.view.viewRadius);
    // and leaves before the next warning
    let waves = new Set<number>();
    for (let i = 0; i < 60 / STEP; i++) {
      s.step(IDLE_INPUT);
      if (s.view.rain) waves = new Set([...waves, s.view.rain.id]);
      expect(s.world.wave === null || s.world.wave.id === s.view.rain?.id).toBe(true);
    }
    expect(waves.size).toBeGreaterThanOrEqual(3);
  });

  it('the crest pushes what it passes along its travel; swimming into it mostly holds you', () => {
    const drift = sim(rainy(0));
    stepUntil(drift, (r) => r?.phase === 'crest');
    const r = drift.view.rain!;
    const u = travel(r);
    const p0 = { x: drift.view.player.x, y: drift.view.player.y };
    // a bead beside you
    const w = drift.world;
    w.food.push({ id: w.nextId++, kind: 'plant', x: p0.x - u.y * 30, y: p0.y + u.x * 30, r: PLANT_R * 10, ex: 0, ey: 0, amount: 1, variant: 0, focus: 'in', rise: 0, life: Infinity, step: 0 });
    const bead = w.food[w.food.length - 1]!;
    const b0 = { x: bead.x, y: bead.y };
    stepUntil(drift, (v) => v === null, IDLE_INPUT, 10);
    for (let i = 0; i < 2 / STEP; i++) drift.step(IDLE_INPUT);
    const moved = (drift.view.player.x - p0.x) * u.x + (drift.view.player.y - p0.y) * u.y;
    const beadMoved = (bead.x - b0.x) * u.x + (bead.y - b0.y) * u.y;
    expect(moved).toBeGreaterThan(2 * 10); // more than two radii, along the travel
    expect(beadMoved).toBeGreaterThan(2 * 10);

    const brace = sim(rainy(0));
    stepUntil(brace, (v) => v?.phase === 'crest');
    const rb = brace.view.rain!;
    const into: SimInput = { ...IDLE_INPUT, steer: { x: rb.from.x, y: rb.from.y }, throttle: 1 };
    brace.world.player.angle = Math.atan2(rb.from.y, rb.from.x);
    const q0 = { x: brace.view.player.x, y: brace.view.player.y };
    // swim into it until the crest has passed, then compare with drifting
    stepUntil(brace, (v) => !v || v.r - Math.hypot(brace.view.player.x - v.cx, brace.view.player.y - v.cy) > v.band * 2, into, 10);
    const ub = travel(rb);
    const net = (brace.view.player.x - q0.x) * ub.x + (brace.view.player.y - q0.y) * ub.y;
    const swamFor = brace.view.t;
    expect(swamFor).toBeGreaterThan(0);
    // without the crest you would have covered ~2.3 radii/s × that time against it; with it you are near where you were
    expect(Math.abs(net)).toBeLessThan(moved);
  });

  it('small cells in its band tumble ~1.8 s (Nippers too, so they cannot bite), big ones do not', () => {
    const s = sim(rainy(0));
    stepUntil(s, (r) => r?.phase === 'warn');
    const r = s.view.rain!;
    const w = s.world;
    const at = (k: number): { x: number; y: number } => ({ x: w.player.x + r.from.x * 40 - r.from.y * k, y: w.player.y + r.from.y * 40 + r.from.x * k });
    const nipper = newCell(w, { species: 'nipper', design: SPECIES.nipper.design, ...at(-40), r: 11, tier: 0, hp: 2, behaviour: 'hunt', speedMul: 0 });
    const blob = newCell(w, { species: 'blob', design: SPECIES.blob.design, ...at(60), r: 30, tier: 0, hp: 6, behaviour: 'engulf', speedMul: 0 });
    w.cells.push(nipper, blob);
    const ev = stepUntil(s, () => nipper.stun > 0, IDLE_INPUT, 10);
    expect(ev.some((e) => e.type === 'rain' && e.what === 'tumble')).toBe(true);
    expect(nipper.stun).toBeGreaterThan(1.5);
    expect(nipper.spin).not.toBe(0);
    s.step(IDLE_INPUT);
    expect(s.view.cells.find((c) => c.id === nipper.id)?.mood).toBe('stunned');
    stepUntil(s, () => blob.stun > 0 || s.view.rain === null, IDLE_INPUT, 10);
    expect(blob.stun).toBe(0);
    expect(w.audit.tumbles).toBe(1);
  });

  it('each drop washes in pollen: it rides the crest, lands on screen in its wake, and any mouth eats it for several meals', () => {
    const s = sim(rainy(3));
    stepUntil(s, (r) => r?.phase === 'crest');
    const grains = s.world.food.filter((f) => f.kind === 'pollen');
    expect(grains.length).toBeGreaterThanOrEqual(2);
    expect(grains.every((g) => g.ride)).toBe(true);
    stepUntil(s, (r) => r === null, IDLE_INPUT, 10);
    const v = s.view;
    const shown = v.food.filter((f) => f.kind === 'pollen');
    expect(shown.length + s.world.counters.pollen).toBe(grains.length); // some may already be eaten as they ride past your mouth
    for (const g of s.world.food.filter((f) => f.kind === 'pollen')) {
      expect(g.ride ?? null).toBeNull();
      expect(Math.hypot(g.x, g.y)).toBeLessThan(400);
      expect(Math.abs(g.x - v.player.x)).toBeLessThan(v.viewRadius);
      expect(Math.abs(g.y - v.player.y)).toBeLessThan(v.viewRadius);
    }
    // a jaws-only cell eats one (pollen is for every mouth) and counts its meals
    const jawsOnly = botDesign({ ...SPECK, parts: SPECK.parts.filter((p) => p.kind !== 'filter') }, ['jaws']);
    const e = sim(rainy(0), jawsOnly);
    const w = e.world;
    w.food.push({ id: w.nextId++, kind: 'pollen', x: 15, y: 0, r: 4, ex: 0, ey: 0, amount: 1, variant: 0, focus: 'in', rise: 0, life: 40, step: 0 });
    const ev: SimEvent[] = [];
    for (let i = 0; i < 2 / STEP; i++) ev.push(...e.step(IDLE_INPUT));
    expect(ev.some((x) => x.type === 'eat' && x.food === 'pollen')).toBe(true);
    expect(w.growMeals).toBe(MEAL.pollen);
    expect(w.counters.pollen).toBe(1);
  });

  it('is deterministic: same seed, same crests, pushes, tumbles and pollen', () => {
    const level = levelByNumber(5)!;
    const design = botDesign(SPECK, level.expects ?? []);
    const a = sim(level, design, 7);
    const b = sim(level, design, 7);
    const input: SimInput = { ...IDLE_INPUT, steer: { x: 0.6, y: 0.8 }, throttle: 0.7 };
    for (let i = 0; i < 40 / STEP; i++) {
      const ea = a.step(input);
      const eb = b.step(input);
      expect(eb).toEqual(ea);
    }
    expect(b.view.rain).toEqual(a.view.rain);
    expect(b.view.food.map((f) => [f.kind, f.x, f.y])).toEqual(a.view.food.map((f) => [f.kind, f.x, f.y]));
    expect(a.world.audit.tumbles).toBeGreaterThan(0);
  });

  it('level 5 asks for pollen and has the rain; the validator refuses a too-fast rain', () => {
    const l5 = levelByNumber(5)!;
    expect(l5.twists?.[0]).toMatchObject({ kind: 'rain' });
    expect(JSON.stringify(l5.goal)).toContain('pollen');
    expect(validateLevel({ ...l5, twists: [{ kind: 'rain', every: 2, strength: 4 }] }).ok).toBe(false);
  });
});
