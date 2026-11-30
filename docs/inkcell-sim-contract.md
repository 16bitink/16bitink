# InkCell sim contract (src/sim/types.ts) — shared by the sim agent and the scenes agent

The sim agent implements this surface exactly (it may ADD fields, never rename or remove). The scenes agent codes against it and may stub `createSim` with a tiny fake until the real one lands.

```ts
import type { CellDesign } from '../design/types';
import type { LevelDef } from '../level/types';

export const STEP = 1 / 60;               // fixed step, seconds

export interface SimInput {
  /** Desired heading as a unit vector in world space, or null to drift. Speed comes from the design. */
  readonly steer: { readonly x: number; readonly y: number } | null;
  /** 0..1 throttle (pointer distance on desktop, stick tilt on phones). */
  readonly throttle: number;
  readonly dash: boolean;   // edge-triggered inside the sim (held = one press)
  readonly toxin: boolean;
  readonly shock: boolean;
  readonly divide: boolean; // only acts when divideReady
}

export type Focus = 'in' | 'below' | 'fading';   // depth layer: in focus, out-of-focus next size, too small and fading

export interface CellView {
  readonly id: number;
  readonly species: string;        // 'player' for the player
  readonly design: CellDesign;     // same object while unchanged (renderer caches by identity/hash)
  readonly x: number; readonly y: number; readonly angle: number;
  readonly r: number;              // world radius
  readonly tier: number;           // size step it belongs to
  readonly hp: number; readonly maxHp: number;
  readonly mood: 'swim' | 'chase' | 'flee' | 'graze' | 'bite' | 'hurt' | 'stunned';
  readonly focus: Focus;
  readonly ring?: string | null;   // added: part kind of the gene ring it carries
  readonly edible?: boolean;       // added (view only): the player could swallow it right now, by combat's swallowsWhole rule (fading, or ratio < SNACK_RATIO, or < JAWS_SWALLOW for a non-filter mouth); the ring pointer reads it
}
export type FoodKind = 'plant' | 'protein' | 'speck' | 'pollen';   // added 'pollen': the rain's golden grain, any mouth, 4 meals
export interface FoodView { readonly id: number; readonly kind: FoodKind; readonly x: number; readonly y: number; readonly r: number; readonly variant: number; readonly focus: Focus }
export interface RingView { readonly id: number; readonly part: string; readonly tier: number; readonly x: number; readonly y: number }
export interface CloudView { readonly id: number; readonly x: number; readonly y: number; readonly r: number; readonly life: number /*0..1*/ }
// RippleView (small ripple circles) was removed with the rain redesign (2026-11-30); the rain is RainView.
/** A raindrop landed off screen; one at a time. warn = telegraph (shadow, rumble, edge arrow towards `from`);
 *  crest = the arc |p - (cx, cy)| = r sweeping the drop, pushing inside the trailing band, tumbling small cells. */
export interface RainView {
  readonly id: number;
  readonly phase: 'warn' | 'crest';
  readonly warn: number;                                  // 0..1 through the telegraph (1 during the crest)
  readonly from: { readonly x: number; readonly y: number }; // unit vector player → impact (the arrow); the crest travels the other way
  readonly cx: number; readonly cy: number; readonly r: number; // impact centre (far off screen) and crest radius
  readonly band: number;                                  // trailing band (wu); the push acts inside it
  readonly speed: number; readonly strength: number;      // crest speed and push (wu/s)
}
/** Algae strand: a polyline (world units) with half thickness r. Solid for cells and food (they slide along it). Static for the level: the same array every view. */
export interface WeedView { readonly id: number; readonly points: readonly { readonly x: number; readonly y: number }[]; readonly r: number }
export interface BossView { readonly kind: string; readonly x: number; readonly y: number; readonly angle: number; readonly r: number; readonly hp: number; readonly maxHp: number; readonly pose: string; readonly pull?: { readonly r: number; readonly strength: number } }

export interface SimView {
  readonly t: number;
  readonly status: 'playing' | 'won' | 'lost';
  readonly drop: { readonly r: number };          // world circle centred at 0,0; the meniscus
  readonly sizeStep: number;                      // current step (0-based)
  readonly viewRadius: number;                    // world radius the camera should show (grows with steps and eyespots)
  readonly player: CellView;
  readonly cells: readonly CellView[];
  readonly food: readonly FoodView[];
  readonly rings: readonly RingView[];
  readonly clouds: readonly CloudView[];
  readonly rain?: RainView | null;                // replaces ripples: the current raindrop, or null
  readonly boss: BossView | null;
  readonly weeds?: readonly WeedView[];           // added: algae strands (LevelDef.weeds); [] when the level has none
  readonly hearts: number; readonly maxHearts: number; readonly lives: number;
  readonly dna: number;                           // earned this level (the save adds it to the bank)
  readonly growth: number;                        // 0..1 towards the next size step
  readonly divideMeter: number;                   // 0..1; 1 = Divide lit
  readonly cooldowns: { readonly dash: number; readonly toxin: number; readonly shock: number }; // 0 = ready, else 0..1 remaining
  readonly goal: { readonly text: string; readonly progress: number; readonly target: number };
  readonly pointerTo?: { readonly x: number; readonly y: number } | null; // feelers: nearest food/ring
}

export type SimEvent =
  | { type: 'eat'; food: FoodKind | 'cell'; x: number; y: number; dna: number }
  | { type: 'rain'; what: 'warn' | 'crest' | 'tumble'; x: number; y: number }   // warn/crest: a point towards the impact; tumble: the cell
  | { type: 'bite' | 'stab' | 'zap'; by: number; target: number; x: number; y: number }
  | { type: 'hurt'; target: number; x: number; y: number }          // target 0 = player
  | { type: 'pop'; target: number; x: number; y: number; r: number }
  | { type: 'ring'; part: string; tier: number; x: number; y: number }
  | { type: 'grow'; sizeStep: number }
  | { type: 'divideReady' }
  | { type: 'divide' }                                              // the scene opens the editor; on return call sim.applyDesign(newDesign)
  | { type: 'heartLost' | 'lifeLost' | 'respawn' }
  | { type: 'dash' | 'toxin' | 'shock'; x: number; y: number }
  | { type: 'boss'; what: string }
  | { type: 'won' | 'lost' };

export interface Sim {
  readonly view: SimView;
  step(input: SimInput): readonly SimEvent[];
  applyDesign(design: CellDesign): void;   // after the editor; full hearts
}
export function createSim(level: LevelDef, design: CellDesign, seed: number): Sim;
```

