import { EVENT_IDS, isDate, SEASONS } from '@16bitink/game-sdk';
import { ITEM_IDS, MAX_ITEMS_PER_LEVEL, type ItemId } from './items';
import type { Chapter, LevelDef, PlayerFishId, SpeciesId, TwistId, ZoneId } from './types';
import { ALL_SPECIES } from './species';
import { LEVELS_PER_CHAPTER, PLAYER_FISH, ZONE_IDS } from './zones';
import { ALL_FOOD_IDS } from './foodFalls';
import { isDailyRule, isEventFish } from './dailyRules';
import { START_SIZE } from './generate';
import { dailyId } from './daily';
import { SEA_EVENTS } from '../logic/seaEvents';

const SPECIES: readonly SpeciesId[] = ALL_SPECIES;
const TWISTS: readonly TwistId[] = ['grow', 'collect', 'current', 'bounty', 'rush', 'storm', 'dark', 'survive', 'boss'];

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const MIN_STAGES = 2;
const MAX_STAGES = 8;
const isStages = (v: unknown): v is number[] =>
  Array.isArray(v) && v.length >= MIN_STAGES && v.length <= MAX_STAGES && v.every(isNum);

const isPos = (v: unknown): v is number => isNum(v) && v > 0;
const ascending = (t: readonly number[]): boolean => t.every((x, i) => i === 0 || x > t[i - 1]!);

function hasSaneRanges(l: LevelDef): boolean {
  return (
    l.tiers.every(isPos) && ascending(l.tiers) &&
    l.playerSizes.every(isPos) && ascending(l.playerSizes) &&
    isPos(l.world.width) && isPos(l.world.height) && isPos(l.maxFish) && isPos(l.parTime) &&
    l.hazards.jellyfish >= 0 && l.hazards.hookEverySec >= 0 &&
    [...l.spawns, ...l.bottom].every((s) => s.weight > 0 && s.size[0] > 0 && s.size[0] <= s.size[1]) &&
    l.maxCrawlers >= 0
  );
}

function isLevel(v: unknown): v is LevelDef {
  return hasShape(v) && hasSaneRanges(v) && hasValidTwists(v) && hasValidExtras(v);
}

const SEA_EVENT_IDS = Object.keys(SEA_EVENTS);
const isBool = (v: unknown): boolean => typeof v === 'boolean';
const inRange = (lo: number, hi: number) => (v: unknown): boolean => isNum(v) && v >= lo && v <= hi;
/** Longest wait between sea events a level may ask for, s. */
const MAX_EVENT_GAP = 600;
const MAX_SEED = 64;

/** The optional fields a daily brings (docs/inkfish-daily.md, "Level fields"): each is checked when present. */
function hasValidExtras(l: LevelDef): boolean {
  const m = l.modifiers as unknown as Record<string, unknown>;
  const events = l.events as unknown;
  const gap = l.eventGap as unknown;
  const eventsOk = optional(events, (e) => Array.isArray(e) && e.length >= 1 && e.length <= SEA_EVENT_IDS.length &&
    e.every((id) => SEA_EVENT_IDS.includes(id as string)) && new Set(e).size === e.length);
  const gapOk = optional(gap, (g) => Array.isArray(g) && g.length === 2 && g.every(inRange(1, MAX_EVENT_GAP)) && (g as number[])[0]! <= (g as number[])[1]!);
  return eventsOk && gapOk &&
    optional(l.food, (f) => ALL_FOOD_IDS.includes(f as never)) &&
    optional(l.seed, (s) => typeof s === 'string' && s.length > 0 && s.length <= MAX_SEED) &&
    optional(m.speed, inRange(0.3, 3)) && optional(m.flip, isBool) && optional(m.sight, inRange(0.5, 5)) && optional(m.frenzyHold, isBool) && optional(m.chili, inRange(5, 300)) &&
    optional(l.daily, isDailyInfo);
}

const LAST_LEVEL = ZONE_IDS.length * LEVELS_PER_CHAPTER;
const isEventId = (v: unknown): boolean => (EVENT_IDS as readonly unknown[]).includes(v);

function isTomorrow(v: unknown): boolean {
  if (typeof v !== 'object' || v === null) return false;
  const t = v as Record<string, unknown>;
  return ZONE_IDS.includes(t.zone as ZoneId) && PLAYER_FISH.includes(t.player as PlayerFishId) && isDailyRule(t.rule) &&
    optional(t.skin, isEventFish) && optional(t.event, isEventId);
}

function isDailyInfo(v: unknown): boolean {
  if (typeof v !== 'object' || v === null) return false;
  const d = v as Record<string, unknown>;
  return isDate(d.date) && PLAYER_FISH.includes(d.player as PlayerFishId) && isDailyRule(d.rule) &&
    (SEASONS as readonly unknown[]).includes(d.season) && optional(d.skin, isEventFish) && optional(d.event, isEventId) &&
    Number.isInteger(d.number) && (d.number as number) >= 1 && (d.number as number) <= LAST_LEVEL && optional(d.tomorrow, isTomorrow);
}

/** Longest name a daily's cards have room for. */
const MAX_DAILY_NAME = 48;

