import type { CityMoney } from '../../src/sim/types';

/**
 * Cross Rivers's money, modelled on US freeway cities, Seoul (research 2026-11-28, docs/inkroad-design.md, Money).
 * Cheap, plentiful parking (US cities 1.5 to 3 an hour, Seoul 2 to 3), a fine about 75 (Chicago 65), a toll road trip about 3, a bus 2.
 * The cost is in huge roads: works a little over the base prices, land cheap.
 */
export const RIVERS_MONEY: CityMoney = {
  anchor: 'US freeway cities, Seoul',
  prices: { park: 2, parkPeak: 2, fine: 75, toll: 1.5, tollPeak: 3, fare: 2, zone: 0 },
  ranges: {
    park: { min: 0, max: 16, step: 0.5 }, parkPeak: { min: 0, max: 16, step: 0.5 }, fine: { min: 0, max: 375, step: 25 },
    toll: { min: 0, max: 9.0, step: 0.5 }, tollPeak: { min: 0, max: 12.0, step: 0.5 }, fare: { min: 0, max: 8, step: 0.5 }, zone: { min: 0, max: 12, step: 1 },
  },
  feel: { parking: 2, fines: 18.75, tolls: 1.5, fares: 2, zone: 1.5 },
  wages: 1.1,
  works: 1.1,
  land: 60_000,
  budget: [117_000, 132_000, 147_000, 161_000, 176_000, 191_000, 205_000, 220_000, 235_000, 264_000],
  capital: [1_500_000, 3_000_000, 4_000_000, 3_000_000, 16_000_000, 14_000_000, 2_000_000, 10_000_000, 3_000_000, 4_000_000],
};
