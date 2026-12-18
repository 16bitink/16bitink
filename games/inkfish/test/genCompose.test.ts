import { describe, expect, it } from 'vitest';
import { INKFISH_FULL_CHAPTERS } from '../content/paid';
import { buildBook } from '../src/gen/book';
import { cheapCheck } from '../src/gen/checks';
import { compose, RUSH_PLACEHOLDER } from '../src/gen/compose';
import { weekdayOf, type GoalKind } from '../src/gen/dials';
import { eventPlan, type DayPlan } from '../src/gen/plan';
import { feltAlike, finish, judge, retune, scaleGoal, type BotRun } from '../src/gen/tune';
import { createRng } from '../src/logic/rng';
import type { DailyRule } from '../src/levels/dailyRules';
import { DEMO_CHAPTER } from '../src/levels/demo';
import { START_SIZE } from '../src/levels/generate';
import type { PlayerFishId, ZoneId } from '../src/levels/types';
import { parseDailyLevel } from '../src/levels/validate';

const BOOK = buildBook([DEMO_CHAPTER, ...INKFISH_FULL_CHAPTERS]);
const plan = (date: string, zone: ZoneId, goal: GoalKind, rule: DailyRule, player: PlayerFishId = BOOK[zone].home): DayPlan => ({
  date, weekday: weekdayOf(date), season: 'winter', event: null, zone, player, guest: player !== BOOK[zone].home, goal, rule,
});
const PLANS: readonly DayPlan[] = [
  plan('2027-01-04', 'tidepool', 'grow', 'plenty'),
  plan('2027-01-05', 'midnight', 'foodFall', 'lightsOut'),
  plan('2027-01-06', 'kelp', 'marked', 'hookStorm', 'inkling'),
  plan('2027-01-07', 'wreck', 'rush', 'jellyBloom'),
  plan('2027-01-08', 'kelp', 'grow', 'winterSwell'),
  plan('2027-01-09', 'trench', 'marked', 'chili'),
  plan('2027-01-10', 'twilight', 'giant', 'glowBloom'),
  plan('2027-01-17', 'kelp', 'giant', 'hunted'),
  eventPlan('2026-12-24')!,
];
const run = (won: boolean, seconds: number, extra: Partial<BotRun> = {}): BotRun => ({
  won, seconds, cause: won ? null : 'eaten', fleeShare: 0.1, mealsPerMin: 50, firstStageS: 12, hits: [], ...extra,
});

describe('composing a daily dive', () => {
  it('passes the validator and the cheap checks, starts small, never with bait', () => {
    for (const p of PLANS) {
      for (let k = 0; k < 6; k++) {
        const c = compose(p, BOOK[p.zone], createRng(k + 1), [], `${p.date}.0.${k}`);
        const check = cheapCheck(c.level, BOOK[p.zone], p.goal);
        expect(check.reasons, `${p.date} #${k}`).toEqual([]);
        expect(parseDailyLevel(JSON.parse(JSON.stringify(c.level)))).toEqual(c.level);
        expect(c.level.playerSizes[0]).toBe(START_SIZE);
        expect(c.level.items).not.toContain('chum');
        expect(c.level.events ?? []).not.toContain('hatch');
        expect(c.level.daily).toMatchObject({ date: p.date, player: p.player, rule: p.rule, number: BOOK[p.zone].chapter * 10 });
        expect(c.level.id).toBe(`daily-${p.date}`);
        expect(c.level.seed).toBe(`${p.date}.0.${k}`);
      }
    }
  });

  it('writes the goal: the giant biggest of all, a rush on a placeholder clock, marked fish without spines, the event treat', () => {
    const giant = compose(PLANS[6]!, BOOK.twilight, createRng(3)).level;
    expect(giant.objective.kind).toBe('boss');
    const rush = compose(PLANS[3]!, BOOK.wreck, createRng(3)).level;
    expect(rush.modifiers.timeLimit).toBe(RUSH_PLACEHOLDER);
    const marked = compose(PLANS[2]!, BOOK.kelp, createRng(3)).level;
    expect(marked.objective.kind).toBe('bounty');
    expect(marked.objective.kind === 'bounty' && ['rockfish'].includes(marked.objective.species)).toBe(false);
    const xmas = compose(PLANS[8]!, BOOK.tidepool, createRng(3)).level;
    expect(xmas.objective.kind).toBe('collect');
    expect(xmas.daily?.skin).toBe('xmaswrasse');
    expect(xmas.food).toBe('cookie');
  });

  it('writes the rule through applyRule (engine rules too)', () => {
    expect(compose(PLANS[4]!, BOOK.kelp, createRng(1)).level.modifiers.flip).toBe(true);
    expect(compose(PLANS[6]!, BOOK.twilight, createRng(1)).level.events).toEqual(['bloom']);
    expect(compose(PLANS[7]!, BOOK.kelp, createRng(1)).level.events).toEqual(['prowler']);
    expect(compose(PLANS[1]!, BOOK.midnight, createRng(1)).level.modifiers.dark).toBe(true);
  });

  it('brings at least 2 new species when the zone was here within the week (rule 9)', () => {
    const first = compose(PLANS[0]!, BOOK.tidepool, createRng(5));
    for (let k = 0; k < 10; k++) {
      const again = compose(plan('2027-01-08', 'tidepool', 'grow', 'cleanWater'), BOOK.tidepool, createRng(k + 9), [first.cast]);
      const diff = again.cast.filter((s) => !first.cast.includes(s)).length + first.cast.filter((s) => !again.cast.includes(s)).length;
      expect(diff).toBeGreaterThanOrEqual(2);
    }
  });

  it('is the same for the same seed', () => {
    expect(compose(PLANS[5]!, BOOK.trench, createRng(42))).toEqual(compose(PLANS[5]!, BOOK.trench, createRng(42)));
  });
});

