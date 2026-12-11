import { MASTERY, px, SHAPING } from './constants';
import type { Profile, SpellId } from './profile';
import { masteryOf, shapingLevel } from './progress';

export type School = 'fire' | 'force' | 'sight' | 'ward' | 'shadow';

export interface SpellDef {
  readonly id: SpellId;
  readonly name: string;
  readonly school: School;
  readonly mana: number;
  readonly cast: number;
  readonly cooldown: number;
  readonly text: string;
  readonly variant: string;
}

export const SPELLS: Readonly<Record<SpellId, SpellDef>> = {
  spark: { id: 'spark', name: 'Spark', school: 'fire', mana: 8, cast: 0.15, cooldown: 0.25, text: 'A fast bolt that burns.', variant: 'Twin Spark' },
  shove: { id: 'shove', name: 'Shove', school: 'force', mana: 10, cast: 0.2, cooldown: 0.6, text: 'A push that breaks shields and crates.', variant: 'Wide Shove, stuns' },
  glow: { id: 'glow', name: 'Glow', school: 'sight', mana: 6, cast: 0.3, cooldown: 1, text: 'Light: hidden doors, writing, weak spots.', variant: 'Long Glow' },
  ward: { id: 'ward', name: 'Ward', school: 'ward', mana: 12, cast: 0.25, cooldown: 1.5, text: 'A bubble that stops the next hit.', variant: 'Double Ward' },
  call: { id: 'call', name: 'Call', school: 'shadow', mana: 10, cast: 0.4, cooldown: 0, text: 'Binds a shadow pool in reach.', variant: '(chapter 2)' },
};

export const SPARK = { dmg: 14, burnDps: 4, burnTime: 2, speed: px(380), range: px(260) } as const;
export const SHOVE = { dmg: 6, knock: px(280), reach: px(46), wideReach: px(62), h: px(34), stun: 0.5 } as const;
export const GLOW = { time: 12, longTime: 20 } as const;
export const WARD = { time: 3, refund: 0.5 } as const;

/** +8% effect a mastery level above 1. */
export function effectMul(p: Profile, spell: SpellId): number {
  return 1 + MASTERY.effect * (masteryOf(p, spell) - 1);
}

/** Mana after mastery (−4% a level) and Shaping (−5% a level). */
export function manaCost(p: Profile, spell: SpellId, thrifty = 0): number {
  const m = 1 - MASTERY.mana * (masteryOf(p, spell) - 1);
  const s = 1 - SHAPING.mana * shapingLevel(p.shaping);
  return Math.round(SPELLS[spell].mana * m * s * (1 - 0.08 * thrifty) * 10) / 10;
}

/** Cast time after Shaping (−8% a level). */
export function castTime(p: Profile, spell: SpellId): number {
  return SPELLS[spell].cast * (1 - SHAPING.cast * shapingLevel(p.shaping));
}

export function hasVariant(p: Profile, spell: SpellId): boolean {
  return masteryOf(p, spell) >= MASTERY.variantAt;
}

/** Shove fizzles until its first mastery level-up. */
export function fizzleChance(p: Profile, spell: SpellId): number {
  return spell === 'shove' && masteryOf(p, 'shove') < 2 ? MASTERY.fizzle : 0;
}
