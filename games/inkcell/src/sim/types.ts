import type { CellDesign } from '../design/types';
import type { LevelDef } from '../level/types';

/**
 * The sim surface (docs/inkcell-sim-contract.md). Fields may be added,
 * never renamed or removed. Additions over the contract are marked "added".
 */

export const STEP = 1 / 60; // fixed step, seconds

export interface SimInput {
  /** Desired heading as a unit vector in world space, or null to drift. Speed comes from the design. */
  readonly steer: { readonly x: number; readonly y: number } | null;
  /** 0..1 throttle (pointer distance on desktop, stick tilt on phones). */
  readonly throttle: number;
  readonly dash: boolean; // edge-triggered inside the sim (held = one press)
  readonly toxin: boolean;
  readonly shock: boolean;
  readonly divide: boolean; // only acts when divideReady
}

export type Focus = 'in' | 'below' | 'fading'; // depth layer: in focus, out-of-focus next size, too small and fading

export interface CellView {
  readonly id: number;
  readonly species: string; // 'player' for the player
  readonly design: CellDesign; // same object while unchanged (renderer caches by identity/hash)
  readonly x: number; readonly y: number; readonly angle: number;
  readonly r: number; // world radius
  readonly tier: number; // size step it belongs to
  readonly hp: number; readonly maxHp: number;
  readonly mood: 'swim' | 'chase' | 'flee' | 'graze' | 'bite' | 'hurt' | 'stunned';
  readonly focus: Focus;
  /** added: part kind of the gene ring this cell carries (null = none). */
  readonly ring?: string | null;
  /** added: the player could swallow this cell right now (combat's swallow rule: fading, or small enough for one of its mouths). */
  readonly edible?: boolean;
  /** added: the player can hurt this cell right now: edible, or one of its mouths bites (jaws, sucker). Drives a carrier's bright glow. */
  readonly attackable?: boolean;
  /** added (ch2+): special behaviour state: stalker aim|charge|recover, sparker charging|zap, bell whirl|snap, darter scatter. */
  readonly act?: string | null;
  /** added: 0..1 light it gives off (dinoflagellate flash). */
  readonly glow?: number;
  /** added: bell cells: the stalk's foot (draw the stalk from here). */
  readonly anchor?: { readonly x: number; readonly y: number } | null;
  /** added: foram: its armoured shell faces `angle`. */
  readonly armorFront?: boolean;
  /** added (ch4): Sun-animalcule: its arms reach this far from its centre (wu). */
  readonly reach?: number;
  /** added (ch4): 0..1 poisoned by a toxin cloud (sick: slow, harmless). */
  readonly poison?: number;
  /** added (ch5): a sister of your colony. */
  readonly ally?: boolean;
}
/** Food kinds. 'pollen' (added): a big golden grain the rain washes in, worth POLLEN meals, any mouth eats it. */
export type FoodKind = 'plant' | 'protein' | 'speck' | 'pollen' | 'diatom' | 'mat' | 'snow';
export interface FoodView {
  readonly id: number; readonly kind: FoodKind; readonly x: number; readonly y: number; readonly r: number; readonly variant: number; readonly focus: Focus;
  /** added: a diatom's glass is cracked open (jaws). */
  readonly cracked?: boolean;
}
export interface RingView {
  readonly id: number; readonly part: string; readonly tier: number; readonly x: number; readonly y: number;
  /** added: world radius of the ring. */
  readonly r?: number;
  /** added: seconds since it appeared (a dropped one pops in). */
  readonly age?: number;
}
export interface CloudView { readonly id: number; readonly x: number; readonly y: number; readonly r: number; readonly life: number /*0..1*/ }
/**
 * A raindrop (~2 mm, far bigger than the screen) landed off screen. One at a time.
 * warn: the telegraph (shadow from that side, rumble, edge arrow); crest: its wave sweeps
 * the whole drop as the arc |p - (cx, cy)| = r (a huge circle, nearly straight on screen),
 * pushing everything it passes along its travel and tumbling small cells.
 */
