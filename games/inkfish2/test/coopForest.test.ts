import { describe, expect, it } from 'vitest';
import { COOP_LEVELS, coopOf, type CoopLevel } from '../src/coop/levels';
import { litBy } from '../src/coop/buds';
import { SEED } from '../src/coop/seed';
import { ownOf } from '../src/coop/skills';
import { makeReach } from '../src/levels/reach';
import { fresh } from '../src/logic/evolve';
import { heightOf, leapSpeed } from '../src/logic/leap';
import { makeField } from '../src/levels/field';
import { modeOf } from '../src/party/modes';
import { makeSea } from '../src/party/sea';

type At = readonly [number, number];
const quiet = (id: string): CoopLevel => ({ ...coopOf(id)!, predators: [], guards: 0, crabs: [] });
/** Friends who stay where they are put, or swim there when `glide` moves them. */
function crew(level: CoopLevel, size = 2) {
  const sea = makeSea(level, () => 0.5, 0, modeOf('together'));
  const at = new Map<number, At>(Array.from({ length: size }, (_, id) => [id, level.homes[id]!]));
  for (const id of at.keys()) sea.join(id);
  let [n, t] = [0, 0];
  const run = (seconds: number, each: () => void = () => undefined): void => {
    for (let s = 0; s < seconds; s += 0.05) {
      each();
      t += 50;
      sea.mark(t);
      for (const [id, [x, y]] of at) sea.moved(id, { n: n++, life: sea.view(t).swimmers.find((p) => p.id === id)!.life, x, y, vx: 0, vy: 0, dir: 1, seen: t });
      sea.step(0.05);
      sea.news();
    }
  };
  /** Everybody swims to their place in a line, at this speed. */
  const glide = (to: ReadonlyMap<number, At>, speed = 4): void => run(40 / speed, () => {
    for (const [id, [x, y]] of to) {
      const [px, py] = at.get(id)!;
      const d = Math.hypot(x - px, y - py) || 1;
      const k = Math.min(1, (speed * 0.05) / d);
      at.set(id, [px + (x - px) * k, py + (y - py) * k]);
    }
  });
  return { run, glide, put: (id: number, to: At) => void at.set(id, to), leave: (id: number) => (at.delete(id), sea.leave(id)), view: () => sea.team!.view, swimmers: () => sea.view(t).swimmers };
}

describe('springs that wait for a friend', () => {
  const LEVEL = quiet('t-the-breathing-roots');
  const [first, second, last] = LEVEL.breaths!;
  it('sleep until somebody is at their plate, and again soon after', () => {
    const c = crew(LEVEL);
    c.run(1);
    expect(c.view().blows).toEqual([false, false, false, false, false, false]);
    c.put(0, first!.plates[0]!);
    c.run(0.3);
    expect(c.view().blows).toEqual([true, true, false, false, false, false]);
    c.put(0, [-76, 0]);
    c.run(2);
    expect(c.view().blows.some(Boolean)).toBe(false);
  });
  it('blow for both roots from the plate behind them', () => {
    const c = crew(LEVEL);
    c.put(1, second!.plates[1]!);
    c.run(0.3);
    expect(c.view().blows.slice(0, 4)).toEqual([true, true, true, true]);
  });
  it('blow by themselves when nobody could ever get to a plate', () => {
    const c = crew(LEVEL, 3);
    c.put(0, [-5, 0]);
    c.put(1, [0, 0]);
    c.run(0.5);
    expect(c.view().blows.some(Boolean)).toBe(false);
    c.leave(2);
    c.run(0.5);
    expect(c.view().blows.slice(0, 4)).toEqual([true, true, true, true]);
  });
  it('blow for whoever is left alone', () => {
    const c = crew(LEVEL);
    c.leave(1);
    c.run(0.5);
    expect(c.view().blows.every(Boolean)).toBe(true);
    expect(last!.plates.length).toBe(1);
  });
  it('blow all the time where no plate is named', () => {
    const c = crew({ ...LEVEL, breaths: [] });
    expect(c.view().blows.every(Boolean)).toBe(true);
  });
});

