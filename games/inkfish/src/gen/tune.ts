/**
 * The bot's verdict on a candidate (docs/inkfish-daily.md, "Generator"
 * step 5): the weekday's band, how close the bot's mean win lands, the
 * goal scaled towards the band's middle for another play, and the par and a
 * rush's clock from its times. Also the "felt in play" numbers and the
 * yellow flag for two days in a row that play alike. Pure: the bot runs in dev/.
 */
import type { LevelDef } from '../levels/types';
import { parseDailyLevel } from '../levels/validate';
import type { DayPlan } from './plan';

/** Bot win-time bands, s (doc table, 2026-12-15). */
export const BANDS: Readonly<Record<number, readonly [number, number]>> = {
  1: [35, 60], 2: [45, 80], 3: [50, 90], 4: [45, 80], 5: [60, 120], 6: [55, 100], 0: [70, 140],
};
export const EVENT_BAND: readonly [number, number] = [40, 90];
export const bandOf = (plan: Pick<DayPlan, 'weekday' | 'event'>): readonly [number, number] => (plan.event ? EVENT_BAND : BANDS[plan.weekday]!);

export const SEEDS = 3;
export const MIN_WINS = 2;
export const BOT_CAP = 300;
export const TUNES = 3;
export const PAR_SLACK = 1.6;
export const RUSH_SLACK = 1.9;
export const MIN_RUSH = 45;
/** A giant that beat the bot shrinks by this much on the next play. */
const GIANT_SHRINK = 0.9;

/** One bot run, as dev/bot/run.mjs reports it. */
export interface BotRun {
  readonly won: boolean;
  readonly seconds: number;
  readonly cause: string | null;
  readonly fleeShare: number;
  readonly mealsPerMin: number;
  readonly firstStageS: number | null;
  readonly hits: readonly { readonly cause: string }[];
}

/** How the dive played (3-seed means): the four "felt in play" numbers. */
export interface Feel {
  /** Share of time a bigger hunter was close, 0..1. */
  readonly flee: number;
  readonly mealsPerMin: number;
  /** Seconds to the first stage-up. */
  readonly stage1: number | null;
  /** Lives lost per run. */
  readonly hitsPerRun: number;
}

export interface Played {
  readonly wins: number;
  readonly times: readonly number[];
  readonly mean: number;
  readonly causes: readonly string[];
  readonly feel: Feel;
  /** Lower is better: off the band most, then far from its middle, then losses. */
  readonly score: number;
  /** Won 2 of 3 and in the band. */
  readonly ok: boolean;
}

const avg = (xs: readonly number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const r1 = (v: number): number => Math.round(v * 10) / 10;
const round5 = (v: number): number => Math.round(v / 5) * 5;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function judge(runs: readonly BotRun[], band: readonly [number, number]): Played {
  const won = runs.filter((r) => r.won);
  const times = won.map((r) => r1(r.seconds));
  const mean = times.length ? avg(times) : BOT_CAP;
  const [lo, hi] = band;
  const half = (hi - lo) / 2;
  const off = mean < lo ? (lo - mean) / half : mean > hi ? (mean - hi) / half : 0;
  const score = off * 2 + (Math.abs(mean - (lo + hi) / 2) / half) * 0.4 + (runs.length - won.length) * 0.6;
  const stages = runs.map((r) => r.firstStageS).filter((v): v is number => v !== null);
  return {
    wins: won.length, times, mean: r1(mean), causes: runs.filter((r) => !r.won).map((r) => r.cause ?? 'cap'),
    feel: {
      flee: Math.round(avg(runs.map((r) => r.fleeShare)) * 1000) / 1000,
      mealsPerMin: r1(avg(runs.map((r) => r.mealsPerMin))),
      stage1: stages.length ? r1(avg(stages)) : null,
      hitsPerRun: Math.round(avg(runs.map((r) => r.hits.length)) * 100) / 100,
    },
    score, ok: won.length >= MIN_WINS && off === 0,
  };
}

/** The growth goal times `factor` (every stage keeps its share; the stages stay in order). */
export function scaleGoal(level: LevelDef, factor: number): LevelDef {
  const tiers: number[] = [];
  for (const t of level.tiers) tiers.push(Math.max(Math.round(t * factor), (tiers[tiers.length - 1] ?? 0) + 1));
  return { ...level, tiers };
}

/**
 * The next version to play, or null when this one is done (in the band, or
 * lost every seed). A giant that won fewer than 2 seeds shrinks; anything
 * off the band has its growth scaled by (band middle ÷ bot time).
 */
export function retune(level: LevelDef, p: Played, band: readonly [number, number]): LevelDef | null {
  if (p.ok || p.wins === 0) return null;
  const o = level.objective;
  if (p.wins < MIN_WINS && o.kind === 'boss') return { ...level, objective: { ...o, size: Math.round(o.size * GIANT_SHRINK) } };
  const mid = (band[0] + band[1]) / 2;
  return scaleGoal(level, clamp(mid / p.mean, 0.45, 2.2));
}

/** Par and a rush's clock from the bot's times; the validator must keep every field. */
export function finish(level: LevelDef, p: Played): LevelDef {
  const slow = Math.max(...p.times, p.mean);
  const par = clamp(round5(p.mean * PAR_SLACK), 20, 600);
  let out: LevelDef = { ...level, parTime: par };
  if (level.modifiers.timeLimit) {
    const clock = Math.max(MIN_RUSH, round5(slow * RUSH_SLACK));
    out = { ...out, modifiers: { ...out.modifiers, timeLimit: clock }, parTime: Math.min(par, clock - 5) };
  }
  const json = JSON.parse(JSON.stringify(out)) as LevelDef;
  const parsed = parseDailyLevel(json);
  if (JSON.stringify(parsed) !== JSON.stringify(json)) throw new Error(`${level.id}: the validator changes the level`);
  return json;
}

/** Flee share compares in points (it's noisy), the rest within 10%. */
export const FLEE_POINTS = 0.03;
export const FEEL_SHARE = 0.1;
const HITS_CLOSE = 0.5;
const near = (a: number, b: number): boolean => Math.abs(a - b) <= FEEL_SHARE * Math.max(Math.abs(a), Math.abs(b));

/** Two days whose four "felt in play" numbers all sit close: a yellow flag for the owner. */
export function feltAlike(a: Feel, b: Feel): boolean {
  const stageNear = a.stage1 === null || b.stage1 === null ? a.stage1 === b.stage1 : near(a.stage1, b.stage1);
  return Math.abs(a.flee - b.flee) <= FLEE_POINTS && near(a.mealsPerMin, b.mealsPerMin) && stageNear && Math.abs(a.hitsPerRun - b.hitsPerRun) <= HITS_CLOSE;
}
