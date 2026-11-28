import { MONTHS_PER_SEASON } from '../sim/constants';
import { paydaysDone } from './clock';
import { earn, lastMonths, total } from './money';
import type { City } from './state';
import { emit } from './state';
import { money, wagesOf } from './economy';
import { PURSE } from './tune';

/** The Council's purse strings: money nobody spends goes home at the year's end. */

/** What a month brings in, without windfalls: the last three months' mean. */
function monthIncome(c: City): number {
  const { parking, fines, tolls, fares, zone, budget } = lastMonths(c).income;
  return total({ parking, fines, tolls, fares, zone, budget }) / MONTHS_PER_SEASON;
}

/** Notes the authority may carry into the next year without a question: some months' income, and the capital grant not yet spent. */
export const purseLimit = (c: City): number => Math.max(wagesOf(c, PURSE.least), Math.round(monthIncome(c) * PURSE.months)) + c.capital;

const over = (c: City): number => Math.max(0, c.money - purseLimit(c));

/** Half a year ahead Pim says so, so that nobody is surprised. */
export function warnPurse(c: City): void {
  if (paydaysDone(c.phase, c.season, c.month) !== PURSE.warnAfter || over(c) < wagesOf(c, PURSE.worth)) return;
  emit(c, { t: 'toast', who: 'pim', text: `The Council counts our notes in winter. Past ${money(purseLimit(c))} it takes most of them home. I can hide nine in my cheeks.` });
}

export function takeBack(c: City): void {
  const back = Math.round(over(c) * PURSE.takes);
  if (back < wagesOf(c, PURSE.worth)) return;
  earn(c, 'budget', -back);
  emit(c, { t: 'toast', who: 'pim', text: `The Council took back ${money(back)} unspent notes. Sulo said the purse looked heavy for such a small animal.` });
}
