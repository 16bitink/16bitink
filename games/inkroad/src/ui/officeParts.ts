import type { Commission, Prices } from '../sim/types';
import { esc } from './dom';
import { monthName, num, pct, shownYear } from './format';
import type { UiEnv } from './types';
import { section } from './cards/shell';

export const PRICE_NAMES: Readonly<Record<keyof Prices, string>> = {
  park: 'Parking, off-peak', parkPeak: 'Parking, peak', fine: 'Parking fine', toll: 'Toll, off-peak', tollPeak: 'Toll, peak', fare: 'Fare', zone: 'Zone charge',
};
export const MAX_INSPECTORS = 5;
export const MAX_TAXI_RANKS = 3;
export const VOTE_WIN = 50;
const FLOAT_STREAMS = [{ stream: 'parking', name: 'parking' }, { stream: 'tolls', name: 'tolls' }] as const;
/** What the desk says when a price has moved this month already (city/commands/desk.ts PACE_WHY). */
const PACE_WORD = 'payday';

export function priceRow(key: keyof Prices, env: UiEnv): string {
  const lim = env.city.priceLimits[key];
  const v = env.city.prices[key];
  const off = !lim.open;
  return `<div class="stepper${off ? ' closed' : ''}"><span>${PRICE_NAMES[key]}</span>
    <button class="btn" data-act="price" data-v="${key}:-1" ${off || v - lim.step < lim.min ? 'disabled' : ''} aria-label="Lower ${PRICE_NAMES[key]}">-</button>
    <b class="v coin">${num(v)}</b><button class="btn" data-act="price" data-v="${key}:1" ${off || v + lim.step > lim.max ? 'disabled' : ''} aria-label="Raise ${PRICE_NAMES[key]}">+</button></div>`;
}

/** Has this price taken its step this month? Then one way is closed until the payday. */
const moved = (env: UiEnv, key: keyof Prices): boolean => {
  const step = env.city.priceLimits[key].step;
  const v = env.city.prices[key];
  return [step, -step].some((d) => (env.city.quote({ t: 'prices', prices: { [key]: v + d } }).why ?? '').includes(PACE_WORD));
};

export function pricesHtml(env: UiEnv): string {
  const keys = (Object.keys(PRICE_NAMES) as (keyof Prices)[]).filter((k) => env.city.priceLimits[k].open);
  if (!keys.length) return '';
  const wait = keys.filter((k) => moved(env, k)).map((k) => PRICE_NAMES[k]);
  const note = wait.length ? `Next change after the payday: ${wait.join(', ')}.` : 'A price moves one step a month.';
  return section('Prices', keys.map((k) => priceRow(k, env)).join('') + `<p class="small dim">${esc(note)}</p>`);
}

const stepRow = (label: string, key: string, v: number, max: number): string =>
  `<div class="stepper"><span>${label}</span><button class="btn" data-act="pol" data-v="${key}:-1" ${v <= 0 ? 'disabled' : ''}>-</button><b class="v">${v}</b><button class="btn" data-act="pol" data-v="${key}:1" ${v >= max ? 'disabled' : ''}>+</button></div>`;
const toggle = (label: string, key: string, on: boolean): string => `<button class="toggle${on ? ' on' : ''}" data-act="pol" data-v="${key}:t"><span>${label}</span><i></i></button>`;

/** Policies appear when the city opens them, so year 1 shows none. */
export function policiesHtml(env: UiEnv): string {
  const { policies: p, openPolicies: open } = env.city;
  const on = (k: keyof typeof p): boolean => open.includes(k);
  const rows = [
    on('inspectors') ? stepRow('Meerkat inspectors', 'inspectors', p.inspectors, MAX_INSPECTORS) : '',
    on('permits') ? toggle('Residents park free at home', 'permits', p.permits) : '',
    on('truckHours') ? toggle('Trucks only at night hours', 'truckHours', p.truckHours) : '',
    on('nightWorks') ? toggle('Road works by night', 'nightWorks', p.nightWorks) : '',
    on('taxis') ? stepRow('Taxi ranks', 'taxis', p.taxis, MAX_TAXI_RANKS) : '',
  ].join('');
  return rows ? section('Policies', rows) : '';
}

