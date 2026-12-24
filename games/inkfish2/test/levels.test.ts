import { describe, expect, it } from 'vitest';
import { CHAPTER_1 } from '../src/levels/chapter1';
import { floorBelow, makeField } from '../src/levels/field';
import { makeReach } from '../src/levels/reach';
import type { LevelDef, Point } from '../src/levels/types';
import { fresh, take, type Owned } from '../src/logic/evolve';
import { bodyRadius, sizeOf } from '../src/logic/growth';
import { heightOf, leapSpeed } from '../src/logic/leap';

/** Everything the player must or may touch. */
function targets(l: LevelDef): Point[] {
  const g = l.goal;
  const goal = g.kind === 'fry' || g.kind === 'lanterns' ? g.at : g.kind === 'cave' || g.kind === 'escape' ? [g.at] : [];
  return [...goal, ...l.pearls.filter(([, y]) => y < l.surface), ...l.predators.map((p): Point => [p.x, p.y])];
}
const BUILDS: readonly Owned[] = [fresh(), take(fresh(), 'jaws'), take(fresh(), 'fins'), take(take(take(fresh(), 'speed'), 'speed'), 'speed')];

it('has ten levels, numbered in order, with their own ids and goals', () => {
  expect(CHAPTER_1.map((l) => l.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(new Set(CHAPTER_1.map((l) => l.id)).size).toBe(10);
  for (let i = 1; i < 10; i++) expect(CHAPTER_1[i]!.goal.kind, `level ${i + 1} repeats the goal before it`).not.toBe(CHAPTER_1[i - 1]!.goal.kind);
});

it('lets you jump wherever there is open water, with one pearl in the air to jump for', () => {
  for (const l of CHAPTER_1) {
    const inAir = l.pearls.filter(([, y]) => y >= l.surface).length;
    expect([l.sky !== undefined, inAir], l.name).toEqual(l.roof ? [false, 0] : [true, 1]);
  }
});

it('changes the sky from one open level to the next', () => {
  const skies = CHAPTER_1.filter((l) => l.sky !== undefined).map((l) => l.weather ?? 'sunset');
  for (let i = 1; i < skies.length; i++) expect(skies[i]).not.toBe(skies[i - 1]);
  expect(new Set(skies).size).toBe(4);
});

describe.each(CHAPTER_1.map((l) => [l.number, l.name, l] as const))('level %i %s', (_n, _name, level) => {
  const reach = makeReach(level);
  const field = makeField(level);

  it('has no invisible walls: the room it reports is the real distance to rock', () => {
    // From open water, a circle of the reported size touches no rock, and one a little bigger does.
    const { left, right, bottom } = level.world;
    const ring = (x: number, y: number, r: number): boolean => Array.from({ length: 96 }, (_, i) => (i / 96) * Math.PI * 2).some((a) => field.solid(x + Math.cos(a) * r, y + Math.sin(a) * r) < 0);
    const wrong: string[] = [];
    for (let x = left + 3; x < right - 3; x += 0.7) {
      for (let y = bottom + 2; y < Math.min(level.surface, level.world.top); y += 0.7) {
        const room = field.solid(x, y);
        if (room < 0.15 || room > 2.5) continue;
        if (ring(x, y, room - 0.12) || !ring(x, y, room + 0.2)) wrong.push(`${x.toFixed(1)},${y.toFixed(1)}: ${room.toFixed(2)}`);
      }
    }
    expect(wrong.length, wrong.slice(0, 5).join(' | ')).toBeLessThan(4);
  });

  it('starts in open water, with every target in water', () => {
    expect(field.solid(...level.start)).toBeGreaterThan(1);
    for (const p of targets(level)) expect(field.solid(...p), `target at ${p}`).toBeGreaterThan(0.3);
  });

  it('can be finished at full size with no abilities at all', () => {
    const can = reach.flood(level.start, level.full, fresh());
    for (const p of targets(level)) expect(can(p), `target at ${p}`).toBe(true);
  });

  it('has no narrow necks: a full-grown fish reaches everything with room to spare', () => {
    // With one crystal closed at a time, so a second way round can't hide a neck in the first. Cracks are narrow on purpose.
    for (const closed of [-1, ...level.crystals.keys()]) {
      const one = makeReach({ ...level, cracks: [], crystals: level.crystals.map((c, i) => (i === closed ? { ...c, need: 99 } : c)) });
      const tight = one.flood(level.start, level.full, fresh(), 0.6);
      const roomy = one.flood(level.start, level.full, fresh(), 1.25);
      for (const p of targets(level).filter(tight)) expect(roomy(p), `target at ${p}, crystal ${closed} closed`).toBe(true);
    }
  });

  it('has no pearl in the air that a leap from open water cannot reach', () => {
    for (const [x, y] of level.pearls.filter(([, up]) => up >= level.surface)) {
      expect(level.sky, 'an air pearl needs a sky').toBeDefined();
      const reachUp = level.surface - 0.5 + heightOf(leapSpeed(12, level.full)) + sizeOf(level.full);
      expect(y).toBeLessThan(reachUp);
      for (let d = 0; d < 5; d++) expect(field.solid(x, level.surface - d), `run-up under ${x}`).toBeGreaterThan(bodyRadius(sizeOf(level.full)));
      expect(field.solid(x, y)).toBeGreaterThan(1);
    }
  });

  it('keeps the start roomy enough for a full-grown fish', () => {
    expect(field.solid(...level.start)).toBeGreaterThan(bodyRadius(sizeOf(level.full)));
  });

  it('seals the cave out with a golden crystal, and starts the next level in a cave', () => {
    const leaves = level.goal.kind === 'cave' || level.goal.kind === 'escape';
    const exits = level.crystals.filter((c) => c.exit);
    expect(exits.length).toBe(leaves ? 1 : 0);
    const next = CHAPTER_1[level.number];
    if (next) expect(next.fromCave ?? false, `${next.name} begins in a cave`).toBe(leaves);
    if (level.fromCave) expect(field.uncut(...level.start), 'the start is under rock').toBeLessThan(-1);
    if (!leaves || !('at' in level.goal)) return;
    const way = level.goal.at as Point;
    expect(exits[0]!.need).toBe(level.full);
    expect(reach.flood(level.start, level.full - 1, fresh())(way), 'in without breaking it').toBe(false);
  });

  it('has a coral home that every size reaches', () => {
    if (level.goal.kind !== 'fry') return;
    const [x, y] = level.start;
    const home: Point = [x, floorBelow(field, x, y) + 1.35];
    for (let step = 1; step <= level.full; step++) expect(reach.flood(level.start, step, fresh())(home)).toBe(true);
  });

  it('has tunnels a full-grown fish can turn around in', () => {
    for (const c of level.caves) expect(c.r, `tunnel at ${c.path[0]}`).toBeGreaterThanOrEqual(1.5 * sizeOf(level.full));
  });

  it('has crystals that really shut their tunnel', () => {
    for (const c of level.crystals.filter((d) => d.need < 9)) {
      const off = c.r + 1.4;
      const sideways = field.solid(c.x - off, c.y) > 0.4 && field.solid(c.x + off, c.y) > 0.4;
      const [a, b]: [Point, Point] = sideways ? [[c.x - off, c.y], [c.x + off, c.y]] : [[c.x, c.y - off], [c.x, c.y + off]];
      const near = { left: c.x - 7, right: c.x + 7, bottom: c.y - 7, top: Math.min(level.world.top, c.y + 7) };
      const closeBy = makeReach({ ...level, world: near, surface: Math.min(level.surface, c.y + 7) });
      expect(closeBy.flood(a, 1, fresh())(b), `crystal at ${c.x},${c.y} leaks`).toBe(false);
      expect(closeBy.flood(a, c.need, fresh())(b), `crystal at ${c.x},${c.y} never opens`).toBe(true);
    }
  });

  it('never traps a fish that grows, whatever it picked', () => {
    const spots = targets(level);
    for (const own of BUILDS) {
      for (let step = 1; step < level.full; step++) {
        const can = reach.flood(level.start, step, own);
        for (const p of spots.filter(can)) {
          const goes = reach.flood(p, step + 1, own);
          // Crystal levels may shut you in only until you are big enough; a way back to the start must exist at full size.
          expect(goes(level.start) || reach.flood(p, level.full, own)(level.start), `size ${step} at ${p} with ${JSON.stringify(own)}`).toBe(true);
          expect(goes(level.start), `size ${step + 1} at ${p}`).toBe(true);
        }
      }
    }
  });
});
