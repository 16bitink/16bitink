/**
 * One candidate dive for a plan (docs/inkfish-daily.md, "Generator" step 3):
 * the cast from the zone's full roster (a few species left out, weights
 * stirred), sizes from one of the chapter's levels 5–9 (the giant's own
 * level on a giant day), 1–2 of the zone's sea events, up to 2 helpful
 * items and 1 harmful, the goal written by the campaign's own twist code,
 * then the rule of the day. Pure: the rng decides everything.
 */
import { type Rng } from '../logic/rng';
import { ZONE_EVENTS, SEA_EVENTS, prowlerSpecies, type SeaEventId } from '../logic/seaEvents';
import { applyRule } from '../levels/daily';
import { ITEM_INFO, ITEM_IDS, MAX_BAD_ITEMS, MAX_GOOD_ITEMS, type ItemId } from '../levels/items';
import { SPECIES_INFO, type SpeciesInfo } from '../levels/species';
import { applyTwists } from '../levels/twists';
import type { LevelDef, SpawnEntry, SpeciesId, TwistId } from '../levels/types';
import { LEVELS_PER_CHAPTER, ZONE_SKY } from '../levels/zones';
import type { ZoneBook } from './book';
import type { GoalKind } from './dials';
import type { DayPlan } from './plan';
import { dayName } from './names';

/** A rush's clock while the bot plays (it's set from the bot's times afterwards). */
export const RUSH_PLACEHOLDER = 600;
const GOAL_TWIST: Readonly<Record<GoalKind, TwistId>> = { grow: 'grow', foodFall: 'collect', marked: 'bounty', rush: 'rush', giant: 'boss' };
/** The chapter levels a day's sizes come from (0-based: levels 5–9), and the giant's. */
const SIZE_LEVELS = [4, 5, 6, 7, 8] as const;
const GIANT_LEVEL = 9;
const ROSTER_LEVEL = 8;
/** At most this many of the zone's species sit a day out; at least this many others stay. */
const MAX_DROPPED = 2;
const MIN_OTHERS = 3;
const CAST_TRIES = 24;
export const MIN_CAST_CHANGE = 2;
/** Dragonflies are bugs as food: never in a daily. */
const NO_DAILY_EVENTS: readonly SeaEventId[] = ['hatch'];

/** The campaign's size growth across a chapter (generate.ts): predators get a little bigger level by level. */
const growthAt = (i: number): number => 1 + (i / (LEVELS_PER_CHAPTER - 1)) * 0.15 + (i === LEVELS_PER_CHAPTER - 1 ? 0.1 : 0);

const info = (s: SpeciesId): SpeciesInfo => SPECIES_INFO[s] as SpeciesInfo;
const isOpenHunter = (s: SpeciesId): boolean => info(s).hunter === true && !info(s).bottom && !info(s).giant;

export interface Candidate {
  readonly level: LevelDef;
  /** The starting cast: open-water species. */
  readonly cast: readonly SpeciesId[];
  /** Which chapter level (0-based) the sizes came from. */
  readonly sizeLevel: number;
}

