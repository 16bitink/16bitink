import type { Id, Lot } from '../../sim/types';
import { cityTime, MONTH_SECONDS, SEASON_END } from '../clock';
import { DROPPED, movable } from '../standing';
import type { City } from '../state';
import { emit } from '../state';
import { less, MATERIALS, recipeFor, type Recipe } from './recipes';
import { gameMonths } from './scales';
import { buildOf, expectedOpen, monthsBuilt, siteOf, startSite, usePer, type SiteState } from './site';
import { whenText } from './view';
import { hasCrane, yardOf, type Yard } from './yard';

/**
 * Sites through their lives (docs/inkroad-build.md "Construction"): every new lot of a growing city starts as a site,
 * a block growing a level builds its new floors while it stays open, the port is a site of the `port` recipe; a
 * finished site opens at the next dawn and its "why" says how long it took.
 */

/** Does this city build (a city that grows on the player's streets)? */
export const builds = (c: City): boolean => !!c.def.growth;

/** A new lot of a growing city: it starts as a site at level 0 and opens at `level` when built. The karak van is parked, not built. */
export function asSite(c: City, lot: Lot, opensAt: number = lot.level): Lot {
  if (!builds(c) || movable(lot) || lot.opensYear === DROPPED) return lot;
  const level = Math.max(1, opensAt);
  startSite(c, lot.id, recipeFor(lot, level), level);
  return { ...lot, level: 0 };
}

/** A block growing a level: its next level's recipe, less what stands; false when one is under way already. */
export function growLevel(c: City, l: Lot): boolean {
  if (siteOf(c, l.id)) return false;
  startSite(c, l.id, less(recipeFor(l, l.level + 1), recipeFor(l, l.level)), l.level + 1, true);
  return true;
}

/**
 * Progress the works had made when the city starts: the berth was begun a few months before (dredging and the quay's
 * caissons by sea, the yard fenced), so a fair player's port opens at the end of year 1. And stock for a morning.
 */
const HEAD_START = 0.36; // a margin: a fair player opens the port at year 2's dawn with a few days to spare, not on the last one
const MORNING = 0.02;

/** The port works as a site of the port recipe, from the city's first dawn (once). */
export function startPort(c: City): void {
  const g = c.def.growth;
  const port = g ? c.lots.find((l) => l.name === g.works.lot && l.look === 'portworks') : undefined;
  if (!port || siteOf(c, port.id) || buildOf(c).portStarted) return;
  const s = startSite(c, port.id, recipeFor(port, 2), 2, true);
  // Its target is the port's timetable: open at the end of year 1 (the start of works.opens).
  Object.assign(s, { target: (g!.works.opens - 1) * 4 * SEASON_END });
  s.progress = HEAD_START;
  for (const m of MATERIALS) s.stock[m] = usePer(s.recipe, 'foundations', m) * MORNING;
  buildOf(c).portStarted = true;
}

/** Dawn: finished sites open (the port's own picture, a level more, the lot it replaces closes). */
export function openBuilt(c: City): void {
  const st = buildOf(c);
  const done = st.sites.filter((s) => s.done !== undefined);
  for (const s of done) openSite(c, s);
  portLate(c);
  st.sites = st.sites.filter((s) => s.done === undefined);
  // A site still being built at a new year keeps its ground (its year is now).
  c.lots = c.lots.map((l) => (l.level === 0 && l.opensYear < c.year && l.opensYear !== DROPPED && siteOf(c, l.id) ? { ...l, opensYear: c.year } : l));
}

/** The Port Authority complains at a dawn when its port will open late against its timetable. */
function portLate(c: City): void {
  const port = c.lots.find((l) => l.look === 'portworks');
  const s = port ? siteOf(c, port.id) : undefined;
  if (!s || expectedOpen(c, s) <= s.target + MONTH_SECONDS) return;
  emit(c, { t: 'toast', who: 'sulo', text: `The Port Authority: ${port!.name} is behind and will open late (${whenText(expectedOpen(c, s))}). Its lorries and crews must get through.` });
}

/** "1 month", "5 months": the toast reads as plain English. */
export const monthsText = (n: number): string => `${n} ${n === 1 ? 'month' : 'months'}`;

/** One finished site opens. */
function openSite(c: City, s: SiteState): void {
  const l = c.lots.find((x) => x.id === s.lot);
  if (!l) return;
  const months = monthsText(monthsBuilt(s, s.done ?? cityTime(c)));
  const port = l.look === 'portworks';
  const { look: _look, ...rest } = l;
  const why = port ? `The port opened: ships call, and its jobs bring the workers; built in ${months}` : `${l.why ?? `${l.name} opened`}; built in ${months}`;
  const opened: Lot = { ...(port ? rest : l), level: s.toLevel as Lot['level'], why };
  c.lots = c.lots.map((x) => (x.id === l.id ? opened : x));
  closeReplaced(c, l);
  buildOf(c).opened = [...(buildOf(c).opened ?? []), [l.id, cityTime(c)]];
  emit(c, { t: 'toast', who: 'sulo', text: port ? `${l.name} is open. Ships call from today, and its jobs bring people.` : s.grows ? `${l.name} grew a level (built in ${months}).` : `${l.name} opened. ${why}.` });
}

/** A chain step that replaces another (the petrol station, the karak van): the old one closes only now. */
function closeReplaced(c: City, l: Lot): void {
  const step = c.def.growth?.needs.find((x) => x.id === l.need);
  if (!step?.replaces) return;
  c.lots = c.lots.map((x) => (x.need === step.replaces && x.level > 0 ? { ...x, level: 0, opensYear: DROPPED } : x));
}

/** Game weeks the lot it replaces must have served before a chain step starts building (the van is seen serving). */
export const SERVED_WEEKS = 3;
/** Has a lot stood open long enough (or since before the city kept count)? */
export function servedLong(c: City, lot: Id): boolean {
  const at = buildOf(c).opened?.find(([id]) => id === lot)?.[1];
  return at === undefined || cityTime(c) - at >= (SERVED_WEEKS / 4.3) * MONTH_SECONDS;
}

/** Note when a lot opened without a site (the van parks): its replacement waits for it to serve. */
export function noteOpened(c: City, lot: Id): void {
  buildOf(c).opened = [...(buildOf(c).opened ?? []), [lot, cityTime(c)]];
}

/** Seconds of city time ahead of a step's year its site starts: its recipe's game months, rounded up to seasons. */
export function leadSeconds(r: Recipe): number {
  const season = MONTH_SECONDS * 3;
  return Math.ceil((gameMonths(r.months) * MONTH_SECONDS) / season) * season;
}

/** The yards of every site now (growth never builds on them; part B draws them). */
export function yardsOf(c: City): Yard[] {
  return (c.build?.sites ?? []).flatMap((s) => {
    const l = c.lots.find((x) => x.id === s.lot);
    return l && l.look !== 'portworks' ? [yardOf(l, hasCrane(s))] : [];
  });
}
