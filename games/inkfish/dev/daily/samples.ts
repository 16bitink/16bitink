import { eventOn, seasonOf, type EventId } from '@16bitink/game-sdk';
import { INKFISH_FULL_CHAPTERS } from '../../content/paid';
import { applyRule, dailyId } from '../../src/levels/daily';
import type { DailyRule, EventFishId } from '../../src/levels/dailyRules';
import { DEMO_CHAPTER } from '../../src/levels/demo';
import type { FoodId } from '../../src/levels/foodFalls';
import type { DailyTomorrow, LevelDef, PlayerFishId, TwistId, ZoneId } from '../../src/levels/types';
import type { SeaEventId } from '../../src/logic/seaEvents';

/**
 * Hand-written daily dives for the dev harness, until the generator
 * (build step 5) freezes real ones: each is a campaign level recast as a
 * daily (index 0, the id of its date, the rule written in). One covers each
 * goal: a winter tide pool (grow), a deep food fall in the dark, a guest
 * fish after marked fish in the kelp, a school rush in the wreck, the
 * midnight giant, and Christmas Eve.
 */
export type Sample = (date: string, rule?: DailyRule) => LevelDef;

const CHAPTERS = [DEMO_CHAPTER, ...INKFISH_FULL_CHAPTERS];
/** A chapter's campaign level by zone and 0-based place: the daily's starting point. */
const base = (zone: ZoneId, index: number): LevelDef => {
  const level = CHAPTERS.find((c) => c.zone === zone)?.levels[index];
  if (!level) throw new Error(`no ${zone} level ${index + 1}`);
  return level;
};
/** Only goal twists carry over: the rule of the day replaces the campaign's rules. */
const GOALS: readonly TwistId[] = ['grow', 'collect', 'bounty', 'rush', 'boss'];

interface Dials {
  readonly name: string;
  readonly player: PlayerFishId;
  readonly rule: DailyRule;
  readonly skin?: EventFishId;
  readonly event?: EventId;
  readonly food?: FoodId;
  readonly events?: readonly SeaEventId[];
  readonly tomorrow: DailyTomorrow;
}

function compose(from: LevelDef, date: string, dials: Dials, rule?: DailyRule): LevelDef {
  const d = rule ? { ...dials, rule } : dials;
  const { timeLimit } = from.modifiers;
  const level: LevelDef = {
    ...from,
    id: dailyId(date), index: 0, name: d.name,
    twists: from.twists.some((t) => GOALS.includes(t)) ? from.twists.filter((t) => GOALS.includes(t)) : ['grow'],
    items: from.items.filter((i) => i !== 'chum'),
    modifiers: timeLimit ? { timeLimit } : {},
    ...(d.food ? { food: d.food } : {}),
    ...(d.events ? { events: d.events } : {}),
    daily: {
      date, player: d.player, rule: d.rule, season: seasonOf(date), number: from.chapter * 10,
      ...(d.skin ? { skin: d.skin } : {}), ...(d.event ? { event: d.event } : {}), tomorrow: d.tomorrow,
    },
  };
  return applyRule(level, d.rule);
}

/** Monday's warm-up: the tide pool in winter, the inkling, Plenty. */
export const winterPool: Sample = (date, rule) => compose(base('tidepool', 2), date, {
  name: 'Frost on the Rocks', player: 'inkling', rule: 'plenty',
  tomorrow: { zone: 'twilight', player: 'lanternfish', rule: 'lightsOut' },
}, rule);

/** Tuesday's food fall in the twilight zone, lights out. */
export const deepFall: Sample = (date, rule) => compose(base('twilight', 1), date, {
  name: 'Snow in the Dark', player: 'lanternfish', rule: 'lightsOut', events: ['bloom', 'baitball'],
  tomorrow: { zone: 'kelp', player: 'inkling', rule: 'current' },
}, rule);

/** Wednesday's guest: the inkling in the kelp forest, after marked fish in a strong current. */
export const guestKelp: Sample = (date, rule) => compose(base('kelp', 3), date, {
  name: 'Inkling in the Kelp', player: 'inkling', rule: 'current',
  tomorrow: { zone: 'wreck', player: 'tuna', rule: 'jellyBloom' },
}, rule);

/** Thursday's school rush in the wreck, a paid zone, thick with jellyfish. */
export const wreckRush: Sample = (date, rule) => compose(base('wreck', 4), date, {
  name: 'Rush Through the Hull', player: 'tuna', rule: 'jellyBloom',
  tomorrow: { zone: 'midnight', player: 'viperfish', rule: 'bigFish' },
}, rule);

/** Sunday's giant: the midnight zone's, on Big Fish Day. */
export const midnightGiant: Sample = (date, rule) => compose(base('midnight', 9), date, {
  name: 'The Midnight Giant', player: 'viperfish', rule: 'bigFish', events: ['jellies'],
  tomorrow: { zone: 'tidepool', player: 'inkling', rule: 'plenty' },
}, rule);

/** Christmas Eve in the tide pool: the Christmas wrasse (the butterflyfish until its skin is drawn), a food fall. */
export const christmasEve: Sample = (date, rule) => compose(base('tidepool', 1), date, {
  name: 'Christmas Eve', player: 'butterfly', skin: 'xmaswrasse', rule: 'coldWater', event: 'christmasEve', food: 'cookie',
  tomorrow: { zone: 'kelp', player: 'butterfly', skin: 'xmaswrasse', rule: 'plenty', event: 'christmas' },
}, rule);

/** The samples in the order the dev host hands them out (today first). */
export const SAMPLES: readonly { readonly key: string; readonly make: Sample }[] = [
  { key: 'winter', make: winterPool },
  { key: 'deep', make: deepFall },
  { key: 'guest', make: guestKelp },
  { key: 'paid', make: wreckRush },
  { key: 'giant', make: midnightGiant },
  { key: 'xmas', make: christmasEve },
];

/**
 * The sample for `date` when sample `first` is today's: today gets `first`, yesterday the next, and so on round the list.
 * Stamped for the date it's served for: its season is the date's, and its event is the date's (or none).
 */
export function sampleOn(date: string, today: string, first: number, rule?: DailyRule): LevelDef | null {
  const back = Math.round((Date.parse(today) - Date.parse(date)) / 86_400_000);
  if (back < 0) return null;
  const level = JSON.parse(JSON.stringify(SAMPLES[(first + back) % SAMPLES.length]!.make(date, rule))) as LevelDef;
  const { event: _, ...daily } = level.daily!;
  const event = eventOn(date);
  return { ...level, daily: { ...daily, season: seasonOf(date), ...(event ? { event } : {}) } };
}
