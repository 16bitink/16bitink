import { YEARS_PER_CITY } from '../sim/constants';
import { citySave, isFinished, totalPlates, type SaveData } from '../app/save';
import { buyBlock } from './buyWall';
import { CITY_META, SAFFRON_YEARS, statusOf, type CityMeta } from './cityMeta';
import { esc, Router } from './dom';
import { levelNumber, plateNumber } from './format';
import { pic } from './pics';

export interface DeskData {
  readonly save: SaveData;
  readonly owned: boolean;
  readonly price: string | null;
  readonly sound: boolean;
  /** Dev: every year of an open city can be played. */
  readonly allOpen?: boolean;
  /** A line under the title, e.g. why a year could not open. */
  readonly note?: string | null;
  /** Year names by city number, when its content is loaded. */
  readonly yearNames: Readonly<Record<number, readonly string[]>>;
  /** Shown over the desk: the buy wall for this city number. */
  readonly wall: number | null;
}
export interface DeskActs { play(city: number, year: number, resume?: boolean): void; buy(city: number): void; wall(city: number | null): void; menu(): void; sound(): void }

/** The card's meta, with its status settled from the content that is loaded. */
const settled = (m: CityMeta, d: DeskData): CityMeta => ({ ...m, status: statusOf(m, Object.keys(d.yearNames).map(Number), d.owned) });
const locked = (m: CityMeta, owned: boolean): boolean => m.status === 'soon' || (m.status === 'paid' && !owned);

/** The city's ten years as stamps with their plates: progress only (a city is one game, like a chapter); dev can open any. */
function stamps(m: CityMeta, d: DeskData): string {
  const c = citySave(d.save, m.no);
  const names = d.yearNames[m.no] ?? (m.no === 1 ? SAFFRON_YEARS : []);
  return Array.from({ length: YEARS_PER_CITY }, (_, i) => {
    const y = i + 1;
    const pips = [0, 1, 2].map((k) => `<i class="${k < (c.plates[i] ?? 0) ? 'on' : ''}"></i>`).join('');
    const now = !isFinished(c) && y === c.reached;
    const done = y < c.reached ? ' done' : '';
    const shown = levelNumber(m.no, y);
    const label = `title="${esc(names[i] ?? `Year ${shown}`)}" aria-label="Year ${shown}"`;
    const inner = `<span>${shown}</span><span class="pips">${pips}</span>`;
    return d.allOpen === true
      ? `<button class="ystamp${now ? ' now' : ''}" data-act="year" data-v="${m.no}:${y}" ${label}>${inner}</button>`
      : `<div class="ystamp${now ? ' now' : ''}${done}" style="cursor:default" ${label}>${inner}</div>`;
  }).join('');
}

/** Where a city stands, and the one way into it: start, continue, or play it again once finished. */
function playLine(m: CityMeta, d: DeskData): string {
  const c = citySave(d.save, m.no);
  const fresh = c.reached <= 1 && !c.auto;
  const label = isFinished(c) ? 'Play again' : fresh ? 'Start' : `Continue, year ${levelNumber(m.no, c.reached)}`;
  const v = isFinished(c) ? `${m.no}:1:0` : `${m.no}:${c.reached}:1`;
  return `<div class="row" style="justify-content:space-between;align-items:center"><button class="btn go" data-act="city" data-v="${v}">${label}</button>
    <span class="row small dim"><span class="numplate" style="font-size:16px;padding:3px 8px">${plateNumber(totalPlates(c))}</span><span>${totalPlates(c)} of ${YEARS_PER_CITY * 3} plates</span></span></div>`;
}

function card(base: CityMeta, d: DeskData): string {
  const m = settled(base, d);
  const c = citySave(d.save, m.no);
  const lock = locked(m, d.owned);
  const badge = m.status === 'soon' ? '<span class="stamp badge">Coming</span>' : lock ? '<span class="stamp red badge">Full game</span>' : isFinished(c) ? '<span class="stamp teal badge">Done</span>' : '';
  const body = m.status === 'soon' ? '<p class="hand dim">The survey team is still packing.</p>'
    : lock ? `<button class="btn gold" data-act="wall" data-v="${m.no}">Unlock${d.price ? ` for ${esc(d.price)}` : ''}</button>`
      : `<div class="yrow">${stamps(m, d)}</div>${playLine(m, d)}`;
  return `<div class="paper taped citycard${lock ? ' locked' : ''}">${pic(`city-${m.no}`, 'cimg')}<div class="row" style="justify-content:space-between"><h2>${m.no}. ${esc(m.name)}</h2>${badge}</div><p class="blurb">${esc(m.blurb)}</p>${body}</div>`;
}

/** The city desk: five cities as cards, each one game played on from year to year; its years show as stamps with 0 to 3 plates. */
export function showDesk(el: HTMLElement, router: Router, d: DeskData, a: DeskActs): void {
  const wall = d.wall ? CITY_META.find((m) => m.no === d.wall) : undefined;
  el.hidden = false;
  el.innerHTML = `<div class="deskhead"><div><h2>City desk</h2><div class="sub">${d.note ? esc(d.note) : 'Pick a city.'}</div></div>
    <div class="row"><button class="btn sm" data-act="sound">Sound ${d.sound ? 'on' : 'off'}</button><button class="btn" data-act="menu">Menu</button></div></div>
    <div class="cities">${CITY_META.map((m) => card(m, d)).join('')}</div>
    ${wall ? `<div class="cards" style="position:fixed"><div class="card paper taped wall">${buyBlock(wall.name, d.price)}<button class="btn" data-act="wallclose">Not now</button></div></div>` : ''}`;
  router.set({
    year: (v) => { const [c, y] = v.split(':').map(Number); a.play(c!, y!); },
    city: (v) => { const [c, y, r] = v.split(':').map(Number); a.play(c!, y!, r === 1); },
    wall: (v) => a.wall(Number(v)),
    wallclose: () => a.wall(null),
    buy: () => a.buy(d.wall ?? 2),
    menu: a.menu,
    sound: a.sound,
  });
}