The player id is 0. Coordinates: world units, +x right, +y down, angle radians (0 = +x).

## Chapters 2-5 additions (engine agent E1, 2026-11-30)

All optional on the view (chapter 1 levels leave them empty/null), all added, nothing renamed. The scenes agent renders them; the sim already fills them.

```ts
// World look: which generated backdrop to use (src/art/img: water-<water>, depth-<depth>-*).
SimView.look?: { water: 'tile' | 'tidepool' | 'tidepool-night' | 'hotspring' | 'winterpond' | 'oldlake'; depth: 'puddle' | 'tidepool' | 'hotspring' | 'winterpond' | 'oldlake' };

// Global current (the tide, a lake current): the flow every loose thing drifts with right now.
SimView.current?: {
  x: number; y: number;            // flow velocity now, wu/s (0,0 at slack water)
  angle: number;                   // direction the flow pulls towards when it is "in" (rad), for the tide dial's arrow
  strength: number;                // |flow| now ÷ the level's peak, -1..1 (sign = in/out for a tide; for the dial)
  phase: number;                   // 0..1 through the cycle (tide dial hand)
  turnIn: number | null;           // seconds until the flow next reverses (null = steady)
} | null;

// Solid round boulders (sand grains, ice bubbles): cells and food slide round them; things in their lee drift less.
SimView.rocks?: readonly { id: number; x: number; y: number; r: number; kind: 'sand' | 'ice' }[];
// WeedView gains kind?: 'algae' | 'crust'   (crust = a mineral crust wall, drawn orange/ochre; missing = algae)

// Darkness (night pool, the deep): draw the world dark outside the light; bots see only lit things.
SimView.dark?: {
  level: number;                   // 0..1 how dark right now (fades in/out over 3 s)
  light: number;                   // wu: radius of the pool of light round the player
  sources: readonly { id: number; x: number; y: number; r: number; strength: number /*0..1*/; kind: 'glow' | 'shaft' | 'vent' | 'eyes' }[];
} | null;

// Hazard zones (hot plumes over vents): hurt over time inside; some erupt on a beat.
SimView.hazards?: readonly {
  id: number; kind: 'vent' | 'cold';
  x: number; y: number; r: number;                 // circle zone (polyline zones: points + r below)
  points?: readonly { x: number; y: number }[];    // set for a polyline zone (x, y = its first point)
  phase: 'calm' | 'warn' | 'burst';                // warn = rumble/shake before an eruption, burst = the hot blast
  t: number;                                       // 0..1 through the current phase (calm: to the next warn)
  heat: number;                                    // 0..1 how hot to draw it (calm plume ~0.4, burst 1)
}[];

// Lanes (bubble columns): zones that carry everything fast from a to b.
SimView.lanes?: readonly { id: number; a: { x: number; y: number }; b: { x: number; y: number }; r: number; speed: number /*wu/s*/; ridden: boolean /*the player rode it this level*/ }[];

// Lanes ridden end to end so far (ride goals): SimView.rides?: number

// Markers (shell markers) to reach in order.
SimView.markers?: readonly { id: number; x: number; y: number; r: number; index: number; state: 'done' | 'next' | 'later' }[];

// CellView additions
CellView.act?: string | null;      // special behaviour state for the renderer, per species:
                                   //   stalker 'aim' | 'charge' | 'recover'; sparker 'charging' | 'zap'; bell 'whirl' | 'snap';
                                   //   darter 'scatter' (fleeing as a pack); foram/diatom-like: null
CellView.glow?: number;            // 0..1 light it gives off now (dinoflagellate flash when bumped; draw a blue glow)
CellView.anchor?: { x: number; y: number } | null; // bell cells: the stalk's foot on the crust (draw the stalk from here to the cell)
CellView.armorFront?: boolean;     // foram: the armoured front shell faces `angle`

// FoodKind gains 'diatom' (glass box: any mouth eats it slowly, jaws crack it fast; 3 meals) and 'mat' (mat-cell food on crusts: any mouth, 1 meal).
// FoodView.cracked?: boolean        // diatom: jaws have cracked the glass (draw it open)

// BossView: kind 'whirly' | 'zoe' | 'mossy'; pose per kind (matches the generated art names <kind>-<pose>):
//   whirly idle | pulling | tired | defeated
//   zoe    idle | charging | dizzy | defeated       (idle includes aiming; charging = straight-line run)
//   mossy  walking | slurping | coughing | tun      (tun = defeated, curled asleep)
BossView.weak?: { x: number; y: number; r: number } | null;   // the point to bite now (Zoe's tail while dizzy), null when it can't be hurt
BossView.aim?: { x: number; y: number } | null;               // Zoe: unit vector of the charge it is lining up / running (draw a faint track)
BossView.tube?: { x: number; y: number; r: number } | null;   // Mossy: mouth-tube tip and its slurp reach (wu) while slurping
BossView.waves?: readonly { x: number; y: number; r: number; band: number }[]; // Mossy's stomp rings (expanding)
BossView.hits?: number;                                        // Mossy: coughs so far (3 = tun)

// SimEvents added
| { type: 'crack'; x: number; y: number }                     // jaws cracked a diatom
| { type: 'marker'; index: number; x: number; y: number }     // reached a marker
| { type: 'ride'; lane: number }                              // finished riding a lane end to end
| { type: 'erupt'; what: 'warn' | 'burst'; hazard: number; x: number; y: number }
| { type: 'glow'; target: number; x: number; y: number }      // a dinoflagellate flashed
| { type: 'zap'; by: number; target: number; x: number; y: number }  // (existing type) also a Sparker's zap (target 0 = player, -1 = nobody)
| { type: 'boss'; what: 'charge' | 'ram' | 'dizzy' | 'slurp' | 'cough' | 'stomp' | 'tun' | ... }
| { type: 'tide'; what: 'turn' | 'slack' }                    // the current reversed / went slack
```

