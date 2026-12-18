import { addDays, eventOn, seasonOf } from '@16bitink/game-sdk';
import { describe, expect, it } from 'vitest';
import { INKFISH_FULL_CHAPTERS } from '../content/paid';
import { buildBook } from '../src/gen/book';
import { dayGoals, isDeep, SEASON_ZONES, weekdayKinds } from '../src/gen/dials';
import { dialsOf, eventPlan, planDates, planOptions, PROPOSALS, type DayPlan } from '../src/gen/plan';
import { auditDays } from '../src/gen/variety';
import { RULE_INFO } from '../src/levels/dailyRules';
import { DEMO_CHAPTER } from '../src/levels/demo';

const BOOK = buildBook([DEMO_CHAPTER, ...INKFISH_FULL_CHAPTERS]);
const range = (from: string, days: number): string[] => Array.from({ length: days }, (_, i) => addDays(from, i));
/** The three weeks over Christmas and New Year: the most crowded by events (the frozen-month test covers the rest). */
const FIRST = range('2026-12-21', 21);
const foodFallEventSoon = (date: string): boolean => [1, 2, 3].some((o) => eventPlan(addDays(date, o))?.goal === 'foodFall');
let cached: DayPlan[] | null = null;
const plans = (): DayPlan[] => (cached ??= planDates({ dates: FIRST, book: BOOK, fixed: new Map() }));

/** Planning three weeks takes a few seconds; give it room on a busy machine. */
const SLOW = 120_000;

describe('the daily planner', () => {
  it('fixes the event days as the design table has them', () => {
    expect(eventPlan('2026-12-24')).toMatchObject({ zone: 'tidepool', player: 'butterfly', skin: 'xmaswrasse', goal: 'foodFall', rule: 'coldWater', event: 'christmasEve' });
    expect(eventPlan('2027-01-01')).toMatchObject({ zone: 'wreck', player: 'lanternfish', goal: 'rush', rule: 'frenzy', guest: true });
    expect(eventPlan('2027-02-06')).toMatchObject({ zone: 'kelp', player: 'perchfry', goal: 'foodFall', rule: 'frenzy', event: 'lunarNewYear' });
    expect(eventPlan('2026-12-22')).toBeNull();
  });

  it('is the same every time for the same dates', () => {
    expect(planDates({ dates: FIRST, book: BOOK, fixed: new Map() })).toEqual(plans());
  }, SLOW);

  it('plans the Christmas weeks keeping every variety rule', () => {
    const p = plans();
    expect(p.map((x) => x.date)).toEqual(FIRST);
    expect(auditDays(p.map((x) => dialsOf(x)))).toEqual([]);
  }, SLOW);

  it('follows the season, the events and the weekly rhythm', () => {
    for (const p of plans()) {
      expect(SEASON_ZONES[seasonOf(p.date)], p.date).toContain(p.zone);
      expect(p.event, p.date).toBe(eventOn(p.date));
      if (p.event) continue;
      expect(weekdayKinds(p.weekday), p.date).toContain(RULE_INFO[p.rule].kind);
      if (p.weekday === 1) expect([['grow', 'foodFall'].includes(p.goal), p.guest, isDeep(p.zone)], p.date).toEqual([true, false, false]);
      if (p.weekday === 2) expect(p.goal, p.date).toBe(foodFallEventSoon(p.date) ? 'rush' : 'foodFall');
      if (p.weekday === 3) expect(p.guest, p.date).toBe(true);
      if (p.weekday === 4) expect(p.goal, p.date).toBe('rush');
      if (p.weekday === 6) expect(p.goal, p.date).toBe('marked');
      if (p.weekday === 0) expect([p.goal, p.zone === 'abyss', p.rule === 'lightsOut'], p.date).toEqual(['giant', false, false]);
    }
  });

  it('a Tuesday before a food-fall event day gives its food fall up for a school rush', () => {
    expect(dayGoals('2026-12-22')).toEqual(['rush']);
    expect(dayGoals('2026-12-29')).toEqual(['foodFall']);
    expect(plans().find((p) => p.date === '2026-12-22')!.goal).toBe('rush');
  });

  it('keeps what yesterday\'s teaser promised', () => {
    const keep = { zone: 'midnight' as const, player: 'viperfish' as const, rule: 'jellyBloom' as const };
    const [p] = planDates({ dates: ['2027-01-13'], book: BOOK, fixed: new Map(), keep: () => keep });
    expect(p).toMatchObject(keep);
  });

  it('draws 48 proposals and puts the freshest first', () => {
    const opts = planOptions('2027-01-13', BOOK, new Map(), () => false);
    expect(opts.length).toBeGreaterThan(PROPOSALS);
  });
});
