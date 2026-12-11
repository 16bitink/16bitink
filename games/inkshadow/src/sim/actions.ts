import { POTION, px } from './constants';
import { spawnHit, spawnShot } from './combat';
import { strength } from './body';
import type { Presses } from './flint';
import { hasAffix, rarityStat, WANDS } from './items';
import { centerX, centerY, tilesUnder } from './physics';
import { withManaSpent, withMastery } from './progress';
import { T } from './rooms/legend';
import { poolInReach, resolveCall } from './shadows';
import { castTime, effectMul, fizzleChance, GLOW, hasVariant, manaCost, SHOVE, SPARK, SPELLS, WARD } from './spells';
import type { Cast, Input, World } from './state';
import { interact } from './interact';
import { addStat, emit } from './world';

/** Wand, spells, Call, potion and scroll for one step. */
export function flintActions(w: World, input: Input, pr: Presses, dt: number): void {
  const f = w.flint;
  f.wandCd -= dt;
  f.spellCd = f.spellCd.map((c) => c - dt) as [number, number, number, number];
  f.sinceCast += dt;
  if (f.ward) {
    f.ward.t -= dt;
    if (f.ward.t <= 0) f.ward = null;
  }
  if (w.circle || f.study > 0 || w.dying > 0) return;
  if (f.cast) {
    f.cast.t -= dt;
    if (f.cast.t <= 0) {
      const c = f.cast;
      f.cast = null;
      resolveCast(w, c);
    }
  }
  if (f.roll > 0) return;
  if (pr.potion) drinkPotion(w);
  if (pr.scroll) readScroll(w);
  if (pr.call) callOrUse(w);
  pr.spells.forEach((p, i) => p && !f.cast && startCast(w, i));
  if (input.wand && f.wandCd <= 0 && !f.cast) fireWand(w);
}

const thrifty = (w: World): number => hasAffix([w.flint.wand, w.flint.robe, w.flint.charm], 'thrifty');

function spend(w: World, cost: number): boolean {
  const f = w.flint;
  if (f.mana < cost) {
    emit(w, { type: 'toast', text: 'Not enough mana' });
    return false;
  }
  f.mana -= cost;
  f.sinceCast = 0;
  w.profile = withManaSpent(w.profile, cost);
  return true;
}

function startCast(w: World, slot: number): void {
  const f = w.flint;
  const spell = w.profile.prepared[slot];
  if (!spell || !w.profile.spellsKnown.includes(spell) || f.spellCd[slot]! > 0) return;
  if (!spend(w, manaCost(w.profile, spell, thrifty(w)))) return;
  const total = castTime(w.profile, spell);
  f.cast = { spell, slot, t: total, total };
  f.spellCd[slot] = SPELLS[spell].cooldown + total;
  addStat(w.stats.casts, spell, 1);
}

function resolveCast(w: World, c: Cast): void {
  if (c.spell === 'call') return c.pool === undefined ? undefined : resolveCall(w, c.pool);
  if (w.rng.next() < fizzleChance(w.profile, c.spell)) {
    w.stats.fizzles += 1;
    emit(w, { type: 'toast', text: `${SPELLS[c.spell].name} fizzles` });
    return;
  }
  const f = w.flint;
  const p = w.profile;
  const eff = effectMul(p, c.spell) * strength(f.level);
  const cx = centerX(f.body);
  const cy = centerY(f.body);
  if (c.spell === 'spark') {
    const twin = hasVariant(p, 'spark');
    for (const off of twin ? [-px(5), px(5)] : [0]) {
      spawnShot(w, { owner: 'flint', kind: 'spark', x: cx + f.facing * px(8), y: cy - px(2) + off, vx: f.facing * SPARK.speed, vy: 0, gravity: 0, r: px(4), dmg: SPARK.dmg * eff, life: SPARK.range / SPARK.speed, spell: 'spark', burn: SPARK.burnDps * effectMul(p, 'spark'), fire: false });
    }
  } else if (c.spell === 'shove') shove(w, eff);
  else if (c.spell === 'glow') glow(w);
  else f.ward = { hits: hasVariant(p, 'ward') ? 2 : 1, t: WARD.time * effectMul(p, 'ward') };
}

