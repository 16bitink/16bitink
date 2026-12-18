import { describe, expect, it } from 'vitest';
import { INKFISH_FULL_CHAPTERS } from '../content/paid';
import { DEMO_CHAPTER } from '../src/levels/demo';
import { applyDataRule, DAILY_PREFIX, dailyId, describeDaily, hudGoalLine, playerOf, RULE_HUD_SECONDS, skinOf } from '../src/levels/daily';
import { DAILY_RULES, RULE_INFO, ruleLine, type DailyRule } from '../src/levels/dailyRules';
import { levelFood } from '../src/levels/foodFalls';
import { ITEM_INFO } from '../src/levels/items';
import { START_SIZE } from '../src/levels/generate';
import { levelNumber } from '../src/levels/twists';
import type { LevelDef } from '../src/levels/types';
import { parseChapters, parseDailyLevel } from '../src/levels/validate';
import { ZONE_SKY } from '../src/levels/zones';
import { createRng } from '../src/logic/rng';
import { eventGap, eventsFor } from '../src/logic/seaEvents';
import { loadSave, parseSaveValue, recordResult, SAVE_KEY, type SaveData } from '../src/logic/save';
import { Sightings } from '../src/scenes/game/sightings';

const DATE = '2026-12-21';
const kelp = INKFISH_FULL_CHAPTERS.find((c) => c.zone === 'kelp')!;

/** A daily dive built from a campaign level, as the generator will (JSON round trip: it comes from the server). */
function dive(over: Partial<LevelDef> = {}, base: LevelDef = DEMO_CHAPTER.levels[5]!): LevelDef {
  const level: LevelDef = {
    ...base, id: dailyId(DATE), index: 0, name: 'Cold Snap', items: base.items.filter((i) => i !== 'chum'),
    daily: { date: DATE, player: 'inkling', rule: 'plenty', season: 'winter', number: base.chapter * 10, tomorrow: { zone: 'kelp', player: 'perchfry', rule: 'current' } },
    ...over,
  };
  return JSON.parse(JSON.stringify(level)) as LevelDef;
}
const withDaily = (d: Partial<NonNullable<LevelDef['daily']>>): LevelDef => dive({ daily: { ...dive().daily!, ...d } as LevelDef['daily'] });
const raw = (over: Record<string, unknown>): unknown => ({ ...JSON.parse(JSON.stringify(dive())), ...over });

describe('daily level fields: the validator', () => {
  it('accepts a daily dive, and a paid zone’s one', () => {
    expect(parseDailyLevel(dive()).daily?.rule).toBe('plenty');
    const deep = dive({}, kelp.levels[6]!);
    expect(parseDailyLevel(deep).chapter).toBe(kelp.id);
  });

  it('accepts every new field when it is well formed', () => {
    const l = dive({
      events: ['baitball', 'prowler'], eventGap: [30, 40], food: 'snow', seed: 'redo-2',
      modifiers: { speed: 0.8, flip: true, sight: 2.2, frenzyHold: true },
      daily: { ...dive().daily!, skin: 'xmaswrasse', event: 'christmasEve' },
    });
    expect(() => parseDailyLevel(l)).not.toThrow();
  });

  it('rejects an unknown rule, skin, food, event, sea event or fish', () => {
    expect(() => parseDailyLevel(withDaily({ rule: 'lava' as DailyRule }))).toThrow();
    expect(() => parseDailyLevel(withDaily({ skin: 'goldfish' as never }))).toThrow();
    expect(() => parseDailyLevel(withDaily({ event: 'bastilleDay' as never }))).toThrow();
    expect(() => parseDailyLevel(withDaily({ player: 'shark' as never }))).toThrow();
    expect(() => parseDailyLevel(withDaily({ season: 'monsoon' as never }))).toThrow();
    expect(() => parseDailyLevel(dive({ food: 'fudge' as never }))).toThrow();
    expect(() => parseDailyLevel(dive({ events: ['tsunami' as never] }))).toThrow();
    expect(() => parseDailyLevel(withDaily({ tomorrow: { zone: 'moon' as never, player: 'goby', rule: 'plenty' } }))).toThrow();
    expect(() => parseDailyLevel(withDaily({ tomorrow: { zone: 'reef', player: 'goby', rule: 'nope' as never } }))).toThrow();
  });

  it('rejects malformed values', () => {
    expect(() => parseDailyLevel(dive({ events: [] }))).toThrow();
    expect(() => parseDailyLevel(dive({ events: ['bloom', 'bloom'] }))).toThrow();
    expect(() => parseDailyLevel(dive({ eventGap: [40, 30] }))).toThrow();
    expect(() => parseDailyLevel(dive({ eventGap: [0, 30] }))).toThrow();
    expect(() => parseDailyLevel(dive({ seed: '' }))).toThrow();
    expect(() => parseDailyLevel(raw({ seed: 7 }))).toThrow();
    expect(() => parseDailyLevel(dive({ modifiers: { speed: 0 } }))).toThrow();
    expect(() => parseDailyLevel(dive({ modifiers: { sight: -1 } }))).toThrow();
    expect(() => parseDailyLevel(raw({ modifiers: { flip: 'yes' } }))).toThrow();
    expect(() => parseDailyLevel(raw({ modifiers: { frenzyHold: 1 } }))).toThrow();
    expect(() => parseDailyLevel(withDaily({ number: 0 }))).toThrow();
    expect(() => parseDailyLevel(withDaily({ number: 101 }))).toThrow();
    expect(() => parseDailyLevel(withDaily({ number: 4.5 }))).toThrow();
    expect(() => parseDailyLevel(withDaily({ date: '2026-02-30' }))).toThrow();
    expect(() => parseDailyLevel(null)).toThrow();
    expect(() => parseDailyLevel('daily')).toThrow();
  });

  it('rejects a dive that is not its date’s, has no daily block, or sits in no zone', () => {
    expect(() => parseDailyLevel(withDaily({ date: '2026-12-22' }))).toThrow(/came as/);
    expect(() => parseDailyLevel(dive({ daily: undefined }))).toThrow(/no daily/);
    expect(() => parseDailyLevel(dive({ chapter: 11 }))).toThrow();
    expect(() => parseDailyLevel(dive({ index: 3 }))).toThrow();
  });

  it('rejects a dive that starts the fish big, or drops fishing bait', () => {
    const sizes = dive().playerSizes;
    expect(sizes[0]).toBe(START_SIZE);
    expect(() => parseDailyLevel(dive({ playerSizes: [START_SIZE + 6, ...sizes.slice(1)] }))).toThrow(/starts small/);
    expect(() => parseDailyLevel(dive({ items: ['can', 'chum'] }))).toThrow(/bait/);
  });

  it('keeps every campaign chapter valid', () => {
    expect(() => parseChapters(JSON.parse(JSON.stringify([DEMO_CHAPTER, ...INKFISH_FULL_CHAPTERS])))).not.toThrow();
  });
});

