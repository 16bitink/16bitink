import type { BodySize, EyeLook, InkName, MutationKey, Pattern, PartKind, SpeciesId, Tier, Trim } from '../design';

/**
 * The level format. Plain JSON-able data: chapter 1 is bundled as TS files
 * (src/level/ch1), paid chapters come from the server and go through
 * validateLevel before the sim sees them. Read docs/inkcell-level-kit.md.
 *
 * Units: world units (wu). The player's radius at size step k is
 * PLAYER_R0 × GROW_FACTOR^k = 10 × 1.6^k wu. A population of tier k uses
 * the same scale: radius = species size × 10 × 1.6^k × scale.
 */

/** NPC behaviours (what each does: docs/inkcell-level-kit.md). */
export const BEHAVIOURS = ['drift', 'graze', 'hunt', 'defend', 'engulf', 'charge', 'zap', 'anchor', 'pack', 'glow', 'catch', 'light', 'lurk', 'roll', 'jump', 'circle'] as const;
export type Behaviour = (typeof BEHAVIOURS)[number];

/** Species a level may place (Speck is the player). */
export type NpcSpecies = Exclude<SpeciesId, 'speck' | 'sister'>;

export interface PopulationDef {
  readonly species: NpcSpecies;
  readonly count: number;
  /** Defaults to the species' own (bacterium drift, grazer graze, nipper hunt, puffball defend, blob engulf). */
  readonly behaviour?: Behaviour;
  /** Size tier; defaults to the step it is listed in. Radius = species size × 10 × 1.6^tier × scale. */
  readonly tier?: number;
  /** Extra radius multiplier (default 1). Keep 0.8..1.25 or the size rules (snack < 0.6×) shift. */
  readonly scale?: number;
  /** Speed multiplier on the species' measured speed (default 1). */
  readonly speed?: number;
  /** Hunters: seconds a chase lasts before giving up (default 4). */
  readonly chase?: number;
  /** Same species steer a little together. */
  readonly flock?: boolean;
  /** Seconds before a popped/eaten member is replaced (default 8; 0 = never). Only while this is the current step. */
  readonly respawn?: number;
}

export interface RingDef {
  /** A part, or BODY_SIZE_KEY ('body', tier = the size II/III): only boss drops carry a body size. */
  readonly part: MutationKey;
  readonly tier: Tier;
  /** A cell of this species carries the ring (one is added to the step's population, behaviour default). Pop or swallow it. */
  readonly carrier?: NpcSpecies;
  /** Carrier tier (defaults to the step). */
  readonly carrierTier?: number;
  /** First levels, while the player cannot kill yet: once the carrier is on screen a hunter of this species darts in, pops it (the mutation drops) and swims off. */
  readonly killer?: NpcSpecies;
  /** Where a carrier starts, or (no carrier) a loose ring at this point (world units). Chapter 1 never uses loose rings: mutations drop from cells. */
  readonly at?: { readonly x: number; readonly y: number };
}

/** One size step of a level. Its population appears 'below' (out of focus) during the step before and rises when you grow into it. */
export interface StepDef {
  /** Drop radius (wu) while this is the current step. Never smaller than the step before. */
  readonly drop: number;
  /** Meals that fill the growth bar in this step (plant bead 1, protein bead 1, swallowed cell 2). */
  readonly grow: number;
  /** Plant beads kept in the drop during this step (eaten ones come back). */
  readonly plants: number;
  /** Seconds before an eaten plant bead comes back (default 3). */
  readonly plantRespawn?: number;
  /** 0..1 share of plant beads (and mats) that grow beside hazards (food grows thickest near the heat). Default 0. */
  readonly nearHeat?: number;
  /** Diatoms kept in the drop (glass boxes: any mouth eats slowly, jaws crack fast; 3 meals). Default 0. */
  readonly diatoms?: number;
  /** Mat-cell food beads kept on crust walls (weeds of kind 'crust'; any mouth, 1 meal). Default 0. */
  readonly mats?: number;
  /** Snow algae kept inside the light shafts (plant food that grows only in the light). Default 0. */
  readonly snow?: number;
  readonly populations: readonly PopulationDef[];
  readonly rings?: readonly RingDef[];
}

