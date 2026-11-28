/**
 * A courteous driver stops to let a waiting car out (courtesy by city, src/sim/courtesy.ts): seeing it far enough
 * ahead to stop at ease, a driver whose one draw says so treats the place it comes out as a stop; nobody else slows.
 */
import { LANE_T, poseAt, type Track } from './track';
import { laneS } from './world';
import { COMFY_BRAKE, letsOut, stopping } from './courtesy';
import { nextTrack } from './path';
import type { Sim, Waiter } from './sim';

/** Px a courteous driver stops short of where the waiting car comes out. */
const LET_GAP = 6;
/** Pieces of its way ahead a driver looks along for a waiting car. */
const HOPS = 4;
const P = { x: 0, y: 0, h: 0, z: 0 };

/** Px along lane t where a waiting car's way begins for a driver on it (null: not on this lane's way). */
function placeOn(sim: Sim, t: Track, w: Waiter): number | null {
  const l = sim.world.links[t.link];
  if (!l || w.road !== l.road.id) return null;
  const at = laneS(l, w.s);
  poseAt(t, at, P);
  const own = Math.cos(P.h - w.a) > 0;
  // Its own lanes (from where its way sweeps back), or the far ones when it crosses them.
  if (!own && !w.cross) return null;
  return own ? at - w.back : at;
}

/** Px car i may still go before it stops to let a waiting car out (Infinity: it lets nobody out ahead). */
export function letOutGap(sim: Sim, i: number, reach: number): number {
  if (sim.waiters.size === 0 || sim.courtesy <= 0) return Infinity;
  const c = sim.cars;
  for (const [uid, w] of sim.waiters) if (w.until < sim.time) sim.waiters.delete(uid);
  const mine = [...sim.waiters].filter(([uid]) => letsOut(sim.seed, sim.courtesy, c.uid[i]!, uid)).map(([, w]) => w);
  if (mine.length === 0) return Infinity;
  let t: Track | null = c.track[i]!, base = -c.s[i]!, best = Infinity;
  for (let hop = 0; t && hop < HOPS && base < reach; hop++) {
    if (t.kind === LANE_T) for (const w of mine) {
      const s = placeOn(sim, t, w);
      // Its front already at the place: it is passing, not stopping.
      if (s === null || base + s < c.body[i]!) continue;
      const d = Math.max(0, base + s - c.body[i]! - LET_GAP);
      // Seen too late to stop at ease: it goes on (the waiting car waits for the next).
      if (d <= reach && d >= stopping(c.v[i]!, COMFY_BRAKE, 0) - 0.5) best = Math.min(best, d);
    }
    base += t.len;
    t = nextTrack(sim, i, t);
  }
  return best;
}
