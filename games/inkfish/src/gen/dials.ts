/**
 * The daily dive's dials as data (docs/inkfish-daily.md, "The dials",
 * "Season pools", "Guests", "Weekly rhythm", "Events"): which zones each
 * season has, which guests may swim where, each event's fixed dials, the
 * weekday's goal and rule kind, and which rules fit which zone. Pure.
 */
import { addDays, eventOn, type EventId, type Season } from '@16bitink/game-sdk';
import { RULE_INFO, type DailyRule, type EventFishId, type RuleKind } from '../levels/dailyRules';
import type { FoodId } from '../levels/foodFalls';
import type { PlayerFishId, ZoneId } from '../levels/types';
import { ZONE_INFO, ZONE_SKY } from '../levels/zones';

/** The five goals, all ranked by time. */
export const GOALS = ['grow', 'foodFall', 'marked', 'rush', 'giant'] as const;
export type GoalKind = (typeof GOALS)[number];

export const DEEP_ZONES: readonly ZoneId[] = ['twilight', 'midnight', 'abyss', 'trench'];
export const isDeep = (z: ZoneId): boolean => DEEP_ZONES.includes(z);

/** Northern meteorological seasons: the deep has none, so its four zones are in every pool. */
export const SEASON_ZONES: Readonly<Record<Season, readonly ZoneId[]>> = {
  winter: ['tidepool', 'kelp', 'wreck', ...DEEP_ZONES],
  spring: ['tidepool', 'seagrass', 'kelp', 'reef', ...DEEP_ZONES],
  summer: ['tidepool', 'seagrass', 'reef', 'wreck', 'dropoff', ...DEEP_ZONES],
  autumn: ['tidepool', 'kelp', 'wreck', 'dropoff', ...DEEP_ZONES],
};

export const chapterOfZone = (z: ZoneId): number => ZONE_INFO.find((c) => c.zone === z)!.id;
export const homeFish = (z: ZoneId): PlayerFishId => ZONE_INFO.find((c) => c.zone === z)!.player;
export const zoneOfFish = (f: PlayerFishId): ZoneId => ZONE_INFO.find((c) => c.player === f)!.zone;
/** Zones next to each other on the map (one chapter apart). */
export const neighbours = (a: ZoneId, b: ZoneId): boolean => Math.abs(chapterOfZone(a) - chapterOfZone(b)) <= 1;

/** Where each fish may guest ("Guests"). `lightsOnly`: only on a Lights Out day (the lanternfish rises at night). */
export const GUESTS: Readonly<Record<PlayerFishId, readonly { readonly zone: ZoneId; readonly lightsOnly?: boolean }[]>> = {
  inkling: [{ zone: 'seagrass' }, { zone: 'kelp' }],
  goby: [{ zone: 'tidepool' }, { zone: 'reef' }],
  perchfry: [{ zone: 'tidepool' }, { zone: 'wreck' }],
  butterfly: [{ zone: 'seagrass' }, { zone: 'wreck' }],
  tuna: [{ zone: 'reef' }, { zone: 'dropoff' }],
  mako: [{ zone: 'wreck' }, { zone: 'reef' }, { zone: 'twilight' }],
  lanternfish: [{ zone: 'dropoff', lightsOnly: true }, { zone: 'wreck', lightsOnly: true }, { zone: 'kelp', lightsOnly: true }, { zone: 'midnight' }],
  viperfish: [{ zone: 'twilight' }, { zone: 'abyss' }],
  loosejaw: [{ zone: 'midnight' }, { zone: 'trench' }],
  snailfish: [{ zone: 'abyss' }],
};

/** The guests that may swim in `zone` this season (in winter, only fish from winter zones). */
export function guestsFor(zone: ZoneId, season: Season, rule: DailyRule): PlayerFishId[] {
  const pool = SEASON_ZONES[season];
  return (Object.keys(GUESTS) as PlayerFishId[]).filter((f) => f !== homeFish(zone) && pool.includes(zoneOfFish(f))
    && GUESTS[f].some((g) => g.zone === zone && (!g.lightsOnly || rule === 'lightsOut')));
}

