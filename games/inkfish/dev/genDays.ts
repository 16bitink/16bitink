/**
 * The generator's glue for dev/gen.mjs (docs/inkfish-daily.md, "Generator,
 * bot check and freezing"): the zone book from every chapter (the paid ones
 * from content/), plans that follow the frozen days and keep yesterday's
 * teaser, candidates for each plan, the bot's verdicts, the frozen entries,
 * each day's tomorrow teaser, the day lines and the variety audit.
 * The bot itself is the CLI's (dev/bot/run.mjs, in Chrome).
 */
import { addDays, eventOn, seasonOf } from '@16bitink/game-sdk';
import { INKFISH_FULL_CHAPTERS } from '../content/paid';
import { buildBook } from '../src/gen/book';
import { cheapCheck } from '../src/gen/checks';
import { compose, MIN_CAST_CHANGE } from '../src/gen/compose';
import { SEASON_ZONES } from '../src/gen/dials';
import { daySeed, dialsOf, planDates, type DayPlan, type KeepPlan } from '../src/gen/plan';
import { bandOf, feltAlike, finish, judge, retune, type BotRun, type Feel, type Played } from '../src/gen/tune';
import { auditDays, type DayDials } from '../src/gen/variety';
import { createRng } from '../src/logic/rng';
import { RULE_INFO } from '../src/levels/dailyRules';
import { DEMO_CHAPTER } from '../src/levels/demo';
import type { DailyTomorrow, LevelDef } from '../src/levels/types';

export const BOOK = buildBook([DEMO_CHAPTER, ...INKFISH_FULL_CHAPTERS]);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Candidates kept per day (those passing the cheap checks), and the most composed to find them. */
export const CANDIDATES = 4;
const MAX_COMPOSED = 40;
const CAST_WEEK = 6;

/** One frozen day (content/daily/YYYY-MM.json). */
export interface DailyEntry {
  readonly date: string;
  readonly plan: DayPlan;
  readonly cast: readonly string[];
  readonly level: LevelDef;
  readonly bot: { readonly wins: number; readonly times: readonly number[]; readonly mean: number; readonly causes: readonly string[] };
  readonly feel: Feel;
  readonly band: readonly [number, number];
  /** Won 2 of 3 and in the band. */
  readonly ok: boolean;
  readonly salt: number;
  /** Bot plays (3 seeds each) across the day's candidates, and how many candidates. */
  readonly plays: number;
  readonly candidates: number;
}

/** A candidate as the CLI carries it between bot rounds. */
export interface Cand {
  readonly label: string;
  readonly date: string;
  readonly cast: readonly string[];
  /** The version to play next (null: done). */
  readonly next: LevelDef | null;
  readonly best: { readonly level: LevelDef; readonly played: Played } | null;
  readonly plays: number;
}

export function dateRange(from: string, days: number): string[] {
  return Array.from({ length: days }, (_, i) => addDays(from, i));
}

export const entryDials = (e: DailyEntry): DayDials => dialsOf(e.plan, e.cast);

/** What a day must keep: a redo its own dials; any other day what yesterday's frozen teaser promised. */
function keepFor(date: string, frozen: Readonly<Record<string, DailyEntry>>, redo: boolean): KeepPlan | undefined {
  const own = frozen[date];
  if (redo && own) {
    const p = own.plan;
    return { zone: p.zone, player: p.player, ...(p.skin ? { skin: p.skin } : {}), rule: p.rule, goal: p.goal };
  }
  const t: DailyTomorrow | undefined = frozen[addDays(date, -1)]?.level.daily?.tomorrow;
  return t && !eventOn(date) ? { zone: t.zone, player: t.player, ...(t.skin ? { skin: t.skin } : {}), rule: t.rule } : undefined;
}

/** Plans for `dates` against the frozen days that stay; redo dates keep their dials and take the next salt. */
export function planFor(
  dates: readonly string[], frozen: Readonly<Record<string, DailyEntry>>, redo: ReadonlySet<string>, salts: Readonly<Record<string, number>>,
  onRestart?: (attempt: number, why: string) => void,
): DayPlan[] {
  const want = new Set(dates);
  const fixed = new Map(Object.values(frozen).filter((e) => !want.has(e.date)).map((e) => [e.date, entryDials(e)] as const));
  return planDates({ dates, book: BOOK, fixed, keep: (d) => keepFor(d, frozen, redo.has(d)), salt: (d) => salts[d] ?? 0, ...(onRestart ? { onRestart } : {}) });
}

/**
 * Up to 4 candidates for a plan that pass the cheap checks. `nearCasts`: the
 * casts of the same zone in the week around it (frozen days, and earlier
 * candidates of this run), each new cast at least 2 species away (rule 9).
 */
