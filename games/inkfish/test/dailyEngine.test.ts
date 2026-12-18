import { describe, expect, it } from 'vitest';
import { DEMO_CHAPTER } from '../src/levels/demo';
import {
  applyRule, CHILI_EVERY, COLD_SPEED, dailyId, MURKY_SIGHT, RULE_EVENTS, WARM_SPEED,
} from '../src/levels/daily';
import { DAILY_RULES, RULE_INFO, type DailyRule } from '../src/levels/dailyRules';
import type { LevelDef } from '../src/levels/types';
import { parseDailyLevel } from '../src/levels/validate';
import { drainFrenzy, feedFrenzy, frenzyMultiplier, initialFrenzy } from '../src/logic/frenzy';
import { FURY, furyBites, furyLeft, furyMeal, furyShare, furyStatus, nextChili } from '../src/logic/fury';
import { paced, paceOf } from '../src/logic/pace';
import { createRng } from '../src/logic/rng';
import { eventGap, eventSeconds, eventsFor, eventStatus, SEA_EVENTS, WHOLE_LEVEL } from '../src/logic/seaEvents';
import { Swell, SWELL } from '../src/logic/swell';

const DATE = '2026-12-21';
const campaign = DEMO_CHAPTER.levels[6]!;
const base: LevelDef = JSON.parse(JSON.stringify({
  ...campaign, id: dailyId(DATE), index: 0, name: 'Test Dive', items: campaign.items.filter((i) => i !== 'chum'),
  daily: { date: DATE, player: 'inkling', rule: 'plenty', season: 'winter', number: campaign.chapter * 10 },
})) as LevelDef;

describe('pace: speed scaling', () => {
  it('is 1 for a level without the field, so campaign levels play as before', () => {
    expect(paceOf(campaign)).toBe(1);
    expect(paced(0.016, campaign)).toBe(0.016);
  });

  it('scales a frame by the level’s speed', () => {
    expect(paced(0.1, applyRule(base, 'coldWater'))).toBeCloseTo(0.08);
    expect(paced(0.1, applyRule(base, 'warmWater'))).toBeCloseTo(0.12);
  });
});

describe('winter swell: the flip timing', () => {
  it('holds its side, then flips 8-12 s apart, each flip beginning 8-12 s after the last', () => {
    for (const seed of [1, 2, 3, 99]) {
      const swell = new Swell(createRng(seed));
      const starts = swell.flipsBy(120).filter((s) => s <= 120);
      expect(starts.length).toBeGreaterThanOrEqual(10);
      starts.forEach((s, i) => {
        const gap = s - (starts[i - 1] ?? 0);
        expect(gap).toBeGreaterThanOrEqual(SWELL.holdMin);
        expect(gap).toBeLessThanOrEqual(SWELL.holdMax);
      });
    }
  });

  it('eases from one side to the other over 1.5 s, never jumping', () => {
    const swell = new Swell(createRng(7));
    const at = swell.flipsBy(30)[0]!;
    expect(swell.factor(0)).toBe(1);
    expect(swell.factor(at - 0.01)).toBe(1);
    expect(swell.factor(at + SWELL.easeSeconds / 2)).toBeCloseTo(0, 5);
    expect(swell.factor(at + SWELL.easeSeconds)).toBe(-1);
    let last = 1;
    for (let t = at; t <= at + SWELL.easeSeconds; t += 0.05) {
      const f = swell.factor(t);
      expect(f).toBeLessThanOrEqual(last + 1e-9);
      expect(Math.abs(f - last)).toBeLessThan(0.2);
      last = f;
    }
  });

  it('alternates sides, and the same seed gives the same sea', () => {
    const a = new Swell(createRng(5));
    const b = new Swell(createRng(5));
    const flips = a.flipsBy(60);
    for (let i = 0; i < flips.length - 1; i++) {
      const settled = flips[i]! + SWELL.easeSeconds + 0.01;
      expect(a.factor(settled)).toBe(i % 2 === 0 ? -1 : 1);
    }
    for (let t = 0; t < 60; t += 1.3) expect(b.factor(t)).toBe(a.factor(t));
  });

  it('can start on the other side', () => {
    expect(new Swell(createRng(1), -1).factor(0)).toBe(-1);
  });
});

