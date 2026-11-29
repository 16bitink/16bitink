import type { Id } from '../../sim/types';
import { clockAt, cityTime, dayKindAt } from '../clock';
import { createDice, mixSeed } from '../rng';
import type { City } from '../state';
import { emit } from '../state';
import { travelSeconds, wayTo } from '../desert/sandWay';
import { handleSeconds, handlerOf, loadsFor, sourceFor, spreadOver, type Delivery, type Load } from './cargo';
import { MATERIALS } from './recipes';
import { buildOf, SHIFT, type SiteState } from './site';

/**
 * Today's deliveries to every site (scheduled at dawn from its recipe and its remaining stages) and their trips: the
 * port's are driven on the map by the works (worksTraffic.ts takes them); the others are timed on the roads from their
 * source, so a closed road or a cut-off site gets nothing and its work stops.
 */
const KIN = 977;
/** Hours over which the other sites' lorries come (the shift, the last unloaded before it ends). */
const SITE_HOURS: readonly [number, number] = [SHIFT[0] - 0.5, SHIFT[1] - 1];
/** Seconds of clock past its hour after which a delivery counts as late. */
const LATE_S = 8;
/** Drawn lorries the port's delivery spot takes in a day (its stands and the track to them). */
export const YARD_LORRIES = 10;
/** The port's contractor orders two days ahead, so its yard's lorries come steadily, not all in its busiest stage. */
const PORT_AHEAD = 2;

export const deliveriesOf = (c: City): Delivery[] => buildOf(c).today ?? [];
const portSite = (c: City): SiteState | undefined => {
  const port = c.lots.find((l) => l.look === 'portworks');
  return port ? buildOf(c).sites.find((s) => s.lot === port.id && s.done === undefined) : undefined;
};
/** Is this site the port's (its yard is the works' lines, its lorries are drawn)? */
export const isPortSite = (c: City, s: SiteState): boolean => portSite(c) === s;

/** The crew a site expects today: the port's works crew of the season; any other its recipe's average. */
export function crewExpected(c: City, s: SiteState): number {
  const g = c.def.growth;
  if (!g || !isPortSite(c, s)) return s.recipe.crew.avg;
  return g.works.crew[c.year === 1 ? c.season : g.works.crew.length - 1] ?? s.recipe.crew.avg;
}

/** Camp beds whose crews walk across to the port (the camp stands opposite its gate). */
function campWalkers(c: City): number {
  const g = c.def.growth;
  if (!g || !c.lots.some((l) => l.need === 'camp' && l.level > 0)) return 0;
  return g.works.camp[c.year === 1 ? c.season : g.works.camp.length - 1] ?? 0;
}

/** Dawn of a workday: every site's deliveries for today, the crews first. */
export function planBuild(c: City): void {
  const st = buildOf(c);
  st.today = [];
  st.last = undefined;
  if (dayKindAt(c.clock) !== 'work' && c.clock > 0) return;
  const d = createDice(mixSeed(c.seed, KIN, c.year * 4 + c.season));
  for (const s of st.sites.filter((x) => x.done === undefined)) { noteCut(c, s); planSite(c, s, () => d.next()); }
}

/** Can its lorries and crews get to it: a way from the gate by road and over the sand (the port's come by the works' lines)? */
export const reachable = (c: City, s: SiteState): boolean => isPortSite(c, s) || wayTo(c, s.lot) !== null;

/** Workdays between a cut-off site's builders' complaints (the first is on its first day cut off). */
const CUT_SAY_EVERY = 10;

/** A site no road reaches: its days cut off are counted and its builders say so (the panel says it too). */
function noteCut(c: City, s: SiteState): void {
  if (reachable(c, s)) { s.cut = undefined; return; }
  s.cut = (s.cut ?? 0) + 1;
  if ((s.cut - 1) % CUT_SAY_EVERY !== 0) return;
  const l = c.lots.find((x) => x.id === s.lot);
  emit(c, { t: 'toast', who: 'sulo', text: `${l?.name ?? 'A site'}'s builders: no road reaches this site. Nothing can be delivered and no crew can get in.` });
}

/** One site's day: its crew (walking or by van) and its lorries spread over the delivery hours. */
function planSite(c: City, s: SiteState, jitter: () => number): void {
  s.crew = 0;
  const port = isPortSite(c, s);
  const crew = port ? campWalkers(c) : s.recipe.crew.avg;
  if (crew > 0) add(c, s, { kind: 'crew', amount: crew }, clockAt(SHIFT[0] - 0.25, 'work'), false);
  // The port's yard by its gate takes about a dozen lorries a day: the rest of what it needs comes tomorrow.
  const all = loadsFor(s, crewExpected(c, s) * (port ? PORT_AHEAD : 1));
  const loads = port ? all.slice(0, YARD_LORRIES) : all;
  const hours = port ? c.def.growth!.works.routine.lorries.hours : SITE_HOURS;
  spreadOver(c, loads.length, hours, jitter).forEach((at, i) => add(c, s, loads[i]!, at, port));
}