describe('a seed too heavy for one', () => {
  const LEVEL = quiet('t-the-heavy-seed');
  const [sinks, floats] = LEVEL.gates!.map((g) => g.seed!);
  const beside = ([x, y]: At, dx: number): At => [x + dx, y];
  const lift = [-59, -29.5] as const;
  it('stays where it is with one friend, and follows two', () => {
    const c = crew(LEVEL);
    c.put(0, beside(sinks!.at, -1.8));
    c.run(1);
    const was = c.view().seeds[0]!;
    expect(was.hands).toBe(1);
    c.glide(new Map([[0, lift]]));
    expect(Math.abs(c.view().seeds[0]!.x - was.x)).toBeLessThan(1);
    c.put(0, beside(sinks!.at, -1.8));
    c.put(1, beside(sinks!.at, 1.8));
    c.run(0.2);
    expect(c.view().seeds[0]!.hands).toBe(2);
    c.glide(new Map([[0, beside(lift, -1.2)], [1, beside(lift, 1.2)]]));
    expect(Math.hypot(c.view().seeds[0]!.x - lift[0], c.view().seeds[0]!.y - lift[1])).toBeLessThan(0.6);
  });
  it('sinks or rises once it is let go', () => {
    const c = crew(LEVEL);
    c.put(0, [8, 0]);
    c.put(1, [12, 0]);
    c.run(3);
    c.put(0, [8, 4]);
    c.put(1, [12, 4]);
    c.run(0.5);
    c.glide(new Map([[0, [8, -4]], [1, [12, -4]]]));
    expect(c.view().seeds[1]!.y).toBeLessThan(-3);
    c.put(1, [60, 0]);
    c.run(8);
    expect(c.view().seeds[1]!.y).toBeCloseTo(LEVEL.surface - SEED - 0.4, 1);
    expect(floats!.floats).toBe(true);
  });
  it('opens its door from the nest, and stays there', () => {
    const c = crew({ ...LEVEL, gates: LEVEL.gates!.map((g, i) => (i ? g : { ...g, seed: { at: [-46, -4], nest: g.seed!.nest } })) });
    c.put(0, [-47.6, -4]);
    c.put(1, [-44.6, -4]);
    c.run(0.2);
    c.glide(new Map([[0, [-45.4, -10.6]], [1, [-42.6, -10.6]]]));
    expect(c.view().puzzles[0]!.at).toBe(1);
    expect(c.view().gates[0]).toBe(1);
    expect(c.view().seeds[0]).toMatchObject({ x: sinks!.nest[0], y: sinks!.nest[1] });
  });
  it('is light enough for whoever is left alone', () => {
    const c = crew(LEVEL);
    c.leave(1);
    c.put(0, beside(sinks!.at, -1.4));
    c.run(0.3);
    c.glide(new Map([[0, lift]]));
    expect(Math.hypot(c.view().seeds[0]!.x - lift[0], c.view().seeds[0]!.y - lift[1])).toBeLessThan(0.8);
  });
});

describe('High leap', () => {
  it('is needed: nothing blows before the leaper is over, and the way back is always open', () => {
    const c = crew(quiet('t-over-the-roots'));
    c.run(1);
    expect(c.view().blows).toEqual([false, true, false, true]);
    c.put(0, [13, 2]);
    c.run(0.3);
    expect(c.view().blows).toEqual([true, true, false, true]);
    c.put(0, [54, -3]);
    c.run(2);
    expect(c.view().blows).toEqual([false, true, true, true]);
  });
  it('goes over a tall root at the size the level begins with, and nobody else does at any size', () => {
    const level = COOP_LEVELS.find((l) => l.gifts.some((g) => g.id === 'leap'))!;
    const high = (step: number, leap: number): number => level.surface - 0.5 + heightOf(leapSpeed(16, step, leap));
    expect(high(level.begin, ownOf('leap').leap)).toBeGreaterThan(15.5);
    expect(high(5, ownOf('ram').leap)).toBeLessThan(13.2);
  });
});

