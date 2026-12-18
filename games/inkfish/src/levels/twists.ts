import { ITEM_INFO, type ItemId } from './items';
import { levelFood } from './foodFalls';
import { giantName, SPECIES_INFO, type SpeciesInfo } from './species';
import { COVER_DEBUT, ZONE_COVER } from './cover';
import { LEVELS_PER_CHAPTER, zoneInfo } from './zones';
import type { LevelDef, Modifiers, Objective, SpawnEntry, SpeciesId, TwistId } from './types';
import { ABILITY_KEY, INK_DEBUT } from '../logic/abilities';

/**
 * Every chapter runs the same arc so new rules arrive one at a time:
 * a plain opener, one level per twist, a remix of two, then a giant.
 * The dark is the hardest twist, so it comes last: on its own right before
 * the giant, then again for the giant itself, hunted in the dark.
 * Slot 8 (the remix) is picked per chapter so no two chapters repeat it.
 */
const ARC: readonly (TwistId | 'remix' | 'finale')[] = ['grow', 'collect', 'current', 'bounty', 'rush', 'storm', 'survive', 'remix', 'dark', 'finale'];
const FINALE: readonly TwistId[] = ['boss', 'dark'];

/** Two twists paired, one per chapter, in order. Never the dark: that has its own level right after. */
const REMIXES: readonly (readonly [TwistId, TwistId])[] = [
  ['collect', 'current'], ['bounty', 'current'], ['survive', 'storm'], ['rush', 'current'], ['collect', 'storm'],
  ['bounty', 'storm'], ['collect', 'survive'], ['bounty', 'survive'], ['rush', 'storm'], ['rush', 'survive'],
];

export function twistsFor(chapter: number, index: number): readonly TwistId[] {
  const slot = ARC[index % ARC.length]!;
  if (slot === 'remix') return REMIXES[(chapter - 1) % REMIXES.length]!;
  return slot === 'finale' ? FINALE : [slot];
}

/** Twists that only add a rule; the rest decide the goal. */
const RULES: ReadonlySet<TwistId> = new Set<TwistId>(['current', 'storm', 'dark']);

/** Where a level sits in its chapter, and the chapter's giant. */
export interface TwistContext {
  readonly index: number;
  readonly boss: SpeciesId;
}

/** The giant is the biggest thing in its level: everything else is kept at most this share of its size. */
const BOSS_HEADROOM = 0.85;

function objectiveFor(goal: TwistId, level: LevelDef, boss: SpeciesId): Objective {
  const ch = level.chapter;
  const sizes = level.playerSizes;
  const small = sizes[0]!;
  // The middle stage: with more stages, marked fish stay a mid-level meal.
  const mid = sizes[Math.floor(sizes.length / 2)]!;
  const full = sizes[sizes.length - 1]!;
  switch (goal) {
    case 'collect':
      return { kind: 'collect', count: 8 + Math.floor(ch / 2) };
    case 'bounty':
      // Edible only once the player has grown once: hunt, but earn it.
      return { kind: 'bounty', count: 3, species: level.spawns[1]?.species ?? level.spawns[0]!.species, size: [small, Math.floor(mid * 0.85)] };
    case 'boss':
      return { kind: 'boss', species: boss, size: Math.round(full * 0.82) };
    default:
      return { kind: 'grow' };
  }
}

/** Applies a level's twists to the plain generated level. Pure: returns a new level. */
export function applyTwists(level: LevelDef, twists: readonly TwistId[], ctx: TwistContext): LevelDef {
  const { index } = ctx;
  const goal = twists.find((t) => !RULES.has(t)) ?? 'grow';
  const has = (t: TwistId): boolean => twists.includes(t);
  const hooksHere = level.hazards.hookEverySec > 0;
  const goalPts = level.tiers[level.tiers.length - 1]!;
  const modifiers: Modifiers = {
    ...(has('rush') ? { timeLimit: Math.round(goalPts * 1.1 + 30) } : {}),
    ...(has('current') ? { current: (index % 2 === 0 ? 1 : -1) * (70 + level.chapter * 6) } : {}),
    ...(has('dark') ? { dark: true } : {}),
    ...(has('survive') ? { lives: 1 } : {}),
  };
  const staple = (w: number): readonly SpawnEntry[] => level.spawns.map((s, i) => (i === 0 ? { ...s, weight: s.weight * w } : s));
  const predators = (w: number): readonly SpawnEntry[] => level.spawns.map((s, i) => (i === 0 ? s : { ...s, weight: s.weight * w }));
  const objective = objectiveFor(goal, level, ctx.boss);
  const cap = objective.kind === 'boss' ? Math.floor(objective.size * BOSS_HEADROOM) : Infinity;
  const capped = (list: readonly SpawnEntry[]): readonly SpawnEntry[] =>
    list.map((s) => ({ ...s, size: [Math.min(s.size[0], cap), Math.min(s.size[1], cap)] as const }));
  return {
    ...level,
    twists,
    objective,
    modifiers,
    spawns: capped(has('rush') ? staple(2.5) : has('survive') ? predators(1.3) : level.spawns),
    bottom: capped(level.bottom),
    maxFish: Math.round(level.maxFish * (has('rush') ? 1.4 : has('survive') ? 1.1 : 1)),
    hazards: has('storm')
      ? hooksHere
        ? { ...level.hazards, hookEverySec: 4 }
        : { ...level.hazards, jellyfish: Math.round(level.hazards.jellyfish * 2 + 4) }
      : level.hazards,
    parTime: parTimeFor(objective, modifiers, level.parTime, goalPts),
  };
}

