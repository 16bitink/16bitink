/**
 * Guard (round 10, the rebalance: bots lost to junctions that never let anyone through; round 11 all seeds): Saffron
 * Bay years 1 to 3 and Old Harbour years 1 to 2 with the planner, seeds 1 to 3, looked at every second. No junction
 * goes over 60 s with nobody through it while cars wait at its lines, and no car on the road stands over 90 s in one
 * place (a ring locked full, a lorry on an exit, a row of double-parked cars that never get out).
 */
import { describe, expect, it } from 'vitest';
import { createCity } from '../src/city/city';
import { SAFFRON } from '../src/city/defs/saffron';
import { planner } from '../src/city/bots/planner';
import { PAID_CITIES } from '../content/paid';
import type { CityDef } from '../src/sim/types';
import { describeLock, locksIn } from './deadlocks';
import type { Bot } from '../src/city/bots/tools';

const HARBOUR = PAID_CITIES.find((d) => d.id === 'harbour')!;
/**
 * Saffron Bay grows on the player's streets: the planner draws its own (the port road on the track, then side streets
 * where the chain of needs is short of room, their land reserved ahead: src/city/bots/growthStreets.ts), a denser grid
 * than the old scripted one (November 29).
 */
const CASES: readonly (readonly [string, CityDef, number, Bot])[] = [['Saffron Bay', SAFFRON, 3, planner], ['Old Harbour', HARBOUR, 2, planner]];
const SEEDS = [1, 2, 3];

for (const [name, def, years, bot] of CASES) {
  describe(`no junction locks up (${name}, planner, years 1 to ${years})`, () => {
    for (const seed of SEEDS) {
      it(`seed ${seed}: every junction lets somebody through within 60 s, no car stands 90 s`, () => {
        const locks = locksIn(createCity(def, seed), bot, years);
        expect(locks.map(describeLock)).toEqual([]);
      }, 900_000);
    }
  });
}