describe('daily level fields: what the engine reads', () => {
  it('plays the daily’s fish and stands in its number for the level number', () => {
    const l = withDaily({ player: 'mako', number: 37 });
    expect(playerOf(l)).toBe('mako');
    expect(levelNumber(l)).toBe(37);
    expect(playerOf(DEMO_CHAPTER.levels[3]!)).toBe('inkling');
    expect(levelNumber(DEMO_CHAPTER.levels[3]!)).toBe(4);
  });

  it('wears a drawn event skin, and shows the base fish for one not drawn yet', () => {
    expect(skinOf(withDaily({ skin: 'xmaswrasse' }))).toBe('xmaswrasse');
    expect(skinOf(withDaily({ skin: 'spookfish' }))).toBeNull();
    expect(skinOf(withDaily({}))).toBeNull();
  });

  it('drops the level’s own food in a food fall, else the zone’s', () => {
    expect(levelFood(dive({ food: 'snow' })).id).toBe('snow');
    expect(levelFood(dive()).id).toBe('bread');
  });

  it('names its own sea events (the giant’s too), still only ones that fit', () => {
    const l = dive({ events: ['baitball', 'bloom'] });
    expect(eventsFor(l, 'tidepool', ZONE_SKY.tidepool)).toEqual(['baitball']);
    const boss = dive({ events: ['prowler'] }, DEMO_CHAPTER.levels[9]!);
    expect(eventsFor(boss, 'tidepool', true)).toEqual(['prowler']);
  });

  it('waits its own gap between sea events', () => {
    const rng = createRng(4);
    for (let i = 0; i < 20; i++) {
      const s = eventGap(rng, i === 0, [30, 40]);
      expect(s).toBeGreaterThanOrEqual(30);
      expect(s).toBeLessThanOrEqual(40);
    }
  });

  it('shows the rule’s line in the HUD’s goal line for the first seconds only', () => {
    const l = dive();
    expect(hudGoalLine(l, 0, 'Grow')).toBe('Plenty: twice the small fish');
    expect(hudGoalLine(l, RULE_HUD_SECONDS - 0.1, 'Grow')).toBe(ruleLine('plenty'));
    expect(hudGoalLine(l, RULE_HUD_SECONDS, 'Grow')).toBe('Grow');
    expect(hudGoalLine(DEMO_CHAPTER.levels[2]!, 0, 'Grow')).toBe('Grow');
  });

  it('gives a daily’s intro card the rule, the goal and the items, and no tutorial notes', () => {
    const l = dive({}, DEMO_CHAPTER.levels[1]!);
    expect(DEMO_CHAPTER.levels[1]!.debuts.length).toBeGreaterThan(0);
    const d = describeDaily(l);
    expect(d.tag).toBe(ruleLine('plenty'));
    expect(d.notes).toEqual([]);
    expect(d.goal.length).toBeGreaterThan(0);
    expect(d.items.map((i) => i.id).sort()).toEqual([...l.items].sort());
  });
});

