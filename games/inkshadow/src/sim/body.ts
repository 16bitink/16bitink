import { BODY } from './constants';
import { ROBES, hasAffix, rarityStat } from './items';
import type { Flint } from './state';

/** XP to go from body level n to n+1: 40·n^1.35. */
export function xpNeed(level: number): number {
  return Math.round(BODY.xpBase * level ** BODY.xpExp);
}

/** 60 HP at level 1, +8% a level, plus the robe (and any hardy affixes). */
export function maxHpFor(f: Pick<Flint, 'level' | 'robe' | 'wand' | 'charm'>): number {
  const robe = (ROBES[f.robe.def]?.hp ?? 0) * rarityStat(f.robe);
  const hardy = 1 + 0.1 * hasAffix([f.robe, f.wand, f.charm], 'hardy');
  return Math.round((BODY.hp1 * (1 + BODY.hpGrowth) ** (f.level - 1) + robe) * hardy);
}

/** +6% damage a body level (wand and spells). */
export function strength(level: number): number {
  return 1 + BODY.strength * (level - 1);
}

/** Adds body XP; returns the levels gained. */
export function gainXp(f: Flint, xp: number): number {
  let gained = 0;
  f.xp += xp;
  while (f.level < BODY.maxLevel && f.xp >= xpNeed(f.level)) {
    f.xp -= xpNeed(f.level);
    f.level += 1;
    gained += 1;
    const old = f.maxHp;
    f.maxHp = maxHpFor(f);
    f.hp = Math.min(f.maxHp, f.hp + (f.maxHp - old));
  }
  return gained;
}
