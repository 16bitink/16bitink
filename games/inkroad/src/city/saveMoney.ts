import type { CityDef, Prices } from '../sim/types';
import { moneyOf, STREAM_OF } from './economy';
import { RUN_NOTES } from './tune';

/**
 * Version 2 saves counted coins. Brought up to notes in one place: every amount of money times the city's running scale
 * (what a coin of the books is now), every price times what a coin of that price feels like. Anything malformed is left for saveProblem.
 */
type Obj = Readonly<Record<string, unknown>>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const scaled = (rec: unknown, k: number): unknown => (isObj(rec) ? Object.fromEntries(Object.entries(rec).map(([key, v]) => [key, Math.round(num(v) * k)])) : rec);
const books = (l: unknown, k: number): unknown => (isObj(l) ? { ...l, income: scaled(l.income, k), costs: scaled(l.costs, k) } : l);

/** Old prices on the city's new steps: a coin of parking is what parking feels like now. */
function prices(def: CityDef, p: unknown): unknown {
  if (!isObj(p)) return p;
  const m = moneyOf(def);
  return Object.fromEntries(Object.entries(p).map(([key, v]) => {
    const stream = STREAM_OF[key as keyof Prices];
    const r = m.ranges[key as keyof Prices];
    if (!stream || !r) return [key, v];
    const notes = Math.round((num(v) * m.feel[stream]) / r.step) * r.step;
    return [key, Math.min(r.max, Math.max(r.min, notes))];
  }));
}

const commission = (o: unknown, k: number): unknown => (isObj(o) ? { ...o, upfront: Math.round(num(o.upfront) * k), reward: Math.round(num(o.reward) * k) } : o);

export function upgradeMoney(def: CityDef, x: unknown): unknown {
  if (!isObj(x) || x.v !== 2) return x;
  const k = RUN_NOTES * moneyOf(def).wages;
  return {
    ...x, v: 3, money: Math.round(num(x.money) * k), capital: 0, prices: prices(def, x.prices), priceBase: prices(def, x.priceBase),
    ledger: books(x.ledger, k), books: Array.isArray(x.books) ? x.books.map((l) => books(l, k)) : x.books,
    purse: scaled(x.purse, 0), commissions: Array.isArray(x.commissions) ? x.commissions.map((o) => commission(o, k)) : x.commissions,
  };
}