/**
 * Validates a daily dive from the server (untrusted JSON) before the game
 * plays it: a whole level plus its `daily` block, set in a real chapter's
 * zone, starting small (START_SIZE, as every dive does), with no fishing bait
 * among its items. Throws with the reason.
 */
export function parseDailyLevel(data: unknown): LevelDef {
  if (!isLevel(data)) throw new Error('The daily dive is malformed');
  const l = data;
  const daily = l.daily;
  if (!daily) throw new Error('The daily dive has no daily block');
  if (l.id !== dailyId(daily.date)) throw new Error(`The daily for ${daily.date} came as ${l.id}`);
  if (!Number.isInteger(l.chapter) || l.chapter < 1 || l.chapter > ZONE_IDS.length || l.index !== 0) throw new Error('The daily dive is in no zone');
  if (l.playerSizes[0] !== START_SIZE) throw new Error('A daily dive starts small');
  if (l.items.includes('chum')) throw new Error('No bait in a daily');
  if (l.name.length === 0 || l.name.length > MAX_DAILY_NAME) throw new Error('The daily dive’s name is malformed');
  return l;
}

const optional = (v: unknown, ok: (x: unknown) => boolean): boolean => v === undefined || ok(v);

function hasValidTwists(l: LevelDef): boolean {
  const o = l.objective as unknown as Record<string, unknown> | undefined;
  const m = l.modifiers as unknown as Record<string, unknown> | undefined;
  if (!Array.isArray(l.twists) || l.twists.length === 0 || !l.twists.every((t) => TWISTS.includes(t))) return false;
  if (typeof o !== 'object' || o === null || typeof m !== 'object' || m === null) return false;
  const objectiveOk =
    o.kind === 'grow' ||
    (o.kind === 'collect' && isPos(o.count)) ||
    (o.kind === 'boss' && SPECIES.includes(o.species as SpeciesId) && isPos(o.size)) ||
    (o.kind === 'bounty' && isPos(o.count) && SPECIES.includes(o.species as SpeciesId) &&
      Array.isArray(o.size) && o.size.length === 2 && o.size.every(isPos) && (o.size as number[])[0]! <= (o.size as number[])[1]!);
  const debutsOk = Array.isArray(l.debuts) && l.debuts.every((d) => SPECIES.includes(d));
  return objectiveOk && debutsOk && optional(m.timeLimit, isPos) && optional(m.current, isNum) && optional(m.dark, (d) => typeof d === 'boolean') &&
    optional(m.lives, (n) => isPos(n) && Number.isInteger(n));
}

function isSpawn(s: Record<string, unknown>): boolean {
  return SPECIES.includes(s?.species as SpeciesId) && isNum(s?.weight) &&
    Array.isArray(s?.size) && s.size.length === 2 && s.size.every(isNum);
}

function hasShape(v: unknown): v is LevelDef {
  if (typeof v !== 'object' || v === null) return false;
  const l = v as Record<string, unknown>;
  const world = l.world as Record<string, unknown> | undefined;
  const hazards = l.hazards as Record<string, unknown> | undefined;
  return (
    typeof l.id === 'string' && typeof l.name === 'string' && isNum(l.chapter) && Number.isInteger(l.index) && (l.index as number) >= 0 &&
    isStages(l.tiers) && isStages(l.playerSizes) && (l.tiers as number[]).length === (l.playerSizes as number[]).length &&
    isNum(world?.width) && isNum(world?.height) &&
    isNum(hazards?.jellyfish) && isNum(hazards?.hookEverySec) &&
    isNum(l.maxFish) && isNum(l.parTime) &&
    Array.isArray(l.items) && l.items.length <= MAX_ITEMS_PER_LEVEL && l.items.every((p) => ITEM_IDS.includes(p as ItemId)) &&
    Array.isArray(l.spawns) && l.spawns.length > 0 && l.spawns.every(isSpawn) &&
    Array.isArray(l.bottom) && l.bottom.every(isSpawn) && isNum(l.maxCrawlers)
  );
}

/** Validates chapters fetched from the server before the game trusts them. */
export function parseChapters(data: unknown): Chapter[] {
  if (!Array.isArray(data)) throw new Error('Expected an array of chapters');
  return data.map((c, i) => {
    const ch = c as Record<string, unknown>;
    const depth = ch?.depth;
    const d = Array.isArray(depth) && depth.length === 2 && depth.every(isNum) ? (depth as [number, number]) : null;
    const validDepth = d !== null && d[0] >= 0 && d[0] < d[1];
    if (!isNum(ch?.id) || typeof ch.name !== 'string' || !Array.isArray(ch.levels) ||
      !ZONE_IDS.includes(ch.zone as ZoneId) || !PLAYER_FISH.includes(ch.player as PlayerFishId) || !validDepth) {
      throw new Error(`Chapter ${i} is malformed`);
    }
    const bad = ch.levels.findIndex((l) => !isLevel(l));
    if (bad >= 0) throw new Error(`Chapter ${ch.id} level ${bad} is malformed`);
    return {
      id: ch.id, name: ch.name, zone: ch.zone as ZoneId, player: ch.player as PlayerFishId,
      depth: d, levels: ch.levels as LevelDef[],
    };
  });
}
