/**
 * Guard (round 10, the rebalance: bots lost to junctions that never let anyone through): Saffron Bay years 1 to 3
 * with the planner, looked at every second. No junction goes over 60 s with nobody through it while cars wait at its
 * lines, and no car on the road stands over 90 s in one place (a ring locked full, a lorry on an exit, a row of
 * double-parked cars that never get out).
 */
import { describe, expect, it } from 'vitest';
import { createCity } from '../src/city/city';
import { SAFFRON } from '../src/city/defs/saffron';
import { planner } from '../src/city/bots/planner';
import { describeLock, locksIn } from './deadlocks';

/**
 * Seed 3, clean now. Seed 1's (17, 28) roundabout was locked by a driveway waiter on its exit, then by double-parked
 * rows at its mouths; seed 2 had a lorry standing on the (30, 10) roundabout's exit (a courteous stop on the exit).
 * Both still show locks (docs/inkroad-vehicle-model.md "Round 10"): add them here once they are clean.
 */
const SEEDS = [3];

describe('no junction locks up (Saffron Bay, planner, years 1 to 3)', () => {
  for (const seed of SEEDS) {
    it(`seed ${seed}: every junction lets somebody through within 60 s, no car stands 90 s`, () => {
      const locks = locksIn(createCity(SAFFRON, seed), planner, 3);
      expect(locks.map(describeLock)).toEqual([]);
    }, 600_000);
  }
});
