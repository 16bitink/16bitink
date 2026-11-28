/**
 * A courteous driver stops to let a waiting car out (courtesy by city, src/sim/courtesy.ts): seeing it far enough
 * ahead to stop at ease, a driver whose one draw says so treats the place it comes out as a stop; nobody else slows.
 */
import { LANE_T, poseAt, type Track } from './track';
import { laneS } from './world';
import { COMFY_BRAKE, letsOut, stopping } from './courtesy';
import { nextTrack } from './path';
import type { Sim, Waiter } from './sim';
import { IDM } from './tune';

/** Px a courteous driver stops short of where the waiting car comes out. */
const LET_GAP = 6;
/** Seconds a courteous driver stands for a waiting car that does not come out before it drives on (a wave, then it goes). */
const LET_MOST = 8;
/** Pairs remembered at most, and seconds after which an old pair is forgotten. */
const LET_KEEP = 2000, LET_FORGET = 120;
/** Pieces of its way ahead a driver looks along for a waiting car. */
const HOPS = 4;
const P = { x: 0, y: 0, h: 0, z: 0 };

/** Px along lane t where a waiting car's way begins for a driver on it (null: not on this lane's way). */
function placeOn(sim: Sim, t: Track, w: Waiter, i: number): number | null {
  const l = sim.world.links[t.link];
  if (!l || w.road !== l.road.id) return null;
  const at = laneS(l, w.s);
  poseAt(t, at, P);
  const own = Math.cos(P.h - w.a) > 0;
  // Its own lanes (from where its way sweeps back), or the far ones when it crosses them.
  if (!own && !w.cross) return null;
  const s = own ? at - w.back : at;
  // Nobody stops on a junction, a ring or an exit: only where its whole body stands on this lane.
  return s - LET_GAP - 2 * sim.cars.body[i]! >= 0 ? s : null;
}

const pairKey = (driver: number, waiter: number): string => `${driver}:${waiter}`;

/** Has this driver stood for that waiting car long enough already (it drives on now)? */
function waitedOut(sim: Sim, driver: number, waiter: number): boolean {
  const t = sim.letWait.get(pairKey(driver, waiter));
  return t !== undefined && sim.time - t > LET_MOST;
}

/** Remembers when a courteous driver came to a stand for a waiting car (and forgets old pairs). */
function standingFor(sim: Sim, driver: number, waiter: number): void {
  const key = pairKey(driver, waiter);
  if (!sim.letWait.has(key)) sim.letWait.set(key, sim.time);
  if (sim.letWait.size <= LET_KEEP) return;
  for (const [k, t] of sim.letWait) if (sim.time - t > LET_FORGET) sim.letWait.delete(k);
}

/** Px car i may still go before it stops to let a waiting car out (Infinity: it lets nobody out ahead). */
export function letOutGap(sim: Sim, i: number, reach: number): number {
  if (sim.waiters.size === 0 || sim.courtesy <= 0) return Infinity;
  const c = sim.cars;
  for (const [uid, w] of sim.waiters) if (w.until < sim.time) sim.waiters.delete(uid);
  const me = c.uid[i]!;
  const mine = [...sim.waiters].filter(([uid]) => letsOut(sim.seed, sim.courtesy, me, uid) && !waitedOut(sim, me, uid));
  if (mine.length === 0) return Infinity;
  let t: Track | null = c.track[i]!, base = -c.s[i]!, best = Infinity, who = -1;
  for (let hop = 0; t && hop < HOPS && base < reach; hop++) {
    if (t.kind === LANE_T) for (const [uid, w] of mine) {
      const s = placeOn(sim, t, w, i);
      // Its front already at the place: it is passing, not stopping.
      if (s === null || base + s < c.body[i]!) continue;
      const d = Math.max(0, base + s - c.body[i]! - LET_GAP);
      // Seen too late to stop at ease: it goes on (the waiting car waits for the next).
      if (d <= reach && d >= stopping(c.v[i]!, COMFY_BRAKE, 0) - 0.5 && d < best) { best = d; who = uid; }
    }
    base += t.len;
    t = nextTrack(sim, i, t);
  }
  if (who >= 0 && best < STAND_AT && c.v[i]! < STAND_V) standingFor(sim, me, who);
  return best;
}

/**
 * A courteous driver this close to its stop, this slow, is standing for the waiting car (round 11: it comes to rest its
 * standing gap short of the stop, so a closer mark was never reached and it stood there for good).
 */
const STAND_AT = IDM.standGap + 3, STAND_V = 1;
