import type { Layout } from './layout';
import type { TileGrid } from './physics';
import type { Profile, SlotSpell, SpellId } from './profile';
import type { Rng } from './rng';
import type { RoomKind } from './rooms/types';

/** Held buttons for one step. The sim finds the presses itself. */
export interface Input {
  readonly left: boolean;
  readonly right: boolean;
  readonly up: boolean;
  readonly down: boolean;
  readonly jump: boolean;
  readonly roll: boolean;
  readonly wand: boolean;
  readonly spells: readonly [boolean, boolean, boolean, boolean];
  /** E: Call a shadow pool, or use what Flint stands at (Moss, desk, circle, chest, wall). */
  readonly call: boolean;
  readonly potion: boolean;
  /** R: read the carried scroll. */
  readonly scroll: boolean;
}

export const NO_INPUT: Input = {
  left: false, right: false, up: false, down: false, jump: false, roll: false, wand: false,
  spells: [false, false, false, false], call: false, potion: false, scroll: false,
};

export interface Body {
  x: number;
  y: number;
  readonly w: number;
  readonly h: number;
  vx: number;
  vy: number;
  onGround: boolean;
}

export type ItemSlot = 'wand' | 'robe' | 'charm' | 'scroll';
export interface Item {
  readonly def: string;
  readonly slot: ItemSlot;
  readonly rarity: number;
  readonly affixes: readonly string[];
}

export interface Cast {
  readonly spell: SlotSpell | 'call';
  readonly slot: number;
  t: number;
  readonly total: number;
  /** Call: the pool being called. */
  readonly pool?: number;
}

export interface Flint {
  readonly body: Body;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  mana: number;
  level: number;
  xp: number;
  coyote: number;
  buffer: number;
  airJumps: number;
  jumpHeld: boolean;
  roll: number;
  rollDir: 1 | -1;
  rollCd: number;
  airRollUsed: boolean;
  invuln: number;
  onLadder: boolean;
  dropThrough: number;
  cast: Cast | null;
  spellCd: [number, number, number, number];
  wandCd: number;
  sinceCast: number;
  ward: { hits: number; t: number } | null;
  potions: number;
  wand: Item;
  robe: Item;
  charm: Item | null;
  scroll: Item | null;
  /** Desk study channel left (s). */
  study: number;
  crumbleT: number;
}

export type FoeSpecies = 'rat' | 'toad' | 'bat' | 'newt' | 'gnash';
export type FoeState = 'idle' | 'move' | 'windup' | 'act' | 'recover';

export interface Foe {
  readonly id: number;
  readonly species: FoeSpecies;
  readonly elite: boolean;
  readonly boss: boolean;
  /** A bound shadow fighting for Flint. */
  readonly ally: boolean;
  readonly body: Body;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  readonly rarity: number;
  readonly traits: readonly string[];
  readonly room: number;
  readonly homeX: number;
  readonly homeY: number;
  readonly dmgMul: number;
  readonly speedMul: number;
  state: FoeState;
  move: string;
  t: number;
  count: number;
  aimX: number;
  aimY: number;
  awake: boolean;
  shield: boolean;
  stun: number;
  burn: { t: number; dps: number; spell: SpellId | null };
  lastHit: 'flint' | 'ally' | null;
  lastSpell: SpellId | null;
  flash: number;
  invulnerable: boolean;
  cooldown: number;
  seenCounted: boolean;
}

export interface Shot {
  readonly id: number;
  readonly owner: 'flint' | 'foe' | 'ally';
  readonly kind: 'bolt' | 'spark' | 'pellet' | 'glob' | 'key' | 'crate' | 'frost';
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly gravity: number;
  readonly r: number;
  readonly dmg: number;
  life: number;
  readonly spell: SpellId | null;
  readonly burn: number;
  readonly fire: boolean;
  /** Keys: seconds until a stuck key bursts. */
  fuse: number;
  stuck: boolean;
}