describe('night buds', () => {
  const LEVEL = quiet('t-the-night-garden');
  const [door, , last, held] = LEVEL.gates!;
  const [lantern] = LEVEL.gifts;
  const [first] = door!.buds!;
  const woken = (c: ReturnType<typeof crew>, i = 0): readonly number[] => c.view().puzzles[i]!.order;
  it('sleep without a lantern, however long you stay', () => {
    const c = crew(LEVEL);
    c.put(0, first!);
    c.run(3);
    expect(woken(c)).toEqual([]);
  });
  it('open for the lantern, which cannot wake them, and wake for a friend', () => {
    const c = crew(LEVEL);
    c.put(0, lantern!.at);
    c.run(0.3);
    expect(c.view().skills).toEqual([{ id: 0, skill: 'lantern' }]);
    c.put(0, first!);
    c.run(3);
    expect(woken(c)).toEqual([]);
    c.put(1, first!);
    c.run(0.3);
    expect(woken(c)).toEqual([0]);
    c.put(0, [-84, 0]);
    c.put(1, [-80, 0]);
    c.run(3);
    expect(woken(c)).toEqual([0]);
  });
  it('open the door once all are awake', () => {
    const c = crew(LEVEL);
    c.put(0, lantern!.at);
    c.run(0.3);
    for (const [x, y] of door!.buds!) {
      c.put(0, [x - 2, y]);
      c.put(1, [x, y]);
      c.run(0.3);
    }
    c.run(3);
    expect(c.view().gates[0]).toBe(1);
  });
  it('wake for whoever is left alone, by their own light', () => {
    const c = crew(LEVEL);
    c.leave(1);
    c.put(0, lantern!.at);
    c.run(0.3);
    c.put(0, first!);
    c.run(0.3);
    expect(woken(c)).toEqual([0]);
  });
  it('get light through the gap from the plate that holds the door, and nobody fits through it', () => {
    const { solid } = makeField(LEVEL);
    const [x, y] = held!.plates[1]!;
    expect(litBy(solid, { x, y }, last!.buds![0]!)).toBe(true);
    // With only the held door shut, the room can not be got into, however small you still are.
    const can = makeReach({ ...LEVEL, gates: [{ ...held!, plates: [[-97, -39]] }] }).flood([x, y], LEVEL.begin, fresh());
    expect(can([47, -26.6])).toBe(false);
    expect(can(LEVEL.exit)).toBe(true);
  });
});

describe('root eels', () => {
  const LEVEL = quiet('t-the-biting-roots');
  const [first, second] = LEVEL.eels!;
  const trapped = (c: ReturnType<typeof crew>): boolean[] => c.swimmers().map((p) => p.trap > 0);
  const sweeten = (c: ReturnType<typeof crew>): void => {
    c.put(0, LEVEL.gifts[0]!.at);
    c.run(0.3);
  };
  it('catch whoever stays in their line, after a warning', () => {
    const c = crew(LEVEL);
    // Nothing bites in the first seconds.
    c.run(4);
    c.put(1, [first!.x, first!.y]);
    c.run(0.6);
    expect(trapped(c)).toEqual([false, false]);
    c.run(1.5);
    expect(trapped(c)).toEqual([false, true]);
  });
  it('let a friend pass while somebody sweet is close, and not when they are gone', () => {
    const c = crew(LEVEL);
    sweeten(c);
    c.put(0, [first!.x - 8, first!.y]);
    c.put(1, [first!.x, first!.y]);
    c.run(5);
    expect(trapped(c)).toEqual([false, false]);
    c.put(0, [-86, 0]);
    c.run(4);
    expect(trapped(c)[1]).toBe(true);
  });
  it('smell it through the rock from the tunnel beside', () => {
    const c = crew(LEVEL);
    sweeten(c);
    c.put(0, [second!.x, -23.6]);
    c.put(1, [second!.x, second!.y]);
    c.run(5);
    expect(trapped(c)).toEqual([false, false]);
  });
  it('strike at the sweet one too', () => {
    const c = crew(LEVEL);
    sweeten(c);
    c.run(4);
    c.put(0, [first!.x, first!.y]);
    c.run(2);
    expect(trapped(c)[0]).toBe(true);
  });
});