export interface RainTwist {
  readonly kind: 'rain';
  /** Mean seconds between raindrops (each gap × 0.8..1.2, never shorter than a crest + 3 s calm). 12-18 reads as a rhythm. */
  readonly every: number;
  /** Push in the crest's band, player radii per second (Speck swims 2.3): 3 = you can just hold, 4 = strong. */
  readonly strength: number;
  /** Pollen grains each drop washes in (default 3), riding the crest and dropped on screen in its wake. */
  readonly pollen?: number;
}
/**
 * A global current (the tide). `tide`: flows towards `angle` at up to `strength` player radii/s, slackens,
 * then flows the other way: strength × sin(2π (t / period + phase)). `steady`: always `strength` towards
 * `angle`. Things in the lee of a rock (sand grain) drift much less.
 */
export interface CurrentTwist {
  readonly kind: 'current';
  readonly mode: 'tide' | 'steady';
  readonly angle: number;
  /** Peak flow, player radii/s (Speck swims ~2.3; 1 = noticeable, 1.6 = strong, 2.2 = hard to swim against). */
  readonly strength: number;
  /** Tide: seconds for a whole in-slack-out-slack cycle (30-90 reads well). */
  readonly period?: number;
  /** Tide: 0..1 start point in the cycle (0 = slack, flow about to come in). */
  readonly phase?: number;
  /** Food each half-cycle of flow washes in from upstream, just off screen (default 0): diatoms (3 meals) unless `bringsKind` says 'plant'. */
  readonly brings?: number;
  readonly bringsKind?: 'diatom' | 'plant';
}
/** Darkness (night). `light`: radius of the pool of light round the player, player radii. */
export interface DarkTwist {
  readonly kind: 'dark';
  readonly light: number;
  /** Seconds into the level the night falls (default 0) and lifts (default never). Fades over 3 s. */
  readonly from?: number;
  readonly until?: number;
}
/** The drop's radius over time (low tide drains the pool): × scale at `at` seconds, linear between, holding the last. */
export interface DrainTwist {
  readonly kind: 'drain';
  readonly keys: readonly { readonly at: number; readonly scale: number }[];
}
/** The cold (chapter 4): everyone outside a light shaft swims at `slow` × their speed. */
export interface ColdTwist {
  readonly kind: 'cold';
  /** Speed share outside the light, 0.3..1 (0.6 = clearly sluggish). */
  readonly slow: number;
}
export type TwistDef = RainTwist | CurrentTwist | DarkTwist | DrainTwist | ColdTwist;

/**
 * A light shaft through a crack in the ice (chapter 4): a circle of warm, lit water. It drifts from (x, y) to `to`
 * and back once every `period` s (smooth), starting `phase` (0..1) into the swing, and is lit from `from` to
 * `until` s (3 s fades). Snow algae grow only inside shafts; the cold does not reach in.
 */
export interface ShaftDef {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly to?: { readonly x: number; readonly y: number };
  readonly period?: number;
  readonly phase?: number;
  readonly from?: number;
  readonly until?: number;
}

/** An ice crystal growing in from the drop's edge: a solid polyline that grows from points[0] to its full length between `from` and `until` s. */
export interface IceDef {
  readonly points: readonly { readonly x: number; readonly y: number }[];
  readonly r: number;
  readonly from?: number;
  readonly until: number;
}

/** A solid round boulder (sand grain, ice bubble), for the whole level. */
export interface RockDef {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly kind?: 'sand' | 'ice';
  /** Ice bubbles: roll slowly about at this speed (player radii/s of the start step), bouncing off the edge and other rocks. */
  readonly roll?: number;
}

/**
 * A hazard zone (hot plume over a vent): a circle (x, y, r) or a polyline (points, r). Inside it the player
 * loses `damage` hearts per second. `beat`: an eruption every `every` s (first at `offset`): `warn` s of rumble,
 * then `burst` s of a hot blast with `burstDamage` hearts/s and an outward push of `push` player radii/s
 * reaching `reach` × r.
 */
export interface HazardDef {
  readonly kind?: 'vent' | 'cold';
  readonly x?: number;
  readonly y?: number;
  readonly points?: readonly { readonly x: number; readonly y: number }[];
  readonly r: number;
  readonly damage: number;
  readonly beat?: { readonly every: number; readonly offset?: number; readonly warn?: number; readonly burst?: number; readonly burstDamage?: number; readonly push?: number; readonly reach?: number };
}

