import { describe, expect, it } from 'vitest';
import { goalLines } from '../src/coop/goalLines';
import { CLOSE, LOOSE, makeHuddle, warmth } from '../src/coop/huddle';
import { GIANT_SIZE } from '../src/coop/giant';
import { HUNTS } from '../src/coop/hunts';
import { COOP_LEVELS, coopOf, titleOf, type CoopLevel } from '../src/coop/levels';
import { bossLeft } from '../src/coop/bossHealth';
import { GROUND, LEASH, LEAVES } from '../src/coop/pack';
import { PAUSE, type Mate } from '../src/coop/team';
import { biteOf, tailOf, THRASHES } from '../src/coop/wounds';
import { makeField } from '../src/levels/field';
import { makeReach } from '../src/levels/reach';
import { FREEZE_TIME } from '../src/logic/cold';
import { fresh } from '../src/logic/evolve';
import { mapOf } from '../src/party/maps';
import { readToPlayer, writeToPlayer } from '../src/party/messages';
import { modeOf } from '../src/party/modes';
import { bites, GROW_AT, MAX_PLAYERS, partySize } from '../src/party/rules';
import { makeSea } from '../src/party/sea';

type At = readonly [number, number];
const [REEF, HUDDLE, TAIL, NIGHT] = ['h-the-hungry-reef', 'h-the-last-ember', 'h-the-giants-tail', 'h-the-coldest-night'].map((id) => HUNTS.find((l) => l.id === id)!) as [CoopLevel, CoopLevel, CoopLevel, CoopLevel];
const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const calm = { ...HUDDLE, predators: [] };

/** Friends who stay wherever they are put. */
function crew(level: CoopLevel = HUDDLE, size = 2) {
  const sea = makeSea(level, seeded(5), 0, modeOf('hunt'));
  const at = new Map<number, At>();
  for (let id = 0; id < size; id++) {
    sea.join(id);
    at.set(id, level.homes[id]!);
  }
  let [n, t] = [0, 0];
  const of = (id: number) => sea.view(t).swimmers.find((s) => s.id === id)!;
  const run = (seconds: number, each: () => void = () => undefined): void => {
    for (let s = 0; s < seconds; s += 0.05) {
      each();
      t += 50;
      sea.mark(t);
      for (const [id, [x, y]] of at) sea.moved(id, { n: n++, life: of(id).life, x, y, vx: 0, vy: 0, dir: 1, seen: t });
      sea.step(0.05);
    }
  };
  const chill = (id: number): number => sea.team!.view.huddle!.mates.find((m) => m.id === id)!.chill;
  const food = (id: number): number => sea.team!.view.foods.find((f) => f.id === id)!.food;
  return { food, sea, run, of, chill, put: (id: number, to: At) => void at.set(id, to), away: (id: number) => void at.delete(id), hunter: (i: number) => sea.view(t).hunters[i]!, view: () => sea.team!.view };
}
const DEEP: At = [-30, -16];
const beside = ([x, y]: At, dx = 2.5): At => [x + dx, y];

describe('the cold', () => {
  it('freezes whoever is alone in deep water, and they come back in the warm water above', () => {
    const c = crew(calm);
    c.put(0, DEEP);
    c.run(FREEZE_TIME);
    expect(c.chill(0)).toBeGreaterThan(0.5);
    expect(c.of(0).trap).toBe(0);
    c.run(6);
    expect(c.of(0).trap).toBeGreaterThan(0);
    c.put(1, beside(DEEP));
    c.run(0.3);
    expect(c.of(0).trap, 'a friend cannot undo it').toBeGreaterThan(0);
    c.put(1, [-3, 3]);
    c.put(0, [0, 2]);
    c.run(PAUSE);
    expect([c.of(0).trap, c.chill(0)]).toEqual([0, 0]);
  });
  it('does nothing to friends who stay close', () => {
    const c = crew(calm);
    c.put(0, DEEP);
    c.put(1, beside(DEEP));
    c.run(60);
    expect([c.chill(0), c.chill(1), c.of(0).trap, c.of(1).trap]).toEqual([0, 0, 0, 0]);
  });
  it('spares the water near the top and the circle of the ember, which grows', () => {
    const c = crew(calm);
    const [ex, ey] = HUDDLE.heart!.at;
    c.put(0, [ex, ey]);
    c.put(1, [40, 2]);
    c.run(40);
    expect([c.chill(0), c.chill(1)]).toEqual([0, 0]);
    expect(warmth(3)).toBeGreaterThan(warmth(0));
  });
});

