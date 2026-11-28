import type { Body } from './vehicleSize';
/** Everything one running Traffic holds, passed between its parts. */
import type { Rng } from './rng';
import type { CarStore } from './store';
import type { World } from './world';
import type { Arrival } from './trafficTypes';
import type { Pt } from './types';
import type { Routes } from './routes';
import type { Measure } from './measure';
import type { Services } from './services';
import type { Sweeps } from './sweeps';

/** A car waiting to come out: the road and px along it where it joins, its heading, whether it crosses the far lanes, until when it asks. */
export interface Waiter { readonly road: number; readonly s: number; /** Px behind s its way sweeps (the stretch a driver keeps out of). */ readonly back: number; readonly a: number; readonly cross: boolean; readonly until: number }

/** A lane held by a waiting driver's nose (src/sim/grant.ts noseInto): the car, its uid, its turn, until when, and the cars it lets by first (uids). */
export interface Claim { readonly i: number; readonly uid: number; readonly conn: import('./track').Track; readonly until: number; readonly exempt: readonly number[] }

/** A stand-in lifted off its lane while its car tries to set off (src/sim/traffic.ts lift / settle): where it stood. */
export interface Lifted { readonly t: import('./track').Track; readonly s: number; readonly link: number; readonly kind: number; readonly state: number; readonly until: number; readonly tint: number }

export interface Sim {
  world: World;
  readonly cars: CarStore;
  readonly rng: Rng;
  time: number;
  tick: number;
  tollNow: number;
  /** Weather: 1 = normal. */
  speed: number;
  trucksAllowed: boolean;
  /** Share of drivers who let a waiting car out (src/sim/courtesy.ts), and the seed of their decisions. */
  courtesy: number;
  readonly seed: number;
  /** Braking (px/s²) each waiting car's impatience asks of the cars coming, by its uid (src/sim/courtesy.ts). */
  readonly firmness: Map<number, number>;
  /** Cars waiting to come out onto a road now (src/sim/letOut.ts): a courteous driver coming stops for them. */
  readonly waiters: Map<number, Waiter>;
  /** Stand-ins lifted this step for their cars to set off from where they stood, by the stand-in's uid. */
  readonly lifted: Map<number, Lifted>;
  /** When each courteous driver came to a stand for a waiting car, by `driver:waiter` uids (src/sim/letOut.ts). */
  readonly letWait: Map<string, number>;
  /** Lanes held by a driver nosing out of a junction's minor arm, by lane (src/sim/grant.ts). */
  readonly claims: WeakMap<import('./track').Track, Claim>;
  readonly preserveCars: boolean;
  arrivals: Arrival[];
  gaveUp: Arrival[];
  honks: Pt[];
  readonly routes: Routes;
  readonly measure: Measure;
  readonly services: Services;
  /** Every move played off the lanes, over time (src/sim/sweeps.ts). */
  readonly sweeps: Sweeps;
  /** The city's parked cars round a box (src/sim/turning.ts plans turns clear of them). */
  parked?: (x0: number, y0: number, x1: number, y1: number) => readonly Body[];
}

export function receipt(sim: Sim, i: number): Arrival {
  const c = sim.cars;
  return {
    uid: c.uid[i]!, slot: i, tag: c.tag[i]!, seconds: sim.time - c.born[i]!, waited: c.waited[i]!, tolls: c.tolls[i]!, at: { x: c.x[i]!, y: c.y[i]! }, a: c.heading[i]!,
  };
}
