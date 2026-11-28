import type { CityDef, CityMoney, MoneyStream, PriceRange, Prices } from '../sim/types';
import { SAFFRON_MONEY } from './defs/saffronMoney';
import type { City } from './state';
import { RUN_NOTES } from './tune';

/**
 * Money at real scale: paper notes worth about a US dollar, each city at its own price level (docs/inkroad-design.md, Money).
 * Drivers were tuned in the old game's coins, so what they feel is a price over the city's `feel`; the books are in notes.
 */

export const moneyOf = (def: Pick<CityDef, 'money'>): CityMoney => def.money ?? SAFFRON_MONEY;

/** Which stream a price feeds. */
export const STREAM_OF: Readonly<Record<keyof Prices, MoneyStream>> = {
  park: 'parking', parkPeak: 'parking', fine: 'fines', toll: 'tolls', tollPeak: 'tolls', fare: 'fares', zone: 'zone',
};

export const startPrices = (def: Pick<CityDef, 'money'>): Prices => moneyOf(def).prices;
export const priceRanges = (c: Pick<City, 'def'>): Readonly<Record<keyof Prices, PriceRange>> => moneyOf(c.def).ranges;

/** Notes as the coins a driver of the old game would have felt. */
export const felt = (c: Pick<City, 'def'>, stream: MoneyStream, notes: number): number => notes / moneyOf(c.def).feel[stream];

/** Today's prices as drivers feel them: what demand, approval and the traffic react to. */
export function feltPrices(c: Pick<City, 'def' | 'prices'>): Prices {
  const p = c.prices;
  const f = (k: keyof Prices): number => felt(c, STREAM_OF[k], p[k]);
  return { park: f('park'), parkPeak: f('parkPeak'), fine: f('fine'), toll: f('toll'), tollPeak: f('tollPeak'), fare: f('fare'), zone: f('zone') };
}

/** Notes banked for a felt coin a drawn car pays: in Saffron Bay RUN_NOTES, elsewhere at the city's wage level. */
export const takingsPerCoin = (c: Pick<City, 'def'>): number => RUN_NOTES * moneyOf(c.def).wages;

/** Running money (Saffron Bay's notes) at this city's wage level. */
export const wagesOf = (c: Pick<City, 'def'>, notes: number): number => Math.round(notes * moneyOf(c.def).wages);

/** A building price (base notes) at this city's level of works prices. */
export const worksOf = (c: Pick<City, 'def'>, notes: number): number => notes * moneyOf(c.def).works;

/** This year's grants, by the city's table (its last entry for any year past it). */
const ofYear = (list: readonly number[], year: number): number => list[Math.min(list.length, Math.max(1, year)) - 1] ?? 0;
export const monthlyBudget = (c: Pick<City, 'def' | 'year'>): number => ofYear(moneyOf(c.def).budget, c.year);
export const capitalGrant = (c: Pick<City, 'def' | 'year'>): number => ofYear(moneyOf(c.def).capital, c.year);

/** A price is on its city's steps: 1.5 with steps of 0.5, 175 with steps of 25. */
export function onStep(v: number, r: PriceRange): boolean {
  const n = v / r.step;
  return Number.isFinite(n) && Math.abs(n - Math.round(n)) < 1e-9;
}

const K = 1_000;
const M = 1_000_000;
/** One decimal while it says something: 12.5K, 1.8M; none from a hundred on: 450K, 24M. */
const short = (x: number, unit: number, mark: string): string => {
  const v = x / unit;
  const r = v >= 100 || (v >= 10 && unit === M) ? Math.round(v) : Math.round(v * 10) / 10;
  return `${r}${mark}`;
};

/** An amount for the screen: 0.5, 950, 12,480 as 12.5K, 1.8M, 24M. Negative keeps its minus. */
export function money(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const a = Math.abs(n);
  const body = a >= 999_500 ? short(a, M, 'M') : a >= 9_995 ? short(a, K, 'K') : a >= 1000 ? String(Math.round(a)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : String(Math.round(a * 100) / 100);
  return n < 0 && body !== '0' ? `-${body}` : body;
}
