import type { Id, VehicleKind } from '../../sim/types';
import { clockAt, isPeak } from '../clock';
import type { City } from '../state';
import { MATERIALS, PER_LOAD, STAGES, type Material } from './recipes';
import { LOADS_PER_LORRY } from './scales';
import { BREAK, midday, pace, SHIFT, stageAt, usePer, workSecondsPerMonth, type SiteState } from './site';

/**
 * The cargo model (docs/inkroad-design.md "Every trip does something"): a trip carries a load (kind, amount) from a
 * source to a site, where a handler takes it in, in real game time, and adds it to the site's stock: tippers tip,
 * mixers pour (standing while they do, and through the midday break), flatbeds wait while a loader lifts, crews walk in.
 */
export type Handler = 'tip' | 'pour' | 'lift' | 'walk';
export type Cargo = Material | 'crew';
export interface Load { readonly kind: Cargo; readonly amount: number }

/** Where a load comes from: the capital by its gate at first; a city plant (part C) once one opens. */
export type Source = { readonly gate: string } | { readonly lot: Id };

/** How each handler works: its game minutes per drawn vehicle and the motion part B draws (the hook). */
export const HANDLERS: Readonly<Record<Handler, { readonly minutes: number; readonly motion: string; readonly vehicle: VehicleKind }>> = {
  tip: { minutes: 15, motion: 'tip', vehicle: 'truck' },
  pour: { minutes: 40, motion: 'pour', vehicle: 'truck' },
  lift: { minutes: 25, motion: 'lift', vehicle: 'truck' },
  walk: { minutes: 10, motion: 'walk', vehicle: 'bus' },
};

/** Which handler takes in a load. */
export const handlerOf = (k: Cargo): Handler => (k === 'crew' ? 'walk' : k === 'concrete' ? 'pour' : k === 'aggregate' || k === 'asphalt' ? 'tip' : 'lift');

export type DeliveryState = 'planned' | 'onway' | 'handling' | 'done' | 'failed';
export interface Delivery {
  readonly id: number;
  readonly site: Id;
  readonly load: Load;
  readonly handler: Handler;
  readonly source: Source;
  /** Season clock it should arrive by, and set off. */
  readonly due: number;
  readonly departs: number;
  /** Driven on the map by the works (the port's yard); the others are timed on the roads, drawn by a later part. */
  readonly drawn: boolean;
  state: DeliveryState;
  arrives?: number;
  handledFrom?: number;
  doneAt?: number;
  late?: boolean;
  /** Share of the load handled (a lorry that left early unloaded less). */
  share?: number;
}

/** Plant need ids that, once open, supply a material instead of the capital (part C opens them as chain steps). */
export const PLANTS: Readonly<Partial<Record<Material, string>>> = { concrete: 'batching', blocks: 'blockFactory', aggregate: 'aggregateYard', asphalt: 'asphaltPlant' };

/** Where a material comes from today: an open city plant, or the capital's gate. */
export function sourceFor(c: City, m: Cargo): Source | null {
  const plant = m === 'crew' ? undefined : PLANTS[m];
  const lot = plant ? c.lots.find((l) => l.need === plant && l.level > 0) : undefined;
  if (lot) return { lot: lot.id };
  const gate = c.def.growth?.gate;
  return gate !== undefined ? { gate } : null;
}

/** Season seconds a handler takes from a moment (the midday break holds everything but a pour). */
export function handleSeconds(c: City, h: Handler, from: number): number {
  const hour = hourOf(from);
  const end = clockAt(hour + HANDLERS[h].minutes / 60, 'work') - from;
  if (h === 'pour' || !midday(c, from)) return Math.max(0.2, end);
  return clockAt(BREAK[1], 'work') - from + (clockAt(BREAK[1] + HANDLERS[h].minutes / 60, 'work') - clockAt(BREAK[1], 'work'));
}

/** The hour of a workday clock (inverse of clockAt, by search: the clock is monotonic). */
function hourOf(clock: number): number {
  let lo = 0, hi = 24;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (clockAt(mid, 'work') < clock) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** Stock a day of work needs at the expected pace, stage by stage (the stages it will pass through today). */
export function stageNeeds(s: SiteState, crew: number): Record<Material, number>[] {
  const factor = Math.min(s.recipe.crew.peak / s.recipe.crew.avg, crew / Math.max(1, s.recipe.crew.avg));
  let p = s.progress, left = pace(s.recipe) * factor * workSecondsPerMonth() * 3, sum = 0;
  const out: Record<Material, number>[] = [];
  for (const st of STAGES) {
    sum += s.recipe.shares[st];
    const d = Math.max(0, Math.min(left, sum - p));
    if (d <= 0) continue;
    out.push(Object.fromEntries(MATERIALS.map((m) => [m, usePer(s.recipe, st, m) * d])) as Record<Material, number>);
    p += d; left -= d;
  }
  return out;
}

/** The whole day's need, by material. */
export function dayNeed(s: SiteState, crew: number): Record<Material, number> {
  return Object.fromEntries(MATERIALS.map((m) => [m, stageNeeds(s, crew).reduce((n, x) => n + x[m], 0)])) as Record<Material, number>;
}

/** Stock kept for the next morning, as a share of a day's need (so a site never starts its day empty). */
const RESERVE = 0.3;

/** Real loads to bring today by material: the day's need and the morning reserve, less what is on hand. */
export function loadsToday(s: SiteState, crew: number): Record<Material, number> {
  const need = dayNeed(s, crew);
  return Object.fromEntries(MATERIALS.map((m) => [m, Math.max(0, Math.ceil((need[m] * (1 + RESERVE) - s.stock[m]) / PER_LOAD[m]))])) as Record<Material, number>;
}

/** Drawn lorries of a material: five real loads each, the last a part load. */
function lorriesOf(m: Material, loads: number): Load[] {
  const out: Load[] = [];
  for (let left = loads; left > 0; left -= LOADS_PER_LORRY) out.push({ kind: m, amount: Math.min(LOADS_PER_LORRY, left) * PER_LOAD[m] });
  return out;
}

/** The day's loads in the order the work needs them: each stage's share, the stock on hand used for the earliest, the reserve last. */
export function loadsFor(s: SiteState, crew: number): Load[] {
  const have = { ...s.stock };
  const stages = stageNeeds(s, crew);
  const last = stages.length - 1;
  return stages.flatMap((need, k) => interleave(MATERIALS.map((m) => {
    const want = need[m] + (k === last ? dayNeed(s, crew)[m] * RESERVE : 0);
    const used = Math.min(have[m], want);
    have[m] -= used;
    return lorriesOf(m, Math.max(0, Math.ceil((want - used) / PER_LOAD[m] - 1e-6)));
  })));
}

/** Lists merged a lorry of each in turn (so each material comes through its part of the day). */
function interleave(by: readonly Load[][]): Load[] {
  const out: Load[] = [];
  for (let k = 0; by.some((x) => k < x.length); k++) for (const x of by) if (k < x.length) out.push(x[k]!);
  return out;
}

/** Arrival clocks spread over the hours, each moved out of the peaks when the city bans lorries then. */
export function spreadOver(c: City, n: number, hours: readonly [number, number], jitter: () => number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    let at = clockAt(hours[0] + ((hours[1] - hours[0]) * (i + jitter())) / Math.max(1, n), 'work');
    while (c.policies.truckHours && isPeak(at) && at < clockAt(SHIFT[1], 'work')) at += 1;
    out.push(at);
  }
  return out;
}

/** Is a site's current stage still to come (a site starts fenced)? */
export const stageIndex = (s: SiteState): number => STAGES.indexOf(stageAt(s));
