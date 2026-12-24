import { describe, expect, it } from 'vitest';
import { CHAPTER_1 } from '../src/levels/chapter1';
import { makeField } from '../src/levels/field';
import { makeReach } from '../src/levels/reach';
import type { LevelDef, Point } from '../src/levels/types';
import { fresh, take, type Owned } from '../src/logic/evolve';
import { bodyRadius, sizeOf } from '../src/logic/growth';

/** Everything the player must or may touch. */
function targets(l: LevelDef): Point[] {
  const g = l.goal;
  const goal = g.kind === 'fry' || g.kind === 'lanterns' ? g.at : g.kind === 'gate' || g.kind === 'escape' ? [g.at] : [];
  return [...goal, ...l.pearls, ...l.predators.map((p): Point => [p.x, p.y])];
}
const BUILDS: readonly Owned[] = [fresh(), take(fresh(), 'jaws'), take(fresh(), 'fins'), take(take(take(fresh(), 'speed'), 'speed'), 'speed')];

it('has ten levels, numbered in order, with their own ids and goals', () => {
  expect(CHAPTER_1.map((l) => l.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(new Set(CHAPTER_1.map((l) => l.id)).size).toBe(10);
  for (let i = 1; i < 10; i++) expect(CHAPTER_1[i]!.goal.kind, `level ${i + 1} repeats the goal before it`).not.toBe(CHAPTER_1[i - 1]!.goal.kind);
});

describe.each(CHAPTER_1.map((l) => [l.number, l.name, l] as const))('level %i %s', (_n, _name, level) => {
  const reach = makeReach(level);
  const field = makeField(level);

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

  it('keeps the start roomy enough for a full-grown fish', () => {
    expect(field.solid(...level.start)).toBeGreaterThan(bodyRadius(sizeOf(level.full)));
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
