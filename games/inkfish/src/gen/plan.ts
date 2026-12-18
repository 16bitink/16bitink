/**
 * Planning the days (docs/inkfish-daily.md, "Generator" step 2): the event
 * first (its dials are fixed), then the season and the weekday's rhythm,
 * then zone, fish, goal and rule. Every plan that breaks no variety rule is
 * a choice; 48 of them are drawn (the season tilts the odds) and the one
 * sharing fewest big dials with the last 14 days (the last 7 counting
 * double) wins. A day after a frozen one keeps what its teaser promised.
 * Days are first chosen in date order; where a day has no clean choice left
 * the days in conflict are re-chosen one at a time (each taking the choice
 * that breaks fewest rules) until none breaks a rule, so a hard rule is
 * never bent: a plan that can't be repaired throws. Pure.
 */
import { addDays, eventOn, seasonOf, type EventId, type Season } from '@16bitink/game-sdk';
import { createRng, type Rng } from '../logic/rng';
import { DAILY_RULES, RULE_INFO, type DailyRule, type EventFishId, type RuleKind } from '../levels/dailyRules';
import { ALL_FOOD_IDS, type FoodId } from '../levels/foodFalls';
import type { PlayerFishId, ZoneId } from '../levels/types';
import type { Book } from './book';
import {
  EVENT_PLANS, HALLOWEEN_SECOND, dayGoals, SEASON_TILT, SEASON_ZONES, guestsFor, homeFish, isDarkDay, isDeep, ruleFits, weekdayGoals, weekdayKinds, weekdayOf,
  type GoalKind,
} from './dials';
import { RULE_GAP, shiftDate, violations, type DayDials, type OpenDay } from './variety';

export interface DayPlan {
  readonly date: string;
  /** 0 = Sunday. */
  readonly weekday: number;
  readonly season: Season;
  readonly event: EventId | null;
  readonly zone: ZoneId;
  readonly player: PlayerFishId;
  readonly skin?: EventFishId;
  readonly guest: boolean;
  readonly goal: GoalKind;
  readonly rule: DailyRule;
  /** A treat for an event's food fall (only when the game has it). */
  readonly food?: FoodId;
}

/** What a day must keep: its teaser promised zone, fish and rule (a redo keeps the goal too). */
export interface KeepPlan {
  readonly zone: ZoneId;
  readonly player: PlayerFishId;
  readonly skin?: EventFishId;
  readonly rule: DailyRule;
  readonly goal?: GoalKind;
}

export const PROPOSALS = 48;
const MEMORY_DAYS = 14;
const RECENT_DAYS = 7;
/** How likely a guest is on a day that doesn't ask for one (Wednesday always has one). */
const GUEST_ODDS: Readonly<Record<number, number>> = { 0: 0, 1: 0, 2: 0.15, 3: 1, 4: 0.15, 5: 0.15, 6: 0.3 };