/** A delivery planned to arrive at `due`, setting off its road time ahead. */
function add(c: City, s: SiteState, load: Load, due: number, drawn: boolean): void {
  const st = buildOf(c);
  const source = sourceFor(c, load.kind);
  if (!source) return;
  const way = drawn ? null : wayTo(c, s.lot);
  const id = (st.nextId = (st.nextId ?? 0) + 1);
  st.today!.push({ id, site: s.lot, load, handler: handlerOf(load.kind), source, due, departs: due - (way ? travelSeconds(way) : 0), drawn, state: 'planned' });
}

const siteBy = (c: City, lot: Id): SiteState | undefined => buildOf(c).sites.find((s) => s.lot === lot && s.done === undefined);

/** A load handled: into the site's stock (or its crew), a share of it if the handler was cut short. */
function unload(c: City, x: Delivery, share: number): void {
  const s = siteBy(c, x.site);
  x.state = share > 0 ? 'done' : 'failed';
  x.share = share;
  x.doneAt = c.clock;
  if (!s || share <= 0) { if (s) s.late += 1; return; }
  if (x.late) s.late += 1;
  if (x.load.kind === 'crew') { s.crew += x.load.amount * share; return; }
  s.stock[x.load.kind] += x.load.amount * share;
  s.brought[x.load.kind] += x.load.amount * share;
}

/** One step of the undrawn trips: set off when a way exists, arrive, be handled, unload. */
export function stepDeliveries(c: City): void {
  const end = clockAt(SHIFT[1], 'work');
  for (const x of deliveriesOf(c)) {
    if (x.drawn) continue;
    if (x.state === 'planned' && x.departs <= c.clock) setOff(c, x, end);
    if (x.state === 'onway' && (x.arrives ?? Infinity) <= c.clock) arrive(c, x);
    if (x.state === 'handling' && (x.doneAt ?? Infinity) <= c.clock) unload(c, x, 1);
  }
}

/** It sets off if its site can be reached from the gate today; past the shift's end it gives up. */
function setOff(c: City, x: Delivery, end: number): void {
  if (c.clock > end) { x.late = true; unload(c, x, 0); return; }
  const way = wayTo(c, x.site);
  if (!way) return;
  x.state = 'onway';
  // One due out before the day opened left on time (the morning was under way before the curtain rose).
  x.arrives = Math.max(c.clock, x.departs + travelSeconds(way));
}

/** At the site: its handler starts (a while, the midday break holding all but a pour). */
function arrive(c: City, x: Delivery): void {
  x.state = 'handling';
  x.late = (x.arrives ?? c.clock) > x.due + LATE_S;
  x.handledFrom = c.clock;
  x.doneAt = c.clock + handleSeconds(c, x.handler, c.clock);
}

// ---------------------------------------------------------------- the drawn ones (the port's yard, sandDrive.ts)

/** A drawn lorry pulled up at its stand: its handler starts; seconds it takes. */
export function startHandling(c: City, id: number): number {
  const x = deliveriesOf(c).find((d) => d.id === id);
  if (!x) return 0;
  x.state = 'handling';
  x.handledFrom = c.clock;
  x.late = c.clock > x.due + LATE_S;
  return handleSeconds(c, x.handler, c.clock);
}

/** A drawn lorry leaves its stand: what it unloaded goes into stock (all of it if it stood its handler's time). */
export function finishHandling(c: City, id: number, stood: number, needed: number): void {
  const x = deliveriesOf(c).find((d) => d.id === id);
  if (!x || x.state === 'done' || x.state === 'failed') return;
  unload(c, x, needed > 0 ? Math.min(1, Math.max(0, stood) / needed) : 0);
}

/** A works bus dropped its crew at the port's gate: they go to work. */
export function crewArrived(c: City, workers: number): void {
  const s = portSite(c);
  if (s) s.crew += workers;
}

/** The drawn deliveries of today for the port, in order (worksTraffic.ts makes them trips). */
export const portDeliveries = (c: City): Delivery[] => deliveriesOf(c).filter((x) => x.drawn);

/** Counts of today for a site: planned, done, late (the panel). */
export function todayOf(c: City, lot: Id): { readonly planned: number; readonly done: number; readonly late: number } {
  const xs = deliveriesOf(c).filter((x) => x.site === lot && x.load.kind !== 'crew');
  return { planned: xs.length, done: xs.filter((x) => x.state === 'done').length, late: xs.filter((x) => x.late || x.state === 'failed').length };
}

/** Real units on hand against the whole recipe, by material (the panel). */
export const stockLine = (s: SiteState): { readonly m: string; readonly have: number; readonly brought: number; readonly need: number }[] =>
  MATERIALS.filter((m) => s.recipe.materials[m] > 0).map((m) => ({ m, have: s.stock[m], brought: s.brought[m], need: s.recipe.materials[m] }));

/** City time now (for callers that only have the city). */
export const now = (c: City): number => cityTime(c);