export function composeDay(plan: DayPlan, salt: number, nearCasts: readonly (readonly string[])[]): { cands: Cand[]; composed: number; failed: string[] } {
  const zone = BOOK[plan.zone];
  const cands: Cand[] = [];
  const failed: string[] = [];
  let k = 0;
  for (; k < MAX_COMPOSED && cands.length < CANDIDATES; k++) {
    const rng = createRng((daySeed(plan.date, salt) ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0);
    const c = compose(plan, zone, rng, nearCasts, `${plan.date}.${salt}.${k}`);
    const check = cheapCheck(c.level, zone, plan.goal);
    if (!check.ok) {
      failed.push(check.reasons.join('; '));
      continue;
    }
    cands.push({ label: `${plan.date}#${salt}.${k}`, date: plan.date, cast: c.cast, next: c.level, best: null, plays: 0 });
  }
  return { cands, composed: k, failed };
}

/** The casts of `date`'s zone within the week around it, from frozen days and the given candidates. */
export function castsNear(plan: DayPlan, frozen: Readonly<Record<string, DailyEntry>>, others: readonly { readonly date: string; readonly zone: string; readonly cast: readonly string[] }[]): string[][] {
  const near = (d: string) => Math.abs(Date.parse(d) - Date.parse(plan.date)) <= CAST_WEEK * 86_400_000 && d !== plan.date;
  return [
    ...Object.values(frozen).filter((e) => e.plan.zone === plan.zone && near(e.date)).map((e) => [...e.cast]),
    ...others.filter((o) => o.zone === plan.zone && near(o.date)).map((o) => [...o.cast]),
  ];
}

/** Takes a bot round's runs for a candidate: keeps its best version so far, and the next version to play (or none). */
export function afterRound(c: Cand, runs: readonly BotRun[], plan: DayPlan, maxPlays: number): Cand {
  if (!c.next) return c;
  const band = bandOf(plan);
  const played = judge(runs, band);
  const best = !c.best || played.score < c.best.played.score ? { level: c.next, played } : c.best;
  const plays = c.plays + 1;
  const next = plays < maxPlays ? retune(c.next, played, band) : null;
  return { ...c, best, plays, next };
}

const castChange = (a: readonly string[], b: readonly string[]): number =>
  a.filter((x) => !b.includes(x)).length + b.filter((x) => !a.includes(x)).length;

/**
 * The day's frozen entry from its best candidate. `frozen`: the days already
 * frozen; a candidate whose cast is under 2 species from the same zone's
 * within the week (rule 9) is taken only when every candidate is.
 */
export function freeze(plan: DayPlan, cands: readonly Cand[], salt: number, frozen: Readonly<Record<string, DailyEntry>> = {}): DailyEntry {
  const near = castsNear(plan, frozen, []);
  const played = cands.filter((c) => c.best);
  const fresh = played.filter((c) => near.every((n) => castChange(c.cast, n) >= MIN_CAST_CHANGE));
  const done = fresh.length ? fresh : played;
  const pick = [...done].sort((a, b) => a.best!.played.score - b.best!.played.score)[0];
  if (!pick?.best) throw new Error(`${plan.date}: no candidate was played`);
  const p = pick.best.played;
  return {
    date: plan.date, plan, cast: pick.cast, level: finish(pick.best.level, p),
    bot: { wins: p.wins, times: p.times, mean: p.mean, causes: p.causes }, feel: p.feel,
    band: bandOf(plan), ok: p.ok, salt, plays: cands.reduce((a, c) => a + c.plays, 0), candidates: cands.length,
  };
}

/** Every day's tomorrow teaser from the frozen day after it (the last day's from the plan for its next day). */
export function withTomorrow(all: Readonly<Record<string, DailyEntry>>): Record<string, DailyEntry> {
  const out: Record<string, DailyEntry> = {};
  for (const d of Object.keys(all).sort()) {
    const next = addDays(d, 1);
    const p = all[next]?.plan ?? planFor([next], all, new Set(), {})[0]!;
    const tomorrow: DailyTomorrow = { zone: p.zone, player: p.player, ...(p.skin ? { skin: p.skin } : {}), rule: p.rule, ...(p.event ? { event: p.event } : {}) };
    const e = all[d]!;
    out[d] = { ...e, level: { ...e.level, daily: { ...e.level.daily!, tomorrow } } };
  }
  return out;
}

export function dayLine(e: DailyEntry): string {
  const p = e.plan;
  const fish = `${p.skin ?? p.player}${p.guest ? '*' : ''}`;
  const times = e.bot.times.map((t) => Math.round(t)).join('/');
  const goalPts = e.level.tiers[e.level.tiers.length - 1];
  return `${e.date} ${DAYS[p.weekday]} ${p.zone.padEnd(9)} ${fish.padEnd(16)} ${p.goal.padEnd(8)} ${p.rule.padEnd(11)} ${(p.event ?? '').padEnd(12)} `
    + `bot ${e.bot.wins}/3 ${times.padEnd(11)} mean ${String(Math.round(e.bot.mean)).padStart(3)}s band ${e.band[0]}-${e.band[1]} ${e.ok ? 'ok  ' : 'MISS'} `
    + `goal ${goalPts} par ${e.level.parTime}${e.level.modifiers.timeLimit ? ` clock ${e.level.modifiers.timeLimit}` : ''} · flee ${Math.round(e.feel.flee * 100)}% meals ${e.feel.mealsPerMin}/min stage1 ${e.feel.stage1 ?? '-'}s hits ${e.feel.hitsPerRun} · "${e.level.name}"`;
}

/** Pairs of days in a row that play alike on all four feel numbers. */
export function yellowFlags(all: Readonly<Record<string, DailyEntry>>): string[] {
  return Object.keys(all).sort().filter((d) => all[addDays(d, 1)] && feltAlike(all[d]!.feel, all[addDays(d, 1)]!.feel)).map((d) => `${d}/${addDays(d, 1)}`);
}

/** The variety audit over every frozen day: hard-rule breaks, repeats, rules per 28 days, dark runs, visitors per week, yellow flags, bands. */
export function audit(all: Readonly<Record<string, DailyEntry>>): string {
  const es = Object.values(all).sort((a, b) => a.date.localeCompare(b.date));
  if (!es.length) return 'nothing frozen';
  const broken = auditDays(es.map(entryDials));
  const rulesPer28 = es.map((_, i) => es.slice(i, i + 28)).filter((w) => w.length === 28).map((w) => new Set(w.map((e) => e.plan.rule)).size);
  const maxUses = es.map((_, i) => es.slice(i, i + 28)).filter((w) => w.length === 28)
    .map((w) => Math.max(...[...new Set(w.map((e) => e.plan.rule))].map((r) => w.filter((e) => e.plan.rule === r).length)));
  let run = 0;
  let longest = 0;
  for (const e of es) {
    run = e.plan.zone && (['twilight', 'midnight', 'abyss', 'trench'].includes(e.plan.zone) || e.plan.rule === 'lightsOut' || e.plan.rule === 'murky') ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  const weeks = es.map((_, i) => es.slice(i, i + 7)).filter((w) => w.length === 7);
  const visitors = weeks.map((w) => w.filter((e) => e.plan.guest || e.plan.skin).length);
  const kinds = (k: string) => weeks.map((w) => w.filter((e) => RULE_INFO[e.plan.rule].kind === k).length);
  const count = (f: (e: DailyEntry) => string) => {
    const m = new Map<string, number>();
    for (const e of es) m.set(f(e), (m.get(f(e)) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
  };
  const wrongSeason = es.filter((e) => !SEASON_ZONES[seasonOf(e.date)].includes(e.plan.zone));
  const range = (xs: number[]) => (xs.length ? `${Math.min(...xs)}–${Math.max(...xs)}` : '-');
  const flags = yellowFlags(all);
  return [
    `${es.length} days, ${es[0]!.date} to ${es[es.length - 1]!.date}`,
    `hard-rule breaks: ${broken.length ? `\n  ${broken.join('\n  ')}` : 'none'}`,
    `distinct rules per 28 days: ${range(rulesPer28)} · most uses of one rule in 28 days: ${range(maxUses)}`,
    `longest dark run: ${longest} · dark days per 7: ${range(weeks.map((w) => w.filter((e) => ['twilight', 'midnight', 'abyss', 'trench'].includes(e.plan.zone) || e.plan.rule === 'lightsOut' || e.plan.rule === 'murky').length))}`,
    `guest or event fish per 7 days: ${range(visitors)} · hard per 7: ${range(kinds('hard'))} · spectacle per 7: ${range(kinds('spectacle'))}`,
    `zones: ${count((e) => e.plan.zone)}`,
    `fish: ${count((e) => e.plan.skin ?? e.plan.player)}`,
    `goals: ${count((e) => e.plan.goal)}`,
    `rules: ${count((e) => e.plan.rule)}`,
    `yellow flags (felt alike, days in a row): ${flags.length ? flags.join(', ') : 'none'}`,
    `out-of-season zones: ${wrongSeason.length} · bands met: ${es.filter((e) => e.ok).length}/${es.length}${es.some((e) => !e.ok) ? ` (missed: ${es.filter((e) => !e.ok).map((e) => `${e.date} ${e.bot.wins}/3 ${e.bot.mean}s`).join(', ')})` : ''}`,
  ].join('\n');
}
