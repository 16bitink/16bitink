/**
 * The owner's ask, as code (docs/inkfish-daily.md, "Variety"): the ten hard
 * rules over the four big dials (zone, fish, goal, rule), checked for one day
 * against the days around it. The planner refuses any day that breaks one,
 * and the frozen-month test audits every frozen day with the same rules.
 * Never loosen a rule to make a month pass: change the planner. Pure.
 */
import { addDays, type EventId } from '@16bitink/game-sdk';
import { RULE_INFO, type DailyRule } from '../levels/dailyRules';
import type { ZoneId } from '../levels/types';
import { festivalOf, isDarkDay, neighbours, sameFestival, weekdayOf, type GoalKind } from './dials';

/** One day's dials as the variety rules see them. */
export interface DayDials {
  readonly date: string;
  readonly zone: ZoneId;
  /** The fish you see: the event skin when there is one, else the player fish. */
  readonly fish: string;
  /** Another zone's fish (not an event skin). */
  readonly guest: boolean;
  readonly eventFish: boolean;
  readonly event: EventId | null;
  readonly goal: GoalKind;
  readonly rule: DailyRule;
  /** The starting cast (open-water species), once composed. */
  readonly cast?: readonly string[];
}

/** A date the planner will still fill (so a window holding it isn't finished yet). */
export type OpenDay = (date: string) => boolean;

export const MIN_CHANGED = 3;
export const ZONE_GAP = 3;
export const RULE_GAP = 7;
export const PAIR_DAYS = 60;
export const TWIN_DAYS = 60;
export const ZONE_GOAL_DAYS = 30;
export const RULE_WINDOW = 28;
export const MIN_RULES = 12;
export const MAX_RULE_USES = 3;
export const MAX_DARK_RUN = 2;
export const MAX_DARK_WEEK = 3;
export const MIN_HARD = 2;
export const MAX_HARD = 3;
export const MIN_SPECTACLE = 1;
export const MIN_CAST_CHANGE = 2;
export const GOAL_WINDOW = 4;
export const MAX_SAME_GOAL = 2;

/** How many of the four big dials differ. */
export const changed = (a: DayDials, b: DayDials): number =>
  Number(a.zone !== b.zone) + Number(a.fish !== b.fish) + Number(a.goal !== b.goal) + Number(a.rule !== b.rule);

const kind = (d: DayDials) => RULE_INFO[d.rule].kind;
const dark = (d: DayDials) => isDarkDay(d.zone, d.rule);

/** `date` moved by `days` (|days| ≤ 60), from the cache. */
export const shiftDate = (date: string, days: number): string => datesAround(date)[days + REACH]!;

/** Farthest any rule looks, days. */
const REACH = 60;

/** The dates REACH days either side of each date, cached: the planner checks the same days thousands of times. */
const AROUND = new Map<string, readonly string[]>();
function datesAround(date: string): readonly string[] {
  let list = AROUND.get(date);
  if (!list) {
    list = Array.from({ length: REACH * 2 + 1 }, (_, i) => addDays(date, i - REACH));
    if (AROUND.size > 5000) AROUND.clear();
    AROUND.set(date, list);
  }
  return list;
}

interface Window {
  readonly days: readonly DayDials[];
  /** Offsets from the day. */
  readonly open: readonly number[];
  /** Every date in it is known or still to be planned. */
  readonly whole: boolean;
}

/**
 * Checks `day` against the known days around it; returns each broken rule
 * as "R<n> <dates>: <why>". `open` dates are still to be planned: windows
 * holding them check what can still be met (an open Friday will be hard, an
 * open Saturday a spectacle, an open Monday easy).
 */
