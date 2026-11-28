import type { CityMoney } from '../../sim/types';

/**
 * Saffron Bay's money, modelled on Dubai and Abu Dhabi (research 2026-11-28, docs/inkroad-design.md, Money).
 * Parking 4 to 6 AED an hour (1.1 to 1.6), a parking fine 150 to 1,000 AED (40 to 270), Salik 4 to 6 AED a pass, a bus 3 to 5 AED.
 * Cheap to park, dear to break the rules. Works at base prices; land cheap at the edge of the sand.
 */
export const SAFFRON_MONEY: CityMoney = {
  anchor: 'Dubai, Abu Dhabi',
  prices: { park: 1.5, parkPeak: 1.5, fine: 150, toll: 1, tollPeak: 2, fare: 1, zone: 0 },
  ranges: {
    park: { min: 0, max: 12, step: 0.5 }, parkPeak: { min: 0, max: 12, step: 0.5 }, fine: { min: 0, max: 750, step: 25 },
    toll: { min: 0, max: 6, step: 0.5 }, tollPeak: { min: 0, max: 8, step: 0.5 }, fare: { min: 0, max: 4, step: 0.5 }, zone: { min: 0, max: 8, step: 1 },
  },
  feel: { parking: 1.5, fines: 37.5, tolls: 1, fares: 1, zone: 1 },
  wages: 1,
  works: 1,
  land: 40_000,
  budget: [60_000, 60_000, 65_000, 80_000, 100_000, 120_000, 155_000, 175_000, 200_000, 225_000],
  capital: [1_200_000, 1_000_000, 1_000_000, 1_500_000, 3_000_000, 22_000_000, 5_000_000, 6_000_000, 45_000_000, 5_000_000],
};