export function daySeed(date: string, salt = 0): number {
  let h = 2166136261;
  for (const c of `inkfish:${date}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return (h + Math.imul(salt, 0x85ebca6b)) >>> 0;
}

export const fishKey = (p: Pick<DayPlan, 'player' | 'skin'>): string => p.skin ?? p.player;

export function dialsOf(p: DayPlan, cast?: readonly string[]): DayDials {
  return {
    date: p.date, zone: p.zone, fish: fishKey(p), guest: p.guest, eventFish: p.skin !== undefined, event: p.event, goal: p.goal, rule: p.rule,
    ...(cast ? { cast } : {}),
  };
}

const hasFood = (f: string | undefined): f is FoodId => f !== undefined && (ALL_FOOD_IDS as readonly string[]).includes(f);

/** An event day's fixed plan, or null. Halloween's second day goes deeper. */
export function eventPlan(date: string): DayPlan | null {
  const event = eventOn(date);
  if (!event) return null;
  const e = event === 'halloween' && date.endsWith('-10-31') ? HALLOWEEN_SECOND : EVENT_PLANS[event];
  return {
    date, weekday: weekdayOf(date), season: seasonOf(date), event, zone: e.zone, player: e.player, ...(e.skin ? { skin: e.skin } : {}),
    guest: !e.skin && e.player !== homeFish(e.zone), goal: e.goal, rule: e.rule, ...(hasFood(e.food) ? { food: e.food } : {}),
  };
}

/** How close a plan comes to the recent days (lower is fresher): shared dials, the last week counting double. */
export function staleness(p: DayDials, recent: readonly DayDials[]): number {
  let s = 0;
  recent.forEach((d, i) => {
    const same = Number(d.zone === p.zone) + Number(d.fish === p.fish) + Number(d.goal === p.goal) + (d.rule === p.rule ? 1.5 : 0);
    s += (i >= recent.length - RECENT_DAYS ? 1 : 0.5) * same * same;
  });
  return s;
}

/**
 * Monday's warm-up needs a sunlit zone, its home fish, grow or a food fall
 * and a light rule, and variety rule 8 lets each such zone-and-goal pair
 * come once a month per rule kind. Other days leave those to Monday unless
 * nothing else fits (in winter only three zones are sunlit).
 */
const MONDAY_RESERVE = 1000;
function takesMondays(p: DayPlan): boolean {
  if (p.weekday === 1 || p.event || isDeep(p.zone)) return false;
  return weekdayGoals(1).includes(p.goal) && weekdayKinds(1).includes(RULE_INFO[p.rule].kind);
}

/**
 * Winter has three spectacle rules and Saturday needs one each week that
 * none of the days around it used: Monday takes one only when no easy rule
 * fits, and the other days leave them to Saturday when they can.
 */
const MONDAY_SPECTACLE = 500;
const OTHER_SPECTACLE = 40;
function spectacleCost(p: DayPlan): number {
  if (p.event || RULE_INFO[p.rule].kind !== 'spectacle' || p.weekday === 6) return 0;
  return p.weekday === 1 ? MONDAY_SPECTACLE : OTHER_SPECTACLE;
}

/**
 * Dark days are rationed (2 in a row, 3 a week) and 4 of winter's 7 zones
 * are deep: a dark day costs more the more dark days are near, so the
 * weekdays keep their light.
 */
const DARK_COST = 6;
const DARK_LOOK = 3;

/**
 * The same goal two days running feels like the same dive (a Monday food
 * fall before Tuesday's, or next to an event's): allowed, but only when
 * nothing else fits as well.
 */
const SAME_GOAL_NEXT = 30;

const ruleWeight = (rule: DailyRule, season: Season): number => (SEASON_TILT[rule]?.includes(season) ? 2 : 1);

/** Cheap filters before the full variety check: the zone and the rule not used nearby. */
function nearby(date: string, known: ReadonlyMap<string, DayDials>, days: number): DayDials[] {
  const out: DayDials[] = [];
  for (let o = 1; o < days; o++) for (const s of [-o, o]) {
    const d = known.get(shiftDate(date, s));
    if (d) out.push(d);
  }
  return out;
}

interface Option {
  readonly plan: DayPlan;
  readonly weight: number;
}

/** Every plan the season and the weekday allow on `date` (or only what it must keep), with its odds; no variety check. */
function* domain(date: string, book: Book, keep?: KeepPlan): Generator<Option> {
  const wd = weekdayOf(date);
  const season = seasonOf(date);
  const zones = keep ? [keep.zone] : SEASON_ZONES[season].filter((z) => !(wd === 1 && isDeep(z))
    // The sea devil beats the bot: the Abyssal Plain sits out giant days.
    && !(wd === 0 && z === 'abyss'));
  for (const zone of zones) {
    const info = book[zone];
    for (const goal of keep?.goal ? [keep.goal] : dayGoals(date)) {
      for (const rule of keep ? [keep.rule] : DAILY_RULES) {
        if (!keep && !ruleFits(rule, zone, info.traits, season, goal, wd)) continue;
        const guests = guestsFor(zone, season, rule);
        const odds = GUEST_ODDS[wd] ?? 0;
        const fishes: { player: PlayerFishId; skin?: EventFishId; w: number }[] = keep
          ? [{ player: keep.player, ...(keep.skin ? { skin: keep.skin } : {}), w: 1 }]
          : odds >= 1 && guests.length ? guests.map((g) => ({ player: g, w: 1 / guests.length }))
            : [{ player: info.home, w: 1 - odds }, ...guests.map((g) => ({ player: g, w: odds / guests.length }))];
        for (const f of fishes) {
          if (f.w <= 0) continue;
          const plan: DayPlan = {
            date, weekday: wd, season, event: null, zone, player: f.player, ...(f.skin ? { skin: f.skin } : {}),
            guest: !f.skin && f.player !== info.home, goal, rule,
          };
          yield { plan, weight: f.w * ruleWeight(rule, season) };
        }
      }
    }
  }
}

/** Every plan for `date` that breaks no variety rule against the known days, with its odds. */
function* candidates(date: string, book: Book, known: ReadonlyMap<string, DayDials>, open: OpenDay, keep?: KeepPlan): Generator<Option> {
  // Cheap filters first: the zone and the rule not used nearby.
  const near3 = new Set(nearby(date, known, 3).map((d) => d.zone));
  const near7 = new Set(nearby(date, known, RULE_GAP).map((d) => d.rule));
  for (const o of domain(date, book, keep)) {
    if (near3.has(o.plan.zone) || near7.has(o.plan.rule)) continue;
    if (violations(dialsOf(o.plan), known, open).length === 0) yield o;
  }
}

/**
 * Every plan for `date` that breaks no variety rule, best first: 48 drawn
 * by the season's odds, ordered by staleness, then the rest.
 */
export function planOptions(
  date: string, book: Book, known: ReadonlyMap<string, DayDials>, open: OpenDay, keep?: KeepPlan, salt = 0,
): DayPlan[] {
  const ev = eventPlan(date);
  if (ev) return [ev];
  return rank([...candidates(date, book, known, open, keep)], date, known, createRng(daySeed(date, salt)));
}

/** The 48 proposals: drawn without replacement, each by its odds. */
function draw(options: readonly Option[], rng: Rng): { drawn: Option[]; rest: Option[] } {
  const pool = [...options];
  const drawn: Option[] = [];
  for (let i = 0; i < PROPOSALS && pool.length; i++) {
    const total = pool.reduce((a, o) => a + o.weight, 0);
    let r = rng() * total;
    let at = pool.findIndex((o) => (r -= o.weight) <= 0);
    if (at < 0) at = pool.length - 1;
    drawn.push(pool[at]!);
    pool.splice(at, 1);
  }
  return { drawn, rest: pool };
}

/** How much a plan would rather not be taken (lower is better): staleness against the 14 days before it, and the rhythm's costs. */
function softCost(p: DayPlan, known: ReadonlyMap<string, DayDials>): number {
  const recent: DayDials[] = [];
  for (let i = MEMORY_DAYS; i >= 1; i--) {
    const d = known.get(shiftDate(p.date, -i));
    if (d) recent.push(d);
  }
  let dark = 0;
  if (isDarkDay(p.zone, p.rule)) {
    let n = 0;
    for (let o = -DARK_LOOK; o <= DARK_LOOK; o++) {
      const k = o === 0 ? undefined : known.get(shiftDate(p.date, o));
      if (k && isDarkDay(k.zone, k.rule)) n++;
    }
    dark = DARK_COST * (1 + n);
  }
  let sameGoal = 0;
  for (const o of [-1, 1]) if (known.get(shiftDate(p.date, o))?.goal === p.goal) sameGoal += SAME_GOAL_NEXT;
  return staleness(dialsOf(p), recent) + (takesMondays(p) ? MONDAY_RESERVE : 0) + spectacleCost(p) + dark + sameGoal;
}

function rank(options: readonly Option[], date: string, known: ReadonlyMap<string, DayDials>, rng: Rng): DayPlan[] {
  const { drawn, rest } = draw(options, rng);
  const byScore = (list: readonly Option[]) => list.map((o, i) => ({ p: o.plan, s: softCost(o.plan, known), i })).sort((a, b) => a.s - b.s || a.i - b.i).map((o) => o.p);
  return [...byScore(drawn), ...byScore(rest)];
}

export interface PlanInput {
  readonly dates: readonly string[];
  readonly book: Book;
  /** Days already decided (frozen), by date: they stay as they are and count in every limit. */
  readonly fixed: ReadonlyMap<string, DayDials>;
  /** What a date must keep (yesterday's teaser, or a redo's own dials). */
  readonly keep?: (date: string) => KeepPlan | undefined;
  readonly salt?: (date: string) => number;
  /** Told each time an attempt leaves a rule broken and the planner starts again with fresh proposals (for the CLI's log). */
  readonly onRestart?: (attempt: number, why: string) => void;
}

/** One choice for a day while repairing: its plan, and whether it was among the day's 48 proposals. */
interface Choice {
  readonly plan: DayPlan;
  readonly drawn: boolean;
}

/** Repair steps per attempt, attempts (each with fresh proposals), and the search's weights. */
const MAX_STEPS = 5000;
const RESTARTS = 8;
/** A broken rule outweighs any preference. */
const BROKEN = 100_000;
/** A plan outside the day's 48 proposals is taken only when the proposals can't keep the rules. */
const UNDRAWN = 40;
/** Steps a day's left choice stays barred (so the repair doesn't swing back at once). */
const TABU = 15;
/** Random jitter on the preferences, so ties fall differently. */
const JITTER = 3;
/** How often the repair re-chooses a day near a broken one instead (a neighbour may have to move to make room). */
const WALK = 0.25;

/** A floor on the rules a plan breaks, cheaply: its zone within 3 days and its rule within 7 (each also a broken rule in \`violations\`). */
function quickBroken(p: DayPlan, known: ReadonlyMap<string, DayDials>): number {
  let n = 0;
  for (let o = 1; o < RULE_GAP; o++) for (const s of [-o, o]) {
    const d = known.get(shiftDate(p.date, s));
    if (!d) continue;
    if (d.rule === p.rule) n++;
    if (o < 3 && d.zone === p.zone) n++;
  }
  return n;
}

/**
 * Plans `dates` against the fixed days: each day in date order takes its
 * best choice (fewest rules broken, then the freshest of its 48 proposals);
 * then, while any day breaks a rule, one such day (at random) is re-chosen
 * against all the others. An attempt that runs long starts again with fresh
 * proposals. Throws when no attempt keeps every rule.
 */
export function planDates(input: PlanInput): DayPlan[] {
  let left = '';
  for (let attempt = 0; attempt < RESTARTS; attempt++) {
    const out = attemptPlan(input, attempt);
    if (Array.isArray(out)) return out;
    left = out;
    input.onRestart?.(attempt, out);
  }
  throw new Error(`no plan keeps every variety rule: ${left}`);
}

function attemptPlan(input: PlanInput, attempt: number): DayPlan[] | string {
  const dates = [...input.dates].sort();
  const want = new Set(dates);
  const known = new Map(input.fixed);
  const chosen = new Map<string, DayPlan>();
  for (const d of dates) {
    const ev = eventPlan(d);
    if (ev) {
      chosen.set(d, ev);
      known.set(d, dialsOf(ev));
    }
  }
  const free = dates.filter((d) => !chosen.has(d));
  const salt = (d: string) => (input.salt?.(d) ?? 0) + attempt * 7919;
  const rng = createRng(daySeed(`plan:${dates[0] ?? ''}`, attempt));
  const choices = new Map<string, Choice[]>();
  for (const d of free) {
    const { drawn, rest } = draw([...domain(d, input.book, input.keep?.(d))], createRng(daySeed(d, salt(d))));
    choices.set(d, [...drawn.map((o) => ({ plan: o.plan, drawn: true })), ...rest.map((o) => ({ plan: o.plan, drawn: false }))]);
  }
  /** A choice's cost, or Infinity when it can't beat `bound`. */
  const cost = (c: Choice, open: OpenDay, jitter: number, bound: number): number => {
    if (BROKEN * quickBroken(c.plan, known) >= bound) return Infinity;
    return BROKEN * violations(dialsOf(c.plan), known, open).length + softCost(c.plan, known) + (c.drawn ? 0 : UNDRAWN) + jitter * rng();
  };
  const take = (d: string, c: Choice) => {
    chosen.set(d, c.plan);
    known.set(d, dialsOf(c.plan));
  };
  // Date order first: the days still to come count as open.
  const open: OpenDay = (d) => want.has(d) && !known.has(d);
  for (const d of free) {
    const list = choices.get(d)!;
    if (!list.length) return `${d} has no plan the season and weekday allow`;
    let best = list[0]!;
    let bestCost = Infinity;
    for (const c of list) {
      const k = cost(c, open, 0, bestCost);
      if (k < bestCost) [best, bestCost] = [c, k];
    }
    take(d, best);
  }
  // Then repair: re-choose a day that breaks a rule, against every other day.
  const tabu = new Map<string, number>();
  const none: OpenDay = () => false;
  for (let step = 0; step < MAX_STEPS; step++) {
    const broken = free.filter((d) => violations(known.get(d)!, known).length > 0);
    if (!broken.length) return dates.map((d) => chosen.get(d)!);
    let d = broken[Math.floor(rng() * broken.length)]!;
    if (rng() < WALK) {
      const o = 1 + Math.floor(rng() * RULE_GAP);
      const near = shiftDate(d, rng() < 0.5 ? -o : o);
      if (choices.has(near)) d = near;
    }
    const was = chosen.get(d)!;
    known.delete(d);
    let best: Choice | null = null;
    let bestCost = Infinity;
    for (const c of choices.get(d)!) {
      if ((tabu.get(`${d}|${planKey(c.plan)}`) ?? -1) > step) continue;
      const k = cost(c, none, JITTER, bestCost);
      if (k < bestCost) [best, bestCost] = [c, k];
    }
    tabu.set(`${d}|${planKey(was)}`, step + TABU);
    take(d, best ?? { plan: was, drawn: true });
  }
  const left = free.filter((d) => violations(known.get(d)!, known).length > 0);
  return `attempt ${attempt} left ${left.length} days breaking a rule (${left.slice(0, 3).map((d) => violations(known.get(d)!, known)[0]).join('; ')})`;
}

const planKey = (p: DayPlan): string => `${p.zone}|${fishKey(p)}|${p.goal}|${p.rule}`;