/** A lane (bubble column): everything inside the capsule a→b (half width r) is carried towards b at `speed` player radii/s. */
export interface LaneDef {
  readonly a: { readonly x: number; readonly y: number };
  readonly b: { readonly x: number; readonly y: number };
  readonly r: number;
  readonly speed: number;
}

/** A place to reach (shell marker); a 'reach' goal takes them in list order. r defaults to 2 player radii of the start step. */
export interface MarkerDef {
  readonly x: number;
  readonly y: number;
  readonly r?: number;
}

export type WaterLook = 'tile' | 'tidepool' | 'tidepool-night' | 'hotspring' | 'winterpond' | 'oldlake';
export type DepthLook = 'puddle' | 'tidepool' | 'hotspring' | 'winterpond' | 'oldlake';

/** An algae strand: a polyline with thickness `r` (wu), solid for cells and beads in every step. */
export interface WeedDef {
  /** 2..16 points, world units. Keep the drop centre (the start) clear and leave gaps to swim through. */
  readonly points: readonly { readonly x: number; readonly y: number }[];
  /** Half thickness (wu), 2..120. */
  readonly r: number;
  /** 'algae' (default) or 'crust' (a mineral crust wall: same physics, drawn as rock; mats grow on it). */
  readonly kind?: 'algae' | 'crust';
}

export interface WhirlyDef {
  readonly kind: 'whirly';
  /** Rises into focus when the player reaches this step (its 'below' before). */
  readonly step: number;
  /** Hearts of damage to beat it. */
  readonly hp: number;
  /** Radius in player radii at that step. */
  readonly scale: number;
  readonly x: number;
  readonly y: number;
  /** Pull reach in boss radii, and pull speed at the crown in player radii/s. */
  readonly pull: { readonly reach: number; readonly strength: number };
  /** Seconds per pose: idle → pulling → tired → idle … */
  readonly cycle: { readonly idle: number; readonly pull: number; readonly tired: number };
}

/**
 * Captain Zoe (chapter 2): aims at you while `idle` s, then charges in a straight line at `speed` player
 * radii/s (plus the current along its track). Ramming a rock makes it `dizzy` s: its tail (the back) can be
 * bitten. Hitting the drop's edge just stops it. Touching its front while charging costs a heart.
 */
export interface ZoeDef {
  readonly kind: 'zoe';
  readonly step: number; readonly hp: number; readonly scale: number; readonly x: number; readonly y: number;
  readonly speed: number;
  readonly cycle: { readonly idle: number; readonly dizzy: number; readonly charge?: number };
}

/**
 * Mossy (chapter 3): walks `path` (world points, looping) for `walk` s, then slurps for `slurp` s: its mouth
 * tube pulls cells and food in a cone ahead (reach × radius, strength player radii/s) and swallows them.
 * The player's Shock reaching Mossy during a slurp makes it cough (`coughs` to win: it curls into a tun).
 * Every `stomp` s while walking it stamps: a ring wave pushes everything out, a heart if you are under it.
 */
export interface MossyDef {
  readonly kind: 'mossy';
  readonly step: number; readonly scale: number; readonly x: number; readonly y: number;
  readonly path: readonly { readonly x: number; readonly y: number }[];
  /** Walking speed, player radii/s. */
  readonly speed: number;
  readonly coughs: number;
  readonly pull: { readonly reach: number; readonly strength: number };
  readonly cycle: { readonly walk: number; readonly slurp: number; readonly cough?: number; readonly stomp?: number };
}

/**
 * Hydra (chapter 4): rooted at (x, y), `tentacles` arms reaching `reach` × its radius. In turns one arm sweeps its
 * zone (± `arc` rad) for `cycle.sweep` s, with `cycle.rest` s between turns; a sweeping arm grabs (a heart, thrown off).
 * A toxin cloud touching an arm curls it for `curl` s; with every arm curled the body can be bitten (`hp` hearts) for
 * `cycle.open` s, then every arm uncurls together.
 */