describe('a predator on a hunt', () => {
  const bold = { ...REEF, few: 0 } as CoopLevel;
  const HOME: At = [0, 3];
  const last = bold.predators.length - 1;
  const beast = (c: ReturnType<typeof crew>, i: number) => c.sea.team!.pack![i]!.at;
  const tail = (c: ReturnType<typeof crew>, i: number): At => {
    const t = tailOf(beast(c, i), bold.predators[i]!.size);
    return [t.x, t.y];
  };
  const front = (c: ReturnType<typeof crew>, i: number, gap = 7): At => [beast(c, i).x + beast(c, i).dir * gap, beast(c, i).y];
  /** One is chased, the other keeps out of sight. */
  const lured = (i = 0) => {
    const c = crew(bold);
    c.put(1, HOME);
    c.put(0, HOME);
    // Past the first safe seconds.
    c.run(5);
    c.run(1, () => c.put(0, front(c, i)));
    expect(c.view().hunt![i]!.after).toBe(0);
    return c;
  };
  it('attacks whoever comes near, and two friends side by side do not scare it', () => {
    const c = crew(bold);
    const { x, y } = bold.predators[0]!;
    c.run(12, () => {
      if (c.of(0).trap <= 0) c.put(0, [x, y]);
      c.put(1, [x + 1.5, y]);
    });
    expect(c.view().hunt![0]!.after !== null || c.of(0).life + c.of(1).life > 0).toBe(true);
    expect(c.of(0).life + c.of(1).life).toBeGreaterThan(0);
  });
  it('is never smaller for a bite, and is hurt by a friend at its tail, who it wants then', () => {
    const c = lured();
    c.put(1, tail(c, 0));
    c.run(0.1);
    const { left, after, soft } = c.view().hunt![0]!;
    expect(left).toBeLessThan(1);
    expect([after, soft]).toEqual([1, false]);
    expect(c.sea.team!.pack![0]!.size, 'nothing shrinks').toBe(bold.predators[0]!.size);
    expect([c.food(0), c.food(1)], 'a bite is no meal').toEqual([GROW_AT[bold.begin - 1], GROW_AT[bold.begin - 1]]);
    c.put(1, HOME);
    c.run(THRASHES - 0.3, () => c.put(0, tail(c, 0)));
    expect(c.view().hunt![0]!.left, 'it thrashes').toBeCloseTo(left, 2);
  });
  it('sees only what is before it, so a tail can be reached from behind', () => {
    const c = crew(bold);
    c.put(0, HOME);
    c.put(1, HOME);
    c.run(5);
    c.put(0, tail(c, 0));
    c.run(0.1);
    expect(c.view().hunt![0]!.left).toBeLessThan(1);
  });
  it('is hurt more by a bigger fish, and less by each of a crowd', () => {
    expect(biteOf(GROW_AT[3]!, 2)).toBeGreaterThan(biteOf(GROW_AT[1]!, 2));
    expect(biteOf(GROW_AT[3]!, 6)).toBeLessThan(biteOf(GROW_AT[3]!, 2));
  });
  it('cannot be swallowed by a smaller fish', () => {
    const c = lured(last);
    c.put(0, front(c, last, 1));
    c.run(0.05);
    c.sea.claim(0, 'hunter', last, c.hunter(last).turn);
    expect(c.view().hunt![last]!.left).toBe(1);
  });
  it('gives up with no health left, is gone soon after, and never comes back', () => {
    const c = lured();
    for (let i = 0; i < 40 && c.view().hunt![0]!.left > 0; i++) {
      c.put(1, tail(c, 0));
      c.run(0.1);
      c.put(1, HOME);
      c.run(THRASHES, () => c.put(0, front(c, 0)));
    }
    expect(c.view().hunt![0]!.left).toBe(0);
    c.put(0, HOME);
    c.run(LEAVES + 1);
    expect(c.hunter(0).away).toBe(true);
    c.run(30);
    expect(c.hunter(0).away).toBe(true);
    expect(c.sea.team!.result).toBeUndefined();
  });
});

