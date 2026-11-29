import type { ChainView, GrowthDef, LotKind, PeopleDef } from '../../sim/types';
import { worksRun } from './worksDeliveries';
import { builtArea } from '../geometry';
import { population } from '../growth';
import type { City } from '../state';
import type { Census } from './census';
import { LEVEL_PULL } from '../tune';

/**
 * Demand follows the city, not a survey (docs/inkroad-design.md "the chain of needs"): the port's timetable gives the
 * jobs (the works crews in year 1, the port's staff from the year before it opens, free-zone firms from year 4), the
 * jobs bring the households, and the households bring the shops. Jobs at the port count only once it is on a street
 * from the highway, so a slow player's city is smaller and quieter, never jammed by people who could not have come.
 */
const SEASONS = 4;

/** What the chain asks for: residents of the city's homes, shop cells and office cells. */
export interface Wanted { readonly jobs: number; readonly homes: number; readonly shops: number; readonly offices: number; readonly firms: number }
const NONE: Wanted = { jobs: 0, homes: 0, shops: 0, offices: 0, firms: 0 };

const at = (xs: readonly number[], year: number): number => xs[Math.min(xs.length, Math.max(1, year)) - 1] ?? 0;

/** People living here for each basic job, counting the service jobs their own needs make: k / (1 - s k). */
export function perBasicJob(p: PeopleDef, year: number): number {
  const k = at(p.perJob, year);
  return k / Math.max(0.2, 1 - p.service * k);
}

/** The chain's whole year: the port's and the firms' jobs (once linked), and the crews' own households. */
export function chainYear(p: PeopleDef, year: number, linked: boolean, crews: number): Wanted {
  if (year < 1) return NONE;
  const firms = linked ? at(p.firms, year) : 0;
  const jobs = linked ? at(p.portJobs, year) + firms * p.jobsPerFirm : 0;
  const homes = jobs * perBasicJob(p, year) + crews * p.crewHomes;
  return { jobs: jobs + crews, homes, shops: shopCells(p, homes), offices: firms * p.cellsPerFirm, firms };
}

/** Shop cells for so many residents: the first thousand's corner shops, then the square root. */
export const shopCells = (p: PeopleDef, residents: number): number => (residents < 500 ? 0 : p.shopCells * Math.sqrt(residents / 1000));

/** Works crews today: the workers who reached a site yesterday and the camp's beds, while the works run. */
const crewsOf = (c: City, g: GrowthDef, n: Census): number => (c.year < g.works.opens || worksRun(c) ? n.workers + n.camp : 0);

/** By this dawn: last year's chain, and this year's share by season (the city grows in steps the player can watch). */
export function wantedNow(c: City, n: Census): Wanted {
  const g = c.def.growth;
  if (!g) return NONE;
  const crews = crewsOf(c, g, n);
  const was = chainYear(g.people, c.year - 1, n.linked, c.year - 1 < g.works.opens ? crews : 0);
  const now = chainYear(g.people, c.year, n.linked, crews);
  const f = (c.season + 1) / SEASONS;
  const mix = (k: keyof Wanted): number => was[k] + (now[k] - was[k]) * f;
  return { jobs: mix('jobs'), homes: mix('homes'), shops: mix('shops'), offices: mix('offices'), firms: mix('firms') };
}

/** Real residents of the city's homes (not the camp). */
export const homeResidents = (c: City): number => population(c) * (c.def.growth?.scale ?? 1);

/** Cells of a kind standing now; offices count the firms' own blocks only (not the Council's or the port's). */
export function cellsOf(c: City, kind: LotKind): number {
  return c.lots.filter((l) => l.kind === kind && l.level > 0 && (kind !== 'office' || !l.need)).reduce((s, l) => s + builtArea(l), 0);
}

/** The works and the contractors' camp draw nobody by the gates (the souk, the port, the free zone and hotels do). */
const DRAWS_NOBODY = new Set(['portworks', 'camp']);

/** Visitors a day the city draws in by its gates, for what it has (drawn people, all gates together). */
export function visitorsOf(c: City): number {
  const v = c.def.growth?.visitors;
  if (!v) return 0;
  return c.lots.reduce((n, l) => {
    if (l.level === 0 || (l.look && DRAWS_NOBODY.has(l.look))) return n;
    const per = (l.need ? v.perNeed[l.need] : undefined) ?? v.perCell[l.kind] ?? 0;
    return n + per * builtArea(l) * (LEVEL_PULL[l.level] ?? 1);
  }, 0);
}

/** Through traffic's share of the ministry's count: a city worth driving through. */
export const throughShare = (c: City): number => {
  const v = c.def.growth?.visitors;
  return v ? Math.min(1, visitorsOf(c) / v.throughFull) : 1;
};

/** What the chain asks for and what stands, for the view (the bots grow streets where it is short). */
export function chainView(c: City): ChainView | undefined {
  const w = c.wanted;
  if (!c.def.growth || !w) return undefined;
  return { homes: w.homes, homesNow: homeResidents(c), shops: w.shops, shopsNow: cellsOf(c, 'shops'), offices: w.offices, officesNow: cellsOf(c, 'office') };
}
