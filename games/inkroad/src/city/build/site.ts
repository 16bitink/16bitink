import type { Id, Lot } from '../../sim/types';
import { clockAt, cityTime, dayKindAt, MONTH_SECONDS, monthAt, PAYDAYS } from '../clock';
import type { City } from '../state';
import { MATERIALS, PROFILE, STAGES, type Material, type Recipe, type Stage } from './recipes';
import { gameMonths } from './scales';
import type { Delivery } from './cargo';

/**
 * A construction site (docs/inkroad-build.md "Construction"): every new lot, every level a block grows and the port
 * are built by one model. A site turns stock into progress at its recipe's pace with today's crew; no stock, no progress.
 */
export interface SiteState {
  readonly lot: Id;
  readonly recipe: Recipe;
  /** The level the lot has when it opens (a level-up keeps the lot open at its level meanwhile). */
  readonly toLevel: number;
  /** City time it started and the time it should open by its recipe. */
  readonly started: number;
  readonly target: number;
  /** 0..1 of the whole work. */
  progress: number;
  /** Real units on hand and brought so far, by material. */
  stock: Record<Material, number>;
  brought: Record<Material, number>;
  /** Today's crew on site (real workers). */
  crew: number;
  /** Workdays in a row it stood for want of stock; deliveries late in all. */
  starved: number;
  late: number;
  /** Workdays in a row no road reached it (nothing could be delivered); unset while one does. */
  cut?: number;
  /** City time the work was done (it opens at the next dawn). */
  done?: number;
  /** A level-up: the lot stands open meanwhile. */
  readonly grows?: boolean;
}

export interface BuildState {
  sites: SiteState[];
  /** Season clock of the last work step. */
  last?: number;
  /** The port's site was started (once, at the city's first dawn). */
  portStarted?: boolean;
  /** When lots opened (city time), for a step that replaces one. */
  opened?: (readonly [Id, number])[];
  /** Today's deliveries (src/city/build/deliveries.ts; not saved: a save starts at dawn). */
  today?: Delivery[];
  nextId?: number;
}

/** Shift hours on site (the works buses bring the crews by six and take them home from two). */
export const SHIFT: readonly [number, number] = [6, 14];
/** No outdoor work 12:30–15:00 from 15 June to 15 September (MOHRE midday break); pours are exempt. */
export const BREAK: readonly [number, number] = [12.5, 15];

export const buildOf = (c: City): BuildState => (c.build ??= { sites: [] });
export const siteOf = (c: City, lot: Id): SiteState | undefined => c.build?.sites.find((s) => s.lot === lot && s.done === undefined);
/** Is this lot being built (a new building, not a level on an open one)? */
export const isSite = (c: City, l: Lot): boolean => !!siteOf(c, l.id) && l.level === 0;

const zero = (): Record<Material, number> => Object.fromEntries(MATERIALS.map((m) => [m, 0])) as Record<Material, number>;

/** Work seconds of a summer and of another drawn workday, and so of an average game month (a season is three). */
const shiftSeconds = (): number => clockAt(SHIFT[1], 'work') - clockAt(SHIFT[0], 'work');
const breakSeconds = (): number => clockAt(Math.min(BREAK[1], SHIFT[1]), 'work') - clockAt(BREAK[0], 'work');
/** Of the year's four drawn workdays only summer's has the break inside its shift (September's half is past by noon). */
const SUMMER_DAYS = 1;
export const workSecondsPerMonth = (): number => (4 * shiftSeconds() - SUMMER_DAYS * breakSeconds()) / 12;

/** A new site for a lot (now, from nothing; or a level on an open block, given its recipe less what stands). */
export function startSite(c: City, lot: Id, recipe: Recipe, toLevel: number, grows = false): SiteState {
  const now = cityTime(c);
  const s: SiteState = {
    lot, recipe, toLevel, started: now, target: now + gameMonths(recipe.months) * MONTH_SECONDS,
    progress: 0, stock: zero(), brought: zero(), crew: 0, starved: 0, late: 0, ...(grows ? { grows } : {}),
  };
  buildOf(c).sites.push(s);
  return s;
}

