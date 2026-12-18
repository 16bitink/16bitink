import { addDays } from '@16bitink/game-sdk';
import { describe, expect, it } from 'vitest';
import { auditDays, violations, type DayDials } from '../src/gen/variety';
import type { DailyRule } from '../src/levels/dailyRules';

/** A plain, varied week to break one rule at a time (Mon 2027-01-04 ... Sun 01-10). */
const WEEK: readonly Omit<DayDials, 'date'>[] = [
  { zone: 'tidepool', fish: 'inkling', guest: false, eventFish: false, event: null, goal: 'grow', rule: 'plenty' },
  { zone: 'kelp', fish: 'perchfry', guest: false, eventFish: false, event: null, goal: 'foodFall', rule: 'hookStorm' },
  { zone: 'midnight', fish: 'loosejaw', guest: true, eventFish: false, event: null, goal: 'marked', rule: 'jellyBloom' },
  { zone: 'wreck', fish: 'tuna', guest: false, eventFish: false, event: null, goal: 'rush', rule: 'cleanWater' },
  { zone: 'tidepool', fish: 'inkling', guest: false, eventFish: false, event: null, goal: 'grow', rule: 'winterSwell' },
  { zone: 'kelp', fish: 'perchfry', guest: false, eventFish: false, event: null, goal: 'marked', rule: 'chili' },
  { zone: 'trench', fish: 'snailfish', guest: false, eventFish: false, event: null, goal: 'giant', rule: 'frenzy' },
];
const week = (from = '2027-01-04'): DayDials[] => WEEK.map((d, i) => ({ ...d, date: addDays(from, i) }));
const asMap = (days: readonly DayDials[]): Map<string, DayDials> => new Map(days.map((d) => [d.date, d]));
const rules = (v: readonly string[]): string[] => [...new Set(v.map((s) => s.split(' ')[0]!))];
const swap = (days: DayDials[], i: number, patch: Partial<DayDials>): DayDials[] => days.map((d, k) => (k === i ? { ...d, ...patch } : d));

