/** Friends in a simulated sea who swim no faster than real ones. Shared by the tests of the hunts. */
import type { CoopLevel } from '../src/coop/levels';
import type { QuarryAt } from '../src/coop/quarry';
import { makeField } from '../src/levels/field';
import { modeOf } from '../src/party/modes';
import { makeSea } from '../src/party/sea';

export type At = readonly [number, number];
const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const SWIM = 6.6;

/** Friends who swim towards wherever `aim` says, no faster than a real one. */
export function crew(level: CoopLevel, size: number, seed = 5) {
  const sea = makeSea(level, seeded(seed), 0, modeOf('hunt'));
  const field = makeField(level);
  const at = Array.from({ length: size }, (_, id) => ({ x: level.homes[id]![0], y: level.homes[id]![1], vx: 0, vy: 0, dir: 1 }));
  at.forEach((_, id) => sea.join(id));
  let [n, t] = [0, 0];
  const of = (id: number) => sea.view(t).swimmers.find((s) => s.id === id)!;
  const view = () => sea.team!.view;
  const run = (seconds: number, aim: (id: number) => At | undefined, until: () => boolean = () => false): number => {
    for (let s = 0; s < seconds; s += 0.05) {
      if (until()) return s;
      t += 50;
      sea.mark(t);
      at.forEach((p, id) => {
        const me = of(id);
        if (me.trap > 0) return void Object.assign(p, { x: me.x, y: me.y, vx: 0, vy: 0 });
        const to = aim(id) ?? [p.x, p.y];
        const d = Math.hypot(to[0] - p.x, to[1] - p.y);
        const v = Math.min(SWIM, d * 8) / (d || 1);
        [p.vx, p.vy] = [(to[0] - p.x) * v, (to[1] - p.y) * v];
        const next = { x: p.x + p.vx * 0.05, y: Math.min(level.surface - 0.4, p.y + p.vy * 0.05) };
        if (field.solid(next.x, next.y) > 0.5) Object.assign(p, next);
        else if (field.solid(p.x, next.y) > 0.5) p.y = next.y;
        else if (field.solid(next.x, p.y) > 0.5) p.x = next.x;
        if (Math.abs(p.vx) > 0.5) p.dir = Math.sign(p.vx);
        sea.moved(id, { n: n++, life: of(id).life, x: p.x, y: p.y, vx: p.vx, vy: p.vy, dir: p.dir, seen: t });
      });
      sea.step(0.05);
    }
    return Infinity;
  };
  const put = (id: number, [x, y]: At): void => void Object.assign(at[id]!, { x, y, vx: 0, vy: 0 });
  const left = (): number => view().quarry!.all.filter((q) => q.mood !== 'caught').length;
  const food = (id: number): number => view().foods.find((f) => f.id === id)!.food;
  return { sea, at, of, run, put, view, left, food, all: () => view().quarry!.all, prey: () => sea.view(t).prey };
}
export type Crew = ReturnType<typeof crew>;
export const nearest = (c: Crew, from: { x: number; y: number }): QuarryAt | undefined => [...c.all()].filter((q) => q.mood !== 'caught').sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
