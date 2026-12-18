import { addDays, eventOn, seasonOf } from '@16bitink/game-sdk';
import { describe, expect, it } from 'vitest';
import { inkfishDaily, inkfishDailyDates } from '../content/daily';
import { DAILY_MONTHS } from '../content/daily/index';
import { SEASON_ZONES } from '../src/gen/dials';
import { dialsOf, type DayPlan } from '../src/gen/plan';
import { auditDays, violations, type DayDials } from '../src/gen/variety';
import { FIRST_DIVE } from '../src/daily/dates';
import { START_SIZE } from '../src/levels/generate';
import type { LevelDef } from '../src/levels/types';
import { parseDailyLevel } from '../src/levels/validate';
import { ZONE_INFO } from '../src/levels/zones';

/**
 * Every frozen day (content/daily/*.json) as the game gets it from the
 * server, and the owner's variety guarantee (docs/inkfish-daily.md,
 * "Variety"): each hard rule, checked over every frozen month. Never loosen
 * one to make a month pass: change the planner and regenerate.
 */
interface Frozen { readonly date: string; readonly plan: DayPlan; readonly cast: readonly string[]; readonly level: LevelDef }
const MONTHS = DAILY_MONTHS as readonly { readonly days: Readonly<Record<string, Frozen>> }[];
const DAYS: readonly Frozen[] = MONTHS.flatMap((m) => Object.values(m.days)).sort((a, b) => a.date.localeCompare(b.date));
const DIALS: readonly DayDials[] = DAYS.map((e) => dialsOf(e.plan, e.cast));
const KNOWN = new Map(DIALS.map((d) => [d.date, d]));
const broken = (rule: string): string[] => auditDays(DIALS).filter((v) => v.startsWith(`${rule} `));

describe('frozen InkFish dailies', () => {
  it('has days frozen from the first dive, one per date with none missing, served by date', () => {
    expect(DAYS.length).toBeGreaterThan(0);
    expect(DAYS[0]!.date).toBe(FIRST_DIVE);
    DAYS.forEach((e, i) => i > 0 && expect(e.date, e.date).toBe(addDays(DAYS[i - 1]!.date, 1)));
    expect(inkfishDailyDates()).toEqual(DAYS.map((e) => e.date));
    expect(inkfishDaily('1999-01-01')).toBeNull();
  });

  it('every day passes the validator unchanged: its id its date, small start, its zone\'s chapter', () => {
    for (const e of DAYS) {
      const level = parseDailyLevel(JSON.parse(JSON.stringify(e.level)));
      expect(level, e.date).toEqual(e.level);
      expect(inkfishDaily(e.date)).toBe(e.level);
      expect(level.id).toBe(`daily-${e.date}`);
      expect(level.playerSizes[0]).toBe(START_SIZE);
      expect(ZONE_INFO[level.chapter - 1]!.zone, e.date).toBe(e.plan.zone);
      expect(level.daily).toMatchObject({ date: e.date, player: e.plan.player, rule: e.plan.rule, season: seasonOf(e.date), number: level.chapter * 10 });
      expect(level.daily!.event ?? null, e.date).toBe(eventOn(e.date));
      expect(SEASON_ZONES[seasonOf(e.date)], e.date).toContain(e.plan.zone);
    }
  });

  it('each tomorrow teaser is the next day', () => {
    for (const e of DAYS) {
      const next = DAYS.find((d) => d.date === addDays(e.date, 1));
      if (!next) continue;
      const p = next.plan;
      expect(e.level.daily!.tomorrow, e.date).toEqual({ zone: p.zone, player: p.player, ...(p.skin ? { skin: p.skin } : {}), rule: p.rule, ...(p.event ? { event: p.event } : {}) });
    }
  });

  // The ten hard rules, one test each.
  it('1: next to yesterday at least 3 of the 4 big dials change', () => expect(broken('R1')).toEqual([]));
  it('2: against the same weekday last week at least 3 change', () => expect(broken('R2')).toEqual([]));
  it('3: no zone within 3 days; no zone and rule pair twice within 60', () => expect(broken('R3')).toEqual([]));
  it('4: no rule within 7 days; over any 28 days 12+ rules, none more than 3 times', () => expect(broken('R4')).toEqual([]));
  it('5: at most 2 dark days in a row and 3 in any 7', () => expect(broken('R5')).toEqual([]));
  it('6: any 7 days have 2–3 hard days and a spectacle', () => expect(broken('R6')).toEqual([]));
  it('7: a guest or event fish every week; no fish two days running in neighbouring zones', () => expect(broken('R7')).toEqual([]));
  it('8: no twin days within 60; zone and goal within 30 only with a rule of another kind', () => expect(broken('R8')).toEqual([]));
  it('9: a zone back within the week brings 2+ new species', () => expect(broken('R9')).toEqual([]));
  it('10: the same goal never on 3 of any 4 days (one festival counts once)', () => expect(broken('R10')).toEqual([]));

  it('checks every day against its neighbours on both sides', () => {
    for (const d of DIALS) expect(violations(d, KNOWN), d.date).toEqual([]);
  });
});