function shuffle<T>(rng: Rng, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const castChange = (a: readonly string[], b: readonly string[]): number =>
  a.filter((x) => !b.includes(x)).length + b.filter((x) => !a.includes(x)).length;

/** Which of the roster's non-staple species come today: never all left out, a hunter kept, new enough against the same zone this week. */
function pickOthers(rng: Rng, others: readonly SpawnEntry[], recent: readonly (readonly string[])[], staple: SpeciesId): SpawnEntry[] {
  let best: SpawnEntry[] = [...others];
  let bestChange = -1;
  for (let t = 0; t < CAST_TRIES * 2; t++) {
    // A small roster can't change by 2 with one fish out: the second half of the tries may leave one more out.
    const [maxDrop, minOthers] = t < CAST_TRIES ? [MAX_DROPPED, MIN_OTHERS] : [MAX_DROPPED + 1, MIN_OTHERS - 1];
    const drop = Math.min(Math.floor(rng() * (maxDrop + 1)), Math.max(0, others.length - minOthers));
    const gone = new Set(shuffle(rng, others).slice(0, drop).map((s) => s.species));
    const kept = others.filter((s) => !gone.has(s.species));
    if (others.some((s) => isOpenHunter(s.species)) && !kept.some((s) => isOpenHunter(s.species))) continue;
    const cast = [staple, ...kept.map((s) => s.species)];
    const change = recent.length ? Math.min(...recent.map((r) => castChange(cast, r))) : Infinity;
    if (change >= MIN_CAST_CHANGE) return kept;
    if (change > bestChange) {
      best = kept;
      bestChange = change;
    }
  }
  return best;
}

/** The marked fish: a plain mid-size fish of the cast (no spines, not on the seabed), moved to second place where the goal reads it. */
function withMark(rng: Rng, spawns: readonly SpawnEntry[]): SpawnEntry[] {
  const [staple, ...rest] = spawns;
  const ok = rest.filter((s) => !info(s.species).spiky && !info(s.species).bottom && !info(s.species).giant);
  if (!staple || ok.length === 0) return [...spawns];
  const mark = ok[Math.floor(rng() * ok.length)]!;
  return [staple, mark, ...rest.filter((s) => s !== mark)];
}

/** The zone's sea events a day may name: no bugs, under the right sky, with hooks for a fleet and a hunter for a prowler. */
export function dayEvents(level: LevelDef, zone: ZoneBook): SeaEventId[] {
  const sky = ZONE_SKY[zone.zone];
  return ZONE_EVENTS[zone.zone].filter((id) => {
    if (NO_DAILY_EVENTS.includes(id)) return false;
    const w = SEA_EVENTS[id].waters;
    if ((w === 'sky' && !sky) || (w === 'deep' && sky)) return false;
    if (id === 'fleet') return level.hazards.hookEverySec > 0;
    if (id === 'prowler') return prowlerSpecies(level) !== null;
    if (id === 'riptide') return !level.modifiers.current;
    return true;
  });
}

/** Up to 2 helpful and 1 harmful kinds from every item the zone's last level has unlocked. Never chum (bait). */
function pickItems(rng: Rng, number: number, dark: boolean): ItemId[] {
  const usable = ITEM_IDS.filter((id) => id !== 'chum' && ITEM_INFO[id].debut <= number && (!ITEM_INFO[id].darkOnly || dark));
  const goods = shuffle(rng, usable.filter((id) => ITEM_INFO[id].good)).slice(0, 1 + Math.floor(rng() * MAX_GOOD_ITEMS));
  const bads = rng() < 0.5 ? shuffle(rng, usable.filter((id) => !ITEM_INFO[id].good)).slice(0, MAX_BAD_ITEMS) : [];
  return [...goods, ...bads];
}

/** The rule of the day written into the level: one call, so the generator follows the engine's rules as they grow. */
export const applyDayRule = applyRule;

/** A candidate for `plan`. `recentCasts`: the same zone's casts in the week around it (rule 9). */
export function compose(plan: DayPlan, zone: ZoneBook, rng: Rng, recentCasts: readonly (readonly string[])[] = [], seed?: string): Candidate {
  const giant = plan.goal === 'giant';
  const k = giant ? GIANT_LEVEL : SIZE_LEVELS[Math.floor(rng() * SIZE_LEVELS.length)]!;
  const sized = zone.levels[k]!;
  const plain = zone.levels[ROSTER_LEVEL]!;
  const [staple, ...others] = zone.roster;
  if (!staple) throw new Error(`${zone.zone} has no fish`);
  const grow = growthAt(k) / growthAt(ROSTER_LEVEL);
  const kept = pickOthers(rng, others, recentCasts, staple.species).map((s) => ({
    species: s.species,
    weight: Math.round(s.weight * (0.75 + rng() * 0.6) * 100) / 100,
    size: [Math.round(s.size[0] * grow), Math.round(s.size[1] * grow)] as const,
  }));
  const spawns = withMark(rng, [staple, ...kept]);
  const twistFactor = sized.twists.includes('rush') ? 1.4 : sized.twists.includes('survive') ? 1.1 : 1;
  const number = zone.chapter * LEVELS_PER_CHAPTER;
  // A glow stick only falls when the water is dark (Lights Out, Murky Water).
  const dark = plan.rule === 'lightsOut' || plan.rule === 'murky';
  const base: LevelDef = {
    id: `daily-${plan.date}`,
    chapter: zone.chapter,
    index: 0,
    name: dayName(plan),
    tiers: sized.tiers,
    playerSizes: sized.playerSizes,
    world: sized.world,
    spawns,
    maxFish: Math.round((sized.maxFish / twistFactor) * (0.9 + rng() * 0.2)),
    bottom: plain.bottom,
    maxCrawlers: sized.maxCrawlers,
    hazards: { jellyfish: Math.max(0, plain.hazards.jellyfish + Math.floor(rng() * 3) - 1), hookEverySec: plain.hazards.hookEverySec },
    items: pickItems(rng, number, dark),
    parTime: sized.parTime,
    twists: ['grow'],
    objective: { kind: 'grow' },
    modifiers: {},
    debuts: [],
    ...(seed ? { seed } : {}),
    daily: {
      date: plan.date, player: plan.player, ...(plan.skin ? { skin: plan.skin } : {}), rule: plan.rule, season: plan.season,
      ...(plan.event ? { event: plan.event } : {}), number,
    },
  };
  const goal = applyTwists(base, [GOAL_TWIST[plan.goal]], { index: k, boss: zone.boss });
  const timed: LevelDef = goal.modifiers.timeLimit ? { ...goal, modifiers: { ...goal.modifiers, timeLimit: RUSH_PLACEHOLDER } } : goal;
  const fed: LevelDef = plan.goal === 'foodFall' && plan.food ? { ...timed, food: plan.food } : timed;
  const pool = dayEvents(fed, zone);
  const events = shuffle(rng, pool).slice(0, Math.min(pool.length, 1 + Math.floor(rng() * 2)));
  const withEvents: LevelDef = events.length ? { ...fed, events } : fed;
  let level = applyDayRule(withEvents, plan.rule);
  // A current from the rule takes the riptide's place.
  if (level.modifiers.current && level.events?.includes('riptide')) {
    const rest = level.events.filter((e) => e !== 'riptide');
    const { events: _drop, ...without } = level;
    level = rest.length ? { ...level, events: rest } : without;
  }
  return { level, cast: spawns.map((s) => s.species), sizeLevel: k };
}