export interface HydraDef {
  readonly kind: 'hydra';
  readonly step: number; readonly hp: number; readonly scale: number; readonly x: number; readonly y: number;
  readonly tentacles: number;
  readonly reach: number;
  readonly arc?: number;
  readonly curl: number;
  /** sweep: s an arm sweeps; rest: s between turns; open: s the body stays open once every arm is curled (default 7). */
  readonly cycle: { readonly sweep: number; readonly rest: number; readonly open?: number };
}

/**
 * Big Daff (chapter 5): a water flea. It watches one colony member (the nearest to its head, re-picked every
 * `cycle.watch` s), turns to it and sweeps a huge current towards its head (`pull`, like Whirly's) for `cycle.sweep` s,
 * rests `cycle.idle` s, and every few sweeps jumps (`cycle.jump` s in the air) to a spot near its target. While it
 * sweeps its back takes bites, only from colony members it is not watching: one draws it, the others bite.
 */
export interface DaffDef {
  readonly kind: 'daff';
  readonly step: number; readonly hp: number; readonly scale: number; readonly x: number; readonly y: number;
  readonly pull: { readonly reach: number; readonly strength: number };
  /** Turn rate towards its target (rad/s). Default 0.8. */
  readonly turn?: number;
  readonly cycle: { readonly idle: number; readonly sweep: number; readonly jump: number; readonly watch?: number; readonly jumpEvery?: number };
}

export type BossDef = WhirlyDef | ZoeDef | MossyDef | HydraDef | DaffDef;

export type GoalDef = (
  | { readonly kind: 'eat'; readonly count: number; readonly food: 'plant' | 'pollen' | 'diatom' | 'mat' | 'snow' | 'any' }
  | { readonly kind: 'grow'; readonly step: number }
  | { readonly kind: 'ring'; readonly part: MutationKey }
  | { readonly kind: 'pop'; readonly species: NpcSpecies; readonly count: number }
  | { readonly kind: 'divide'; readonly count: number }
  /** Wear this part; `tier` (default any) asks for at least that tier. */
  | { readonly kind: 'hasPart'; readonly part: PartKind; readonly tier?: Tier }
  /** `in: 'dark'` counts only seconds while the night is on (a dark twist). */
  | { readonly kind: 'survive'; readonly seconds: number; readonly in?: 'dark' }
  /** Crack (eat) N diatoms. */
  | { readonly kind: 'crack'; readonly count: number }
  /** Reach the level's markers in order (count defaults to all of them). */
  | { readonly kind: 'reach'; readonly count?: number }
  /** Ride N lanes (bubble columns) end to end. */
  | { readonly kind: 'ride'; readonly count: number }
  /** Hold within `within` player radii (default 3) of a hazard for T seconds in total while eating (a meal in the last 4 s). */
  | { readonly kind: 'hold'; readonly seconds: number; readonly within?: number }
  /** Drain N cells with the sucker (pops and swallows by a sucker). */
  | { readonly kind: 'drain'; readonly count: number }
  | { readonly kind: 'boss' }
  /** Chapter 4: seconds in the light shafts in total. */
  | { readonly kind: 'light'; readonly seconds: number }
  /** Lead the lost Euglenas (LevelDef.escorts) into a light shaft (count defaults to all of them). */
  | { readonly kind: 'escort'; readonly count?: number }
  /** Poison N cells (of `species`, or any hunter) with a full toxin dose. */
  | { readonly kind: 'poison'; readonly count: number; readonly species?: NpcSpecies }
  /** Chapter 5: have N sisters with you at once. */
  | { readonly kind: 'colony'; readonly count: number }
  /** Keep at least `count` (default 1) sisters alive for T seconds in total. */
  | { readonly kind: 'protect'; readonly seconds: number; readonly count?: number }
  /** Push N Volvox into a light shaft. */
  | { readonly kind: 'herd'; readonly count: number }
  | { readonly kind: 'all'; readonly goals: readonly GoalDef[] }
) & {
  /** Shown on the level card and HUD; generated from the goal when missing. */
  readonly text?: string;
};

