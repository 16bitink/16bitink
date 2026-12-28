import { describe, expect, it } from 'vitest';
import { litBy } from '../src/coop/buds';
import { makeHerd } from '../src/coop/herd';
import { COOP_LEVELS, type CoopGate, type CoopLevel } from '../src/coop/levels';
import { lightWay, type Shiner } from '../src/coop/light';
import { GIANT_ONLY } from '../src/coop/locks';
import { LEVELS } from '../src/levels/chapters';
import { floorBelow, makeField } from '../src/levels/field';
import { makeReach } from '../src/levels/reach';
import type { Point } from '../src/levels/types';
import { fresh } from '../src/logic/evolve';
import { bodyRadius, sizeOf } from '../src/logic/growth';
import { heightOf, leapSpeed, SPRING_LEAP } from '../src/logic/leap';
import { MAPS } from '../src/party/maps';
import { bites, FULL, MAX_PLAYERS } from '../src/party/rules';

/** Everything any friend in a team may have found. */
const RAM = { ...fresh(), ram: 1, leap: 3 };
const under = (l: CoopLevel, ps: readonly Point[]): Point[] => ps.filter(([, y]) => y < l.surface);
/** What somebody has to get to before this door opens. */
const needs = ({ plates, light, wall, herd, seed, key, buds }: CoopGate): Point[] => [...plates, ...(buds ?? []).filter(([, y]) => y < 6), ...(light ? [light.from, light.to] : []), ...(wall ? [wall.at, ...(wall.also ? [wall.also] : []), ...wall.shells] : []), ...(herd ? [herd.at, herd.home] : []), ...(seed ? [seed.at, seed.nest] : []), ...(key ? [key] : [])];
/** The level with these doors shut for good, and no other door. The giant's crystals count as broken: they are tested by themselves. */
const shutOnly = (l: CoopLevel, shut: (g: CoopGate, i: number) => boolean): CoopLevel => ({ ...l, crystals: l.crystals.filter((c) => c.need <= GIANT_ONLY), gates: (l.gates ?? []).filter(shut).map((g) => ({ ...g, plates: [[l.world.left + 0.2, l.world.bottom + 0.2] as Point] })) });
const ways = (l: CoopLevel): ((p: Point) => boolean) => {
  const reach = makeReach(l);
  const all = [reach.flood(l.start, l.begin, RAM), reach.flood(l.start, l.full, RAM), ...(l.shrinkers ? [reach.flood(l.start, 1, fresh())] : [])];
  return (p) => all.some((can) => can(p));
};

/** The shortest way through the water, in steps of half a unit. */
function route(solid: (x: number, y: number) => number, [ax, ay]: Point, [bx, by]: Point, surface: number): Point[] {
  const from = new Map<string, string | null>([['0,0', null]]);
  const queue: [number, number][] = [[0, 0]];
  for (const [i, j] of queue) {
    const [x, y] = [ax + i / 2, ay + j / 2];
    if (Math.hypot(x - bx, y - by) < 0.8) {
      const way: Point[] = [];
      for (let k: string | null | undefined = `${i},${j}`; k; k = from.get(k)) way.unshift(k.split(',').map((v, a) => (a ? ay : ax) + Number(v) / 2) as unknown as Point);
      return way;
    }
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as const) {
      if (from.has(`${a},${b}`) || ay + b / 2 > surface - 1 || solid(ax + a / 2, ay + b / 2) < 0.9) continue;
      from.set(`${a},${b}`, `${i},${j}`);
      queue.push([a, b]);
    }
  }
  return [];
}

