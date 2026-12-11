import { FOE, GNASH, px, SHADOW, SHADOW_RARITY } from './constants';
import type { Rng } from './rng';
import type { Foe, FoeSpecies } from './state';

export interface SpeciesDef {
  readonly name: string;
  readonly power: number;
  readonly hp: number;
  readonly w: number;
  readonly h: number;
  readonly speed: number;
  readonly flying: boolean;
  readonly elite: string;
}

export const SPECIES: Readonly<Record<FoeSpecies, SpeciesDef>> = {
  rat: { name: 'Rat', power: 1, hp: 30, w: px(14), h: px(18), speed: px(62), flying: false, elite: 'Shield rat' },
  toad: { name: 'Toad', power: 2, hp: 45, w: px(20), h: px(14), speed: px(40), flying: false, elite: 'Big toad' },
  bat: { name: 'Bat', power: 1, hp: 18, w: px(14), h: px(10), speed: px(110), flying: true, elite: 'Bat swarm' },
  newt: { name: 'Newt', power: 3, hp: 35, w: px(20), h: px(10), speed: px(55), flying: false, elite: 'Fire newt' },
  gnash: { name: 'Warden Gnash', power: 1, hp: GNASH.hp, w: px(36), h: px(52), speed: px(70), flying: false, elite: 'Warden Gnash' },
};

export const TRAITS = ['Swift', 'Sturdy', 'Leech', 'Brave', 'Echo', 'Guardian'] as const;

/** Foe power for the binding chance: species, +3 elite, +7 boss, + rarity. */
export function foePower(species: FoeSpecies, elite: boolean, boss: boolean, rarity: number): number {
  return SPECIES[species].power + (elite ? 3 : 0) + (boss ? 7 : 0) + rarity;
}

/** Shadow rarity, rolled when the foe spawns. */
export function rollRarity(rng: Rng, elite: boolean, boss: boolean): number {
  return rng.weighted(boss ? SHADOW_RARITY.boss : elite ? SHADOW_RARITY.elite : SHADOW_RARITY.normal);
}

export function rollTraits(rng: Rng, rarity: number): string[] {
  return rng.shuffle(TRAITS).slice(0, SHADOW_RARITY.traits[rarity] ?? 0);
}

export interface FoeSpec {
  readonly species: FoeSpecies;
  readonly elite: boolean;
  readonly boss: boolean;
  readonly ally: boolean;
  /** Feet centre. */
  readonly x: number;
  readonly y: number;
  readonly room: number;
  readonly depth: number;
  readonly rarity: number;
  readonly traits: readonly string[];
  /** Bound shadows: their level and Flint's shadow-damage bonus. */
  readonly level?: number;
  readonly allyDmg?: number;
  /** Loop 1's foes hit softer (FOE.firstLoopDamage). */
  readonly gentle?: boolean;
}

export function makeFoe(id: number, s: FoeSpec): Foe {
  const def = SPECIES[s.species];
  const has = (t: string): boolean => s.traits.includes(t);
  const lvl = 1 + SHADOW.levelGrowth * ((s.level ?? 1) - 1);
  const stat = SHADOW_RARITY.stats[s.rarity] ?? 1;
  const hp = s.ally
    ? def.hp * stat * lvl * (has('Sturdy') ? 1.3 : 1)
    : s.boss ? def.hp : def.hp * (s.elite && s.species !== 'bat' ? FOE.eliteHp : 1) * (1 + FOE.depthHp * s.depth);
  const dmgMul = s.ally ? stat * lvl * (s.allyDmg ?? 1) : s.boss ? 1 : (s.elite ? FOE.eliteDamage : 1) * (1 + FOE.depthDamage * s.depth) * (s.gentle ? FOE.firstLoopDamage : 1);
  return {
    id, species: s.species, elite: s.elite, boss: s.boss, ally: s.ally,
    body: { x: s.x - def.w / 2, y: s.y - def.h, w: def.w, h: def.h, vx: 0, vy: 0, onGround: false },
    facing: -1, hp, maxHp: hp, rarity: s.rarity, traits: s.traits, room: s.room, homeX: s.x, homeY: s.y,
    dmgMul, speedMul: has('Swift') && s.ally ? 1.2 : 1,
    state: 'idle', move: '', t: 0, count: 0, aimX: 0, aimY: 0, awake: s.ally, shield: s.species === 'rat' && s.elite,
    stun: 0, burn: { t: 0, dps: 0, spell: null }, lastHit: null, lastSpell: null, flash: 0, invulnerable: false,
    cooldown: 0.6, seenCounted: false,
  };
}
