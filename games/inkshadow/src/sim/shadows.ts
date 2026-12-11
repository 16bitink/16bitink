import { px, SHADOW } from './constants';
import { foePower, makeFoe } from './foes';
import { centerX, overlap } from './physics';
import { withBind, withMastery, withScene, withShadowSkill } from './progress';
import type { AllyInfo, Foe, Pool, World } from './state';
import { emit, newId } from './world';

export interface ChanceParts {
  readonly base: number;
  readonly skill: number;
  readonly power: number;
  readonly shadowKill: number;
  readonly book: number;
  readonly total: number;
}

/** chance = 50 + 10·(floor(skill) − power) + bonuses, clamped 5–95. */
export function chanceParts(skill: number, power: number, shadowKill: boolean, bookBinds: number): ChanceParts {
  const kill = shadowKill ? SHADOW.shadowKillBonus : 0;
  const book = Math.min(SHADOW.bookBonusMax, SHADOW.bookBonus * bookBinds);
  const raw = 50 + 10 * (Math.floor(skill) - power) + kill + book;
  return { base: 50, skill: Math.floor(skill), power, shadowKill: kill, book, total: Math.max(5, Math.min(95, raw)) };
}

export function bindChance(skill: number, power: number, shadowKill: boolean, bookBinds: number): number {
  return chanceParts(skill, power, shadowKill, bookBinds).total;
}

export function poolChance(w: World, pool: Pool): number {
  return bindChance(w.profile.shadowSkill, pool.power, pool.shadowKill, w.profile.shadowBook[pool.species]?.binds ?? 0);
}

export function spawnPool(w: World, foe: Foe): void {
  w.pools.push({
    id: newId(w), x: centerX(foe.body), y: foe.body.y + foe.body.h, species: foe.species, elite: foe.elite, boss: foe.boss,
    rarity: foe.rarity, traits: foe.traits, power: foePower(foe.species, foe.elite, foe.boss, foe.rarity),
    shadowKill: foe.lastHit === 'ally', t: SHADOW.poolLife, tried: false, splash: 0,
  });
}

/** The untried pool Flint stands at, if any. */
export function poolInReach(w: World): Pool | null {
  const b = w.flint.body;
  const reach = { x: b.x - SHADOW.reach, y: b.y, w: b.w + 2 * SHADOW.reach, h: b.h + px(8) };
  return w.pools.find((p) => !p.tried && p.t > 0 && overlap(reach, { x: p.x - px(10), y: p.y - px(6), w: px(20), h: px(8) })) ?? null;
}

/** The Call lands: one roll against the chance. */
export function resolveCall(w: World, poolId: number): void {
  const pool = w.pools.find((p) => p.id === poolId);
  if (!pool) return;
  const chance = poolChance(w, pool);
  const won = w.rng.next() * 100 < chance;
  w.stats.bindsTried += 1;
  let p = withShadowSkill(w.profile, SHADOW.skillPerCall + (won ? SHADOW.skillPerWin : 0));
  pool.t = 0;
  if (!won) {
    pool.splash = 0.6;
    w.profile = p;
    emit(w, { type: 'bind', won: false, species: pool.species });
    return;
  }
  w.stats.bindsWon += 1;
  p = withMastery(withBind(p, pool.species, pool.rarity), 'call', 1);
  if (!p.scenesSeen.includes('firstBind')) {
    p = withScene(p, 'firstBind');
    emit(w, { type: 'scene', id: 'firstBind' });
  }
  w.profile = p;
  emit(w, { type: 'bind', won: true, species: pool.species });
  const info: AllyInfo = { species: pool.species, elite: pool.elite, boss: pool.boss, rarity: pool.rarity, traits: pool.traits, power: pool.power, level: 1, dealt: 0 };
  if (w.ally) {
    w.compare = { info, t: SHADOW.compareTime };
    emit(w, { type: 'compare' });
  } else bindShadow(w, info);
}

/** The swap card: take the new shadow, or keep the old one. */
export function resolveCompare(w: World, takeNew: boolean): void {
  if (!w.compare) return;
  if (takeNew) bindShadow(w, w.compare.info);
  w.compare = null;
}

export function bindShadow(w: World, info: AllyInfo): void {
  w.ally = { info, foe: allyFoe(w, info, 1), fade: 0, guardCd: 0 };
}

function allyFoe(w: World, info: AllyInfo, hpRatio: number): Foe {
  const b = w.flint.body;
  const foe = makeFoe(newId(w), {
    species: info.species, elite: info.elite, boss: info.boss, ally: true, x: centerX(b) - w.flint.facing * px(20), y: b.y + b.h,
    room: w.room, depth: 0, rarity: info.rarity, traits: info.traits, level: info.level, allyDmg: w.flint.charm?.def === 'bone' ? 1.2 : 1,
  });
  foe.hp = foe.maxHp * hpRatio;
  return foe;
}

/** A bound shadow levels from the damage it deals (1–10, +12% a level). */
export function allyDealt(w: World, dmg: number): void {
  const a = w.ally;
  if (!a?.foe) return;
  a.info.dealt += dmg;
  if (a.foe.traits.includes('Leech')) w.flint.hp = Math.min(w.flint.maxHp, w.flint.hp + dmg * 0.01);
  let up = false;
  while (a.info.level < SHADOW.maxLevel && a.info.dealt >= a.info.level * SHADOW.damagePerLevel) {
    a.info.dealt -= a.info.level * SHADOW.damagePerLevel;
    a.info.level += 1;
    up = true;
  }
  if (up) {
    const old = a.foe;
    const next = allyFoe(w, a.info, old.hp / old.maxHp);
    next.body.x = old.body.x;
    next.body.y = old.body.y;
    a.foe = next;
  }
}

export function allyDown(w: World): void {
  if (!w.ally) return;
  w.ally.foe = null;
  w.ally.fade = SHADOW.fadeReturn;
}

/** Fade and return; shadow skill grows while the shadow fights. */
export function stepAllyLife(w: World, dt: number, fighting: boolean): void {
  const a = w.ally;
  if (!a) return;
  a.guardCd = Math.max(0, a.guardCd - dt);
  if (!a.foe) {
    a.fade -= dt;
    if (a.fade <= 0) a.foe = allyFoe(w, a.info, 1);
    return;
  }
  if (fighting) w.profile = withShadowSkill(w.profile, SHADOW.skillPerFightSecond * dt);
}

export function stepPools(w: World, dt: number): void {
  for (const p of w.pools) {
    p.t -= dt;
    p.splash -= dt;
  }
  w.pools = w.pools.filter((p) => p.t > 0 || p.splash > 0);
}
