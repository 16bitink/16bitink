import type { CityMoney } from '../../src/sim/types';

/**
 * Old Harbour's money, modelled on Stockholm, Milan, Oslo (research 2026-11-28, docs/inkroad-design.md, Money).
 * Dear to park (Oslo 5 to 9 an hour, Stockholm garages 7 to 12), fines 40 to 190, a congestion charge of 3 to 4.5 a pass (Stockholm),
 * a single ticket about 3. Works a third dearer than the base prices, land dear inside the walls.
 */
export const HARBOUR_MONEY: CityMoney = {
  anchor: 'Stockholm, Milan, Oslo',
  prices: { park: 4, parkPeak: 4, fine: 100, toll: 3, tollPeak: 6, fare: 3, zone: 0 },
  ranges: {
    park: { min: 0, max: 32, step: 0.5 }, parkPeak: { min: 0, max: 32, step: 0.5 }, fine: { min: 0, max: 500, step: 25 },
    toll: { min: 0, max: 18, step: 0.5 }, tollPeak: { min: 0, max: 24, step: 0.5 }, fare: { min: 0, max: 12, step: 0.5 }, zone: { min: 0, max: 24, step: 1 },
  },
  feel: { parking: 4, fines: 25.0, tolls: 3, fares: 3, zone: 3 },
  wages: 1.25,
  works: 1.3,
  land: 120_000,
  budget: [100_000, 100_000, 133_000, 150_000, 150_000, 167_000, 183_000, 200_000, 217_000, 250_000],
  capital: [2_000_000, 1_500_000, 18_000_000, 6_000_000, 2_000_000, 2_000_000, 16_000_000, 8_000_000, 4_000_000, 3_000_000],
};
