import type { WhirlyDef } from '../src/level/types';
import { describe, expect, it } from 'vitest';
import { SPECIES, SPECK, type CellDesign } from '../src/design';
import { CH1_BUILT, levelByNumber, type LevelDef } from '../src/level';
import { botDesign, createBot } from '../src/sim/bot';
import { GROW_FACTOR, PLANT_R, RISE_SECONDS, radiusAtStep } from '../src/sim/constants';
import { createSim } from '../src/sim/sim';
import { newCell, type World } from '../src/sim/state';
import { IDLE_INPUT, STEP, type SimEvent, type SimInput } from '../src/sim/types';
import * as simIndex from '../src/sim';

type TestSim = ReturnType<typeof createSim> & { world: World };
const sim = (level: LevelDef, design: CellDesign = SPECK, seed = 1): TestSim => createSim(level, design, seed) as TestSim;

/** An empty two-step drop for contact tests. */
const empty = (extra: Partial<LevelDef> = {}): LevelDef => ({
  id: 'test', number: 1, chapter: 1, name: 'Test', intro: 'test', goal: { kind: 'survive', seconds: 900 }, startStep: 0,
  steps: [
    { drop: 400, grow: 3, plants: 0, populations: [] },
    { drop: 500, grow: 3, plants: 0, populations: [{ species: 'grazer', count: 2 }] },
  ],
  ...extra,
});

const forward: SimInput = { ...IDLE_INPUT, steer: { x: 1, y: 0 }, throttle: 1 };
function run(s: TestSim, seconds: number, input: SimInput = IDLE_INPUT): SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) out.push(...s.step(input));
  return out;
}
const placePlant = (s: TestSim, x: number, y: number): void => {
  const w = s.world;
  w.food.push({ id: w.nextId++, kind: 'plant', x, y, r: PLANT_R * 10, ex: 0, ey: 0, amount: 1, variant: 0, focus: 'in', rise: 0, life: Infinity, step: 0 });
};
const placeCell = (s: TestSim, species: 'puffball' | 'nipper' | 'bacterium', x: number, y: number, angle: number) => {
  const w = s.world;
  const c = newCell(w, { species, design: SPECIES[species].design, x, y, r: SPECIES[species].size * 10, tier: 0, hp: 3, behaviour: 'defend', angle, speedMul: 0 });
  w.cells.push(c);
  return c;
};

