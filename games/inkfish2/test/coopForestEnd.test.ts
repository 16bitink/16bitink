/** The second half of the drowned forest for friends: pictures in two halves, seeds that stop springs, glowflies, and the Duskmane. */
import { describe, expect, it } from 'vitest';
import { goalLines } from '../src/coop/goalLines';
import { coopOf, type CoopLevel } from '../src/coop/levels';
import type { SkillId } from '../src/coop/skills';
import { modeOf } from '../src/party/modes';
import { makeSea } from '../src/party/sea';

type At = readonly [number, number];
const quiet = (id: string): CoopLevel => ({ ...coopOf(id)!, predators: [], guards: 0, crabs: [] });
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
  const put = (id: number, to: At): void => void at.set(id, to);
  const glide = (to: ReadonlyMap<number, At>, speed = 4): void => run(40 / speed, () => {
    for (const [id, [x, y]] of to) {
      const [px, py] = at.get(id)!;
      const d = Math.hypot(x - px, y - py) || 1;
      const k = Math.min(1, (speed * 0.05) / d);
      at.set(id, [px + (x - px) * k, py + (y - py) * k]);
    }
  });
  const take = (id: number, skill: SkillId): void => {
    put(id, level.gifts.find((g) => g.id === skill)!.at);
    run(0.3);
    expect(sea.team!.view.skills).toContainEqual({ id, skill });
  };
  return { sea, run, put, glide, take, leave: (id: number) => (at.delete(id), sea.leave(id)), view: () => sea.team!.view, caught: () => sea.view(t).swimmers.some((p) => p.trap > 0) };
}

describe('a picture in two halves', () => {
  const LEVEL = quiet('t-the-tall-trunk');
  const { at, also, shells } = LEVEL.gates![0]!.wall!;
  it('is remembered while a friend goes to the shells, and changes when nobody has looked for long', () => {
    const c = crew(LEVEL);
    c.put(0, at);
    c.run(0.2);
    expect(c.view().puzzles[0]!.order).toHaveLength(4);
    c.put(0, [-78, 0]);
    c.run(26);
    expect(c.view().puzzles[0]!.order).toHaveLength(4);
    c.run(6);
    expect(c.view().puzzles[0]!.order).toHaveLength(0);
  });
  it('opens the door while the leaper keeps looking at the far half', () => {
    const c = crew(LEVEL);
    c.put(1, also!);
    c.run(0.2);
    for (const i of c.view().puzzles[0]!.order) {
      c.put(0, shells[i]!);
      c.run(0.3);
      c.put(0, [-78, 0]);
      c.run(8);
    }
    expect(c.view().puzzles[0]!.at).toBe(4);
    expect(c.view().gates[0]).toBe(1);
  });
});

describe('great seeds that stop a spring', () => {
  const LEVEL = quiet('t-the-seed-ferry');
  const [one, two] = LEVEL.stoppers!.map((s) => s.seed);
  const carry = (c: ReturnType<typeof crew>, [x, y]: At): void => c.glide(new Map([[0, [x - 1.5, y] as At], [1, [x + 1.5, y] as At]]));
  it('shut one and wake another, for good', () => {
    // The seeds hang over their shafts, so the way there is short.
    const near: CoopLevel = { ...LEVEL, stoppers: LEVEL.stoppers!.map((s) => ({ ...s, seed: { ...s.seed, at: [s.seed.nest[0], -12] as At } })) };
    const c = crew(near);
    c.run(0.2);
    expect(c.view().blows).toEqual([true, true, false, true]);
    expect(goalLines(near, c.view(), 2)[0]).toBe('Great seeds to lay on springs: 2');
    c.sea.give(0, 200);
    c.run(0.1);
    expect(goalLines(near, c.view(), 2)[0]).toBe('Great seeds to lay on springs: 2');
    for (const [i, seed] of [one!, two!].entries()) {
      const from = c.view().seeds[i]!;
      c.put(0, [from.x - 1.5, from.y]);
      c.put(1, [from.x + 1.5, from.y]);
      c.run(0.2);
      expect(c.view().seeds[i]!.hands).toBe(2);
      carry(c, seed.nest);
      expect(c.view().seeds[i]).toMatchObject({ x: seed.nest[0], y: seed.nest[1] });
      expect(c.view().blows).toEqual(i ? [false, false, true, true] : [false, true, false, true]);
    }
    expect(goalLines(near, c.view(), 2)[0]).not.toContain('Great seeds');
    c.put(0, [-98, 0]);
    c.run(3);
    expect(c.view().blows).toEqual([false, false, true, true]);
  });
});

