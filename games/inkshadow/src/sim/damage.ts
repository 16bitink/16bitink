import { BODY, HURT, px } from './constants';
import { gainXp } from './body';
import { SPECIES } from './foes';
import { rollItem } from './items';
import { centerX, centerY } from './physics';
import type { SpellId } from './profile';
import { withFoeNote, withGoal, withMastery } from './progress';
import { allyDealt, allyDown, spawnPool } from './shadows';
import { manaCost, WARD } from './spells';
import type { Foe, World } from './state';
import { addStat, emit, flintManaMax, newId, roomKind } from './world';

export interface DamageSource {
  readonly owner: 'flint' | 'ally' | 'foe';
  readonly spell: SpellId | null;
  readonly fromX: number;
  readonly knock: number;
  readonly stun: number;
  readonly breaks: boolean;
  readonly burn: number;
}

export const plainHit = (owner: DamageSource['owner'], fromX: number, spell: SpellId | null = null): DamageSource => ({
  owner, spell, fromX, knock: px(60), stun: 0, breaks: false, burn: 0,
});

/** Hurts Flint unless he rolls, is still blinking, or a Ward takes it. Returns true when it hurt. */
export function hurtFlint(w: World, dmg: number, fromX: number, unblockable = false, cause?: string): boolean {
  const f = w.flint;
  if (w.dying > 0 || w.ended || w.circle) return false;
  if (!unblockable && (f.invuln > 0 || f.roll > 0)) return false;
  if (!unblockable && f.ward && f.ward.hits > 0) {
    f.ward.hits -= 1;
    if (f.ward.hits <= 0) f.ward = null;
    f.mana = Math.min(flintManaMax(w), f.mana + manaCost(w.profile, 'ward') * WARD.refund);
    w.profile = withMastery(w.profile, 'ward', 1);
    f.invuln = 0.3;
    return false;
  }
  const lost = Math.min(f.hp, dmg);
  f.hp -= lost;
  if (cause) addStat(w.stats.gnashHurt, cause, lost);
  addStat(w.stats.hpLost, roomKind(w, w.room) ?? 'corridor', lost);
  f.invuln = HURT.invuln;
  const dir = Math.sign(centerX(f.body) - fromX) || -f.facing;
  f.body.vx = dir * HURT.knockX;
  f.body.vy = -HURT.knockY;
  f.onLadder = false;
  f.cast = null;
  f.study = 0;
  emit(w, { type: 'hurt' });
  if (f.hp <= 0) w.dying = 1;
  return true;
}

/** Hurts a foe (or Flint's shadow, when a foe hits it). Rats block from the front. */
export function hurtFoe(w: World, foe: Foe, dmg: number, src: DamageSource): 'hit' | 'blocked' | 'none' {
  if (foe.hp <= 0) return 'none';
  foe.awake = true;
  if (foe.invulnerable) {
    foe.flash = 0.05;
    return 'none';
  }
  if (src.breaks && foe.shield) foe.shield = false;
  const frontal = Math.sign(src.fromX - centerX(foe.body)) === foe.facing;
  if (foe.species === 'rat' && !foe.ally && frontal && foe.state !== 'act' && !src.breaks && (foe.shield || w.rng.chance(0.2))) {
    foe.flash = 0.05;
    return 'blocked';
  }
  const weak = !foe.ally && w.glow > 0 ? 1.2 : 1;
  const fire = src.spell === 'spark' && w.flint.charm?.def === 'ember' ? 1.15 : 1;
  const echo = src.owner === 'ally' && w.ally?.foe?.traits.includes('Echo') && w.rng.chance(0.1) ? 2 : 1;
  const done = Math.min(foe.hp, dmg * weak * fire * echo);
  foe.hp -= done;
  foe.flash = 0.1;
  foe.lastHit = src.owner === 'ally' ? 'ally' : 'flint';
  foe.lastSpell = src.spell;
  if (src.burn > 0) foe.burn = { t: 2, dps: src.burn, spell: src.spell };
  if (!foe.boss && src.knock > 0) {
    foe.body.vx = Math.sign(centerX(foe.body) - src.fromX) * src.knock;
    if (!SPECIES[foe.species].flying) foe.body.vy = -px(110);
  }
  foe.stun = Math.max(foe.stun, src.stun);
  if (src.owner === 'ally') allyDealt(w, done);
  if (src.owner === 'flint' && src.spell) w.profile = withMastery(w.profile, src.spell, 1);
  if (foe.hp <= 0) {
    if (foe.ally) allyDown(w);
    else killFoe(w, foe);
  }
  return 'hit';
}

/** A foe pops into ink: XP, the Journal, its shadow pool, and maybe a drop. */
export function killFoe(w: World, foe: Foe): void {
  foe.hp = 0;
  const xp = foe.boss ? BODY.xpBoss : foe.elite ? BODY.xpElite : BODY.xpNormal;
  const levels = gainXp(w.flint, xp);
  if (levels > 0) emit(w, { type: 'levelUp', level: w.flint.level });
  w.stats.kills += 1;
  let p = withFoeNote(w.profile, foe.species, 'beaten');
  if (foe.lastSpell) p = withMastery(p, foe.lastSpell, 2);
  if (foe.boss) {
    p = withGoal(p, 'gnash');
    w.stats.gnashBeaten = true;
    emit(w, { type: 'goal', id: 'gnash' });
    // His summoned rats go with him, so the hall never stays locked on a stray one.
    for (const f of w.foes) if (f !== foe && !f.ally && f.hp > 0 && f.room === foe.room) f.hp = 0;
  }
  w.profile = p;
  spawnPool(w, foe);
  dropFrom(w, foe);
  emit(w, { type: 'kill', x: centerX(foe.body), y: centerY(foe.body) });
}

function dropFrom(w: World, foe: Foe): void {
  const depth = w.layout.rooms[foe.room]?.depth ?? 0;
  const at = { x: centerX(foe.body), y: foe.body.y + foe.body.h };
  if (foe.boss) w.pickups.push({ id: newId(w), ...at, item: rollItem(w.rng, depth + 4, 3, 0), heal: 0, lock: 0.5 });
  else if (foe.elite) w.pickups.push({ id: newId(w), ...at, item: rollItem(w.rng, depth, 1, 0.3), heal: 0, lock: 0.5 });
  else if (w.rng.chance(0.08)) w.pickups.push({ id: newId(w), ...at, item: null, heal: 12, lock: 0.3 });
}