/** The dearest a speed toll may get, with how well the gates kept the speed. */
export function tollLimitHtml(env: UiEnv): string {
  const t = env.city.special?.speedTolls;
  if (!t || t.gates.length === 0) return '';
  const [min, max] = [t.maxRange.min, t.maxRange.max];
  return section('Speed tolls', `<div class="stepper"><span>Never dearer than</span>
    <button class="btn" data-act="tollmax" data-v="-1" ${t.max <= min ? 'disabled' : ''} aria-label="Lower the limit">-</button>
    <b class="v coin">${num(t.max)}</b><button class="btn" data-act="tollmax" data-v="1" ${t.max >= max ? 'disabled' : ''} aria-label="Raise the limit">+</button></div>
    <p class="small dim">${t.gates.length} ${t.gates.length === 1 ? 'gate watches' : 'gates watch'} the speed. Price now ${num(t.price)}. They kept the speed in ${Math.round(t.kept * 100)}% of the rush hours.</p>`);
}

function commissionHtml(c: Commission, year: number): string {
  const taken = c.state === 'taken';
  const buttons = c.state === 'offered'
    ? `<div class="row"><button class="btn go sm" data-act="commission" data-v="${esc(c.id)}:1">Take it</button><button class="btn sm" data-act="commission" data-v="${esc(c.id)}:0">Not now</button></div>`
    : `<div class="meter" style="--w:${pct(c.progress)}"><i></i></div>`;
  return `<div class="commission${taken ? ' taken' : ''}"><b>${esc(c.title)}</b><span class="small">${esc(c.text)}</span><span class="small dim">${esc(c.goal)}</span>
    <span class="small">Upfront <span class="coin">${num(c.upfront)}</span>, reward <span class="coin">${num(c.reward)}</span>, by the end of ${monthName(c.endsMonth)}, year ${year}</span>${buttons}</div>`;
}

export function commissionsHtml(env: UiEnv): string {
  const open = env.city.commissions.filter((c) => c.state === 'offered' || c.state === 'taken');
  return open.length ? section('Council commissions', open.map((c) => commissionHtml(c, shownYear(env.city, c.endsYear))).join('')) : '';
}

/** The zone charge vote: a support line, then Vote now. Shown only when the city has one. */
export function voteHtml(env: UiEnv): string {
  const v = env.city.vote;
  if (!v) return '';
  const can = env.city.quote({ t: 'vote', keep: true });
  const body = v.kept !== null
    ? `<span class="stamp ${v.kept ? 'teal' : 'red'}">${v.kept ? 'Charge kept' : 'Charge scrapped'}</span>`
    : v.running ? '<p class="hand">The votes are counted tonight.</p>'
      : `<div class="supportline" style="--s:${Math.round(v.support)}%"><i></i><b style="left:${VOTE_WIN}%"></b></div>
        <p class="small">${Math.round(v.support)}% support after ${v.seasons} ${v.seasons === 1 ? 'season' : 'seasons'}. It needs ${VOTE_WIN}%.</p>
        ${can.ok ? '' : `<p class="small warn">${esc(can.why ?? 'Not yet')}.</p>`}
        <div class="row"><button class="btn go sm" data-act="vote" ${can.ok ? '' : 'disabled'}>Vote now</button></div>`;
  return section('Zone charge vote', body);
}

export function floatHtml(env: UiEnv): string {
  const open = FLOAT_STREAMS.filter((f) => env.city.quote({ t: 'float', stream: f.stream }).ok);
  if (!open.length) return '';
  return section('Float a company', `<p class="small dim">A lump sum now, and you keep a quarter of that income for good.</p><div class="row wrap">${open.map((f) => {
    const q = env.city.quote({ t: 'float', stream: f.stream });
    return `<button class="btn sm" data-act="float" data-v="${f.stream}">Float ${f.name} <span class="coin">${num(q.cost)}</span></button>`;
  }).join('')}</div>`);
}

/** The Office's sections, in order; one that has nothing to set yet is empty. */
export function officeSections(env: UiEnv): readonly { readonly id: string; readonly html: string }[] {
  return [
    { id: 'prices', html: pricesHtml(env) + tollLimitHtml(env) },
    { id: 'policies', html: policiesHtml(env) },
    { id: 'council', html: commissionsHtml(env) + voteHtml(env) },
    { id: 'float', html: floatHtml(env) },
  ];
}

export const officeHasContent = (env: UiEnv): boolean => officeSections(env).some((s) => s.html.trim() !== '');