describe('rules of the day', () => {
  it('has a line and a kind for every rule, the line starting with its name', () => {
    for (const r of DAILY_RULES) {
      const info = RULE_INFO[r];
      expect(info.line.startsWith(`${info.name}: `), r).toBe(true);
      expect(['easy', 'hard', 'spectacle']).toContain(info.kind);
    }
    expect(DAILY_RULES).toHaveLength(19);
  });

  it('matches the design’s kinds and data rules', () => {
    const of = (kind: string): string[] => DAILY_RULES.filter((r) => RULE_INFO[r].kind === kind);
    expect(of('easy').sort()).toEqual(['baitBalls', 'cleanWater', 'coldWater', 'frenzy', 'glowBloom', 'plenty']);
    expect(of('spectacle').sort()).toEqual(['bigFish', 'chili', 'seabirds', 'swarm']);
    expect(DAILY_RULES.filter((r) => RULE_INFO[r].made === 'data').sort())
      .toEqual(['bigFish', 'cleanWater', 'current', 'hookStorm', 'jellyBloom', 'lightsOut', 'oneLife', 'plenty', 'swarm']);
  });

  const base = dive({ items: ['can', 'bag', 'battery'] }, DEMO_CHAPTER.levels[6]!);
  const apply = (r: DailyRule): LevelDef => applyDataRule(base, r);

  it('labels the day with its rule, and leaves the level valid', () => {
    for (const r of DAILY_RULES) {
      const l = apply(r);
      expect(l.daily?.rule).toBe(r);
      expect(() => parseDailyLevel(JSON.parse(JSON.stringify(l))), r).not.toThrow();
    }
  });

  it('writes the data rules into the fields the engine already reads', () => {
    expect(apply('plenty').spawns[0]!.weight).toBe(base.spawns[0]!.weight * 2);
    expect(apply('plenty').maxFish).toBe(Math.round(base.maxFish * 1.3));
    expect(apply('cleanWater').items.every((i) => ITEM_INFO[i].good)).toBe(true);
    expect(apply('cleanWater').items).toEqual(['can', 'battery']);
    expect(Math.abs(apply('current').modifiers.current ?? 0)).toBeGreaterThan(0);
    expect(apply('lightsOut').modifiers.dark).toBe(true);
    expect(apply('oneLife').modifiers.lives).toBe(1);
    expect(apply('oneLife').spawns[1]!.weight).toBeCloseTo(base.spawns[1]!.weight * 1.3);
    expect(apply('hookStorm').hazards.hookEverySec).toBe(4);
    expect(apply('jellyBloom').hazards.jellyfish).toBe(Math.round(base.hazards.jellyfish * 2 + 4));
    expect(apply('bigFish').spawns[0]!.weight).toBeCloseTo(base.spawns[0]!.weight * 0.4);
    const swarm = apply('swarm');
    expect(swarm.spawns[0]!.weight).toBe(base.spawns[0]!.weight * 3);
    expect(swarm.spawns[0]!.size[0]).toBe(swarm.spawns[0]!.size[1]);
    expect(swarm.tiers.at(-1)).toBe(Math.round(base.tiers.at(-1)! * 1.2));
  });

  it('leaves the fields alone for the engine rules (step 3 builds them)', () => {
    for (const r of DAILY_RULES.filter((x) => RULE_INFO[x].made === 'engine')) {
      const { daily: _a, ...l } = apply(r);
      const { daily: _b, ...b } = base;
      expect(l, r).toEqual(b);
    }
  });

  it('never starts the fish bigger', () => {
    for (const r of DAILY_RULES) expect(apply(r).playerSizes[0]).toBe(START_SIZE);
  });
});

describe('a daily and the campaign save', () => {
  const save: SaveData = { version: 1, levels: { 'first-doodle': { bestScore: 10, blots: 2 } }, seen: ['minnow'] };

  it('never writes campaign progress', () => {
    expect(recordResult(save, dailyId(DATE), 999, 3)).toBe(save);
    expect(recordResult(save, 'margin-notes', 50, 1).levels['margin-notes']).toEqual({ bestScore: 50, blots: 1 });
    expect(DAILY_PREFIX).toBe('daily-');
  });

  it('drops a daily’s record from a saved copy', () => {
    const parsed = parseSaveValue({ ...save, levels: { ...save.levels, [dailyId(DATE)]: { bestScore: 1, blots: 1 } } });
    expect(Object.keys(parsed.levels)).toEqual(['first-doodle']);
  });

  it('ticks the Fish guide for the species met in a daily, paid zones’ too', () => {
    const store = new Map<string, string>([[SAVE_KEY, JSON.stringify(save)]]);
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    const met = new Sightings({ storage }, ['perchfry']);
    const view = { contains: () => true } as never;
    met.look(1000, view, () => [{ x: 0, y: 0, id: 'lingcod' }, { x: 0, y: 0, id: 'urchin' }]);
    met.save();
    const after = loadSave(storage);
    expect(after.seen).toEqual(expect.arrayContaining(['minnow', 'perchfry', 'lingcod', 'urchin']));
    expect(after.levels).toEqual(save.levels);
  });
});

