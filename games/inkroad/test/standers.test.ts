/**
 * Guard (round 8, the coordinator: a gridlock of cars parked in the lane for good): year 1 of Saffron Bay and Old
 * Harbour with the do-nothing bot and the planner, no car stands in a running lane for more than 60 s of clock.
 */
import { describe, expect, it } from 'vitest';
import { newCity } from './city-helpers';
import { standersInYear } from './standers';
import { planner } from '../src/city/bots/planner';
import type { Bot } from '../src/city/bots/tools';
import { createCity } from '../src/city/city';
import { PAID_CITIES } from '../content/paid';
import type { CityView } from '../src/sim/types';

const nothing: Bot = { name: 'nothing', act: () => undefined };
const harbour = (): CityView => createCity(PAID_CITIES.find((d) => d.id === 'harbour')!, 7);

describe('nobody stands in a running lane for good (year 1)', () => {
  for (const [name, make] of [['Saffron Bay', newCity], ['Old Harbour', harbour]] as const) {
    for (const bot of [nothing, planner]) {
      it(`${name}, ${bot.name}: no car stands in a lane over 60 s`, () => {
        const r = standersInYear(make(), bot);
        if (process.env.STANDERS_LOG) console.log(`${name} ${bot.name}: most over 60 s at once ${r.mostOver}, longest ${r.longest.toFixed(0)} s`);
        expect(r.who).toEqual([]);
      }, 300_000);
    }
  }
});
