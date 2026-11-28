/** How jammed each lane is: speed of the cars that are really driving, and a real queue, smoothed. */
import { LANE_T } from './track';
import type { CarStore } from './store';
import type { LinkRt } from './world';
import type { Id, LaneStats } from './types';

/** Smoothing, seconds: long enough that one slow car never flickers a lane. */
const SMOOTH = 9;
const RECENT = 30; // seconds, for flow
/** Px/s under which a car is crawling. */
const CRAWL = 6;
/** A car held longer than one signal cycle's other phase on this link is stuck, not waiting for its turn. */
export const RED_GRACE = 16;
/** Within this many px of the lane's end a car is slowing for its junction, which is normal. */
const APPROACH = 60;
/** Level of service by speed ratio: >= 0.7 free (green), 0.4-0.7 busy (amber), under 0.4 jammed (red). */
export const LOS = { free: 0.7, jammed: 0.4 } as const;
/**
 * A colour needs evidence: about 3 cars on the lane (fading in from 1.5) and either a queue of about 3 crawling
 * or about 4 cars driving slowly. Short of that the lane leans to free (green) in proportion to the missing evidence,
 * so one or two slow cars on a quiet street never colour it (the owner: one car turning home must not show a jam).
 */
const ramp = (x: number, from: number): number => Math.min(1, Math.max(0, (x - from) / 2));

interface LaneCount {
  /** Smoothed mean speed ratio of the sampled cars, cars on the lane, queue, and the lane's cars incl. those left out. */
  ratio: number; n: number; queue: number; occ: number;
  sumShown: number; sumQueue: number; days: number; lastShown: number; lastQueue: number;
  flow: number; lastFlow: number;
}
const fresh = (): LaneCount => ({ ratio: 1, n: 0, queue: 0, occ: 0, sumShown: 0, sumQueue: 0, days: 0, lastShown: 1, lastQueue: 0, flow: 0, lastFlow: 0 });

/** The ratio a lane shows: its measured speed only as far as there is a real queue or several cars to back it. */
export function shownRatio(ratio: number, n: number, queue: number): number {
  const real = ramp(n, 1.5) * Math.max(ramp(queue, 1.5), ramp(n, 3));
  return ratio + (1 - ratio) * (1 - real);
}

/** Is car i driving (so its speed says something about the lane)? Left out: standing, manoeuvring, pulling in to its own space, a short red wait. */
export function drivingCar(c: CarStore, i: number, l: LinkRt): boolean {
  const t = c.track[i]!;
  if (c.state[i] !== 0 || c.play[i]) return false;
  if (c.destLink[i] === l.i) return false;
  const stuck = c.linkWait[i]! >= RED_GRACE;
  if (stuck) return true;
  return c.v[i]! >= CRAWL && t.len - c.s[i]! > APPROACH;
}

export class LaneMeasure {
  private readonly lanes = new Map<Id, LaneCount[]>();
  private readonly entries = new Map<Id, number>();
  private base = new Int32Array(0);
  private sum = new Float64Array(0);
  private n = new Float64Array(0);
  private queue = new Float64Array(0);
  private occ = new Float64Array(0);
  live = true;

  private of(l: LinkRt): LaneCount[] {
    let a = this.lanes.get(l.link.id);
    if (!a || a.length !== l.lanes.length) { a = l.lanes.map(fresh); this.lanes.set(l.link.id, a); }
    return a;
  }

  /** A car drove onto link l. */
  entered(l: LinkRt): void { this.entries.set(l.link.id, (this.entries.get(l.link.id) ?? 0) + 1); }

  /** Start a scan: where each link's lanes sit in the accumulators. */
  begin(links: readonly LinkRt[]): void {
    this.base = new Int32Array(links.length);
    let total = 0;
    links.forEach((l, k) => { this.base[k] = total; total += l.lanes.length; });
    this.sum = new Float64Array(total); this.n = new Float64Array(total); this.queue = new Float64Array(total); this.occ = new Float64Array(total);
  }

  /** Car i drives lane t of link l. */
  sample(c: CarStore, i: number, l: LinkRt): void {
    const k = this.base[l.i]! + c.track[i]!.lane;
    if (c.track[i]!.kind !== LANE_T || k >= this.occ.length) return;
    this.occ[k]!++;
    if (!drivingCar(c, i, l)) return;
    this.sum[k]! += c.v[i]!;
    this.n[k]!++;
    if (c.v[i]! < CRAWL) this.queue[k]!++;
  }

  /** End a scan: fold what was seen into each lane, and the road's own numbers out of its lanes. */
  settle(links: readonly LinkRt[], speed: number, dt: number): void {
    const k = 1 - Math.exp(-dt / SMOOTH), kf = 1 - Math.exp(-dt / RECENT);
    for (const l of links) {
      const free = l.link.freeSpeed * speed;
      const flow = ((this.entries.get(l.link.id) ?? 0) / dt) * 60;
      this.entries.delete(l.link.id);
      const a = this.of(l);
      const total = a.reduce((p, _, j) => p + this.occ[this.base[l.i]! + j]!, 0);
      a.forEach((m, j) => {
        const at = this.base[l.i]! + j;
        const target = this.n[at]! > 0 ? Math.min(1, this.sum[at]! / this.n[at]! / free) : 1;
        m.ratio += (target - m.ratio) * k;
        m.n += (this.n[at]! - m.n) * k;
        m.queue += (this.queue[at]! - m.queue) * k;
        m.occ += (this.occ[at]! - m.occ) * k;
        m.flow += (flow * (total > 0 ? this.occ[at]! / total : 1 / a.length) - m.flow) * kf;
        m.sumShown += shownRatio(m.ratio, m.n, m.queue);
        m.sumQueue += m.queue;
        m.days++;
      });
    }
  }

  /** The lanes of one link, 0 = leftmost in its direction. */
  stats(l: LinkRt, forward: boolean): LaneStats[] {
    return this.of(l).map((m, lane) => this.read(m, lane, forward));
  }

  private read(m: LaneCount, lane: number, forward: boolean): LaneStats {
    const dir = forward ? 1 : -1;
    if (!this.live) return { dir, lane, flow: m.lastFlow, speedRatio: m.lastShown, queue: m.lastQueue, cars: 0 };
    return { dir, lane, flow: m.flow, speedRatio: shownRatio(m.ratio, m.n, m.queue), queue: m.queue, cars: m.occ };
  }

  /** A road's numbers out of its links: speed weighted by the cars driving, queue and flow added up. */
  road(links: readonly LinkRt[]): { ratio: number; queue: number } {
    let weight = 0, speed = 0, queue = 0;
    for (const l of links) for (const m of this.of(l)) { weight += m.n; speed += m.ratio * m.n; queue += m.queue; }
    return { ratio: (speed + Math.max(0, 1 - weight)) / Math.max(1, weight), queue };
  }

  startDay(): void {
    this.live = true;
    this.entries.clear();
    for (const a of this.lanes.values()) a.forEach((m, j) => { a[j] = { ...fresh(), lastShown: m.lastShown, lastQueue: m.lastQueue, lastFlow: m.lastFlow }; });
  }

  endDay(): void {
    this.live = false;
    for (const a of this.lanes.values()) for (const m of a) {
      if (m.days === 0) continue;
      m.lastShown = m.sumShown / m.days;
      m.lastQueue = m.sumQueue / m.days;
      m.lastFlow = m.flow;
    }
  }
}
