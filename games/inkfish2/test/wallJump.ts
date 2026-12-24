import type { Field } from '../src/levels/field';
import { chunksOf, lidOver, restOn, slide } from '../src/logic/ice';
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
  const ice = chunksOf(level.ice).filter((c) => c.need > step);
  const over = (x: number): boolean => ice.some((c) => Math.abs(x - c.x) <= c.half + r * 0.2);
  const slants = Array.from({ length: 25 }, (_, i) => ((30 + i * 2.5) * Math.PI) / 180);
  const flies = (x0: number, up: number, along: number): boolean => {
    let [x, y, vx, vy] = [x0, level.surface - 0.5, along, up];
    let iced = false;
    for (let t = 0; t < 7; t += STEP) {
      vy -= GRAVITY * STEP;
      if (!iced) vx += (-side * SWIM - vx) * STEERING * STEP;
      x += vx * STEP;
      y += vy * STEP;
      const rest = level.surface + restOn(r);
      iced = vy <= 0 && y <= rest && y > rest - 0.6 && over(x);
      if (iced) [y, vy, vx] = [rest, 0, slide(vx, -side * SWIM, -side, 0, STEP)];
      if (field.solid(x, y) < r) return false;
      if (vy < 0 && y < level.surface - 0.5) return (x - wall.x) * -side > 0;
    }
    return false;
  };
  const from = wall.spring ? (level.springs ?? []).filter((q) => (q.x - wall.x) * side > 0 && Math.abs(q.x - wall.x) < 11).map((q) => q.x) : Array.from({ length: 24 }, (_, i) => wall.x + side * ((wall.wide ?? 0) + 1 + i * 0.5));
  let best = 0;
  for (const x of from) {
    if (lidOver(ice, x, r) || field.solid(x, level.surface - 0.6) < r || field.solid(x, level.surface - 2.5) < r) continue;
    const good = slants.filter((a) => flies(x, wall.spring ? SPRING_LEAP : leapSpeed(DASHED * Math.sin(a), step), -side * (wall.spring ? SWIM * Math.cos(a) : DASHED * Math.cos(a))));
    best = Math.max(best, good.length / slants.length);
  }
  return best;
}