describe('frenzy hold', () => {
  const fed = feedFrenzy(feedFrenzy(feedFrenzy(initialFrenzy)));
  it('cools between meals by default', () => {
    expect(drainFrenzy(fed, 5).meter).toBeLessThan(fed.meter);
  });

  it('holds when the level says so, and still builds with meals', () => {
    expect(drainFrenzy(fed, 100, true)).toBe(fed);
    expect(frenzyMultiplier(drainFrenzy(fed, 100, true))).toBe(frenzyMultiplier(fed));
    expect(feedFrenzy(fed).meter).toBeGreaterThan(fed.meter);
  });
});

describe('fury: the chili’s 5 s window', () => {
  it('lasts five seconds, counted down from the bite', () => {
    const ate = 10_000;
    const until = ate + FURY.seconds * 1000;
    expect(FURY.seconds).toBe(5);
    expect(furyLeft(until, ate)).toBe(5);
    expect(furyLeft(until, ate + 2500)).toBe(2.5);
    expect(furyLeft(until, until)).toBe(0);
    expect(furyLeft(until, until + 900)).toBe(0);
    expect(furyShare(until, ate)).toBe(1);
    expect(furyShare(until, ate + 2500)).toBe(0.5);
    expect(furyShare(until, until + 1)).toBe(0);
    expect(furyStatus(4.2)).toBe('Hot chili 0:05');
    expect(furyStatus(0)).toBe('');
  });

  it('lets you bite anything but a giant, and counts a huge meal at a cap', () => {
    expect(furyBites('normal')).toBe(true);
    expect(furyBites('bounty')).toBe(true);
    expect(furyBites('boss')).toBe(false);
    expect(furyMeal(20, 30)).toBe(20);
    expect(furyMeal(300, 30)).toBe(30 * FURY.mealCap);
  });

  it('sinks a pepper early, then about every 25 s', () => {
    const rng = createRng(3);
    expect(nextChili(0, CHILI_EVERY, rng, true)).toBe(FURY.first);
    let t: number = FURY.first;
    for (let i = 0; i < 40; i++) {
      const next = nextChili(t, CHILI_EVERY, rng);
      expect(next - t).toBeGreaterThanOrEqual(CHILI_EVERY - FURY.jitter);
      expect(next - t).toBeLessThanOrEqual(CHILI_EVERY + FURY.jitter);
      t = next;
    }
  });
});

describe('eventGap scheduling for the rules', () => {
  const rng = createRng(11);
  it.each([['baitBalls', 30, 40], ['hunted', 40, 50], ['seabirds', 35, 45]] as const)('%s waits %i-%i s, the first wait too', (rule, lo, hi) => {
    const l = applyRule(base, rule);
    for (let i = 0; i < 50; i++) {
      for (const first of [true, false]) {
        const wait = eventGap(rng, first, l.eventGap);
        expect(wait).toBeGreaterThanOrEqual(lo);
        expect(wait).toBeLessThanOrEqual(hi);
      }
    }
  });

  it('keeps the campaign’s own gaps when a level has no eventGap', () => {
    expect(eventGap(rng, true, base.eventGap)).toBeGreaterThanOrEqual(35);
    expect(eventGap(rng, false, undefined)).toBeGreaterThanOrEqual(50);
  });

  it('bait balls and seabirds run only their own event; the bloom lasts the whole level', () => {
    const open = { ...base, hazards: { ...base.hazards, hookEverySec: 0 } };
    expect(eventsFor(applyRule(open, 'baitBalls'), 'twilight', true)).toEqual(['baitball']);
    expect(eventsFor(applyRule(open, 'seabirds'), 'twilight', true)).toEqual(['seabirds']);
    expect(eventsFor(applyRule(open, 'seabirds'), 'twilight', false)).toEqual([]);
    expect(eventsFor(applyRule(open, 'glowBloom'), 'twilight', false)).toEqual(['bloom']);
    expect(eventsFor(applyRule(open, 'glowBloom'), 'twilight', true)).toEqual([]);
    const bloom = applyRule(open, 'glowBloom');
    expect(eventSeconds(bloom, 'bloom')).toBe(WHOLE_LEVEL);
    expect(eventSeconds(applyRule(open, 'baitBalls'), 'baitball')).toBe(SEA_EVENTS.baitball.seconds);
    expect(eventSeconds(base, 'bloom')).toBe(SEA_EVENTS.bloom.seconds);
    expect(eventStatus('bloom', WHOLE_LEVEL - 4)).toBe('Glow bloom');
    expect(eventStatus('baitball', 12)).toBe('Bait ball 0:12');
  });
});

