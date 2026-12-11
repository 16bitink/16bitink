import { ITEM_RARITY, px } from './constants';
import type { Rng } from './rng';
import type { Item, ItemSlot } from './state';

/** Item tables: wands, robes, charms and scrolls. All lost when the loop ends. */
export interface WandDef {
  readonly name: string;
  readonly interval: number;
  readonly dmg: number;
  readonly pellets: number;
  readonly speed: number;
  readonly range: number;
  readonly melee: boolean;
}

export const WANDS: Readonly<Record<string, WandDef>> = {
  bolt: { name: 'Bolt wand', interval: 0.35, dmg: 8, pellets: 1, speed: px(420), range: px(230), melee: false },
  spray: { name: 'Spray wand', interval: 0.45, dmg: 4.5, pellets: 3, speed: px(360), range: px(120), melee: false },
  brush: { name: 'Ink brush', interval: 0.4, dmg: 13, pellets: 0, speed: 0, range: px(40), melee: true },
};

export const ROBES: Readonly<Record<string, { readonly name: string; readonly hp: number; readonly mana: number }>> = {
  apprentice: { name: 'Apprentice robe', hp: 6, mana: 0 },
  quilted: { name: 'Quilted robe', hp: 20, mana: 0 },
  sage: { name: 'Sage robe', hp: 8, mana: 12 },
};

export const CHARMS: Readonly<Record<string, { readonly name: string; readonly text: string }>> = {
  ember: { name: 'Ember charm', text: '+15% fire damage' },
  feather: { name: 'Feather charm', text: '+10% speed' },
  lantern: { name: 'Lantern charm', text: 'Glow lasts half again as long' },
  bone: { name: 'Bone charm', text: 'Your shadow hits 20% harder' },
};

export const SCROLLS: Readonly<Record<string, { readonly name: string; readonly text: string }>> = {
  ward: { name: 'Ward scroll', text: 'Read: one Ward. Study at a desk: learn Ward.' },
  frost: { name: 'Frost scroll', text: 'A spell from deeper down. One cast: foes nearby freeze.' },
};

export const AFFIXES: Readonly<Record<string, string>> = {
  keen: '+10% damage',
  quick: '+10% attack speed',
  hardy: '+10% HP',
  deep: '+8 mana',
  fleet: '+6% speed',
  thrifty: '-8% spell mana',
};

export const START_WAND: Item = { def: 'bolt', slot: 'wand', rarity: 0, affixes: [] };
export const START_ROBE: Item = { def: 'apprentice', slot: 'robe', rarity: 0, affixes: [] };

export function itemName(item: Item): string {
  const table = { wand: WANDS, robe: ROBES, charm: CHARMS, scroll: SCROLLS }[item.slot] as Readonly<Record<string, { name: string }>>;
  return table[item.def]?.name ?? item.def;
}

export const rarityStat = (item: Item): number => ITEM_RARITY.stats[item.rarity] ?? 1;
export const hasAffix = (items: readonly (Item | null)[], affix: string): number => items.filter((i) => i?.affixes.includes(affix)).length;

/** Drop rarity by depth only (never by how the player is doing). */
export function rollItemRarity(rng: Rng, depth: number, floor: number): number {
  const d = Math.max(0, depth);
  const w = [Math.max(10, 60 - 4 * d), 28 + d, 9 + 1.5 * d, 2.5 + 0.6 * d, 0.5 + 0.2 * d].map((v, i) => (i < floor ? 0 : v));
  return rng.weighted(w);
}

/** A random wand, robe or charm (sometimes a scroll), of a rarity rolled by depth. */
export function rollItem(rng: Rng, depth: number, floor = 0, scrollChance = 0.22): Item {
  if (rng.chance(scrollChance)) return { def: rng.chance(0.75) ? 'ward' : 'frost', slot: 'scroll', rarity: 0, affixes: [] };
  const slot: ItemSlot = rng.pick(['wand', 'wand', 'robe', 'charm'] as const);
  const def = rng.pick(Object.keys({ wand: WANDS, robe: ROBES, charm: CHARMS }[slot as 'wand' | 'robe' | 'charm']));
  const rarity = rollItemRarity(rng, depth, floor);
  const count = ITEM_RARITY.affixes[rarity] ?? 0;
  const affixes = rng.shuffle(Object.keys(AFFIXES)).slice(0, count);
  return { def, slot, rarity, affixes };
}
