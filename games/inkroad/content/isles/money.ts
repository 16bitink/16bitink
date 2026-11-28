import type { CityMoney } from '../../src/sim/types';

/**
 * Twin Isles's money, modelled on Singapore, Hong Kong (research 2026-11-28, docs/inkroad-design.md, Money).
 * Street parking 1 to 2 an hour (Hong Kong HK$16 from 2025), fines about 50 (S$70, HK$400), ERP 0.4 to 4.6 a pass, a bus about 1.5.
 * Space is what is dear: works half again the base prices, land the dearest of the five cities.
 */
export const ISLES_MONEY: CityMoney = {
  anchor: 'Singapore, Hong Kong',
  prices: { park: 2, parkPeak: 2, fine: 50, toll: 1, tollPeak: 2, fare: 1.5, zone: 0 },
  ranges: {
    park: { min: 0, max: 16, step: 0.5 }, parkPeak: { min: 0, max: 16, step: 0.5 }, fine: { min: 0, max: 250, step: 25 },
    toll: { min: 0, max: 6, step: 0.5 }, tollPeak: { min: 0, max: 8, step: 0.5 }, fare: { min: 0, max: 6.0, step: 0.5 }, zone: { min: 0, max: 8, step: 1 },
  },
  feel: { parking: 2, fines: 12.5, tolls: 1, fares: 1.5, zone: 1 },
  wages: 1.25,
  works: 1.5,
  land: 440_000,
  budget: [108_000, 117_000, 125_000, 133_000, 150_000, 158_000, 175_000, 192_000, 217_000, 250_000],
  capital: [4_000_000, 5_000_000, 5_000_000, 2_000_000, 45_000_000, 4_000_000, 18_000_000, 70_000_000, 3_000_000, 4_000_000],
};
