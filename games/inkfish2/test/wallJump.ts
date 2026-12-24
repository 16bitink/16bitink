import type { Field } from '../src/levels/field';
import type { LevelDef, Wall } from '../src/levels/types';
import { bodyRadius, sizeOf } from '../src/logic/growth';
import { GRAVITY, leapSpeed, SPRING_LEAP } from '../src/logic/leap';

/** Speed left from a dash that ends at the surface, swimming speed in the air, and how fast steering wins there. */
const DASHED = 14;
const SWIM = 6.6;
const STEERING = 1.2;
const STEP = 1 / 60;

/**
 * Tries a dash-leap from every place within reach on one side of a wall, at every slant, without touching rock.
 * Returns the best share of slants that work from any one place, so 0 is impossible and 0.12 is a comfortable window.
 */
export function clears(level: LevelDef, field: Field, wall: Wall, side: number, step: number): number {
  const r = bodyRadius(sizeOf(step));
  const slants = Array.from({ length: 25 }, (_, i) => ((30 + i * 2.5) * Math.PI) / 180);
  const flies = (x0: number, up: number, along: number): boolean => {
    let [x, y, vx, vy] = [x0, level.surface - 0.5, along, up];
    for (let t = 0; t < 4; t += STEP) {
      vy -= GRAVITY * STEP;
      vx += (-side * SWIM - vx) * STEERING * STEP;
      x += vx * STEP;
      y += vy * STEP;
      if (field.solid(x, y) < r) return false;
      if (vy < 0 && y < level.surface - 0.5) return (x - wall.x) * -side > 0;
    }
    return false;
  };
  const from = wall.spring ? (level.springs ?? []).filter((q) => (q.x - wall.x) * side > 0 && Math.abs(q.x - wall.x) < 11).map((q) => q.x) : Array.from({ length: 24 }, (_, i) => wall.x + side * (1 + i * 0.5));
  let best = 0;
  for (const x of from) {
    if (field.solid(x, level.surface - 0.6) < r || field.solid(x, level.surface - 2.5) < r) continue;
    const good = slants.filter((a) => flies(x, wall.spring ? SPRING_LEAP : leapSpeed(DASHED * Math.sin(a), step), -side * (wall.spring ? SWIM * Math.cos(a) : DASHED * Math.cos(a))));
    best = Math.max(best, good.length / slants.length);
  }
  return best;
}