### Cosmetics added (src/design/types.ts)

- Inks: + `gold` (9th; warm metallic yellow wash, a fine glint).
- Patterns: + `spots` (round dots, sky-ink friendly), `scales` (overlapping arcs like a pinecone), `frost` (fine white crystal veins from the edge), `glow` (soft inner light that shimmers like a night-pool dinoflagellate: a slow pulse).
- Eye looks: + `starry` (pupils with a tiny 4-point star highlight), `brave` (level brows, a determined squint), `glowing` (pale eyes with a soft halo; in the dark they add a small light source of kind 'eyes'), `crown` (bright eyes under a tiny three-point crown drawn on the membrane above them).
- Membrane trim (`CellDesign.trim?`): `none` (default) | `frost` (frost-white double edge with tiny ice teeth: Hydra's gift).
- Body size (`CellDesign.size?`): 1 (default) | 2 | 3. Membrane and shell footprints (hit arcs, overlap rule) × `BODY_SIZE.span` per step (`partSpan`), + `BODY_SIZE.hearts` max hearts, turn × `BODY_SIZE.turn`, top speed × `BODY_SIZE.speed` (`src/design/bodySize.ts`, applied in `stats()`). validate takes `cosmetics.bodySize` (the largest unlocked); the save keeps `bodySize`.
- Locked until earned, like inks: the save's `eyes` and `trims` lists (see the kit's reward section).