/** The stage at a progress (fenced first; open once the work is done). */
export function stageAt(s: Pick<SiteState, 'progress' | 'recipe'>): Stage {
  let sum = 0;
  for (const st of STAGES) { sum += s.recipe.shares[st]; if (s.progress < sum - 1e-9) return st; }
  return 'open';
}

/** Progress left in the current stage. */
function stageLeft(s: SiteState, st: Stage): number {
  let sum = 0;
  for (const x of STAGES) { sum += s.recipe.shares[x]; if (x === st) return Math.max(0, sum - s.progress); }
  return 0;
}

/** Real units of a material used per unit of the whole work during a stage. */
export function usePer(r: Recipe, st: Stage, m: Material): number {
  const share = r.shares[st];
  return share > 0 ? (r.materials[m] * ((r.profile?.[m] ?? PROFILE[m])[st] ?? 0)) / share : 0;
}

/** Progress a work-second of full crew makes (the recipe's game months of shifts). */
/** A site on pace finishes a little inside its last shift, so it opens at the dawn its recipe says. */
const PACE_SLACK = 1.2;
export const pace = (r: Recipe): number => PACE_SLACK / Math.max(1e-6, gameMonths(r.months) * workSecondsPerMonth());

/** The crew's share of the recipe's pace: their number against the average, at most the peak. */
export const crewFactor = (s: SiteState): number => Math.min(s.recipe.crew.peak / s.recipe.crew.avg, s.crew / Math.max(1, s.recipe.crew.avg));

/** As much progress as the stock allows, up to `want` (each material in its stage's measure). */
function allowed(s: SiteState, st: Stage, want: number): number {
  return MATERIALS.reduce((d, m) => { const per = usePer(s.recipe, st, m); return per > 0 ? Math.min(d, s.stock[m] / per) : d; }, want);
}

/** Turn stock into progress for this much work time; returns the progress made (stocks shrink by what it used). */
export function work(s: SiteState, seconds: number): number {
  let left = pace(s.recipe) * crewFactor(s) * seconds, made = 0;
  while (left > 1e-9 && s.done === undefined) {
    const st = stageAt(s);
    if (st === 'open') break;
    const d = allowed(s, st, Math.min(left, stageLeft(s, st)));
    if (d <= 1e-9) break;
    for (const m of MATERIALS) s.stock[m] = Math.max(0, s.stock[m] - usePer(s.recipe, st, m) * d);
    s.progress = Math.min(1, s.progress + d);
    made += d; left -= d;
    if (stageLeft(s, st) <= 1e-9 && stageAt(s) === 'open') s.progress = 1;
  }
  return made;
}

/** Is the summer midday break on at this moment of the city's clock (15 June to 15 September, 12:30–15:00)? */
export function midday(c: City, clock: number): boolean {
  const t = cityTime({ ...c, clock });
  const m = monthAt(t);
  const inSeason = (clock % (PAYDAYS[2] ?? 1));
  const start = m % 3 === 0 ? 0 : PAYDAYS[(m % 3) - 1]!;
  const frac = (inSeason - start) / Math.max(1, PAYDAYS[m % 3]! - start);
  const summer = (m === 3 && frac >= 0.5) || m === 4 || m === 5 || (m === 6 && frac < 0.5);
  return summer && clock >= clockAt(BREAK[0], 'work') && clock < clockAt(BREAK[1], 'work');
}

/** Work time between two moments of a workday's clock: the shift, less the midday break in summer. */
export function workSeconds(c: City, from: number, to: number): number {
  if (dayKindAt(from) !== 'work') return 0;
  const a = Math.max(from, clockAt(SHIFT[0], 'work')), b = Math.min(to, clockAt(SHIFT[1], 'work'));
  if (b <= a) return 0;
  return midday(c, (a + b) / 2) ? 0 : b - a;
}

/** Real months from its start to an opening at `at` (city time). */
export const monthsBuilt = (s: SiteState, at: number): number => Math.max(1, Math.round((at - s.started) / MONTH_SECONDS));

/** The opening expected: its target if on pace, or now plus what is left at the recipe's pace. */
export function expectedOpen(c: City, s: SiteState): number {
  const now = cityTime(c);
  const left = (1 - s.progress) * gameMonths(s.recipe.months) * MONTH_SECONDS;
  return Math.max(s.target, now + left);
}
