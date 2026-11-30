import type { CellDesign } from '../design';
import type { Behaviour, BossDef, HazardDef, LaneDef, LevelDef, RingDef } from '../level/types';
import type { Rng } from './rng';
import type { Focus, FoodKind, SimEvent, WeedView } from './types';

/**
 * Internal mutable world state. Only the sim touches it; the outside sees
 * fresh readonly views (SimView). Kept in one place so every module
 * (ai, combat, boss, goal) agrees on the shape.
 */

export type Mood = 'swim' | 'chase' | 'flee' | 'graze' | 'bite' | 'hurt' | 'stunned';
export type AiState = 'wander' | 'chase' | 'rest' | 'flee';

export interface Cell {
  readonly id: number;
  readonly species: string; // 'player' or a species id
  design: CellDesign;
  x: number; y: number; angle: number; r: number;
  vx: number; vy: number; // own swimming
  ex: number; ey: number; // pushes (rain crests, pulls, knockback, dash)
  readonly tier: number;
  hp: number; maxHp: number;
  readonly behaviour: Behaviour | 'player' | 'ally' | 'escort' | 'errand';
  mood: Mood;
  focus: Focus;
  rise: number; // seconds left rising from 'below'
  fadeT: number; // seconds spent fading
  invuln: number;
  stun: number;
  spin: number; // rad/s while tumbling in a rain crest
  biteCd: number;
  moodT: number;
  ai: AiState;
  aiT: number;
  heading: number; // wander heading
  readonly speedMul: number;
  readonly chase: number;
  readonly flock: boolean;
  popKey: string; // `${step}:${population}` for respawns ('' = none)
  ring: RingDef | null;
  byPlayer: boolean; // the player dealt the last damage
  dead: boolean;
  /** added (ch2+): special behaviour state (stalker aim/charge/recover, sparker charging/zap, bell whirl/snap, darter scatter). */
  act: string | null;
  actT: number; // seconds in / left of act (per behaviour)
  aim: number; // locked heading (stalker charge)
  glow: number; // 0..1 light it gives off (dinoflagellate flash)
  home: { x: number; y: number } | null; // anchored cells (bell): the stalk's foot
  bySucker: boolean; // the player's sucker drained it (drain goals: any kill by you after that counts)
  /** added (ch4/5): a colony sister; seconds left sick from a toxin dose; seconds in a cloud this dose; already counted as poisoned. */
  ally: boolean;
  sick: number;
  dose: number;
  dosed: boolean;
  /** Lost Euglena: where it waits (it returns here when popped). Volvox: herded into the light. */
  escortHome: { x: number; y: number } | null;
  herded: boolean;
  /** Id of the colony member it hunts (lurkers, copepods, circling packs); -1 = none. */
  prey: number;
  /** A sister dealt the last damage (the colony's pops); a sister's Toxin/Shock cooldown (s left). */
  byAlly: boolean;
  allyCd: number;
}

export interface Food {
  readonly id: number;
  readonly kind: FoodKind;
  x: number; y: number;
  readonly r: number;
  ex: number; ey: number;
  amount: number; // 1 = whole, eaten down to 0
  readonly variant: number;
  focus: Focus;
  rise: number;
  life: number; // seconds left (Infinity for plants)
  readonly step: number;
  /** added: a diatom's glass has been cracked by jaws. */
  cracked?: boolean;
  /** Pollen riding a crest: kept on the arc at angle phi until the crest reaches rel, then let go. */
  ride?: { readonly wave: number; readonly phi: number; readonly rel: number } | null;
  /** Snow algae: seconds spent out of the light (it wilts). */
  wilt?: number;
}

export interface Ring {
  readonly id: number;
  readonly def: RingDef;
  x: number; y: number;
  readonly r: number;
  /** A dropped mutation flies out of its cell (world units/s, decays). */
  vx: number; vy: number;
  /** Seconds before it can be picked up (a drop is seen before it is taken). */
  hold: number;
  /** Sim time it appeared. */
  readonly born: number;
}

export interface Cloud { readonly id: number; x: number; y: number; readonly r: number; life: number; readonly hurt: number; readonly ally?: boolean }
/** A raindrop's wave (see RainView): impact centre c, travel radial from it. Lengths in wu. */
export interface Wave {
  readonly id: number;
  phase: 'warn' | 'crest';
  t: number; // seconds in this phase
  readonly cx: number; readonly cy: number;
  r: number; // crest radius around c
  readonly rEnd: number; // the crest has crossed the whole drop
  readonly speed: number; readonly band: number; readonly strength: number;
  readonly pollen: number;
  readonly hit: Set<number>; // cells already tumbled by this crest
}

/** Poses per boss kind (the generated art's names): whirly idle|pulling|tired|defeated, zoe idle|charging|dizzy|defeated, mossy walking|slurping|coughing|tun. */
export type BossPose = 'idle' | 'pulling' | 'tired' | 'defeated' | 'charging' | 'dizzy' | 'walking' | 'slurping' | 'coughing' | 'tun' | 'sweeping' | 'curled' | 'jumping';
export interface StompWave { x: number; y: number; r: number; readonly rEnd: number; readonly band: number; readonly speed: number; readonly push: number }
export interface Boss {
  readonly def: BossDef;
  x: number; y: number; angle: number;
  readonly r: number;
  hp: number;
  pose: BossPose;
  poseT: number;
  focus: Focus;
  rise: number;
  hitCd: number;
  /** added (zoe/mossy): charge direction (rad), coughs, path index, seconds to the next stomp, stomp rings. */
  dir: number;
  coughs: number;
  pathI: number;
  stompT: number;
  waves: StompWave[];
  /** added (hydra): tentacles; index of the arm sweeping now (-1 = none). (daff): the watched colony member's id, sweeps so far, the jump. */
  arms: { base: number; angle: number; len: number; state: 'rest' | 'sweep' | 'curled'; t: number }[];
  armNow: number;
  target: number;
  watchT: number;
  sweeps: number;
  jump: { fx: number; fy: number; tx: number; ty: number } | null;
}