export interface RainView {
  readonly id: number;
  readonly phase: 'warn' | 'crest';
  /** 0..1 through the telegraph (1 once the crest runs). */
  readonly warn: number;
  /** Unit vector from the player towards the impact (the telegraph arrow); the crest travels the other way. */
  readonly from: { readonly x: number; readonly y: number };
  /** Impact centre (world, far off screen) and crest radius around it. r is where the crest will enter during warn. */
  readonly cx: number; readonly cy: number; readonly r: number;
  /** Disturbed band trailing the crest (wu); the push acts inside it. */
  readonly band: number;
  /** Crest speed and the push in the band (wu/s). */
  readonly speed: number; readonly strength: number;
}
/** An algae strand: polyline (world units) with half thickness r; solid for cells and food. Static for the level. */
export interface WeedView {
  readonly id: number; readonly points: readonly { readonly x: number; readonly y: number }[]; readonly r: number;
  /** added: 'algae' (missing) or 'crust' (mineral crust wall); sand grains and ice bubbles are 'sand'/'ice' (SimView.rocks). */
  readonly kind?: 'algae' | 'crust' | 'sand' | 'ice' | 'crystal';
}
export interface RockView {
  readonly id: number; readonly x: number; readonly y: number; readonly r: number; readonly kind: 'sand' | 'ice';
  /** added (ch4): rolling ice bubbles: roll angle (rad) for drawing. */
  readonly spin?: number;
}
/** added (ch4): a light shaft through the ice. */
export interface ShaftView { readonly id: number; readonly x: number; readonly y: number; readonly r: number; readonly strength: number }
/** added (ch4): an ice crystal growing in from the edge: `points` = the grown, solid part; `full` = the whole crystal. */
export interface IceView {
  readonly id: number; readonly points: readonly { readonly x: number; readonly y: number }[];
  readonly full: readonly { readonly x: number; readonly y: number }[]; readonly r: number; readonly grown: number;
}
export interface TentacleView {
  readonly base: { readonly x: number; readonly y: number }; readonly tip: { readonly x: number; readonly y: number };
  readonly state: 'rest' | 'sweep' | 'curled'; readonly curl: number;
}
export interface CurrentView { readonly x: number; readonly y: number; readonly angle: number; readonly strength: number; readonly phase: number; readonly turnIn: number | null }
export interface LightView { readonly id: number; readonly x: number; readonly y: number; readonly r: number; readonly strength: number; readonly kind: 'glow' | 'shaft' | 'vent' | 'eyes' }
export interface DarkView { readonly level: number; readonly light: number; readonly sources: readonly LightView[] }
export interface HazardView {
  readonly id: number; readonly kind: 'vent' | 'cold'; readonly x: number; readonly y: number; readonly r: number;
  readonly points?: readonly { readonly x: number; readonly y: number }[];
  readonly phase: 'calm' | 'warn' | 'burst'; readonly t: number; readonly heat: number;
  /** added: reach of a burst (wu) */
  readonly reach?: number;
}
export interface LaneView { readonly id: number; readonly a: { readonly x: number; readonly y: number }; readonly b: { readonly x: number; readonly y: number }; readonly r: number; readonly speed: number; readonly ridden: boolean }
export interface MarkerView { readonly id: number; readonly x: number; readonly y: number; readonly r: number; readonly index: number; readonly state: 'done' | 'next' | 'later' }
export interface BossView {
  readonly kind: string; readonly x: number; readonly y: number; readonly angle: number; readonly r: number;
  readonly hp: number; readonly maxHp: number; readonly pose: string; readonly pull?: { readonly r: number; readonly strength: number };
  /** added: 'below' until the player reaches the boss step. */
  readonly focus?: Focus;
  /** added: world points of the crown (hurts while pulling) and the foot (bite it while tired). */
  readonly crown?: { readonly x: number; readonly y: number };
  readonly foot?: { readonly x: number; readonly y: number; readonly r: number };
  /** added (ch2+): the point to bite now (Zoe's tail while dizzy; Whirly's foot while tired), null when it can't be hurt. */
  readonly weak?: { readonly x: number; readonly y: number; readonly r: number } | null;
  /** added: Zoe's charge direction (unit vector) while lining up or running. */
  readonly aim?: { readonly x: number; readonly y: number } | null;
  /** added: Mossy's mouth-tube tip and slurp reach (wu) while slurping. */
  readonly tube?: { readonly x: number; readonly y: number; readonly r: number } | null;
  /** added: Mossy's stomp rings. */
  readonly waves?: readonly { readonly x: number; readonly y: number; readonly r: number; readonly band: number }[];
  /** added: Mossy's coughs so far. */
  readonly hits?: number;
  /** added (ch4): Hydra's tentacles. */
  readonly tentacles?: readonly TentacleView[];
  /** added (ch5): Big Daff's head (hurts) and the colony member it watches (cell id, 0 = player). */
  readonly head?: { readonly x: number; readonly y: number; readonly r: number };
  readonly target?: number | null;
}