describe('sim', () => {
  it('src/sim/index exports the contract surface', () => {
    expect(typeof simIndex.createSim).toBe('function');
    expect(simIndex.STEP).toBe(1 / 60);
    expect(simIndex.createSim(CH1_BUILT[0]!, SPECK, 1).view.status).toBe('playing');
  });

  it('is deterministic: same seed, same events', () => {
    const level = levelByNumber(2)!;
    const play = (seed: number) => {
      const s = sim(level, SPECK, seed);
      const bot = createBot(level, 'beginner', seed);
      const events: SimEvent[] = [];
      for (let i = 0; i < 60 * 40; i++) events.push(...s.step(bot.input(s.view)));
      return JSON.stringify({ events, p: s.view.player, n: s.view.cells.length });
    };
    expect(play(7)).toBe(play(7));
    expect(play(7)).not.toBe(play(8));
  });

  it('the filter mouth eats a plant bead in front, not one behind', () => {
    const s = sim(empty());
    placePlant(s, 12, 0);
    placePlant(s, -12, 0);
    const events = run(s, 0.6);
    expect(events.filter((e) => e.type === 'eat')).toHaveLength(1);
    expect(s.view.food.some((f) => f.x < 0)).toBe(true);
    expect(s.view.dna).toBeGreaterThan(0);
  });

  it('a spike tip hurts what touches it, and plates on that side take some of it away', () => {
    const hit = (design: CellDesign): number => {
      const s = sim(empty(), design);
      // a still Puffball whose spike at +0.75 rad points at the player's left (-y) side
      placeCell(s, 'puffball', 0, -(15 * 1.15 + 10), Math.PI / 2 - 0.75);
      const events = run(s, 0.5);
      expect(events.some((e) => e.type === 'stab')).toBe(true);
      return s.view.maxHearts - s.view.hearts;
    };
    const bare = hit(SPECK);
    expect(bare).toBeCloseTo(1, 5);
    const plated: CellDesign = { ...SPECK, parts: [...SPECK.parts, { kind: 'plates', tier: 1, angle: -Math.PI / 2 }] };
    expect(hit(plated)).toBeLessThan(bare);
  });

  it('a full growth bar is a size step: radius and view x1.6, the next life rises, small life fades', () => {
    const s = sim(empty());
    const small = placeCell(s, 'bacterium', 200, 200, 0);
    const view0 = s.view.viewRadius;
    s.world.growMeals = 2.5;
    placePlant(s, 12, 0);
    const events = run(s, 0.6, forward);
    expect(events).toContainEqual({ type: 'grow', sizeStep: 1 });
    expect(s.view.player.r).toBeCloseTo(radiusAtStep(1), 6);
    expect(s.view.viewRadius / view0).toBeCloseTo(GROW_FACTOR, 6);
    expect(s.view.drop.r).toBe(500);
    expect(small.focus).toBe('fading');
    run(s, RISE_SECONDS + 0.1);
    expect(s.view.cells.filter((c) => c.species === 'grazer').every((c) => c.focus === 'in')).toBe(true);
  });

  it('divide lights after enough meals, fires once, and applyDesign swaps the design at full hearts', () => {
    const s = sim(empty({ divide: { meals: 1 } }));
    placePlant(s, 12, 0);
    const lit = run(s, 0.6, forward);
    expect(lit.some((e) => e.type === 'divideReady')).toBe(true);
    expect(s.view.divideMeter).toBe(1);
    s.world.hearts = 1;
    const ev = s.step({ ...IDLE_INPUT, divide: true });
    expect(ev).toContainEqual({ type: 'divide' });
    expect(s.step({ ...IDLE_INPUT, divide: true })).not.toContainEqual({ type: 'divide' });
    const daughter = botDesign(SPECK, ['jaws']);
    s.applyDesign(daughter);
    expect(s.view.player.design).toBe(daughter);
    expect(s.view.hearts).toBe(s.view.maxHearts);
    expect(s.view.divideMeter).toBe(0);
  });

  it('dividing gives back a lost life, never above three', () => {
    const s = sim(empty({ divide: { meals: 1 } }));
    placePlant(s, 12, 0);
    run(s, 0.6, forward);
    s.world.lives = 2;
    const ev = s.step({ ...IDLE_INPUT, divide: true });
    expect(ev).toContainEqual({ type: 'lifeGained' });
    expect(s.view.lives).toBe(3);
    // at three lives a divide adds nothing
    s.world.divideLit = true;
    s.step(IDLE_INPUT);
    const again = s.step({ ...IDLE_INPUT, divide: true });
    expect(again).toContainEqual({ type: 'divide' });
    expect(again).not.toContainEqual({ type: 'lifeGained' });
    expect(s.view.lives).toBe(3);
  });

  it('Whirly cycles idle → pulling → tired, pulls, and takes bites on its foot while tired', () => {
    const l10 = levelByNumber(10)!;
    const level: LevelDef = { ...l10, boss: { ...(l10.boss as WhirlyDef), step: 0, hp: 1 }, steps: l10.steps.map((st) => ({ ...st, populations: [] })) };
    const s = sim(level, botDesign(SPECK, ['jaws']));
    const { idle, pull } = (level.boss as WhirlyDef).cycle;
    s.world.player.x = -200;
    const events = run(s, idle + 0.1);
    expect(events).toContainEqual({ type: 'boss', what: 'pull' });
    expect(s.view.boss?.pull?.r).toBeGreaterThan(0);
    expect(run(s, pull)).toContainEqual({ type: 'boss', what: 'tired' });
    // swim at the foot, jaws first
    const b = s.view.boss!;
    const foot = b.foot!;
    const w = s.world;
    const back = { x: Math.cos(b.angle + Math.PI), y: Math.sin(b.angle + Math.PI) };
    Object.assign(w.player, { x: foot.x + back.x * (foot.r + 10), y: foot.y + back.y * (foot.r + 10), angle: b.angle - 0.25, vx: 0, vy: 0, ex: 0, ey: 0 });
    const hit = run(s, 1, { ...IDLE_INPUT, steer: { x: -back.x, y: -back.y }, throttle: 0.5 });
    expect(hit).toContainEqual({ type: 'boss', what: 'hit' });
    expect(hit).toContainEqual({ type: 'won' });
    expect(s.view.boss?.pose).toBe('defeated');
  });

  it('losing all hearts costs a life and respawns; no lives left loses the level', () => {
    const s = sim(empty());
    s.world.hearts = 0;
    expect(s.step(IDLE_INPUT)).toContainEqual({ type: 'respawn' });
    expect(s.view.lives).toBe(2);
    s.world.lives = 1;
    s.world.hearts = 0;
    expect(s.step(IDLE_INPUT)).toContainEqual({ type: 'lost' });
    expect(s.view.status).toBe('lost');
  });

  it('weeds are solid: a cell swimming into one slides along it and never ends up inside', () => {
    const weed = { points: [{ x: 60, y: -150 }, { x: 60, y: 150 }], r: 6 };
    const s = sim(empty({ weeds: [weed] }));
    expect(s.view.weeds).toEqual([{ id: expect.any(Number), points: weed.points, r: 6 }]);
    const slant: SimInput = { ...IDLE_INPUT, steer: { x: Math.SQRT1_2, y: Math.SQRT1_2 }, throttle: 1 };
    let minGap = Infinity;
    for (let i = 0; i < Math.round(5 / STEP); i++) {
      s.step(slant);
      minGap = Math.min(minGap, Math.abs(s.view.player.x - 60) - 6 - s.view.player.r);
    }
    expect(minGap).toBeGreaterThan(-0.01); // never inside the strand
    expect(s.view.player.x).toBeLessThan(60); // still on the near side
    expect(s.view.player.y).toBeGreaterThan(60); // slid along it
    // beads spawn clear of weeds
    const w = s.world;
    expect(w.food.every((f) => Math.abs(f.x - 60) > 6)).toBe(true);
  });

  it('the bot swims round a weed to food behind it', () => {
    const level = empty({ weeds: [{ points: [{ x: 40, y: -60 }, { x: 40, y: 60 }], r: 6 }] });
    const s = sim(level);
    placePlant(s, 80, 0); // straight ahead, behind the strand, inside the screen (half-width 87)
    const bot = createBot(level, 'beginner', 1);
    let eaten = false;
    for (let i = 0; i < Math.round(20 / STEP) && !eaten; i++) eaten = s.step(bot.input(s.view)).some((e) => e.type === 'eat');
    expect(eaten).toBe(true);
  });

  it('taking a ring lights Divide in a level that has one', () => {
    const level = empty({ divide: { meals: 200 }, steps: [{ drop: 400, grow: 3, plants: 0, populations: [], rings: [{ part: 'spike', tier: 1, at: { x: 15, y: 0 } }] }, { drop: 500, grow: 3, plants: 0, populations: [] }] });
    const s = sim(level);
    expect(s.view.divideMeter).toBe(0);
    const events = run(s, 1, forward);
    expect(events.some((e) => e.type === 'ring')).toBe(true);
    expect(events.some((e) => e.type === 'divideReady')).toBe(true);
    expect(s.view.divideMeter).toBe(1);
  });

  it('an owned ring is not spawned, its ring goal is met and Divide is lit; a ring not owned spawns as before', () => {
    const steps = [{ drop: 400, grow: 3, plants: 0, populations: [{ species: 'puffball' as const, count: 1 }], rings: [{ part: 'spike' as const, tier: 1 as const, carrier: 'puffball' as const }, { part: 'jaws' as const, tier: 1 as const, at: { x: 15, y: 0 } }] }, { drop: 500, grow: 3, plants: 0, populations: [] }];
    const level = empty({ divide: { meals: 200 }, goal: { kind: 'all', goals: [{ kind: 'ring', part: 'jaws' }, { kind: 'ring', part: 'spike' }] }, steps });
    const fresh = sim(level);
    expect(fresh.view.rings.length).toBe(1);
    expect(fresh.view.cells.filter((c) => c.ring).length).toBe(1);
    expect(fresh.view.divideMeter).toBe(0);
    expect(fresh.view.goal.progress).toBe(0);
    const owned = createSim(level, SPECK, 1, { unlocked: { jaws: 1, spike: 2 } }) as TestSim;
    expect(owned.view.rings.length).toBe(0);
    expect(owned.view.cells.filter((c) => c.ring).length).toBe(0);
    expect(owned.view.cells.filter((c) => c.species === 'puffball').length).toBe(2);
    expect(owned.view.goal.progress).toBe(2);
    expect(owned.view.divideMeter).toBe(1);
    const lower = createSim(level, SPECK, 1, { unlocked: { jaws: 1, spike: 1 } }) as TestSim;
    expect(lower.view.rings.length).toBe(0);
  });

  it('a ring of a higher tier than owned still spawns', () => {
    const level = empty({ steps: [{ drop: 400, grow: 3, plants: 0, populations: [], rings: [{ part: 'jaws', tier: 2, at: { x: 15, y: 0 } }] }, { drop: 500, grow: 3, plants: 0, populations: [] }] });
    expect((createSim(level, SPECK, 1, { unlocked: { jaws: 1 } }) as TestSim).view.rings.length).toBe(1);
  });

  it('the beginner bot wins level 1 on 3 seeds', () => {
    const level = CH1_BUILT[0]!;
    for (const seed of [1, 2, 3]) {
      const s = sim(level, SPECK, seed);
      const bot = createBot(level, 'beginner', seed);
      while (s.view.status === 'playing' && s.view.t < 300) s.step(bot.input(s.view));
      expect(s.view.status, `seed ${seed}`).toBe('won');
    }
  });
});