function shove(w: World, eff: number): void {
  const f = w.flint;
  const wide = hasVariant(w.profile, 'shove');
  const reach = wide ? SHOVE.wideReach : SHOVE.reach;
  const b = f.body;
  const box = { x: f.facing > 0 ? b.x + b.w : b.x - reach, y: b.y + b.h - SHOVE.h, w: reach, h: SHOVE.h };
  const breaksTiles = tilesUnder(w.grid, box.x, box.y, box.w, box.h, T.CRATE).length + tilesUnder(w.grid, box.x, box.y, box.w, box.h, T.HIDDEN).length;
  if (breaksTiles > 0) w.profile = withMastery(w.profile, 'shove', 1);
  spawnHit(w, { owner: 'flint', ...box, dmg: SHOVE.dmg * eff, life: 0.1, knock: SHOVE.knock * effectMul(w.profile, 'shove'), dir: f.facing, stun: wide ? SHOVE.stun : 0.15, breaks: true, spell: 'shove', source: 0, unblockable: false });
}

function glow(w: World): void {
  const p = w.profile;
  const lantern = w.flint.charm?.def === 'lantern' ? 1.5 : 1;
  w.glow = (hasVariant(p, 'glow') ? GLOW.longTime : GLOW.time) * effectMul(p, 'glow') * lantern;
  const room = w.layout.rooms[w.room];
  const useful = room?.dark || room?.kind === 'inscription' || w.foes.some((fo) => fo.hp > 0 && fo.room === w.room) || w.things.some((t) => t.room === w.room && t.kind === 'secret');
  if (useful) w.profile = withMastery(w.profile, 'glow', 1);
}

function callOrUse(w: World): void {
  const pool = poolInReach(w);
  if (pool && w.profile.spellsKnown.includes('call')) {
    if (!spend(w, manaCost(w.profile, 'call', thrifty(w)))) return;
    pool.tried = true;
    const total = castTime(w.profile, 'call');
    w.flint.cast = { spell: 'call', slot: -1, t: total, total, pool: pool.id };
    addStat(w.stats.casts, 'call', 1);
    return;
  }
  if (!interact(w) && pool) emit(w, { type: 'toast', text: 'A shadow waits here. You don’t know the words to call it… yet.' });
}

function drinkPotion(w: World): void {
  const f = w.flint;
  if (f.potions <= 0 || f.hp >= f.maxHp) return;
  f.potions -= 1;
  f.hp = Math.min(f.maxHp, f.hp + f.maxHp * POTION.heal);
}

function readScroll(w: World): void {
  const f = w.flint;
  if (!f.scroll) return;
  if (f.scroll.def === 'ward') f.ward = { hits: 1, t: WARD.time };
  else {
    for (const foe of w.foes) {
      if (foe.hp > 0 && Math.abs(centerX(foe.body) - centerX(f.body)) < px(130) && Math.abs(centerY(foe.body) - centerY(f.body)) < px(80)) foe.stun = Math.max(foe.stun, 2.5);
    }
    emit(w, { type: 'toast', text: 'Frost! A spell from deeper down.' });
  }
  f.scroll = null;
}

function fireWand(w: World): void {
  const f = w.flint;
  const def = WANDS[f.wand.def] ?? WANDS.bolt!;
  const keys = [f.wand, f.robe, f.charm];
  f.wandCd = def.interval / (1 + 0.1 * hasAffix(keys, 'quick'));
  const dmg = def.dmg * rarityStat(f.wand) * strength(f.level) * (1 + 0.1 * hasAffix(keys, 'keen'));
  const b = f.body;
  if (def.melee) {
    const box = { x: f.facing > 0 ? b.x + b.w - px(2) : b.x - def.range + px(2), y: b.y - px(2), w: def.range, h: b.h + px(2) };
    spawnHit(w, { owner: 'flint', ...box, dmg, life: 0.1, knock: px(90), dir: f.facing, stun: 0.1, breaks: false, spell: null, source: 0, unblockable: false });
    return;
  }
  const spread = def.pellets > 1 ? [-0.18, 0, 0.18] : [0];
  for (const a of spread) {
    spawnShot(w, { owner: 'flint', kind: def.pellets > 1 ? 'pellet' : 'bolt', x: centerX(b) + f.facing * px(8), y: centerY(b) - px(3), vx: f.facing * def.speed * Math.cos(a), vy: def.speed * Math.sin(a), gravity: 0, r: px(3), dmg, life: def.range / def.speed, spell: null, burn: 0, fire: false });
  }
}