## Chapters 4-5 additions (engine agent E2, 2026-11-30)

Same rules: all optional, added, nothing renamed; chapter 1-3 levels leave them empty/null. The sim fills them.

```ts
// createSim gains an optional 4th argument: the save's colony reward (chapter 5). The app passes save.colony.
createSim(level, design, seed, opts?: { unlocked?: Record<PartKind, Tier> /*owned parts*/; colony?: { size: number /*0-3*/; look: boolean; parts: 'none' | 'tier1' | 'full' } }): Sim;
// opts.unlocked: a ring whose part is owned at >= its tier is not spawned (a carrier stays an ordinary member of its species, a loose ring is skipped, no edge arrow). A `ring {part}` goal counts as met from the start then (HUD progress too); `hasPart` is unchanged. In a level with `divide`, a skipped owned ring lights Divide at the start. The app passes save.unlocked; the lab passes unlockedBefore(n) (start set + rewards of levels < n).

// --- Chapter 4, Winter Pond ---------------------------------------------------------------
// Light shafts through cracks in the ice: warm water (full speed, snow algae grow only here). They drift on the
// level's schedule and can fade in/out. Also listed in dark.sources with kind 'shaft' (draw them as light beams).
SimView.shafts?: readonly { id: number; x: number; y: number; r: number; strength: number /*0..1 (fades)*/ }[];
// The cold: everyone outside a shaft swims at `slow` × speed. warm = the player is in a shaft right now (frost tint off).
SimView.cold?: { slow: number; warm: boolean } | null;
// Ice crystals growing in from the drop's edge, closing passages: solid like weeds.
//   full = the whole crystal's polyline (draw faint/ghosted ahead of the tip if you like), points = the grown part (solid),
//   grown 0..1, r = half thickness (wu). points[0] sits at the edge.
SimView.ice?: readonly { id: number; points: readonly { x: number; y: number }[]; full: readonly { x: number; y: number }[]; r: number; grown: number }[];
// SimView.weeds stays static (algae and crusts only); crystals are only in SimView.ice.
// Ice bubbles are rocks of kind 'ice' (existing RockView); some roll slowly now: x/y change, RockView.spin?: number (rad, for drawing the roll).
// Seconds the player has spent in the light this level (light goals): SimView.lightT?: number

// FoodKind gains 'snow' (snow algae: plant food that grows only inside shafts; wilts ~8 s after the light leaves it; 1 meal).
// CellView additions (chapter 4 species):
CellView.reach?: number;   // Sun-animalcule: its long thin arms reach this far from its centre (wu): draw arms out to here
CellView.poison?: number;  // 0..1: poisoned by a toxin cloud (sick: green tint, slow, harmless) for a while
// CellView.act values added:
//   heliozoa 'open' (arms out) | 'caught' (holding something) | 'shut' (arms drawn in: a toxin cloud touched it, or resting 2.2 s after a catch)
//   euglena  'lost' (a lost Euglena waiting) | 'follow' (following you) | 'saved' (reached the light)
//   frost    'lurk' (still in the dark) | 'lunge' (chasing)
//   copepod  'aim' | 'jump' | 'glide';  volvox 'home' (herded into the light);  circle packs 'circle' | 'dart'
//   any cell 'sick' while poisoned (overrides the species act)

// Hydra (boss kind 'hydra'), poses idle | sweeping | curled | defeated (art hydra-<pose>):
//   idle: tentacles resting; sweeping: one tentacle sweeps its zone (in turns); curled: every tentacle curled, the body can be bitten.
BossView.tentacles?: readonly { base: { x: number; y: number }; tip: { x: number; y: number }; state: 'rest' | 'sweep' | 'curled'; curl: number /*0..1 time left curled*/ }[];
// BossView.weak = the body (bite it) while 'curled', else null.

// --- Chapter 5, The Old Lake ----------------------------------------------------------------
// The colony: sisters that stay after a divide fight beside you. They are ordinary cells in SimView.cells with:
CellView.ally?: boolean;   // a sister (species 'sister'; design = Speck's, or your ink/pattern with look, or your parts at tier I / full)
// Sisters with a toxin gland / shock organelle use them (2026-11-30): SimEvents 'toxin' / 'shock' at her position too, and 'zap' with by = her id.
SimView.colony?: { size: number /*sisters allowed*/; allies: number /*alive now*/; protect: number /*seconds counted (protect goals)*/ } | null;
// Volvox are cells (species 'volvox', act 'home' once herded). Herded so far: SimView.herded?: number
// A lost Euglena (species 'euglena', act 'lost') deserves an edge arrow like a loose ring (the bot assumes one). Sisters and escorts are never `edible`.

// Big Daff (boss kind 'daff'), poses idle | sweeping | jumping | defeated (art daff-<pose>):
//   sweeping: its legs beat a huge current towards its head (BossView.pull, like Whirly's ×3); jumping: a leap to a new spot.
BossView.head?: { x: number; y: number; r: number };     // the head (hurts to touch)
BossView.target?: number | null;                          // cell id of the colony member it is watching (0 = player): draw its eye on it
// BossView.weak = its back (bite it) while sweeping (its legs are busy), else null. A bite only lands from a colony member Daff is NOT watching.

// The finale: SimView.ending?: 'fry' | null   — set when a level with LevelDef.ending 'fry' is won (L50): play the ending
//   (the colony clumps into a fish fry, ending.webp).

// SimEvents added
| { type: 'snow'; what: 'warm' | 'cold' }                       // the player swam into / out of the light
| { type: 'catch'; by: number; target: number; x: number; y: number } // a Sun-animalcule's arm caught something (target 0 = player)
| { type: 'poisoned'; target: number; x: number; y: number }    // a cell took a full toxin dose (sick)
| { type: 'escort'; what: 'follow' | 'saved' | 'lost'; target: number; x: number; y: number }
| { type: 'ally'; what: 'join' | 'lost'; target: number; x: number; y: number }
| { type: 'herd'; target: number; x: number; y: number }        // a Volvox reached the light
| { type: 'boss'; what: 'sweep' | 'curl' | 'uncurl' | 'jump' | 'land' | 'watch' | ... }
```