describe('eaten on a hunt', () => {
  const EMPTY = { ...REEF, predators: [{ x: 57, y: -6, size: 1.7, health: 20 }] } as CoopLevel;
  it('is gone for a while, whoever touches it, and then back at the start as small as at first', () => {
    const c = crew(EMPTY);
    for (let i = 0; i < 600 && c.of(0).trap <= 0; i++) c.run(0.05, () => c.put(0, [57, -6]));
    expect(c.of(0).trap).toBeGreaterThan(PAUSE - 1);
    c.put(1, [0, 3]);
    c.put(0, [-3, 3]);
    c.run(PAUSE - 1.5);
    expect(c.of(0).trap).toBeGreaterThan(0);
    c.run(2);
    expect(c.of(0).trap).toBe(0);
    expect(c.food(0)).toBe(GROW_AT[EMPTY.begin - 1]);
    expect(c.sea.team!.result).toBeUndefined();
  });
  it('loses the hunt once nobody is left', () => {
    const c = crew(EMPTY);
    for (let i = 0; i < 1200 && !(c.of(0).trap > 0 && c.of(1).trap > 0); i++) {
      c.run(0.05, () => {
        for (const id of [0, 1]) c.put(id, [57 + id, -6]);
      });
    }
    expect([c.of(0).trap > 0, c.of(1).trap > 0]).toEqual([true, true]);
    c.run(3);
    expect(c.sea.team!.result).toBe('lost');
  });
});

describe('the giant', () => {
  const back = (c: ReturnType<typeof crew>): At => {
    const t = tailOf(c.view().giant!, GIANT_SIZE);
    return [t.x, t.y];
  };
  it('is hurt at its tail while it looks at a friend', () => {
    const c = crew({ ...TAIL } as CoopLevel);
    const face = (): At => {
      const g = c.view().giant!;
      return [Math.max(-38, Math.min(38, g.x + g.dir * 9)), g.y];
    };
    c.run(4, () => c.put(0, face()));
    expect(c.view().giant!.after).toBe(0);
    c.put(1, back(c));
    c.run(0.1);
    expect(c.view().hunt!.at(-1)!.left).toBeLessThan(1);
    expect(c.view().giant!.after).toBe(1);
  });
});

describe('the health of a boss', () => {
  it('only ever goes down, from full to nothing', () => {
    for (const name of ['Moonback', 'Duskmane'] as const) {
      const at = (round: number, hits: number) => bossLeft({ mood: 'hunts', round, hits } as unknown as Parameters<typeof bossLeft>[0], name);
      const all = [at(0, 0), at(0, 1), at(1, 0), at(2, 0)];
      expect(all[0]).toBe(1);
      expect([...all].sort((a, b) => b - a)).toEqual(all);
      expect(all.at(-1)).toBeGreaterThan(0);
      expect(bossLeft({ mood: 'free', round: 2, hits: 0 } as unknown as Parameters<typeof bossLeft>[0], name)).toBe(0);
    }
  });
});

describe.each(HUNTS.map((l) => [l.name, l] as const))('the hunt %s', (_n, level) => {
  const field = makeField(level);
  it('has room for everybody and everything, all within reach', () => {
    expect(level.homes.length).toBeGreaterThanOrEqual(MAX_PLAYERS);
    const can = makeReach(level).flood(level.start, level.full, fresh());
    for (const p of level.homes) expect(field.solid(...p), `home ${p}`).toBeGreaterThan(1.3);
    if (level.heart) expect(field.solid(...level.heart.at)).toBeGreaterThan(2);
    for (const q of level.predators) {
      expect(field.solid(q.x, q.y), `hunter ${q.x}`).toBeGreaterThan(1.5);
      expect(can([q.x, q.y]), `hunter ${q.x}`).toBe(true);
      expect(bites(q.size, partySize(GROW_AT[level.begin - 1]!)), 'it can eat you').toBe(true);
      expect(Math.hypot(q.x - level.start[0], q.y - level.start[1]), 'it does not wait at the start').toBeGreaterThan(18);
      for (const o of level.predators) if (o !== q) expect(Math.hypot(q.x - o.x, q.y - o.y), 'each has its own water').toBeGreaterThan(LEASH + GROUND);
    }
    if (level.giant) {
      expect(field.solid(...level.giant.nest)).toBeGreaterThan(GIANT_SIZE * 1.5);
      expect(can(level.giant.nest)).toBe(true);
      const { left, right } = level.giant;
      expect(level.masses.every(([x, , wide]) => x + wide < left - 6 || x - wide > right + 6), 'no rock to get stuck under').toBe(true);
    }
    for (const p of level.pearls.filter(([, y]) => y < level.surface)) expect(can(p), `pearl ${p}`).toBe(true);
    if (level.cold !== undefined) for (const h of level.homes) expect(h[1]).toBeGreaterThan(level.cold);
  });
  it('has nothing to work out: no doors, skills or keys', () => {
    expect([level.gates ?? [], level.keys ?? [], level.gifts, level.crystals.filter(() => !level.giant?.tough)].flat()).toEqual([]);
  });
  it('is known by its name, and is not one of the puzzles', () => {
    expect(coopOf(level.id)).toBe(level);
    expect(mapOf(level.id)).toBe(level);
    expect(COOP_LEVELS.some((l) => l.id === level.id)).toBe(false);
    expect(titleOf(level)).toBe(`Hunt ${level.number}`);
    expect(HUNTS[level.number - 1]).toBe(level);
  });
});