describe('applyRule: every rule writes its fields', () => {
  const apply = (r: DailyRule): LevelDef => applyRule(base, r);

  it('is valid for all 19 rules, through the server’s JSON', () => {
    expect(DAILY_RULES).toHaveLength(19);
    for (const r of DAILY_RULES) {
      const l = apply(r);
      expect(l.daily?.rule).toBe(r);
      expect(() => parseDailyLevel(JSON.parse(JSON.stringify(l))), r).not.toThrow();
    }
  });

  it('builds every engine rule from fields: none is a bare label', () => {
    for (const r of DAILY_RULES.filter((x) => RULE_INFO[x].made === 'engine')) {
      const l = apply(r);
      const { daily: _a, ...rest } = l;
      const { daily: _b, ...orig } = base;
      expect(rest, r).not.toEqual(orig);
    }
  });

  it('writes the ten engine rules', () => {
    expect(apply('coldWater').modifiers.speed).toBe(COLD_SPEED);
    expect(apply('warmWater').modifiers.speed).toBe(WARM_SPEED);
    expect(COLD_SPEED).toBe(0.8);
    expect(WARM_SPEED).toBe(1.2);
    const swell = apply('winterSwell');
    expect(swell.modifiers.flip).toBe(true);
    expect(Math.abs(swell.modifiers.current ?? 0)).toBeGreaterThan(0);
    const murky = apply('murky');
    expect(murky.modifiers.dark).toBe(true);
    expect(murky.modifiers.sight).toBe(MURKY_SIGHT);
    expect(MURKY_SIGHT).toBe(2.2);
    expect(apply('frenzy').modifiers.frenzyHold).toBe(true);
    expect(apply('chili').modifiers.chili).toBe(CHILI_EVERY);
    expect(apply('baitBalls')).toMatchObject({ events: ['baitball'], eventGap: [30, 40] });
    expect(apply('glowBloom').events).toEqual(['bloom']);
    expect(apply('hunted')).toMatchObject({ events: ['prowler'], eventGap: [40, 50] });
    expect(apply('seabirds')).toMatchObject({ events: ['seabirds'], eventGap: [35, 45] });
    expect(RULE_EVENTS.hunted.eventGap).toEqual([40, 50]);
  });

  it('keeps the level’s other modifiers and leaves campaign levels untouched', () => {
    const rushed = { ...base, modifiers: { ...base.modifiers, timeLimit: 90 } };
    expect(applyRule(rushed, 'coldWater').modifiers.timeLimit).toBe(90);
    for (const r of DAILY_RULES.filter((x) => RULE_INFO[x].made === 'engine')) {
      expect(campaign.modifiers.speed).toBeUndefined();
      expect(campaign.modifiers.chili).toBeUndefined();
      expect(campaign.events).toBeUndefined();
      expect(apply(r)).not.toBe(base);
    }
  });

  it('rejects out-of-range new fields', () => {
    const bad = (m: Record<string, unknown>): unknown => JSON.parse(JSON.stringify({ ...base, modifiers: { ...base.modifiers, ...m } }));
    expect(() => parseDailyLevel(bad({ chili: 1 }))).toThrow();
    expect(() => parseDailyLevel(bad({ speed: 9 }))).toThrow();
    expect(() => parseDailyLevel(bad({ chili: 25 }))).not.toThrow();
  });
});