## Mutation drops (2026-11-30)

- `RingView.age`: seconds since the ring appeared; a dropped one pops in (scale 0 → 1.25 → 1 over 0.4 s).
- Event `ringDrop {part, tier, x, y}`: a popped or swallowed carrier let its mutation go at (x, y); the scene bursts and chimes there. `ring` still fires when the player takes it.
- `CellView.attackable` (carriers only): the player can hurt it now (edible, or it wears jaws or a sucker). Carriers no longer have an orbiting helix: a gold glow under the cell, faint while `attackable` is false, a deep amber pulsing aura when it is true. The edge arrow still waits for `edible`.
- `LevelDef.bossDrop {part, tier}` or a list of up to 3 (`bossDrops(level)`): a beaten boss releases each (same `ringDrop`); `part: 'body'` (`BODY_SIZE_KEY`, tier 2-3) is a body-size unlock, a `ring` goal may name it, and the sim's `unlocked.body` is the owned size (an owned size is not dropped again). `RingDef.killer`: a hunter with behaviour `errand` pops the carrier once it is on screen and swims off; it never touches the player (CellView species as usual, no new view field).

## Food chain and shells (2026-11-30)

No new event or view field; the scene needs nothing new. Hunters now eat smaller cells of other kinds (rule and numbers: docs/inkcell-level-kit.md, Behaviours):
- A hunter chasing a cell shows `mood: 'chase'` as it does on you; a bite or a swallow sets its `mood: 'bite'` (0.3 s) and fires the existing `bite {by: hunter id, target: prey id}` event, so `by`/`target` are often both NPCs now (the scene already plays it quieter and panned for `by !== 0`). The prey gets `hurt {target}` and, when it bursts, `pop`; a swallowed one simply leaves the view. A carrier fires `ringDrop` as before.
- A shelled cell (Foram) turning its shell to a threat shows `mood: 'swim'` while it holds, standing still with its front to the threat.