describe('the daily’s words', async () => {
  const t = await import('../src/daily/text');
  const { checkFits } = await import('../src/daily/client');

  it('ranks by time: faster than N% on a win, how many divers on a loss', () => {
    expect(t.standingLine({ players: 40, clearBetterThan: 72 }, true, true)).toBe('Faster than 72% of today’s divers');
    expect(t.standingLine({ players: 40, clearBetterThan: 72 }, false, true)).toBe('40 divers today');
    expect(t.standingLine({ players: 1 }, true, false)).toBe('1 diver that day');
    expect(t.standingLine({ players: 5, clearBetterThan: 400 }, true, true)).toBe('Faster than 100% of today’s divers');
  });

  it('counts days played, with a new guide cover at a milestone, and never a streak', () => {
    expect(t.daysLine(6, 6)).toBe('6 days played');
    expect(t.daysLine(7, 6)).toBe('7 days played: a new guide cover!');
    expect(t.daysLine(7, 7)).toBe('7 days played');
    const words = [t.daysLine(1, 0), t.standingLine({ players: 3 }, false, true), t.eventTeaser('2026-12-20') ?? ''].join(' ').toLowerCase();
    expect(words).not.toMatch(/streak|don.t miss|lose your/);
  });

  it('says a paid zone is a chapter of the full game', () => {
    expect(t.paidLine('kelp')).toBe('The Kelp Forest is chapter 3 of the full game');
    expect(t.paidLine('dropoff')).toBe('The Drop-off is chapter 6 of the full game');
    expect(t.paidLine('tidepool')).toBeNull();
  });

  it('teases an event a week ahead, with its fish', () => {
    expect(t.eventTeaser('2026-12-18')).toBe('Christmas Eve Dive in 6 days: the Christmas wrasse');
    expect(t.eventTeaser('2026-12-23')).toBe('Christmas Eve Dive tomorrow: the Christmas wrasse');
    expect(t.eventTeaser('2026-12-01')).toBeNull();
  });

  it('times the challenge and the next dive', () => {
    expect(t.clock(84)).toBe('1:24');
    expect(t.challengeLine(93, true, 84)).toBe('You beat your friend’s time by 9 s!');
    expect(t.challengeLine(93, false, 84)).toBeNull();
    expect(t.hoursLeft((7 * 60 + 12) * 60_000)).toBe('7 h 12 min');
    expect(t.hoursLeft(5 * 60_000)).toBe('5 min');
  });

  it('refuses a dive that isn’t its date’s, season’s or event’s', () => {
    expect(() => checkFits(dive(), DATE)).not.toThrow();
    expect(() => checkFits(dive(), '2026-12-22')).toThrow();
    expect(() => checkFits(withDaily({ season: 'summer' }), DATE)).toThrow();
    expect(() => checkFits(withDaily({ event: 'christmas' }), DATE)).toThrow();
    const eve = dive({ id: dailyId('2026-12-24'), daily: { ...dive().daily!, date: '2026-12-24' } });
    expect(() => checkFits(eve, '2026-12-24')).toThrow(/missing its christmasEve/);
  });
});

describe('the dev harness’s sample dives', async () => {
  const { SAMPLES, sampleOn } = await import('../dev/daily/samples');
  const { checkFits } = await import('../src/daily/client');

  it('are valid dives that fit any date, covering every goal', () => {
    const kinds = new Set<string>();
    for (const date of ['2026-12-21', '2026-12-24', '2026-12-25', '2027-01-01', '2027-06-08', '2027-08-20']) {
      SAMPLES.forEach((_, i) => {
        const level = parseDailyLevel(sampleOn(date, date, i));
        expect(() => checkFits(level, date)).not.toThrow();
        kinds.add(level.modifiers.timeLimit ? 'rush' : level.objective.kind);
      });
    }
    expect([...kinds].sort()).toEqual(['boss', 'bounty', 'collect', 'grow', 'rush']);
  });
});

describe('treats', () => {
  it('accepts every treat as a daily’s food', () => {
    for (const food of ['cookie', 'candycane', 'tangerine', 'heartcandy'] as const) {
      expect(() => parseDailyLevel(dive({ food }))).not.toThrow();
    }
  });
});