/** An event's fixed dials (docs/inkfish-daily.md, "Events"). `food` is the treat of a food fall. */
export interface EventPlan {
  readonly zone: ZoneId;
  readonly player: PlayerFishId;
  readonly skin?: EventFishId;
  readonly goal: GoalKind;
  readonly rule: DailyRule;
  readonly food?: FoodId | string;
}

/** Halloween's second day (Oct 31) goes to the midnight zone, murky. */
export const HALLOWEEN_SECOND: EventPlan = { zone: 'midnight', player: 'lanternfish', skin: 'spookfish', goal: 'grow', rule: 'murky' };

export const EVENT_PLANS: Readonly<Record<EventId, EventPlan>> = {
  christmasEve: { zone: 'tidepool', player: 'butterfly', skin: 'xmaswrasse', goal: 'foodFall', rule: 'coldWater', food: 'cookie' },
  christmas: { zone: 'kelp', player: 'butterfly', skin: 'xmaswrasse', goal: 'foodFall', rule: 'plenty', food: 'candycane' },
  boxingDay: { zone: 'wreck', player: 'butterfly', skin: 'xmaswrasse', goal: 'grow', rule: 'cleanWater' },
  newYearsEve: { zone: 'tidepool', player: 'lanternfish', goal: 'grow', rule: 'lightsOut' },
  // A school rush, not marked fish as the design table first had it: a race into the new year, and Saturday is marked.
  newYear: { zone: 'wreck', player: 'lanternfish', goal: 'rush', rule: 'frenzy' },
  // Not `plenty` as the design table first had it: Christmas Day is kelp with plenty, and rule 3 bars the pair within 60 days.
  lunarNewYear: { zone: 'kelp', player: 'perchfry', goal: 'foodFall', rule: 'frenzy', food: 'tangerine' },
  valentines: { zone: 'tidepool', player: 'perchfry', skin: 'valentinipuffer', goal: 'foodFall', rule: 'baitBalls', food: 'heartcandy' },
  wildlifeDay: { zone: 'reef', player: 'butterfly', goal: 'grow', rule: 'plenty' },
  stPatricks: { zone: 'kelp', player: 'perchfry', goal: 'foodFall', rule: 'frenzy', food: 'chocolatecoin' },
  easter: { zone: 'seagrass', player: 'goby', goal: 'foodFall', rule: 'plenty', food: 'chocolateegg' },
  earthDay: { zone: 'reef', player: 'butterfly', goal: 'grow', rule: 'cleanWater' },
  oceansDay: { zone: 'dropoff', player: 'mako', goal: 'grow', rule: 'baitBalls' },
  snakeDay: { zone: 'wreck', player: 'tuna', goal: 'grow', rule: 'bigFish' },
  catDay: { zone: 'reef', player: 'butterfly', goal: 'marked', rule: 'plenty' },
  halloween: { zone: 'twilight', player: 'lanternfish', skin: 'spookfish', goal: 'foodFall', rule: 'lightsOut', food: 'candy' },
  diwali: { zone: 'twilight', player: 'lanternfish', goal: 'grow', rule: 'glowBloom' },
};

/** Event days next to each other that are one festival: their fish is meant to stay (Christmas Eve to Boxing Day). */
export const FESTIVALS: readonly (readonly EventId[])[] = [['christmasEve', 'christmas', 'boxingDay']];
export const sameFestival = (a: EventId | null, b: EventId | null): boolean =>
  a !== null && b !== null && FESTIVALS.some((f) => f.includes(a) && f.includes(b));
/** Which festival an event belongs to (an index into FESTIVALS), or -1. */
export const festivalOf = (e: EventId | null): number => (e === null ? -1 : FESTIVALS.findIndex((f) => f.includes(e)));

/** 0 = Sunday. */
export function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/**
 * The goals a weekday may have ("Weekly rhythm"). Monday's warm-up may be a
 * food fall too: winter has 3 sunlit zones and five Mondays fall within 30
 * days, so grow-only Mondays would break variety rule 8 (zone and goal again
 * with an easy rule) every winter.
 */
/** An event day's goal, or null (Halloween's second day has its own plan). */
function eventGoal(date: string): GoalKind | null {
  const e = eventOn(date);
  if (!e) return null;
  return (e === 'halloween' && date.endsWith('-10-31') ? HALLOWEEN_SECOND : EVENT_PLANS[e]).goal;
}