describe('variety hard rules', () => {
  it('a varied week breaks none', () => {
    expect(auditDays(week())).toEqual([]);
  });

  it('1: next to yesterday at least 3 of the 4 big dials change', () => {
    const days = swap(week(), 1, { zone: 'midnight', fish: 'inkling', goal: 'grow', rule: 'hookStorm' });
    expect(rules(auditDays(days))).toContain('R1');
  });

  it('1: Christmas Eve to Christmas Day may keep the event fish and the food fall', () => {
    const a: DayDials = { date: '2026-12-24', zone: 'tidepool', fish: 'xmaswrasse', guest: false, eventFish: true, event: 'christmasEve', goal: 'foodFall', rule: 'coldWater' };
    const b: DayDials = { ...a, date: '2026-12-25', zone: 'kelp', event: 'christmas', rule: 'plenty' };
    expect(rules(auditDays([a, b]))).not.toContain('R1');
    expect(rules(auditDays([{ ...a, event: null, eventFish: false }, { ...b, event: null, eventFish: false }]))).toContain('R1');
  });

  it('10: the same goal never on 3 of any 4 days', () => {
    const days = swap(swap(week(), 2, { goal: 'grow' }), 3, { goal: 'grow' });
    expect(rules(auditDays(days))).toContain('R10');
    expect(rules(auditDays(week()))).not.toContain('R10');
  });

  it('10: days of one festival count as one day', () => {
    const tue: DayDials = { date: '2026-12-22', zone: 'kelp', fish: 'perchfry', guest: false, eventFish: false, event: null, goal: 'foodFall', rule: 'winterSwell' };
    const eve: DayDials = { date: '2026-12-24', zone: 'tidepool', fish: 'xmaswrasse', guest: false, eventFish: true, event: 'christmasEve', goal: 'foodFall', rule: 'coldWater' };
    const day: DayDials = { ...eve, date: '2026-12-25', zone: 'kelp', event: 'christmas', rule: 'plenty' };
    expect(rules(auditDays([tue, eve, day]))).not.toContain('R10');
    const third: DayDials = { ...tue, date: '2026-12-23', zone: 'midnight', fish: 'loosejaw', rule: 'current' };
    expect(rules(auditDays([tue, third, eve, day]))).toContain('R10');
    expect(rules(auditDays([tue, { ...eve, event: null }, { ...day, event: null }]))).toContain('R10');
  });

  it('2: against the same weekday last week at least 3 change', () => {
    const days = [...week(), ...swap(week('2027-01-11'), 1, { zone: 'kelp', fish: 'perchfry', rule: 'oneLife' })];
    expect(rules(auditDays(days))).toContain('R2');
  });

  it('3: no zone within 3 days; no zone and rule pair twice within 60', () => {
    expect(rules(auditDays(swap(week(), 2, { zone: 'tidepool', fish: 'goby' })))).toContain('R3');
    const later = { ...week()[1]!, date: '2027-02-20', goal: 'grow' as const, fish: 'inkling', guest: true };
    expect(rules(auditDays([...week(), later]))).toContain('R3');
  });

  it('4: no rule within 7 days, at most 3 of a rule and at least 12 rules in 28 days', () => {
    expect(rules(auditDays(swap(week(), 6, { rule: 'plenty' })))).toContain('R4');
    // Four weeks of the same seven rules: 7 distinct in 28 days.
    const month = [0, 7, 14, 21].flatMap((o) => week(addDays('2027-01-04', o)).map((d, i) => ({ ...d, zone: (['tidepool', 'kelp', 'midnight', 'wreck', 'abyss', 'twilight', 'trench'] as const)[(i + o) % 7]! })));
    const v = auditDays(month);
    expect(v.some((s) => s.startsWith('R4') && s.includes('distinct'))).toBe(true);
    expect(v.some((s) => s.startsWith('R4') && s.includes('times'))).toBe(true);
  });

  it('5: at most 2 dark days in a row and 3 in 7', () => {
    const run = swap(swap(week(), 3, { zone: 'abyss', fish: 'loosejaw' }), 4, { rule: 'lightsOut' });
    expect(rules(auditDays(run))).toContain('R5');
    const spread = swap(swap(week(), 0, { rule: 'lightsOut' as DailyRule }), 4, { rule: 'lightsOut' });
    expect(auditDays(spread).some((s) => s.startsWith('R5'))).toBe(true);
  });

  it('6: a week has 2 to 3 hard days and a spectacle', () => {
    expect(rules(auditDays(swap(week(), 5, { rule: 'baitBalls' })))).toContain('R6');
    expect(rules(auditDays(swap(swap(week(), 0, { rule: 'oneLife' }), 3, { rule: 'current' })))).toContain('R6');
  });

  it('7: a guest or event fish every week; no fish two days running in neighbouring zones', () => {
    expect(rules(auditDays(swap(week(), 2, { fish: 'viperfish', guest: false })))).toContain('R7');
    const v = auditDays(swap(week(), 2, { zone: 'seagrass', fish: 'perchfry', guest: true }));
    expect(v.some((s) => s.startsWith('R7') && s.includes('running'))).toBe(true);
  });

  it('8: no twin days within 60; zone and goal within 30 only with a rule of another kind', () => {
    const twin = { ...week()[0]!, date: '2027-02-15' };
    expect(rules(auditDays([...week(), twin]))).toContain('R8');
    const sameKind = { ...week()[0]!, date: '2027-01-25', rule: 'baitBalls' as DailyRule };
    expect(rules(auditDays([...week(), sameKind]))).toContain('R8');
    const otherKind = { ...week()[0]!, date: '2027-01-25', rule: 'chili' as DailyRule };
    expect(rules(auditDays([...week(), otherKind]))).not.toContain('R8');
  });

  it('9: a zone back within the week brings at least 2 new species', () => {
    const days = week().map((d) => ({ ...d, cast: ['minnow', 'perch', 'blenny'] }));
    expect(rules(auditDays(days))).toContain('R9');
    const fresh = days.map((d, i) => (i >= 4 ? { ...d, cast: ['minnow', 'puffer', 'pike'] } : d));
    expect(rules(auditDays(fresh))).not.toContain('R9');
  });

  it('planning: an open Friday still to come counts as hard, so a fourth hard day now is refused', () => {
    const days = week();
    const known = asMap(days.filter((_, i) => i !== 4 && i !== 3));
    const thursday = { ...days[3]!, rule: 'current' as DailyRule };
    // Tue hook storm, Wed jelly bloom, Thu current, and Friday must be hard: four.
    expect(rules(violations(thursday, known, (d) => d === days[4]!.date))).toContain('R6');
    expect(violations(days[3]!, known, (d) => d === days[4]!.date)).toEqual([]);
  });
});
