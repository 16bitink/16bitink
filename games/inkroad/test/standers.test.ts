/**
 * Guard (round 8, the coordinator: a gridlock of cars parked in the lane for good): Saffron year 1 with the
 * do-nothing bot and the planner, no car stands in a running lane for more than 60 s of clock.
 */
import { describe, expect, it } from 'vitest';
import { newCity } from './city-helpers';
import { standersInYear } from './standers';
import { planner } from '../src/city/bots/planner';
import type { Bot } from '../src/city/bots/tools';

const nothing: Bot = { name: 'nothing', act: () => undefined };

describe('nobody stands in a running lane for good (Saffron year 1)', () => {
  for (const bot of [nothing, planner]) {
    it(`${bot.name}: no car stands in a lane over 60 s`, () => {
      const r = standersInYear(newCity(), bot);
      expect(r.who).toEqual([]);
    }, 300_000);
  }
});