export interface Hit {
  readonly owner: 'flint' | 'foe' | 'ally';
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly dmg: number;
  life: number;
  readonly knock: number;
  readonly dir: 1 | -1;
  readonly stun: number;
  readonly breaks: boolean;
  readonly spell: SpellId | null;
  readonly source: number;
  readonly unblockable: boolean;
  readonly hitIds: number[];
}

export interface Pool {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly species: FoeSpecies;
  readonly elite: boolean;
  readonly boss: boolean;
  readonly rarity: number;
  readonly traits: readonly string[];
  readonly power: number;
  readonly shadowKill: boolean;
  t: number;
  tried: boolean;
  /** Seconds of splash left after a failed Call (drawn, then gone). */
  splash: number;
}

export interface AllyInfo {
  readonly species: FoeSpecies;
  readonly elite: boolean;
  readonly boss: boolean;
  readonly rarity: number;
  readonly traits: readonly string[];
  readonly power: number;
  level: number;
  dealt: number;
}

export interface Ally {
  readonly info: AllyInfo;
  foe: Foe | null;
  fade: number;
  guardCd: number;
}

export interface Pickup {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly item: Item | null;
  readonly heal: number;
  lock: number;
}

export type ThingKind = 'chest' | 'secret' | 'desk' | 'circle' | 'moss' | 'inscription' | 'pool';
export interface Thing {
  readonly id: number;
  readonly kind: ThingKind;
  readonly x: number;
  readonly y: number;
  readonly room: number;
  used: boolean;
}

export interface Puddle {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  t: number;
  readonly dps: number;
}

export interface CircleRun {
  t: number;
  inside: number;
  beadX: number;
  beadY: number;
  ringX: number;
  ringY: number;
}

export type EndCause = 'fell' | 'pool' | 'swatted' | 'quit';

export interface LoopStats {
  time: number;
  readonly roomsReached: Set<number>;
  readonly hpLost: Partial<Record<RoomKind, number>>;
  readonly casts: Partial<Record<SpellId, number>>;
  bindsTried: number;
  bindsWon: number;
  kills: number;
  fizzles: number;
  gnashSeconds: number;
  gnashBeaten: boolean;
  /** HP Flint lost to each of Gnash's attacks this loop. */
  readonly gnashHurt: Partial<Record<string, number>>;
}

export type SimEvent =
  | { readonly type: 'scene'; readonly id: string }
  | { readonly type: 'say'; readonly who: 'moss' | 'flint'; readonly text: string }
  | { readonly type: 'toast'; readonly text: string }
  | { readonly type: 'levelUp'; readonly level: number }
  | { readonly type: 'bind'; readonly won: boolean; readonly species: FoeSpecies }
  | { readonly type: 'compare' }
  | { readonly type: 'hurt' }
  | { readonly type: 'kill'; readonly x: number; readonly y: number }
  | { readonly type: 'goal'; readonly id: string };

/** Everything that resets with a new loop. Phaser reads it; only the sim writes it. */
export interface World {
  profile: Profile;
  readonly startProfile: Profile;
  readonly rng: Rng;
  readonly layout: Layout;
  /** The loop's own copy of the tiles (crates break, bars close, floors crumble). */
  readonly grid: TileGrid;
  tilesVersion: number;
  time: number;
  timeScale: number;
  readonly flint: Flint;
  foes: Foe[];
  shots: Shot[];
  hits: Hit[];
  pools: Pool[];
  pickups: Pickup[];
  puddles: Puddle[];
  readonly things: Thing[];
  ally: Ally | null;
  compare: { readonly info: AllyInfo; t: number } | null;
  circle: CircleRun | null;
  glow: number;
  room: number;
  readonly cleared: Set<number>;
  locked: { room: number; tiles: number[] } | null;
  readonly revealed: Set<number>;
  readonly crates: Map<number, number>;
  readonly visited: Set<number>;
  mossVisits: number;
  dying: number;
  ended: { readonly cause: EndCause; readonly time: number } | null;
  readonly stats: LoopStats;
  events: SimEvent[];
  prev: Input;
  nextId: number;
  /** Loop 1: Gnash can't be hurt and swats Flint. */
  readonly scripted: boolean;
  bossSeen: number;
}