export interface SimView {
  readonly t: number;
  readonly status: 'playing' | 'won' | 'lost';
  readonly drop: { readonly r: number }; // world circle centred at 0,0; the meniscus
  readonly sizeStep: number; // current step (0-based)
  readonly viewRadius: number; // world radius the camera should show (grows with steps and eyespots)
  readonly player: CellView;
  readonly cells: readonly CellView[];
  readonly food: readonly FoodView[];
  readonly rings: readonly RingView[];
  readonly clouds: readonly CloudView[];
  /** added (replaces ripples): the current raindrop, or null. */
  readonly rain?: RainView | null;
  readonly boss: BossView | null;
  readonly hearts: number; readonly maxHearts: number; readonly lives: number;
  readonly dna: number; // earned this level (the save adds it to the bank)
  readonly growth: number; // 0..1 towards the next size step
  readonly divideMeter: number; // 0..1; 1 = Divide lit
  readonly cooldowns: { readonly dash: number; readonly toxin: number; readonly shock: number }; // 0 = ready, else 0..1 remaining
  readonly goal: { readonly text: string; readonly progress: number; readonly target: number };
  readonly pointerTo?: { readonly x: number; readonly y: number } | null; // feelers: nearest food/ring
  /** added: algae strands (solid). Same array every view. */
  readonly weeds?: readonly WeedView[];
  /** added: number of size steps in the level. */
  readonly steps?: number;
  /** added: meals eaten this level. */
  readonly meals?: number;
  /** added: seconds of hurt invulnerability left on the player (blink while > 0). */
  readonly invulnerable?: number;
  /** added (ch2+, docs/inkcell-sim-contract.md "Chapters 2-5 additions"). */
  readonly look?: { readonly water: string; readonly depth: string };
  readonly current?: CurrentView | null;
  readonly rocks?: readonly RockView[];
  readonly dark?: DarkView | null;
  readonly hazards?: readonly HazardView[];
  readonly lanes?: readonly LaneView[];
  readonly markers?: readonly MarkerView[];
  /** added: lanes ridden end to end this level. */
  readonly rides?: number;
  /** added (ch4, docs/inkcell-sim-contract.md "Chapters 4-5 additions"). */
  readonly shafts?: readonly ShaftView[];
  readonly cold?: { readonly slow: number; readonly warm: boolean } | null;
  readonly ice?: readonly IceView[];
  readonly lightT?: number;
  /** added (ch5): the colony and the finale. */
  readonly colony?: { readonly size: number; readonly allies: number; readonly protect: number } | null;
  readonly herded?: number;
  readonly ending?: 'fry' | null;
}

/** added (ch5): the save's colony reward, passed to createSim by the app. */
export interface ColonyOptions { readonly size: number; readonly look: boolean; readonly parts: 'none' | 'tier1' | 'full' }
/** added: `unlocked` = the player's owned parts (highest tier each). A ring whose part is owned at >= its tier is not spawned, and its ring goal counts as met. */
export interface SimOptions { readonly colony?: ColonyOptions; readonly unlocked?: Readonly<Record<string, number>> }

export type SimEvent =
  | { type: 'eat'; food: FoodKind | 'cell'; x: number; y: number; dna: number }
  | { type: 'rain'; what: 'warn' | 'crest' | 'tumble'; x: number; y: number } // warn/crest: a point on the impact side; tumble: the cell
  | { type: 'bite' | 'stab' | 'zap'; by: number; target: number; x: number; y: number }
  | { type: 'hurt'; target: number; x: number; y: number } // target 0 = player
  | { type: 'pop'; target: number; x: number; y: number; r: number }
  | { type: 'ring'; part: string; tier: number; x: number; y: number }
  /** A popped or swallowed carrier lets its mutation go: it bursts out at (x, y). */
  | { type: 'ringDrop'; part: string; tier: number; x: number; y: number }
  | { type: 'grow'; sizeStep: number }
  | { type: 'divideReady' }
  | { type: 'lifeGained' } // dividing gave back a lost life (lives never exceed 3)
  | { type: 'divide' } // the scene opens the editor; on return call sim.applyDesign(newDesign)
  | { type: 'heartLost' | 'lifeLost' | 'respawn' }
  | { type: 'dash' | 'toxin' | 'shock'; x: number; y: number }
  | { type: 'boss'; what: string } // what: 'rise' | 'pull' | 'tired' | 'idle' | 'hit' | 'defeated'
  | { type: 'won' | 'lost' }
  | { type: 'crack'; x: number; y: number }
  | { type: 'marker'; index: number; x: number; y: number }
  | { type: 'ride'; lane: number }
  | { type: 'erupt'; what: 'warn' | 'burst'; hazard: number; x: number; y: number }
  | { type: 'glow'; target: number; x: number; y: number }
  | { type: 'tide'; what: 'turn' | 'slack' }
  | { type: 'snow'; what: 'warm' | 'cold' }
  | { type: 'catch'; by: number; target: number; x: number; y: number }
  | { type: 'poisoned'; target: number; x: number; y: number }
  | { type: 'escort'; what: 'follow' | 'saved' | 'lost'; target: number; x: number; y: number }
  | { type: 'ally'; what: 'join' | 'lost'; target: number; x: number; y: number }
  | { type: 'herd'; target: number; x: number; y: number };

export interface Sim {
  readonly view: SimView;
  step(input: SimInput): readonly SimEvent[];
  applyDesign(design: CellDesign): void; // after the editor; full hearts
}

export type CreateSim = (level: LevelDef, design: CellDesign, seed: number, opts?: SimOptions) => Sim;

export const IDLE_INPUT: SimInput = { steer: null, throttle: 0, dash: false, toxin: false, shock: false, divide: false };

export { createSim } from './sim';
