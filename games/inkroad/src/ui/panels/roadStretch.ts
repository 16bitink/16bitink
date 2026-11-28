/**
 * The road panel's numbers for a whole stretch, junction to junction (src/sim/stretch.ts): the network keeps them
 * per piece (per-lane flow stays per piece underneath), the panel adds them up the way a driver would read them.
 */
import { stretchLine, stretchOf, stretchRoads, type Stretch } from '../../sim/stretch';
import type { CityView, LaneStats, Pt, Road, RoadStats } from '../../sim/types';

/** The tapped piece's stretch, its pieces and its line. */
export interface StretchView { readonly s: Stretch; readonly pieces: readonly Road[]; readonly line: readonly Pt[] }

export function stretchView(city: CityView, id: number): StretchView {
  const s = stretchOf(city, id);
  return { s, pieces: stretchRoads(city, s), line: stretchLine(city, s) };
}

/** Cars a minute through the stretch is its busiest piece's; the queue is every piece's together. */
export function stretchStats(city: CityView, v: StretchView): RoadStats {
  const all = v.pieces.map((r) => city.roadStats(r.id));
  if (all.length <= 1) return all[0] ?? { flow: 0, speedRatio: 1, queue: 0 };
  const flow = Math.max(...all.map((x) => x.flow));
  const cars = all.reduce((n, x) => n + (x.cars ?? 0), 0);
  const speedRatio = Math.min(...all.map((x) => x.speedRatio));
  return { flow, speedRatio, queue: all.reduce((n, x) => n + x.queue, 0), cars };
}

/** Every piece's lanes, `dir` turned to run with the stretch's line, and summed per lane: cars-weighted speed. */
export function stretchLanes(city: CityView, v: StretchView): readonly LaneStats[] {
  const groups = new Map<string, LaneStats[]>();
  v.pieces.forEach((r, i) => {
    for (const l of city.laneStats(r.id)) {
      const dir = (l.dir * (v.s.dirs[i] ?? 1)) as 1 | -1;
      const k = `${dir}:${l.lane}`;
      groups.set(k, [...(groups.get(k) ?? []), { ...l, dir }]);
    }
  });
  return [...groups.values()].map(merge).sort((p, q) => q.dir - p.dir || p.lane - q.lane);
}

/** One lane of the stretch from the same lane of each piece: the slowest when nobody is on it. */
function merge(ls: readonly LaneStats[]): LaneStats {
  const cars = ls.reduce((n, l) => n + l.cars, 0);
  const speedRatio = cars > 0 ? ls.reduce((n, l) => n + l.speedRatio * l.cars, 0) / cars : Math.min(...ls.map((l) => l.speedRatio));
  return { dir: ls[0]!.dir, lane: ls[0]!.lane, flow: Math.max(...ls.map((l) => l.flow)), queue: ls.reduce((n, l) => n + l.queue, 0), speedRatio, cars };
}