/** Live state of a hazard zone (HazardDef): its eruption beat. */
export interface HazardState {
  readonly id: number;
  readonly def: HazardDef;
  phase: 'calm' | 'warn' | 'burst';
  t: number; // seconds in this phase
  next: number; // t of the next warn (Infinity = never erupts)
}
/** Live state of a lane: where the player entered it (0..1 along a→b), -1 = not inside. */
export interface LaneState { readonly id: number; readonly def: LaneDef; entered: number; ridden: boolean }

export interface Audit {
  heartsLost: Record<string, number>;
  deaths: number;
  meals: number;
  stepTimes: number[]; // t when each step was reached
  pollen: number; // pollen grains eaten
  tumbles: number; // cells tumbled by crests
  dazedBites: number; // player bites on tumbling cells
  dazedPops: number; // cells the player popped or swallowed while they tumbled
  colonyPops: number; // cells your sisters popped or swallowed (credited to you)
  colonyMeals: number; // meals your sisters ate (half each to your growth)
  colonyTools: number; // Toxin clouds and Shocks your sisters used
}

export interface World {
  readonly level: LevelDef;
  readonly rng: Rng;
  t: number;
  status: 'playing' | 'won' | 'lost';
  sizeStep: number;
  dropR: number;
  readonly player: Cell;
  hearts: number;
  maxHearts: number;
  lives: number;
  dna: number;
  growMeals: number;
  divideMeals: number;
  /** Owned parts at their highest tier (createSim opts.unlocked); owned rings are not spawned. */
  unlocked: Readonly<Record<string, number>>;
  divideLit: boolean;
  cd: { dash: number; toxin: number; shock: number }; // seconds left
  cdMax: { dash: number; toxin: number; shock: number };
  cells: Cell[];
  food: Food[];
  rings: Ring[];
  clouds: Cloud[];
  wave: Wave | null;
  readonly weeds: WeedView[]; // solids: algae strands, crusts, rocks (one-point strands; ice bubbles roll), ice crystals (their grown part)
  readonly weedsView: readonly WeedView[]; // the view's weeds: algae and crusts only (rocks are SimView.rocks)
  boss: Boss | null;
  nextId: number;
  events: SimEvent[];
  prev: { dash: boolean; toxin: boolean; shock: boolean; divide: boolean };
  respawns: { key: string; at: number }[];
  /** First levels: carriers marked for a killer (sim/errand.ts). */
  errands: { carrier: number; at: number; sent: boolean }[];
  plantDue: number[]; // times eaten plant beads come back
  rainNext: number; // t of the next telegraph
  /** added (ch2+): the drop before any drain twist (dropR = baseDrop × drain scale). */
  baseDrop: number;
  /** Flow of the global current now (wu/s) and its signed share of the peak. */
  flow: { x: number; y: number; share: number };
  /** Tide plankton washed in during this half-cycle (CurrentTwist.brings). */
  tideBrought: number;
  /** 0..1 darkness now. */
  dark: number;
  hazards: HazardState[];
  lanes: LaneState[];
  markerNext: number; // index of the next marker to reach
  extraDue: { at: number; kind: 'diatom' | 'mat' | 'snow' }[]; // eaten diatoms/mats/snow algae come back
  lastMeal: number; // t of the last meal (hold goals)
  counters: {
    plants: number; pollen: number; eaten: number; pops: Record<string, number>; rings: string[]; divides: number;
    /** added (ch2+) */
    diatoms: number; mats: number; rides: number; drains: number; hold: number; darkT: number;
    /** added (ch4/5) */
    snow: number; light: number; escorted: number; poisoned: Record<string, number>; herded: number; protect: number; colonyMax: number;
  };
  /** added (ch4): light shafts now; the player is in the light; seconds the player is held by an arm; ice crystals; rolling ice bubbles. */
  shafts: { id: number; x: number; y: number; r: number; strength: number }[];
  warm: boolean;
  held: number;
  crystals: { id: number; index: number; grown: number }[];
  rollers: { index: number; dir: number; spin: number; speed: number }[];
  /** added (ch5): the colony allowed in this level, and the ending flag once won. */
  colony: { size: number; look: boolean; parts: 'none' | 'tier1' | 'full' };
  ending: 'fry' | null;
  escortDue: { at: number; home: { x: number; y: number } }[];
  /** Allies and lost Euglenas alive (0 = hunters only ever see the player). */
  friends: number;
  audit: Audit;
}

export function newCell(w: World, init: Partial<Cell> & Pick<Cell, 'species' | 'design' | 'x' | 'y' | 'r' | 'tier' | 'hp' | 'behaviour'>): Cell {
  return {
    id: w.nextId++, angle: w.rng() * Math.PI * 2, vx: 0, vy: 0, ex: 0, ey: 0,
    maxHp: init.hp, mood: 'swim', focus: 'in', rise: 0, fadeT: 0, invuln: 0, stun: 0, spin: 0, biteCd: 0, moodT: 0,
    ai: 'wander', aiT: 0, heading: w.rng() * Math.PI * 2, speedMul: 1, chase: 4, flock: false, popKey: '',
    ring: null, byPlayer: false, dead: false, act: null, actT: 0, aim: 0, glow: 0, home: null, bySucker: false,
    ally: false, sick: 0, dose: 0, dosed: false, escortHome: null, herded: false, prey: -1, byAlly: false, allyCd: 0,
    ...init,
  };
}