/** Days ahead a food-fall event makes Tuesday give up its own food fall. */
const FOOD_FALL_AHEAD = 3;

/**
 * The goals a date may have: its weekday's, except that a Tuesday with a
 * food-fall event day in the 3 days after it races a school rush instead
 * (three food falls in four days feel like one dive).
 */
export function dayGoals(date: string): readonly GoalKind[] {
  const wd = weekdayOf(date);
  if (wd === 2 && Array.from({ length: FOOD_FALL_AHEAD }, (_, i) => eventGoal(addDays(date, i + 1))).includes('foodFall')) return ['rush'];
  return weekdayGoals(wd);
}

export function weekdayGoals(wd: number): readonly GoalKind[] {
  switch (wd) {
    case 1: return ['grow', 'foodFall'];
    case 2: return ['foodFall'];
    case 3: return ['grow', 'marked'];
    case 4: return ['rush'];
    case 5: return ['grow', 'foodFall', 'marked'];
    case 6: return ['marked'];
    default: return ['giant'];
  }
}

/**
 * The rule kinds a weekday may have: Friday hard, Saturday a spectacle, the
 * rest any (the week's mix decides). Monday's warm-up is never hard: easy,
 * or a spectacle when winter's three sunlit zones have used up their easy
 * days (variety rule 8 wants another kind for the same zone and goal within 30 days).
 */
export function weekdayKinds(wd: number): readonly RuleKind[] {
  if (wd === 1) return ['easy', 'spectacle'];
  if (wd === 5) return ['hard'];
  if (wd === 6) return ['spectacle'];
  return ['easy', 'hard', 'spectacle'];
}

/** Rules only some seasons have. */
export const SEASON_ONLY: Partial<Record<DailyRule, readonly Season[]>> = {
  coldWater: ['winter'], winterSwell: ['winter'], warmWater: ['summer'], murky: ['spring', 'autumn'], swarm: ['spring', 'summer'],
};
/** Rules a season leans to (twice as likely). */
export const SEASON_TILT: Partial<Record<DailyRule, readonly Season[]>> = {
  coldWater: ['winter'], winterSwell: ['winter'], lightsOut: ['winter'], warmWater: ['summer'], swarm: ['summer'], murky: ['autumn'],
};
/** Friday in winter: Cold Water is easy, so the cold's own hard rules. */
export const WINTER_FRIDAY: readonly DailyRule[] = ['winterSwell', 'lightsOut', 'oneLife'];

/** Dark days: a deep zone, or a rule that takes the light. */
export const isDarkDay = (zone: ZoneId, rule: DailyRule): boolean => isDeep(zone) || rule === 'lightsOut' || rule === 'murky';

/** What a zone offers a rule: its sky, hooks and an open-water hunter. */
export interface ZoneTraits {
  readonly sky: boolean;
  readonly hooks: boolean;
  readonly hunter: boolean;
}

/** Whether a rule can run in this zone, season and goal, on this weekday. */
export function ruleFits(rule: DailyRule, zone: ZoneId, t: ZoneTraits, season: Season, goal: GoalKind, wd: number): boolean {
  const only = SEASON_ONLY[rule];
  if (only && !only.includes(season)) return false;
  if (!weekdayKinds(wd).includes(RULE_INFO[rule].kind)) return false;
  if (rule === 'glowBloom' && !isDeep(zone)) return false;
  // Murky water over the deep's own dark would stack two darknesses.
  if (rule === 'murky' && isDeep(zone)) return false;
  if ((rule === 'hookStorm') && !t.hooks) return false;
  if ((rule === 'seabirds' || rule === 'winterSwell') && !ZONE_SKY[zone]) return false;
  if (rule === 'hunted' && !t.hunter) return false;
  if (wd === 5 && season === 'winter' && !WINTER_FRIDAY.includes(rule)) return false;
  // The giant is fought in the light on its day (the campaign always fights it in the dark); one life is no way to meet it.
  if (goal === 'giant' && (rule === 'lightsOut' || rule === 'murky' || rule === 'oneLife')) return false;
  // A rush's clock and a single life together are more than a Thursday asks.
  if (goal === 'rush' && rule === 'oneLife') return false;
  return true;
}
