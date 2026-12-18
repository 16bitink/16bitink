import { ITEM_INFO } from './items';
import { goalText, type LevelDescription } from './twists';
import { zoneInfo } from './zones';
import { RULE_INFO, ruleLine, type DailyRule, type EventFishId } from './dailyRules';
import type { LevelDef, PlayerFishId, SpawnEntry } from './types';
import { hashUnit } from '../logic/water';

/**
 * The daily dive's level helpers (docs/inkfish-daily.md): its id, the fish
 * it's played with, its food, the rule's line in the HUD, and the data
 * rules written into a level's fields (for the generator, build step 5).
 */

export const DAILY_PREFIX = 'daily-';

/** A daily's level id: `daily-YYYY-MM-DD`. */
export const dailyId = (date: string): string => `${DAILY_PREFIX}${date}`;

/** Whether a level id is a daily's (campaign saves never hold one). */
export const isDailyId = (id: string): boolean => id.startsWith(DAILY_PREFIX);

/** The fish you swim as: the daily's own (home or guest), else the chapter's. */
export function playerOf(level: LevelDef): PlayerFishId {
  return level.daily?.player ?? zoneInfo(level.chapter).player;
}

/**
 * Event fish skins that are drawn. Until one is (build step 4), its dive
 * shows the base fish (`daily.player`), whose stats and ability it wears anyway.
 */
export const DRAWN_SKINS: readonly EventFishId[] = ['xmaswrasse'];

/** The event fish's look to draw, or null for the base fish (none set, or not drawn yet). */
export function skinOf(level: LevelDef): EventFishId | null {
  const skin = level.daily?.skin;
  return skin && DRAWN_SKINS.includes(skin) ? skin : null;
}

/** How long the rule's line holds the HUD's goal line at the start of a dive, s. */
export const RULE_HUD_SECONDS = 5;

/** The HUD's goal line: the rule of the day for the first seconds of a daily, then the usual one. */
export function hudGoalLine(level: LevelDef, seconds: number, usual: string): string {
  const rule = level.daily?.rule;
  return rule && seconds < RULE_HUD_SECONDS ? ruleLine(rule) : usual;
}

/**
 * The intro card over a daily: the rule as its tag, the goal, and the items
 * that may sink. No tutorial notes ("New fish:", tips): the before card has
 * already said what the day is.
 */
export function describeDaily(level: LevelDef): LevelDescription {
  const rule = level.daily?.rule;
  const items = [...level.items]
    .sort((a, b) => Number(ITEM_INFO[b].good) - Number(ITEM_INFO[a].good))
    .map((id) => ({ id, name: ITEM_INFO[id].name, good: ITEM_INFO[id].good }));
  return { tag: rule ? ruleLine(rule) : 'Today’s dive', goal: goalText(level), notes: [], items };
}

const scale = (list: readonly SpawnEntry[], w: (s: SpawnEntry, i: number) => number): readonly SpawnEntry[] =>
  list.map((s, i) => ({ ...s, weight: s.weight * w(s, i) }));

/** The current's strength on a Strong Current day, world units per second (as the campaign's). */
const currentFor = (level: LevelDef): number => (hashUnit(level.seed ?? level.id, 3) < 0.5 ? 1 : -1) * (70 + level.chapter * 6);

/**
 * Writes a data rule's effect into the level's fields (the engine reads
 * them as it does on campaign levels), and sets `daily.rule`. Engine rules
 * only set the label here: applyRule adds their fields. Pure.
 */