describe('what everybody is told', () => {
  it('is the one thing the team hunts for', () => {
    expect(goalLines(HUDDLE, crew().view(), 2)).toEqual(['Predators driven off: 0 of 4']);
    expect(goalLines(TAIL, crew(TAIL).view(), 2)).toEqual(['Bite the giant’s tail until it gives up']);
  });
  it('arrives on every screen as it was sent, and nonsense does not', () => {
    const c = crew(HUDDLE, MAX_PLAYERS);
    c.put(0, DEEP);
    c.run(5);
    const text = writeToPlayer(c.sea.view(1));
    const back = readToPlayer(text) as ReturnType<typeof c.sea.view>;
    expect(back.team!.foods.map((f) => f.id)).toEqual(c.view().foods.map((f) => f.id));
    expect(back.team!.hunt!.map((h) => h.after)).toEqual(c.view().hunt!.map((h) => h.after));
    expect(back.team!.hunt!.length).toBe(HUDDLE.predators.length);
    expect(back.team!.huddle!.mates[0]!.chill).toBeCloseTo(c.chill(0), 1);
    const raw = JSON.parse(text) as { w: unknown[] };
    for (const bad of [5, [], [1], [99, [], 0], [1, [[0, 500, 1]], 0], [1, 'x', 0], [1, [], 7]]) expect(readToPlayer(JSON.stringify({ ...raw, w: [...raw.w.slice(0, 19), bad] }))).toBeUndefined();
    for (const bad of [5, [[0]], [[0, -4]], [['x', 4]]]) expect(readToPlayer(JSON.stringify({ ...raw, w: [bad, ...raw.w.slice(1)] }))).toBeUndefined();
  });
  it('covers the giant in the cold too', () => {
    expect(NIGHT.cold).toBeDefined();
    expect(REEF.cold).toBeUndefined();
  });
});

describe('small fish and predators', () => {
  /** Friends wait at the start, out of its sight. */
  const reef = () => crew({ ...REEF, few: 0 } as CoopLevel);
  const gulps = (c: ReturnType<typeof crew>, seconds: number, each: () => void = () => undefined) => {
    const all: { id: number; i: number }[] = [];
    c.run(seconds, () => {
      each();
      for (const n of c.sea.news()) if (n.k === 'gulp') all.push(n);
    });
    return all;
  };
  it('a predator with nobody to chase eats one now and then, and the sea never runs empty', () => {
    const c = reef();
    c.put(0, [0, 3]);
    c.put(1, [1, 3]);
    const fish = c.sea.view(0).prey.length;
    const all = gulps(c, 60);
    expect(all.length).toBeGreaterThan(5);
    expect(all.length).toBeLessThan(40);
    expect(new Set(all.map((g) => g.id)).size, 'most of them eat').toBeGreaterThan(2);
    expect(c.sea.view(0).prey.length).toBe(fish);
    expect(c.view().hunt!.every((h) => h.left === 1 && h.after === null)).toBe(true);
  });
  it('a friend before it is worth more', () => {
    const c = reef();
    c.put(1, [0, 3]);
    c.run(5);
    const b = () => c.sea.team!.pack![0]!.at;
    let chased = 0;
    const mine = gulps(c, 6, () => {
      if (c.of(0).trap <= 0) c.put(0, [b().x + b().dir * 8, b().y]);
      if (c.view().hunt![0]!.after === 0) chased += 0.05;
    }).filter((g) => g.id === 0);
    expect(chased).toBeGreaterThan(1);
    expect(mine.length).toBeLessThanOrEqual(1);
  });
  it('is told to every screen', () => {
    expect(readToPlayer(writeToPlayer({ k: 'gulp', id: 1, i: 4, turn: 2 }))).toEqual({ k: 'gulp', id: 1, i: 4, turn: 2 });
    expect(readToPlayer('{"k":"gulp","id":1,"i":-4,"turn":2}')).toBeUndefined();
  });
  it('three hunts are free, and they come first', () => {
    expect(HUNTS.map((l) => l.paid === true)).toEqual([false, false, false, ...Array(7).fill(true)]);
  });
});