describe('tuning to the band', () => {
  const band = [45, 80] as const;

  it('judges wins, the band and the feel', () => {
    const p = judge([run(true, 60), run(true, 70), run(false, 90)], band);
    expect(p).toMatchObject({ wins: 2, mean: 65, ok: true, causes: ['eaten'] });
    expect(judge([run(true, 30), run(true, 32), run(true, 34)], band).ok).toBe(false);
    expect(judge([run(true, 60), run(false, 10), run(false, 10)], band).ok).toBe(false);
  });

  it('scales the goal towards the middle of the band, shrinks a giant that won once, stops when done', () => {
    const level = compose(PLANS[0]!, BOOK.tidepool, createRng(1)).level;
    const fast = judge([run(true, 30), run(true, 31), run(true, 29)], band);
    const longer = retune(level, fast, band)!;
    expect(longer.tiers.at(-1)! / level.tiers.at(-1)!).toBeCloseTo(62.5 / 30, 1);
    expect(retune(level, judge([run(true, 60), run(true, 60), run(true, 60)], band), band)).toBeNull();
    expect(retune(level, judge([run(false, 60), run(false, 60), run(false, 60)], band), band)).toBeNull();
    const giant = compose(PLANS[6]!, BOOK.twilight, createRng(1)).level;
    const once = retune(giant, judge([run(true, 100), run(false, 90), run(false, 90)], [70, 140]), [70, 140])!;
    expect(once.objective.kind === 'boss' && giant.objective.kind === 'boss' && once.objective.size < giant.objective.size).toBe(true);
    expect(scaleGoal(level, 0.01).tiers.every((t, i, a) => i === 0 || t > a[i - 1]!)).toBe(true);
  });

  it('sets par at 1.6 × the mean win and a rush clock at 1.9 × the slowest (45 s at least)', () => {
    const p = judge([run(true, 50), run(true, 60), run(true, 70)], band);
    expect(finish(compose(PLANS[0]!, BOOK.tidepool, createRng(1)).level, p).parTime).toBe(95);
    const rush = finish(compose(PLANS[3]!, BOOK.wreck, createRng(1)).level, p);
    expect(rush.modifiers.timeLimit).toBe(135);
    expect(rush.parTime).toBe(95);
  });

  it('flags two days that play alike on all four numbers', () => {
    const a = { flee: 0.1, mealsPerMin: 50, stage1: 12, hitsPerRun: 0.33 };
    expect(feltAlike(a, { flee: 0.12, mealsPerMin: 53, stage1: 13, hitsPerRun: 0.67 })).toBe(true);
    expect(feltAlike(a, { flee: 0.15, mealsPerMin: 53, stage1: 13, hitsPerRun: 0.67 })).toBe(false);
    expect(feltAlike(a, { flee: 0.1, mealsPerMin: 60, stage1: 12, hitsPerRun: 0.33 })).toBe(false);
  });
});
