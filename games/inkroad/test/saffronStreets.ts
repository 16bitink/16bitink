/**
 * Scripted streets for Saffron Bay (it grows on the player's streets, so the bots' fixed map is gone): the port road
 * along the works' track in year 1, then a small grid across it year by year, built when it can be paid for. The
 * deadlock guard and the desert tests play these; the bot it wraps still runs the junctions and the desk.
 */
import type { Bot } from '../src/city/bots/tools';
import type { Cell, CityView, Command, RoadType } from '../src/sim/types';
import { ROADS_DEF } from '../src/city/defs/saffronMap';
import { inner } from './city-helpers';

interface Street { readonly year: number; readonly season: number; readonly cells: readonly (readonly [number, number])[]; readonly type?: RoadType }

/** The port road along the works' track (the ghost a player is offered), the street a player draws first. */
export const PORT_ROAD: Street = { year: 1, season: 0, cells: [[16, 11], [42, 11]] };
/** The port's own street, the player's second (the owner, November 29): straight north from the works' junction to two cells short of the terminal's gate (its turning head keeps off the terminal). */
export const PORT_STREET: Street = { year: 1, season: 0, cells: [[42, 11], [42, 7]] };

/**
 * The surveyed Council streets of the fixed map (defs/saffronMap.ts), each in its old year: a network of the size
 * the bots and the years were tuned on, drawn by "the player" now. Gate highways stay the ministry's.
 */
export const SURVEY_STREETS: readonly Street[] = ROADS_DEF.filter((r) => r.type !== 'highway')
  .map((r) => ({ year: r.opensYear ?? 1, season: 0, cells: r.cells, type: r.type }));

/** The highway's second way into town: south from its end to the survey's main street (row 28). */
export const HIGHWAY_LINK: Street = { year: 1, season: 0, cells: [[16, 11], [16, 28]] };

export const SAFFRON_STREETS: readonly Street[] = [PORT_ROAD, PORT_STREET, HIGHWAY_LINK, ...SURVEY_STREETS];

/**
 * The deadlock guard's player: the port road, then a loop back to the highway and streets across it, each built only
 * when the purse allows and where the city has left room (a modest player; the guard was green on it, November 29).
 */
export const GUARD_STREETS: readonly Street[] = [
  PORT_ROAD,
  PORT_STREET,
  { year: 2, season: 0, cells: [[23, 11], [23, 23]] },
  { year: 2, season: 2, cells: [[23, 15], [39, 15]] },
  { year: 3, season: 0, cells: [[31, 11], [31, 23]] },
];

/** How the scripted player builds: reserving the streets to come, and borrowing what the purse lacks (tests of growth). */
export interface Building { readonly reserve: boolean; readonly lend: boolean }
const GROWTH: Building = { reserve: true, lend: true };

const cellsOf = (s: Street): Cell[] => s.cells.map(([gx, gy]) => ({ gx, gy }));

/** Every vertex of a street (straight or 45 degree runs between its corners). */
function vertices(s: Street): Cell[] {
  const out: Cell[] = [];
  s.cells.forEach(([gx, gy], i) => {
    const prev = s.cells[i - 1];
    if (!prev) { out.push({ gx, gy }); return; }
    const n = Math.max(Math.abs(gx - prev[0]), Math.abs(gy - prev[1]));
    for (let k = 1; k <= n; k++) out.push({ gx: prev[0] + Math.sign(gx - prev[0]) * k, gy: prev[1] + Math.sign(gy - prev[1]) * k });
  });
  return out;
}

/** The streets still to come are reserved (the road reserve brush): the city grows round them, not on them. */
function reserveAhead(city: CityView, streets: readonly Street[]): void {
  const ahead = streets.filter((s) => s.year > city.year || (s.year === city.year && s.season > city.season)).flatMap(vertices);
  const missing = ahead.filter((c) => !city.reserve?.has(`${c.gx},${c.gy}`));
  if (missing.length > 0 && city.tools.includes('reserve')) city.apply({ t: 'reserve', cells: missing, on: true });
}

/** A test's player builds the whole network: what the purse lacks is lent (the guard is about locks, not money). */
function paid(city: CityView, cmd: Command, lend: boolean): boolean {
  const q = city.quote(cmd);
  if (lend && !q.ok && /^Too dear/.test(q.why ?? '')) inner(city).money += q.cost - city.money + 1;
  return city.quote(cmd).ok && city.apply(cmd).ok;
}

/** Build every scripted street that is due and not built yet (works are on the city's clock); reserve the rest. */
export function buildStreets(city: CityView, streets: readonly Street[] = SAFFRON_STREETS, how: Building = GROWTH): number {
  if (how.reserve) reserveAhead(city, streets);
  let n = 0;
  for (const s of streets) {
    if (s.year > city.year || (s.year === city.year && s.season > city.season)) continue;
    const cmd = { t: 'road' as const, cells: cellsOf(s), type: s.type ?? 'street', over: true };
    if (paid(city, cmd, how.lend)) n += 1;
  }
  return n;
}

const NO_ROADS = { ok: false, why: 'Streets are scripted', cost: 0, land: 0, works: 0 } as const;

/** The city as the wrapped bot sees it: its own new roads are refused (its road ideas were for the fixed map). */
function noNewRoads(city: CityView): CityView {
  return new Proxy(city, {
    get(target, key) {
      if (key === 'quote' || key === 'apply') return (cmd: Parameters<CityView['apply']>[0]) => (cmd.t === 'road' ? NO_ROADS : target[key](cmd));
      const v = Reflect.get(target, key, target) as unknown;
      return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(target) : v;
    },
  });
}

/** A bot that draws the scripted streets at each dawn and year start, then does what `base` does (but draw roads). */
export const withStreets = (base: Bot, streets: readonly Street[] = GUARD_STREETS, how: Building = { reserve: false, lend: false }): Bot => ({
  name: `${base.name} on scripted streets`,
  act(city, moment, attempt) {
    if (moment === 'dawn' || moment === 'yearStart') buildStreets(city, streets, how);
    base.act(noNewRoads(city), moment, attempt);
  },
});