describe('a great seed over a shaft that blows', () => {
  it('is carried up, and lies still where nothing blows', () => {
    const near = quiet('t-the-seed-ferry');
    const [first, second] = near.stoppers!;
    const c = crew({ ...near, stoppers: [{ ...first!, seed: { ...first!.seed, at: [first!.seed.nest[0], -14] } }, second!] });
    c.run(20);
    expect(c.view().seeds[0]!.y).toBeGreaterThan(-12);
    expect(c.view().blows[0]).toBe(true);
    const roots = quiet('t-roots-and-light');
    const d = crew(roots);
    d.run(20);
    const [x, y] = roots.stoppers![0]!.seed.at;
    expect(Math.hypot(d.view().seeds[0]!.x - x, d.view().seeds[0]!.y - y)).toBeLessThan(3);
  });
});

describe('glowflies', () => {
  const NIGHT = coopOf('t-the-long-night')!;
  const flies = (c: ReturnType<typeof crew>, from: number, n: number) => c.view().fry.slice(from, from + n);
  it('follow a lantern, not a friend without one, and stay where the light went out', () => {
    const c = crew(quiet(NIGHT.id));
    const [x, y] = NIGHT.gates![0]!.herd!.at;
    c.put(1, [x - 4, y + 0.4]);
    c.run(3);
    expect(flies(c, 0, 3).every((f) => Math.hypot(f.x - x, f.y - y) < 3)).toBe(true);
    c.take(0, 'lantern');
    c.put(0, [x - 3, y]);
    c.run(0.3);
    c.glide(new Map([[0, [-59.6, -23]]]));
    const led = flies(c, 0, 3);
    expect(led.every((f) => Math.hypot(f.x + 59.6, f.y + 23) < 3.5)).toBe(true);
    c.put(0, [-74, 0]);
    c.run(12);
    expect(flies(c, 0, 3).every((f) => Math.hypot(f.x + 59.6, f.y + 23) < 5)).toBe(true);
  });
  it('do not go past an eel until somebody sweet keeps it busy', () => {
    const pass = (sweet: boolean): number => {
      const c = crew(quiet(NIGHT.id), 3);
      c.take(0, 'lantern');
      if (sweet) c.take(1, 'lure');
      const [x, y] = NIGHT.gates![2]!.herd!.at;
      c.put(1, [96, -23.6]);
      c.put(0, [x - 2, y]);
      c.run(0.5);
      c.glide(new Map([[0, [92, -32.4]]]), 3);
      return Math.max(...flies(c, 7, 3).map((f) => f.x));
    };
    expect(pass(true)).toBeLessThan(96);
    expect(pass(false)).toBeGreaterThan(99);
  });
});

