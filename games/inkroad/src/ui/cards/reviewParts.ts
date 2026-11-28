import type { Ledger } from '../../sim/types';
import { esc } from '../dom';
import { num, signed } from '../format';
import { pic } from '../pics';
import type { UiEnv } from '../types';
import { section } from './shell';

const INCOME: Readonly<Record<keyof Ledger['income'], string>> = {
  parking: 'Parking fees', fines: 'Fines', tolls: 'Tolls', fares: 'Fares', zone: 'Zone charge', grant: 'Matching grant', auction: 'Plate auction', float: 'Company float', capital: 'Capital grant', budget: 'Council budget',
};
const COSTS: Readonly<Record<keyof Ledger['costs'], string>> = {
  building: 'Building', land: 'Land', repairs: 'Repairs', parks: 'Car parks', transit: 'Buses and trains', staff: 'Inspectors', interest: 'Interest', signals: 'Signals', rings: 'Roundabouts',
};
const lines = (rec: Readonly<Record<string, number>>, names: Readonly<Record<string, string>>, sign: 1 | -1): string =>
  Object.entries(names).filter(([k]) => Math.round(rec[k] ?? 0) !== 0)
    .map(([k, n]) => `<span>${n}</span><span class="r coin">${num(sign * (rec[k] ?? 0))}</span>`).join('');

const add = <T extends Readonly<Record<string, number>>>(a: T, b: T): T => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v + (b[k] ?? 0)])) as T;

/** The season's three months, and what was spent tonight on top. */
export function seasonBooks(city: { readonly books: readonly Ledger[]; readonly ledger: Ledger }): Ledger {
  return city.books.reduce((s, l) => ({ income: add(s.income, l.income), costs: add(s.costs, l.costs) }), city.ledger);
}

export function ledgerHtml(l: Ledger, title = 'The books'): string {
  const inc = Object.values(l.income).reduce((a, b) => a + b, 0);
  const out = Object.values(l.costs).reduce((a, b) => a + b, 0);
  const net = inc - out;
  return section(title, `<div class="ledger">${lines(l.income, INCOME, 1)}<span class="t">Coming in</span><span class="t r coin">${num(inc)}</span>
    ${lines(l.costs, COSTS, -1)}<span class="t">Going out</span><span class="t r coin">${num(-out)}</span>
    <span class="t">This season</span><span class="t r ${net >= 0 ? 'up' : 'down'}">${signed(net)}</span></div>`);
}

const complaintList = (env: UiEnv): string => {
  const worst = [...env.city.complaints].sort((a, b) => b.weight - a.weight).slice(0, 3);
  const list = worst.map((c) => `<div class="complaint" style="cursor:default">${pic(`resident-${c.animal}`)}<div><p>${esc(c.text)}</p><small>${esc(c.who)}</small></div></div>`).join('');
  return worst.length ? `<h3>Top complaints</h3>${list}` : '<p class="hand dim">Nobody is shouting. Suspicious.</p>';
};

const approvalScore = (env: UiEnv): string => {
  const { city } = env;
  const d = Math.round(city.approval - city.lastBars.approval);
  const cls = d > 0 ? 'up' : d < 0 ? 'down' : '';
  return `<div class="cmp"><b>${Math.round(city.approval)}</b><span class="${cls}">${d === 0 ? 'no change' : signed(d)}</span></div>`;
};

/** The score and the worst complaints together (phone tab, or a wide card with no second column). */
export const approvalHtml = (env: UiEnv): string => section('Approval', approvalScore(env) + complaintList(env));
/** Just the score, when the complaints sit in their own column. */
export const scoreHtml = (env: UiEnv): string => section('Approval', approvalScore(env));
/** Just the complaints, as a column of their own. */
export const complaintsHtml = (env: UiEnv): string => `<div class="sec bigcomplaints">${complaintList(env)}</div>`;