describe.each(COOP_LEVELS.map((l) => [l.name, l] as const))('together: %s', (_n, level) => {
  const field = makeField(level);
  const gates = level.gates ?? [];
  const wanted = [level.exit, ...(level.keys ?? []), ...(level.shell ? [level.shell] : []), ...(level.shrinkers ?? []), ...gates.flatMap(needs), ...level.gifts.map((g) => g.at), ...(level.stoppers ?? []).flatMap(({ seed }) => [seed.at, seed.nest]), ...(level.boss?.name === 'Duskmane' ? [level.boss.seed] : [])];

  it('has everything in open water, and a roomy start for each player', () => {
    expect(level.homes.length).toBeGreaterThanOrEqual(MAX_PLAYERS);
    for (const h of level.homes) expect(field.solid(...h), `home ${h}`).toBeGreaterThan(1.3);
    for (const p of [...wanted, ...under(level, level.pearls)]) expect(field.solid(...p), `${p}`).toBeGreaterThan(0.9);
    for (const q of level.predators) expect(field.solid(q.x, q.y), `hunter ${q.x},${q.y}`).toBeGreaterThan(1.2);
    for (const c of level.crabs ?? []) expect(field.solid(c.x, c.y), `crab ${c.x},${c.y}`).toBeGreaterThan(0.4);
    expect(field.solid(...level.exit)).toBeGreaterThan(3);
  });
  it('can be finished by a big fish and a tiny one', () => {
    const can = ways(shutOnly(level, () => false));
    for (const p of [level.exit, ...(level.keys ?? []), ...under(level, level.pearls)]) expect(can(p), `${p}`).toBe(true);
    expect(makeReach(shutOnly(level, () => false)).flood(level.start, level.full, fresh(), 1.05)(level.exit)).toBe(true);
  });
  it('has doors that cannot be passed by, with all they need in reach while they are shut', () => {
    for (const [i, g] of gates.entries()) {
      // Two doors that open for each other from two lanes: those before both are open.
      const can = ways(shutOnly(level, (_, k) => k >= i && !(k > i && gates[k]!.hold)));
      if (!g.hold) for (const p of needs(g)) expect(can(p), `door ${i} needs ${p}`).toBe(true);
      else expect(needs(g).some((p) => ways(shutOnly(level, (_, k) => k === i))(p)), `door ${i}`).toBe(true);
    }
    const last = ways(shutOnly(level, () => true));
    if (gates.length) expect([level.exit, ...(level.keys ?? [])].some((p) => !last(p))).toBe(true);
  });
  it('never traps anybody behind a door that shuts again', () => {
    for (const g of gates.filter((o) => o.hold)) {
      const gaps = g.plates.map(([x, y]) => Math.hypot(x - g.x, y - g.y));
      expect(Math.min(...gaps), 'a plate right behind it').toBeLessThan(9);
      expect(Math.max(...gaps), 'too far to rush through alone').toBeGreaterThan(18);
    }
    for (const g of gates.filter((o) => o.plates.length > 1 && !o.hold)) expect(Math.hypot(g.plates[0]![0] - g.plates[1]![0], g.plates[0]![1] - g.plates[1]![1])).toBeGreaterThan(20);
  });
  const walls = level.walls ?? [];
  it('has roots that no plain leap clears, with a spring on both sides', () => {
    const highest = level.surface - 0.5 + heightOf(leapSpeed(20, level.full));
    const thrown = level.surface - 0.5 + heightOf(SPRING_LEAP);
    const r = bodyRadius(sizeOf(level.full));
    for (const w of walls) {
      let top = level.surface;
      while (field.solid(w.x, top) < 0) top += 0.05;
      expect(top + r, `root ${w.x}`).toBeGreaterThan(highest + 0.3);
      expect(top + r, `root ${w.x}`).toBeLessThan(thrown - 0.4);
      for (const side of [-1, 1]) expect(level.springs!.some((s) => (s.x - w.x) * side > 0 && Math.abs(s.x - w.x) < 8), `root ${w.x}, side ${side}`).toBe(true);
    }
    for (const s of level.springs ?? []) {
      const foot = floorBelow(field, s.x, s.y + 4);
      for (let y = foot + 1.6; y < level.surface; y += 0.5) expect(field.solid(s.x, y), `spring ${s.x} at ${y}`).toBeGreaterThan(r);
    }
  });
  it('has plates that wake every spring, and somebody can get to one of them first', () => {
    const breaths = level.breaths ?? [];
    const named = breaths.flatMap((b) => b.springs);
    expect(new Set(named).size).toBe(named.length);
    // Only a spring that leads back may blow all the time.
    const stopped = (level.stoppers ?? []).flatMap((q) => [...q.shuts, ...q.wakes]);
    expect(stopped.some((i) => named.includes(i))).toBe(false);
    for (const [i, s] of (level.springs ?? []).entries()) if (!named.includes(i) && !stopped.includes(i)) expect(walls.some((w) => w.x < s.x && s.x - w.x < 8), `spring ${s.x}`).toBe(true);
    const pools = [level.world.left, ...walls.map((w) => w.x), level.world.right];
    const poolOf = (x: number): number => pools.filter((p) => p < x).length;
    for (const { plates, springs } of breaths) {
      for (const p of plates) expect(field.solid(...p), `plate ${p}`).toBeGreaterThan(1.4);
      // Those under a boss lead nowhere: they throw the boss.
      if (level.boss) continue;
      const wall = walls.find((w) => springs.some((i) => w.x > level.springs![i]!.x && w.x - level.springs![i]!.x < 8))!;
      const leaps = level.gifts.some((g) => g.id === 'leap');
      // Held from before the root, or by the one friend who can leap over it.
      expect(plates.some(([x]) => poolOf(x) <= poolOf(wall.x - 0.1)) || (leaps && wall.high === true)).toBe(true);
      // Nobody holds it and gets into the bubbles before it stops, on the way on.
      for (const [x, y] of plates.filter(([px]) => px < wall.x)) for (const i of springs) if (level.springs![i]!.x < wall.x) expect(Math.hypot(level.springs![i]!.x - x, level.springs![i]!.y - y)).toBeGreaterThan(18);
    }
  });
  const seeds = [...gates.flatMap((g, i) => (g.seed ? [{ i, seed: g.seed }] : [])), ...(level.stoppers ?? []).map(({ seed }) => ({ i: 0, seed }))];
  it.each(seeds)('has a seed at door $i that two can take to its nest', ({ i, seed }) => {
    const whole: CoopLevel = { ...level, crystals: [], cracks: [], gates: gates.filter((_, k) => k >= i).map((g) => ({ ...g, plates: [[level.world.left + 0.2, level.world.bottom + 0.2] as Point] })) };
    // As wide as a full-grown fish and a half: the friends swim beside it.
    expect(makeReach(whole).flood(seed.at, level.full, fresh(), 1.5)(seed.nest)).toBe(true);
    expect(Math.hypot(seed.at[0] - seed.nest[0], seed.at[1] - seed.nest[1])).toBeGreaterThan(14);
    // Let go anywhere on the way it never ends in its nest by itself.
    const [nx, ny] = seed.nest;
    expect(seed.floats ? ny < level.surface - 12 : ny > floorBelow(field, nx, ny) + 1).toBe(true);
  });
  it('only has skills that unlock something', () => {
    const has = (id: string): boolean => level.gifts.some((g) => g.id === id);
    expect(new Set(level.gifts.map((g) => g.id)).size).toBe(level.gifts.length);
    expect(has('ram')).toBe(level.crystals.some((c) => c.ram));
    expect(has('lure')).toBe(level.boss?.name === 'Moonback' || (level.giant !== undefined && !level.boss) || (level.guards ?? 0) > 0 || (level.eels ?? []).length > 0);
    expect(has('leap')).toBe(walls.some((w) => w.high));
    expect(has('lantern')).toBe(gates.some((g) => g.buds || g.herd?.follows));
    if (has('mirror')) expect(gates.some((g) => g.light)).toBe(true);
    for (const { at: [x, y] } of level.gifts) for (const [hx, hy] of level.homes) expect(Math.hypot(x - hx, y - hy), `gift ${x},${y}`).toBeGreaterThan(2.5);
  });
  it('has dens whose hunters are bigger than anybody in the team', () => {
    expect(level.full, 'everybody grows as big as they can').toBe(FULL);
    // Guards that a full-grown fish need not fear would guard nothing.
    if (level.guards) for (const q of level.predators) expect(bites(q.size, sizeOf(FULL))).toBe(true);
    // And no others: near the way out they would hound whoever smells sweet.
    if (level.guards) expect(level.predators.length).toBe(level.guards);
  });
  it('lets nobody leap over a cliff', () => {
    const top = level.surface - 0.5 + heightOf(leapSpeed(20, level.full)) + sizeOf(level.full);
    for (const g of gates.filter((o) => !field.buried(o.x, o.y) || field.solid(o.x, 8) < 0)) expect(field.solid(g.x, Math.min(top, 16))).toBeLessThan(-1);
  });
  it('has pearls in the air that a leap reaches, and tells its own ids from all others', () => {
    for (const [x, y] of [...level.pearls, ...gates.flatMap((g) => g.buds ?? [])].filter(([, up]) => up >= level.surface)) {
      expect(y).toBeLessThan(level.surface - 0.5 + heightOf(leapSpeed(12, level.full)));
      // The first door must not wait until everybody is big, nor ask for a dash.
      if (gates[0]?.buds?.some((p) => p[0] === x && p[1] === y)) expect(y, `bud over ${x}, at the size they begin with`).toBeLessThan(level.surface - 0.5 + heightOf(leapSpeed(6.6, level.begin)) + 1);
      for (let d = 0; d < 5; d++) expect(field.solid(x, level.surface - d), `run-up under ${x}`).toBeGreaterThan(bodyRadius(sizeOf(level.full)));
      expect(field.solid(x, y)).toBeGreaterThan(1);
    }
    expect([...MAPS, ...LEVELS, ...COOP_LEVELS].filter((l) => l.id === level.id || l.name === level.name).length).toBe(1);
  });
  it('has cracks for the tiny only, and a tiny bubble on both sides of each', () => {
    const big = makeReach({ ...shutOnly(level, () => true), cracks: [], crystals: [] });
    for (const c of level.cracks ?? []) {
      const [a, b] = [c.path[0]!, c.path.at(-1)!];
      const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      expect(field.solid(x, y)).toBeGreaterThan(bodyRadius(sizeOf(1)) + 0.05);
      // Those who begin as small as that need no bubble yet.
      expect(field.solid(x, y)).toBeLessThan(bodyRadius(sizeOf(Math.max(3, level.begin))));
      for (const end of [a, b]) {
        const can = big.flood(end, level.full, fresh());
        expect(level.shrinkers!.some((s) => can(s)), `no way back into the crack at ${end}`).toBe(true);
      }
    }
  });
  it('gives the giant room to swim, and the players caves it cannot see into', () => {
    if (!level.giant) return;
    const { nest: [nx, ny], left, right } = level.giant;
    expect(field.solid(nx, ny)).toBeGreaterThan(4);
    const locked = (x: number, y: number): boolean => level.crystals.some((c) => c.need > GIANT_ONLY && Math.hypot(c.x - x, c.y - y) < 1);
    for (const [x, y] of level.keys ?? []) if (!locked(x, y)) expect(Math.hypot(x - nx, y - ny), 'pearls lie at its nest, or in its sight where they are carried away').toBeLessThan(level.shell ? 21 : 11);
    const holes = level.caves.filter((c) => c.path.some(([x, y]) => x > left && x < right && field.buried(x, y)));
    expect(holes.length).toBeGreaterThanOrEqual(2);
    for (let x = left + 5; x < right - 5; x += 3) expect(level.surface - floorBelow(field, x, 0), `depth at ${x}`).toBeGreaterThan(12);
  });

  const lights = gates.flatMap((g, i) => (g.light ? [{ i, light: g.light }] : []));
  it.each(lights)('has a light at door $i that two can pass on, and never one', ({ i, light }) => {
    const can = makeReach(shutOnly(level, (_, k) => k >= i)).flood(level.start, level.full, RAM);
    const spots: Point[] = [];
    for (let x = Math.min(light.from[0], light.to[0]) - 14; x <= Math.max(light.from[0], light.to[0]) + 14; x += 1) for (let y = level.world.bottom + 1; y < level.surface - 0.5; y += 1) if (field.solid(x, y) > bodyRadius(sizeOf(level.full)) + 0.1 && can([x, y])) spots.push([x, y]);
    const [from, to] = [light.from, light.to].map(([x, y]) => ({ x, y })) as [{ x: number; y: number }, { x: number; y: number }];
    const solid = (x: number, y: number): number => gates.reduce((d, g, k) => (k >= i ? Math.min(d, Math.hypot(x - g.x, y - g.y) - g.r) : d), field.solid(x, y));
    const mirrors = level.gifts.some((g) => g.id === 'mirror') && (level.id !== 't-pass-the-light' || i > 0);
    const works = (fishes: Shiner[]): boolean => lightWay(solid, from, to, fishes).done;
    const at = ([x, y]: Point, id: number, mirror = false): Shiner => ({ id, x, y, mirror });
    expect(spots.some((s) => works([at(s, 0, mirrors)])), 'one alone').toBe(false);
    const lit = (mirror: boolean): Point[] => spots.filter((s) => lightWay(solid, from, { x: 1e4, y: 0 }, [at(s, 0, mirror)]).links.length > 0);
    const seen = (mirror: boolean): Point[] => spots.filter((s) => lightWay(solid, to, { x: 1e4, y: 0 }, [at(s, 0, mirror)]).links.length > 0);
    const pairs = (a: boolean, b: boolean): number => {
      const [first, second] = [lit(a), seen(b)];
      return first.reduce((n, s) => n + (second.some((q) => works([at(s, 0, a), at(q, 1, b)])) ? 1 : 0), 0);
    };
    const plain = pairs(false, false);
    // Where there are Mirror scales, somebody has to wear them. Otherwise two of any kind do.
    if (mirrors) {
      expect(plain, 'possible without Mirror scales').toBe(0);
      expect(pairs(true, false) + pairs(false, true)).toBeGreaterThan(5);
    } else expect(plain).toBeGreaterThan(8);
  });
  const beds = gates.flatMap((g, i) => (g.buds ? [{ i, buds: g.buds }] : []));
  it.each(beds)('has buds at door $i with room for a lantern and a friend', ({ i, buds }) => {
    expect(buds.length).toBeLessThanOrEqual(4);
    // A door that is held is open for one of the two.
    const can = ways(shutOnly(level, (g, k) => k >= i && !g.hold));
    for (const [x, y] of buds) {
      const spots = [3.5, 5.5, 7.5].flatMap((r) => Array.from({ length: 24 }, (_, k): Point => [x + Math.cos(k / 3.82) * r, y + Math.sin(k / 3.82) * r])).filter((p) => p[1] < level.surface - 0.6 && field.solid(...p) > bodyRadius(sizeOf(level.full)) && can(p) && litBy(field.solid, { x: p[0], y: p[1] }, [x, y]));
      expect(spots.length, `bud ${x},${y}`).toBeGreaterThan(1);
    }
  });
  const flies = gates.flatMap((g, i) => (g.herd?.follows ? [{ i, herd: g.herd }] : []));
  it.each(flies)('has glowflies at door $i that come home with a lantern', ({ i, herd }) => {
    const solid = (x: number, y: number): number => gates.reduce((d, g, k) => (k >= i ? Math.min(d, Math.hypot(x - g.x, y - g.y) - g.r) : d), field.solid(x, y));
    const h = makeHerd(herd, { solid }, level.surface);
    const way = route(solid, herd.at, herd.home, level.surface);
    expect(way.length).toBeGreaterThan(20);
    let [t, k] = [0, 0];
    for (; t < 90 && !h.done; t += 0.05) {
      // At an easy pace, and never far ahead.
      const [x, y] = way[Math.floor(k)]!;
      if (h.fry.every((f) => f.home || Math.hypot(f.x - x, f.y - y) < 5)) k = Math.min(way.length - 1, k + 0.4);
      h.step(0.05, t, [], [{ x, y }]);
      for (const f of h.fry) expect(field.solid(f.x, f.y)).toBeGreaterThan(0.1);
    }
    expect(h.in, `after ${Math.round(t)} s`).toBe(herd.count);
    expect(Math.abs(herd.home[1] - floorBelow(field, herd.home[0], herd.home[1]) - 1.35), 'home lies in its coral').toBeLessThan(1.2);
  });
  const herds = gates.flatMap((g, i) => (g.herd && !g.herd.follows ? [{ i, herd: g.herd }] : []));
  it.each(herds)('has little ones at door $i that two friends can drive home', ({ i, herd }) => {
    const solid = (x: number, y: number): number => gates.reduce((d, g, k) => (k >= i ? Math.min(d, Math.hypot(x - g.x, y - g.y) - g.r) : d), field.solid(x, y));
    const h = makeHerd(herd, { solid }, level.surface);
    expect(Math.abs(herd.home[1] - floorBelow(field, herd.home[0], herd.home[1]) - 1.35), 'home lies in its coral').toBeLessThan(1.2);
    const away = Math.sign(herd.at[0] - herd.home[0]);
    const friends = [{ x: herd.at[0] + away * 8, y: 0 }, { x: herd.at[0] + away * 8, y: -8 }];
    let t = 0;
    for (; t < 150 && !h.done; t += 0.05) {
      const lost = h.fry.filter((f) => !f.home);
      friends.forEach((p, k) => {
        // Each keeps behind one of them, seen from home, and swims slowly.
        const f = [...lost].sort((a, b) => Math.hypot(b.x - herd.home[0], b.y - herd.home[1]) - Math.hypot(a.x - herd.home[0], a.y - herd.home[1]))[k % lost.length]!;
        const d = Math.hypot(f.x - herd.home[0], f.y - herd.home[1]) || 1;
        const to = { x: f.x + ((f.x - herd.home[0]) / d) * 3.2, y: f.y + ((f.y - herd.home[1]) / d) * 3.2 };
        const l = Math.hypot(to.x - p.x, to.y - p.y) || 1;
        const step = Math.min(l, 5 * 0.05);
        p.x += ((to.x - p.x) / l) * step;
        p.y = Math.min(level.surface - 1, p.y + ((to.y - p.y) / l) * step);
      });
      h.step(0.05, t, friends);
      for (const f of h.fry) expect(field.solid(f.x, f.y)).toBeGreaterThan(0.1);
    }
    expect(h.in, `after ${Math.round(t)} s`).toBe(herd.count);
  });
  it.each(gates.flatMap((g, i) => (level.guards && g.herd && i === 1 ? [{ i, herd: g.herd }] : [])))('has hunters in the way of the little ones at door $i', ({ herd }) => {
    const between = level.predators.slice(0, level.guards).filter((q) => q.x > Math.min(herd.at[0], herd.home[0]) + 4 && q.x < Math.max(herd.at[0], herd.home[0]) - 4);
    expect(between.length).toBe(level.guards);
  });
});