/** What a cleared level gives the editor, on top of the gene rings found in play ("Something new after every level"). */
export interface RewardDef {
  readonly parts?: readonly { readonly kind: PartKind; readonly tier: Tier }[];
  readonly inks?: readonly InkName[];
  readonly patterns?: readonly Pattern[];
  /** Eye looks beyond the four free ones (starry, brave, glowing, crown). */
  readonly eyes?: readonly EyeLook[];
  /** Membrane trims (frost). */
  readonly trims?: readonly Trim[];
  /**
   * Chapter 5's colony: `size` sisters that stay with you after a divide (1-3, the highest earned counts),
   * `look` sisters copy your ink and pattern, `parts` sisters share your parts: 'tier1' (at tier I) or 'full'.
   */
  readonly colony?: { readonly size?: number; readonly look?: boolean; readonly parts?: 'tier1' | 'full' };
  /** Body size unlocked (2 or 3): the boss drops of L20 and L30 (clearedGives). */
  readonly bodySize?: BodySize;
}

/** One mutation a beaten boss drops: a part at a tier, or { part: 'body', tier: 2 | 3 } (a body size). */
export interface BossDrop {
  readonly part: MutationKey;
  readonly tier: Tier;
}

/** A level's boss drops as a list (bossDrop may be one drop or several). */
export const bossDrops = (l: Pick<LevelDef, 'bossDrop'>): readonly BossDrop[] =>
  l.bossDrop === undefined ? [] : Array.isArray(l.bossDrop) ? (l.bossDrop as readonly BossDrop[]) : [l.bossDrop as BossDrop];

export interface LevelDef {
  /** 'ch1-1' … */
  readonly id: string;
  /** 1-50, running on (chapter 2's first is 11). */
  readonly number: number;
  readonly chapter: number;
  readonly name: string;
  /** One line on the level card. */
  readonly intro: string;
  readonly goal: GoalDef;
  /** Step the level starts in (index into steps; usually 0). */
  readonly startStep: number;
  readonly steps: readonly StepDef[];
  readonly twists?: readonly TwistDef[];
  readonly boss?: BossDef;
  /**
   * The boss drops this mutation, or these (up to 3), when beaten: each bursts out like a carrier's. Pair every
   * drop with a `ring` goal so the level waits for each pickup. `{ part: 'body', tier: 2 }` = body size II.
   */
  readonly bossDrop?: BossDrop | readonly BossDrop[];
  /** Algae strands and crust walls (solid, cells slide along them; bots steer round their ends). */
  readonly weeds?: readonly WeedDef[];
  /** Solid round boulders (sand grains): up to 24. */
  readonly rocks?: readonly RockDef[];
  /** Hazard zones (hot plumes): up to 12. */
  readonly hazards?: readonly HazardDef[];
  /** Lanes (bubble columns): up to 12. */
  readonly lanes?: readonly LaneDef[];
  /** Places to reach in order (shell markers): up to 8. */
  readonly markers?: readonly MarkerDef[];
  /** Light shafts (chapter 4, and the lake's sunlight): up to 8. */
  readonly shafts?: readonly ShaftDef[];
  /** Ice crystals growing in from the edge: up to 12. */
  readonly ice?: readonly IceDef[];
  /** Lost Euglenas to lead into the light (escort goals): up to 4 start points. */
  readonly escorts?: readonly { readonly x: number; readonly y: number }[];
  /**
   * The colony in this level on top of the save's colony reward (chapter 5): `size` sisters may stay after a divide
   * (the larger of this and the save counts), `start` of them are with you from the start; look/parts as RewardDef.colony.
   */
  readonly colony?: { readonly size?: number; readonly start?: number; readonly look?: boolean; readonly parts?: 'tier1' | 'full' };
  /** The finale: winning plays this ending (SimView.ending). */
  readonly ending?: 'fry';
  /** Backdrop: water tile and depth set (defaults by chapter: 1 tile/puddle, 2 tidepool, 3 hotspring, 4 winterpond, 5 oldlake). */
  readonly look?: { readonly water?: WaterLook; readonly depth?: DepthLook };
  /** Divide button: lights after this many meals. Missing = no Divide in this level. */
  readonly divide?: { readonly meals: number };
  /** Parts the player is expected to own by now (the lab and bots add them to Speck; the game never forces them). */
  readonly expects?: readonly PartKind[];
  /** Given on the win card: new parts, inks and patterns for the editor. */
  readonly reward?: RewardDef;
}