function parTimeFor(objective: Objective, modifiers: Modifiers, base: number, goalPts: number): number {
  if (modifiers.timeLimit) return Math.round(goalPts * 0.8 + 15);
  switch (objective.kind) {
    // Growing is always part of the job; the twist's task adds time on top.
    case 'collect': return base + objective.count * 5;
    case 'bounty': return base + 25;
    case 'boss': return base + 30;
    default: return base;
  }
}


const LABEL: Readonly<Record<TwistId, string>> = {
  grow: 'Feeding time', collect: 'Food fall', current: 'Strong current', bounty: 'Marked fish', rush: 'School rush',
  storm: 'Hook storm', dark: 'Lights out', survive: 'One life', boss: 'The giant',
};

export interface LevelDescription {
  /** Short name of the twist(s), shown above the level name. */
  readonly tag: string;
  /** What to do to win. */
  readonly goal: string;
  /** Extra rules worth knowing before you start. */
  readonly notes: readonly string[];
  /** What may sink through this level, helpful ones first. */
  readonly items: readonly { readonly id: ItemId; readonly name: string; readonly good: boolean }[];
}

/** What to do to win, one line (the intro cards'). */
export function goalText(level: LevelDef): string {
  const o = level.objective;
  switch (o.kind) {
    case 'collect': {
      const food = levelFood(level);
      return `Grow to full size and eat ${o.count} ${food.many} before the ${food.scavenger.many} get them.`;
    }
    case 'bounty': return `Grow to full size and eat the ${o.count} ${SPECIES_INFO[o.species].plural} circled in red.`;
    case 'boss': return `Grow to full size, then eat the ${giantName(o.species)}.`;
    default:
      return level.modifiers.timeLimit
        ? `Grow to full size in ${level.modifiers.timeLimit} seconds.`
        : 'Eat smaller fish and grow to full size.';
  }
}

/**
 * 1-based position of a level across the whole game (chapter 3, level 4 is level 24).
 * A daily dive names the number it stands in for (unlocks, items, cover).
 */
export const levelNumber = (level: LevelDef): number => level.daily?.number ?? (level.chapter - 1) * LEVELS_PER_CHAPTER + level.index + 1;

/** Hiding places get a line when they first appear, and so does their absence in open water. */
function coverNote(level: LevelDef, number: number): string | null {
  if (number === COVER_DEBUT) return 'Dense weed to hide in: hunters lose you there for a few seconds, but you can’t eat while hidden.';
  // Said once, on the first level of the first zone without any.
  const hasCover = (chapter: number): boolean => ZONE_COVER[zoneInfo(chapter).zone].kinds.length > 0;
  if (level.index === 0 && level.chapter > 1 && !hasCover(level.chapter) && hasCover(level.chapter - 1)) {
    return 'Open water: nowhere to hide down here.';
  }
  return null;
}

/** Level number whose intro teaches leaping. */
const LEAP_TIP_LEVEL = 2;

export interface DescribeOptions {
  /** Name of the player fish when this level is the first one with it. */
  readonly newPlayer?: string;
  /** How the new fish handles, one line. */
  readonly newPlayerTrait?: string;
}

export function describeLevel(level: LevelDef, opts: DescribeOptions = {}): LevelDescription {
  const jellyBloom = level.twists.includes('storm') && level.hazards.hookEverySec === 0;
  const labels = level.twists.map((t) => (t === 'storm' && jellyBloom ? 'Jelly bloom' : LABEL[t]));
  const notes: string[] = [];
  if (opts.newPlayer) notes.push(`You swim as a ${opts.newPlayer} now. ${opts.newPlayerTrait ?? ''}`.trim());
  for (const id of level.debuts) {
    const info = SPECIES_INFO[id] as SpeciesInfo;
    notes.push(`${info.bottom ? 'On the seabed' : 'New fish'}: ${info.name}. ${info.note}`);
  }
  const number = levelNumber(level);
  // Taught once, on the first level after the basics.
  if (number === LEAP_TIP_LEVEL) notes.push('Tip: dash up into the surface to leap out of the water.');
  // The first fish's own trick, taught once the basics and the leap are in hand.
  if (number === INK_DEBUT) notes.push(`New: press ${ABILITY_KEY} (or tap ink) to squirt ink. Hunters lose you for a moment.`);
  for (const id of level.items.filter((i) => ITEM_INFO[i].debut === number && number > 1)) {
    const item = ITEM_INFO[id];
    notes.push(item.good ? `New item: ${item.name}. ${item.note}` : `Watch out for the ${item.name}. ${item.note}`);
  }
  const cover = coverNote(level, number);
  if (cover) notes.push(cover);
  const c = level.modifiers.current;
  if (c) notes.push(`A strong current pulls everything to the ${c > 0 ? 'right' : 'left'}.`);
  if (level.modifiers.lives === 1) notes.push('Only one life: a single hit ends the level.');
  if (level.objective.kind === 'collect') notes.push(`${levelFood(level).lore} Eat them before they reach the seabed.`);
  if (level.modifiers.dark) notes.push('It’s dark: you only see what’s close to you.');
  if (level.twists.includes('storm')) notes.push(jellyBloom ? 'The water is thick with jellyfish.' : 'Hooks keep dropping. Watch for the dotted lines.');
  const tag = labels.map((l, i) => (i === 0 ? l : l.charAt(0).toLowerCase() + l.slice(1))).join(', ');
  const items = [...level.items]
    .sort((a, b) => Number(ITEM_INFO[b].good) - Number(ITEM_INFO[a].good))
    .map((id) => ({ id, name: ITEM_INFO[id].name, good: ITEM_INFO[id].good }));
  return { tag, goal: goalText(level), notes, items };
}