describe('the Duskmane', () => {
  const LOST = quiet('t-the-lost-light');
  const DOOR = LOST.gates!.findIndex((g) => g.boss);
  const plates = LOST.breaths!.map((b) => b.plates[0]!);
  type Crew = ReturnType<typeof crew>;
  const boss = (c: Crew) => c.view().boss!;
  const giant = (c: Crew) => c.view().giant!;
  const start = (size = 2, level = LOST): Crew => {
    const c = crew(level, size);
    c.sea.give(0, 200);
    c.take(0, 'lantern');
    return c;
  };
  /** The lantern swims ahead of it and turns round before the rock. Moves for `seconds`, or until it is done. */
  const lead = (c: Crew, seconds: number, done: () => boolean, each: () => void = () => undefined): void => {
    let side = 1;
    for (let s = 0; s < seconds && !done(); s += 0.05) {
      const g = giant(c);
      if (g.x > 28) side = -1;
      if (g.x < -14) side = 1;
      c.put(0, [Math.max(-24, Math.min(38, g.x + side * 9)), -9]);
      each();
      c.run(0.05);
    }
  };
  const buds = (c: Crew): void => {
    lead(c, 40, () => boss(c).round > 0, () => {
      const g = giant(c);
      c.put(1, [g.x - g.dir * 4.4, g.y + 1.6]);
    });
    expect(boss(c)).toMatchObject({ round: 1, mood: 'hunts', hits: 0 });
  };
  const toss = (c: Crew): void => {
    // Not right after it woke up: it rests then.
    lead(c, 5, () => false, () => c.put(1, [-33, -7.7]));
    lead(c, 40, () => boss(c).mood !== 'hunts', () => c.put(1, plates[1]!));
    c.run(2);
    expect(giant(c).y).toBeGreaterThan(3.5);
  };
  const push = (c: Crew): void => {
    const { x, y } = giant(c);
    c.put(0, [x - 3.4, y - 2.4]);
    c.put(1, [x + 3.4, y - 2.4]);
    c.run(0.3);
  };
  const feed = (c: Crew): void => {
    const s = c.view().seeds.at(-1)!;
    c.put(0, [s.x - 1.6, s.y + 0.4]);
    c.put(1, [s.x + 1.6, s.y + 0.4]);
    c.run(0.3);
    const { x, y } = giant(c);
    c.glide(new Map([[0, [x - 1.6, y - 3.4]], [1, [x + 1.6, y - 3.4]]]));
  };
  it('gets its light back in three parts, each of them another task', () => {
    const c = start();
    buds(c);
    toss(c);
    expect(boss(c).mood).toBe('loose');
    push(c);
    expect(boss(c)).toMatchObject({ round: 2, mood: 'hunts' });
    toss(c);
    expect(boss(c).mood).toBe('cracked');
    feed(c);
    expect(boss(c)).toMatchObject({ round: 3, mood: 'free' });
    c.run(2);
    expect(c.view().gates[DOOR]).toBe(1);
    expect(c.caught()).toBe(false);
    // It means nobody any harm now.
    c.put(0, [giant(c).x + 5, giant(c).y - 3]);
    c.run(5);
    expect(giant(c).after).toBeNull();
    expect(c.caught()).toBe(false);
  });
  it('keeps its buds shut without a lantern, and for whoever has it', () => {
    const c = start();
    for (let n = 0; n < 200; n++) {
      const g = giant(c);
      c.put(0, [-33, -7.7]);
      c.put(1, [g.x - g.dir * 4.4, g.y + 1.6]);
      c.run(0.05);
    }
    expect(boss(c)).toMatchObject({ round: 0, hits: 0, lit: 0 });
  });
  it('does not take the seed while it swims', () => {
    const c = start();
    buds(c);
    toss(c);
    push(c);
    c.run(0.2);
    feed(c);
    expect(boss(c).round).toBe(2);
  });
  it('swims again when nobody comes, and keeps what is done', () => {
    const c = start();
    buds(c);
    toss(c);
    c.put(0, [-33, -7.7]);
    c.put(1, [-33, -6.7]);
    c.run(20);
    expect(boss(c)).toMatchObject({ round: 1, mood: 'hunts' });
  });
  it('can be done by one who is left alone', () => {
    const c = start();
    c.leave(1);
    for (let n = 0; n < 1200 && boss(c).round < 1; n++) {
      const g = giant(c);
      c.put(0, [g.x - g.dir * 4.4, g.y + 1.6]);
      c.run(0.05);
    }
    expect(boss(c).round).toBe(1);
    // The springs blow by themselves now.
    lead(c, 60, () => boss(c).mood !== 'hunts');
    expect(boss(c).mood).toBe('loose');
  });
});