export function violations(day: DayDials, known: ReadonlyMap<string, DayDials>, open: OpenDay = () => false): string[] {
  const out: string[] = [];
  // The neighbourhood once, by offset: every window below reads from it.
  const days: (DayDials | undefined)[] = [];
  const opens: boolean[] = [];
  const around = datesAround(day.date);
  for (let o = -REACH; o <= REACH; o++) {
    const date = around[o + REACH]!;
    days.push(o === 0 ? day : known.get(date));
    opens.push(o !== 0 && !known.has(date) && open(date));
  }
  const at = (offset: number): DayDials | undefined => days[offset + REACH];
  const both = (n: number): [number, DayDials][] => {
    const list: [number, DayDials][] = [];
    for (let o = 1; o < n; o++) for (const s of [-o, o]) {
      const d = at(s);
      if (d) list.push([s, d]);
    }
    return list;
  };
  const span = (from: number, len: number): Window => {
    const found: DayDials[] = [];
    const openDates: number[] = [];
    let whole = true;
    for (let i = from; i < from + len; i++) {
      const d = at(i);
      if (d) found.push(d);
      else if (opens[i + REACH]) openDates.push(i);
      else whole = false;
    }
    return { days: found, open: openDates, whole };
  };
  const wd0 = weekdayOf(day.date);
  const wdAt = (offset: number): number => (wd0 + offset + 7 * 100) % 7;
  const pair = (a: DayDials, b: DayDials) => (a.date < b.date ? `${a.date}/${b.date}` : `${b.date}/${a.date}`);

  // 1 and 2: yesterday (and tomorrow), and the same weekday a week either side.
  for (const o of [-1, 1, -7, 7]) {
    const other = at(o);
    if (!other) continue;
    const n = changed(day, other);
    const festival = Math.abs(o) === 1 && sameFestival(day.event, other.event);
    if (n < MIN_CHANGED && !festival) out.push(`R${Math.abs(o) === 1 ? 1 : 2} ${pair(day, other)}: only ${n} of the big dials change`);
  }
  // 3: zone gap; zone and rule together.
  for (const [o, d] of both(Math.max(ZONE_GAP, PAIR_DAYS))) {
    if (Math.abs(o) < ZONE_GAP && d.zone === day.zone) out.push(`R3 ${pair(day, d)}: ${day.zone} again within ${ZONE_GAP} days`);
    else if (d.zone === day.zone && d.rule === day.rule) out.push(`R3 ${pair(day, d)}: ${day.zone} with ${day.rule} again within ${PAIR_DAYS} days`);
  }
  // 4: rule gap; uses and variety over 28 days.
  for (const [o, d] of both(RULE_GAP)) if (d.rule === day.rule) out.push(`R4 ${pair(day, d)}: ${day.rule} again within ${RULE_GAP} days (${Math.abs(o)})`);
  for (let s = -(RULE_WINDOW - 1); s <= 0; s++) {
    const w = span(s, RULE_WINDOW);
    const uses = w.days.filter((d) => d.rule === day.rule).length;
    const from = (): string => addDays(day.date, s);
    if (uses > MAX_RULE_USES) out.push(`R4 ${day.date}: ${day.rule} ${uses} times in the 28 days from ${from()}`);
    const distinct = new Set(w.days.map((d) => d.rule)).size;
    if (w.whole && distinct + w.open.length < MIN_RULES) out.push(`R4 ${day.date}: only ${distinct} distinct rules in the 28 days from ${from()}`);
  }
  // 5: darkness.
  if (dark(day)) {
    let run = 1;
    for (let o = -1; at(o) && dark(at(o)!); o--) run++;
    for (let o = 1; at(o) && dark(at(o)!); o++) run++;
    if (run > MAX_DARK_RUN) out.push(`R5 ${day.date}: ${run} dark days in a row`);
  }
  for (let s = -6; s <= 0; s++) {
    const w = span(s, 7);
    const from = (): string => addDays(day.date, s);
    const darkDays = w.days.filter(dark).length;
    if (dark(day) && darkDays > MAX_DARK_WEEK) out.push(`R5 ${day.date}: ${darkDays} dark days in the week from ${from()}`);
    // 6: the week's feel. Open days take the weekday's kind (Monday easy, Friday hard, Saturday a spectacle).
    const hard = w.days.filter((d) => kind(d) === 'hard').length;
    const spec = w.days.filter((d) => kind(d) === 'spectacle').length;
    const forcedHard = w.open.filter((d) => wdAt(d) === 5).length;
    const forcedSpec = w.open.filter((d) => wdAt(d) === 6).length;
    const flex = w.open.filter((d) => ![1, 5, 6].includes(wdAt(d))).length;
    if (hard + forcedHard > MAX_HARD) out.push(`R6 ${day.date}: ${hard + forcedHard} hard days in the week from ${from()}`);
    if (w.whole) {
      const needHard = Math.max(0, MIN_HARD - hard - forcedHard);
      const needSpec = Math.max(0, MIN_SPECTACLE - spec - forcedSpec);
      if (needHard + needSpec > flex) out.push(`R6 ${day.date}: the week from ${from()} lacks ${needHard} hard and ${needSpec} spectacle days`);
      // 7: a guest or an event fish each week.
      const visitors = w.days.filter((d) => d.guest || d.eventFish).length;
      if (visitors + w.open.length < 1) out.push(`R7 ${day.date}: no guest or event fish in the week from ${from()}`);
    }
  }
  for (const o of [-1, 1]) {
    const d = at(o);
    if (d && d.fish === day.fish && neighbours(d.zone, day.zone)) out.push(`R7 ${pair(day, d)}: the ${day.fish} two days running in neighbouring zones`);
  }
  // 8: twins.
  for (const [o, d] of both(TWIN_DAYS)) {
    if (changed(day, d) === 0) out.push(`R8 ${pair(day, d)}: twin days`);
    else if (Math.abs(o) < ZONE_GOAL_DAYS && d.zone === day.zone && d.goal === day.goal && kind(d) === kind(day)) {
      out.push(`R8 ${pair(day, d)}: ${day.zone} ${day.goal} again with a rule of the same kind`);
    }
  }
  // 9: a zone back within the week brings new species.
  for (const [, d] of both(7)) {
    if (d.zone !== day.zone || !d.cast || !day.cast) continue;
    const a = new Set(d.cast);
    const b = new Set(day.cast);
    const diff = [...a].filter((x) => !b.has(x)).length + [...b].filter((x) => !a.has(x)).length;
    if (diff < MIN_CAST_CHANGE) out.push(`R9 ${pair(day, d)}: ${day.zone} back with only ${diff} species changed`);
  }
  // 10: the same goal never on 3 of any 4 days; days of one festival count as one.
  for (let s = -(GOAL_WINDOW - 1); s <= 0; s++) {
    const days = new Set<string>();
    for (let i = s; i < s + GOAL_WINDOW; i++) {
      const d = at(i);
      if (!d || d.goal !== day.goal) continue;
      const f = festivalOf(d.event);
      days.add(f >= 0 ? `festival ${f}` : d.date);
    }
    if (days.size > MAX_SAME_GOAL) out.push(`R10 ${day.date}: ${day.goal} on ${days.size} of the ${GOAL_WINDOW} days from ${addDays(day.date, s)}`);
  }
  return out;
}

/** Every rule broken over a set of finished days (the frozen months), each once. */
export function auditDays(days: readonly DayDials[]): string[] {
  const known = new Map(days.map((d) => [d.date, d]));
  return [...new Set(days.flatMap((d) => violations(d, known)))];
}