export function applyDataRule(level: LevelDef, rule: DailyRule): LevelDef {
  const daily = level.daily ? { ...level.daily, rule } : undefined;
  const base: LevelDef = { ...level, ...(daily ? { daily } : {}) };
  if (RULE_INFO[rule].made !== 'data') return base;
  const full = level.playerSizes[level.playerSizes.length - 1]!;
  switch (rule) {
    case 'plenty':
      return { ...base, spawns: scale(level.spawns, (_, i) => (i === 0 ? 2 : 1)), maxFish: Math.round(level.maxFish * 1.3) };
    case 'cleanWater':
      return { ...base, items: level.items.filter((id) => ITEM_INFO[id].good) };
    case 'current':
      return { ...base, modifiers: { ...level.modifiers, current: currentFor(level) } };
    case 'lightsOut':
      return { ...base, modifiers: { ...level.modifiers, dark: true } };
    case 'oneLife':
      return { ...base, modifiers: { ...level.modifiers, lives: 1 }, spawns: scale(level.spawns, (_, i) => (i === 0 ? 1 : 1.3)) };
    case 'hookStorm':
      return { ...base, hazards: { ...level.hazards, hookEverySec: 4 } };
    case 'jellyBloom':
      return { ...base, hazards: { ...level.hazards, jellyfish: Math.round(level.hazards.jellyfish * 2 + 4) } };
    case 'bigFish':
      // Mid-size prey: anything but the staple that you can eat once grown.
      return { ...base, spawns: scale(level.spawns, (s, i) => (i === 0 ? 0.4 : s.size[1] < full ? 2 : 1)) };
    case 'swarm':
      return {
        ...base,
        spawns: level.spawns.map((s, i) => (i === 0 ? { ...s, weight: s.weight * 3, size: [s.size[0], s.size[0]] as const } : s)),
        tiers: level.tiers.map((t) => Math.round(t * 1.2)),
      };
    default:
      return base;
  }
}

/** The pace of Cold Water and Warm Water, as a multiple of every swimmer's usual speed. */
export const COLD_SPEED = 0.8;
export const WARM_SPEED = 1.2;
/** Murky Water's sight ring, as a multiple of the dark's usual one. */
export const MURKY_SIGHT = 2.2;
/** Hot Chili: a pepper sinks about this often, s. */
export const CHILI_EVERY = 25;
/** The waits between a rule's sea events, s [min, max] (Glow Bloom's is only the wait before the bloom lights up). */
export const RULE_EVENTS = {
  baitBalls: { events: ['baitball'], eventGap: [30, 40] },
  glowBloom: { events: ['bloom'], eventGap: [2, 3] },
  hunted: { events: ['prowler'], eventGap: [40, 50] },
  seabirds: { events: ['seabirds'], eventGap: [35, 45] },
} as const;

/** A Winter Swell's current: gentler than a Strong Current, since it never stops changing. */
const swellFor = (level: LevelDef): number => (hashUnit(level.seed ?? level.id, 3) < 0.5 ? 1 : -1) * (55 + level.chapter * 4);

/**
 * Writes any rule of the day into the level's fields: the data rules as
 * applyDataRule does, and the engine rules into the modifiers and event
 * fields the game reads (docs/inkfish-daily.md, "Level fields"). Every
 * rule leaves the level valid. Pure.
 */
export function applyRule(level: LevelDef, rule: DailyRule): LevelDef {
  const out = applyDataRule(level, rule);
  const m = out.modifiers;
  switch (rule) {
    case 'coldWater':
      return { ...out, modifiers: { ...m, speed: COLD_SPEED } };
    case 'warmWater':
      return { ...out, modifiers: { ...m, speed: WARM_SPEED } };
    case 'winterSwell':
      return { ...out, modifiers: { ...m, current: swellFor(level), flip: true } };
    case 'murky':
      return { ...out, modifiers: { ...m, dark: true, sight: MURKY_SIGHT } };
    case 'frenzy':
      return { ...out, modifiers: { ...m, frenzyHold: true } };
    case 'chili':
      return { ...out, modifiers: { ...m, chili: CHILI_EVERY } };
    case 'baitBalls':
    case 'glowBloom':
    case 'hunted':
    case 'seabirds': {
      const { events, eventGap } = RULE_EVENTS[rule];
      return { ...out, events: [...events], eventGap: [...eventGap] };
    }
    default:
      return out;
  }
}
