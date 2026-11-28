import type { CityMoney } from '../../src/sim/types';

/**
 * Seven Hills's money, modelled on Istanbul, Bogota, Santiago (research 2026-11-28, docs/inkroad-design.md, Money).
 * The cheapest city: parking about 2 an hour (Santiago 1 to 2, Istanbul and Bogota up to 5), a fine about 75 (Santiago 37 to 110,
 * Bogota 150), a ride under 1. Works and wages at about 0.6 of the base, as in Turkey and Colombia.
 */
export const HILLS_MONEY: CityMoney = {
  anchor: 'Istanbul, Bogota, Santiago',
  prices: { park: 2, parkPeak: 2, fine: 75, toll: 1, tollPeak: 2, fare: 0.75, zone: 0 },
  ranges: {
    park: { min: 0, max: 16, step: 0.5 }, parkPeak: { min: 0, max: 16, step: 0.5 }, fine: { min: 0, max: 375, step: 25 },
    toll: { min: 0, max: 6, step: 0.5 }, tollPeak: { min: 0, max: 8, step: 0.5 }, fare: { min: 0, max: 3.0, step: 0.25 }, zone: { min: 0, max: 8, step: 1 },
  },
  feel: { parking: 2, fines: 18.75, tolls: 1, fares: 0.75, zone: 1 },
  wages: 0.6,
  works: 0.6,
  land: 100_000,
  budget: [64_000, 72_000, 80_000, 88_000, 96_000, 104_000, 112_000, 128_000, 144_000, 160_000],
  capital: [1_000_000, 1_000_000, 2_000_000, 7_000_000, 3_000_000, 18_000_000, 2_000_000, 30_000_000, 2_000_000, 3_000_000],
};
