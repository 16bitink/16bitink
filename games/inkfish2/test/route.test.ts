import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels/chapters';
import { makeField } from '../src/levels/field';
import { flooded } from '../src/levels/flood';
import { makeRoutes, type Way } from '../src/levels/route';
import type { LevelDef, Point } from '../src/levels/types';
import { fresh } from '../src/logic/evolve';
import { bodyRadius, breaks, sizeOf } from '../src/logic/growth';
import { chunksOf, lidOver, SOLID } from '../src/logic/ice';
import { missionOf } from '../src/logic/mission';

const PICTURES = Object.keys(import.meta.glob('../src/art/finds/*.webp'));
const PULL = 0.6;
/** Everything the arrow of a level can lead to. */
function targetsOf(level: LevelDef): readonly Point[] {
  const g = level.goal;
  if (g.kind === 'fry' || g.kind === 'lanterns') return g.at;
  if (g.kind === 'cave' || g.kind === 'escape') return [g.at];
  if (g.kind === 'rays') {
    // Under the animals as they fly along, and on the springs.
    const { left, right } = level.world;
    const under = Array.from({ length: Math.floor((right - left - 10) / 8) }, (_, i): Point => [Math.round((left + 5 + i * 8) / 4) * 4, level.surface - 2]);
    const field = makeField(level);
    const lids = chunksOf(level.ice).filter((c) => c.need >= SOLID || !breaks(c, level.full, fresh()));
    const r = bodyRadius(sizeOf(level.full));
    return [...(level.springs ?? []).map((s): Point => [s.x, level.surface - 2]), ...under.filter(([x, y]) => field.solid(x, y) > r && lidOver(lids, x, r) === 0)];
  }
  if (g.kind === 'hunt') return level.predators.filter((p) => p.marked).map((p): Point => [p.x, p.y]);
  return level.crystals.map((c): Point => [c.x, c.y]);
}

describe('the arrow', () => {
  // Where the water rises, every way is open only in the end.
  for (const level of LEVELS.map((l) => flooded(l))) {
    it(`leads a full-grown fish to everything in level ${level.number}`, () => {
      const field = makeField(level);
      const routes = makeRoutes(level, field);
      const shut = level.crystals.filter((c) => !breaks(c, level.full, fresh()));
      for (const target of targetsOf(level)) {
        const way = routes.to([target], level.full, fresh(), shut.filter((c) => c.x !== target[0]));
        let [x, y] = level.start;
        let now: Way | undefined;
        let best = Infinity;
        for (let i = 0; i < 1500; i++) {
          now = way([x, y]);
          expect(now, `lost at ${x.toFixed(1)}, ${y.toFixed(1)} on the way to ${target}`).toBeDefined();
          best = Math.min(best, now!.left);
          if (now!.left < 1) break;
          const [ax, ay] = now!.ahead;
          const l = Math.hypot(ax - x, ay - y) || 1;
          x += ((ax - x) / l) * PULL;
          y += ((ay - y) / l) * PULL;
        }
        expect(best, `stuck at ${x.toFixed(1)}, ${y.toFixed(1)} on the way to ${target}`).toBeLessThan(1);
      }
    });
  }

  it('does not lead where you cannot go yet', () => {
    const level = LEVELS[3]!;
    const routes = makeRoutes(level, makeField(level));
    const exit = level.crystals.filter((c) => c.exit);
    expect(routes.to([(level.goal as { at: Point }).at], 1, fresh(), exit)(level.start)).toBeUndefined();
  });

  it('picks the nearest by the way you swim', () => {
    const level = LEVELS[11]!;
    const way = makeRoutes(level, makeField(level)).to([[60, -2], [level.start[0] + 3, level.start[1]]], 1, fresh(), []);
    expect(way(level.start)?.target).toBe(1);
  });
});

describe('the mission in pictures', () => {
  for (const level of LEVELS) {
    it(`level ${level.number} has a picture for every part`, () => {
      const parts = missionOf(level, false);
      expect(parts.length).toBeGreaterThan(0);
      expect(parts.length).toBeLessThanOrEqual(3);
      for (const p of parts) expect(PICTURES).toContain(`../src/art/finds/${p.pic}.webp`);
      if (level.goal.kind !== 'grow') expect(missionOf(level, true)).toHaveLength(parts.length - 1);
    });
  }
});
