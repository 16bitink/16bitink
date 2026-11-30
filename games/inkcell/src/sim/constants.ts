import type { Behaviour, NpcSpecies } from '../level/types';

/** Engine tuning. Level authors read the measured results in docs/inkcell-level-kit.md, not this file. */

/** Player radius at step 0 (wu); every step multiplies radius and view by GROW_FACTOR. */
export const PLAYER_R0 = 10;
export const GROW_FACTOR = 1.6;
export const radiusAtStep = (step: number): number => PLAYER_R0 * GROW_FACTOR ** step;

/** Camera: viewRadius = VIEW_RADII × player radius × stats.view. */
export const VIEW_RADII = 9;

export const LIVES = 3;
/** Seconds of hurt invulnerability (player / NPC), after a respawn and after a grow. */
export const PLAYER_INVULN = 1.2;
export const NPC_INVULN = 0.35;
export const RESPAWN_INVULN = 2.5;
export const GROW_INVULN = 1.5;

/** Motion: self velocity approaches the target at ACCEL (1/s); pushes (v ext) decay at EXT_DRAG (1/s). */
export const ACCEL = 4;
export const EXT_DRAG = 2;
/** Soft wall: inward push per wu of overshoot (1/s²), hard clamp a little past the edge. */
export const WALL_K = 30;

/** Size rules (radius of the other ÷ radius of the eater). */
export const SNACK_RATIO = 0.6; // any mouth swallows cells smaller than this
export const JAWS_SWALLOW = 0.85; // jaws and suckers swallow cells smaller than this; bigger ones are bitten/drained
export const FADE_RATIO = 0.6; // cells of earlier tiers below this go 'fading' (harmless snacks)
export const FADE_SECONDS = 25; // then they leave (ring carriers stay)
export const RISE_SECONDS = 1.2; // the next step's population rises from 'below' to 'in'

/** Food. */
export const PLANT_R = 0.24; // plant bead radius, player radii of its step
export const PROTEIN_R = 0.22;
export const EAT_RATE = 3; // food amount per second per point of `eat` (a bead is 1)
export const PROTEIN_LIFE = 30;
export const RING_R = 0.45; // player radii
/** A dropped mutation: flung out at `speed` player radii/s (stops in ~`speed / drag` radii), takeable after `hold` s. */
export const RING_DROP = { speed: 4.5, drag: 3, hold: 0.45 } as const;
export const DNA = { plant: 1, protein: 2, speck: 1, pollen: 8, cell: 3, boss: 25, diatom: 4, mat: 1, snow: 2 } as const;
export const MEAL = { plant: 1, protein: 1, speck: 0.5, pollen: 4, cell: 2, diatom: 3, mat: 1, snow: 1 } as const;
/** Diatoms (glass boxes): radius in player radii; eating speed with a mouth that isn't jaws (jaws crack them: full speed). */
export const DIATOM_R = 0.42;
export const DIATOM_SLOW = 0.16;
export const MAT_R = 0.22;
/** Seconds before an eaten diatom / mat bead comes back. */
export const EXTRA_RESPAWN = 4;
/** Pollen (the rain's treat): radius in player radii, seconds it stays, eating speed vs a bead (a big grain takes a moment). */
export const POLLEN_R = 0.55;
export const POLLEN_LIFE = 45;
export const POLLEN_EAT = 0.45;

/**
 * Rain: a ~2 mm raindrop dwarfs the screen, so it always lands off screen.
 * Telegraph `warn` s, then its crest (an arc of a circle centred `far` view
 * radii away, so nearly straight on screen) enters `enter` view radii from
 * you and sweeps the whole drop at `speed` player radii/s. Inside the
 * trailing `band` (player radii) everything takes the crest's push (the
 * level's strength, player radii/s) at `grip` 1/s; cells up to `stunRatio`
 * × your radius tumble for `stun` s, spinning. Never two at once: the next
 * telegraph waits `calm` s after a crest has left.
 */
export const RAIN = { warn: 1.5, far: 6, enter: 1.3, speed: 10, band: 3.2, grip: 10, stun: 1.8, stunRatio: 1.25, spin: 7, calm: 3 } as const;
/** Hearts healed per meal point (10 beads = 1 heart). */
export const HEAL_PER_MEAL = 0.1;

/** Combat. */
export const BITE_COOLDOWN = 0.6;
export const STING_KNOCK = 2.5; // radii/s pushed off a spike
export const BITE_KNOCK = 1.6;
export const NIBBLE = 0.5; // non-jaws mouth damage on Whirly's tired foot
export const STUN_SECONDS = 1.2;
export const TOXIN_LIFE = 4;
export const DASH_SECONDS = 0.35;

/** Per-species sim numbers. hp in hearts; speed = factor × stats(design).topSpeed (its own radii/s). */
export interface NpcSpec {
  readonly hp: number;
  readonly behaviour: Behaviour;
  readonly wander: number; // speed factor while swimming about
  readonly rush: number; // speed factor while chasing / fleeing
  readonly sight: number; // own radii
}
export const NPC: Readonly<Record<NpcSpecies, NpcSpec>> = {
  bacterium: { hp: 1, behaviour: 'drift', wander: 0.12, rush: 0.2, sight: 4 },
  grazer: { hp: 2, behaviour: 'graze', wander: 0.35, rush: 0.55, sight: 7 },
  nipper: { hp: 2, behaviour: 'hunt', wander: 0.3, rush: 0.52, sight: 8 },
  puffball: { hp: 3, behaviour: 'defend', wander: 0.2, rush: 0.5, sight: 5 },
  blob: { hp: 6, behaviour: 'engulf', wander: 0.12, rush: 0.22, sight: 4 },
  // chapter 2
  foram: { hp: 4, behaviour: 'graze', wander: 0.16, rush: 0.3, sight: 5 },
  dinoflagellate: { hp: 1, behaviour: 'glow', wander: 0.22, rush: 0.4, sight: 4 },
  stalker: { hp: 2, behaviour: 'charge', wander: 0.18, rush: 0.62, sight: 7 },
  comb: { hp: 3, behaviour: 'drift', wander: 0.12, rush: 0.2, sight: 4 },
  // chapter 3
  sparker: { hp: 3, behaviour: 'zap', wander: 0.12, rush: 0.3, sight: 5 },
  bell: { hp: 2, behaviour: 'anchor', wander: 0, rush: 0, sight: 4 },
  sulfur: { hp: 5, behaviour: 'graze', wander: 0.14, rush: 0.22, sight: 5 },
  darter: { hp: 2, behaviour: 'pack', wander: 0.28, rush: 0.72, sight: 8 },
  // chapter 4
  heliozoa: { hp: 4, behaviour: 'catch', wander: 0.05, rush: 0.08, sight: 5 },
  euglena: { hp: 2, behaviour: 'light', wander: 0.3, rush: 0.45, sight: 12 },
  frost: { hp: 4, behaviour: 'lurk', wander: 0.06, rush: 0.5, sight: 7 },
  // chapter 5
  volvox: { hp: 6, behaviour: 'roll', wander: 0.06, rush: 0.1, sight: 4 },
  copepod: { hp: 3, behaviour: 'jump', wander: 0.14, rush: 0.35, sight: 8 },
  flea: { hp: 2, behaviour: 'drift', wander: 0.16, rush: 0.25, sight: 4 },
};

/** Stalker: aims (turning to you) `aim` s, charges straight `charge` s, then recovers (drifts, turning slowly) `recover` s. */
export const STALKER = { aim: 0.7, charge: 1.3, recover: 1.6 } as const;
/** Sparker: zaps every `period` s (`charge` s glowing first), hurting the player (`hurt`) and stunning cells within `reach` own radii. */
export const SPARKER = { period: 3.2, charge: 0.9, reach: 2.6, hurt: 1, stun: 1 } as const;
/** Bell cell: whirls plant beads within `reach` own radii in at `pull` own radii/s; touched, it snaps back to its stalk for `snap` s. */
export const BELL = { reach: 4, pull: 1.4, snap: 2.2, stalk: 2.2 } as const;
/** Darters: chase only with a pack mate within `pack` own radii; flee when you face them closer than `face` own radii, or a mate is hurt. */
export const DARTER = { pack: 9, face: 6, faceCone: 0.55, scatter: 2 } as const;
/** Dinoflagellate flash: light radius (own radii) and seconds it lasts. */
export const GLOW = { r: 6, seconds: 2 } as const;
/** In the dark, hunters see this share of their sight (unless a flash lights you). */
export const DARK_SIGHT = 0.6;
/** Rocks shelter their lee from the current: up to this many rock radii downstream. */
export const LEE_LENGTH = 4;
/** Hunters chase a player up to this × their radius, and flee one bigger than FLEE_RATIO ×. */
export const HUNT_MAX_RATIO = 1.12;
export const FLEE_RATIO = 1.3;
/**
 * The food chain: a hunter with a biting mouth (jaws or sucker) also hunts other species no bigger than `ratio` × its
 * radius (never its own kind, a boss, a friend or a first-level killer). Your (and your colony's) distance counts
 * × `player`, so you stay its first choice; spiky cells (they sting biters) count × `spiky` farther, a poor meal.
 */
export const FOOD_CHAIN = { ratio: 0.9, player: 0.8, spiky: 1.6 } as const;
/**
 * Shelled cells (plates, the Foram): under threat they turn the shell to it at no more than `turn` rad/s (circle
 * faster than that to reach the soft side) and back off at `backSpeed` own radii/s once it is within `back` × the
 * two radii.
 */
export const SHELL = { turn: 0.7, back: 2.2, backSpeed: 0.25 } as const;
export const CHASE_SECONDS = 4;
export const REST_SECONDS = 3;
export const DEFAULT_RESPAWN = 8;

// --- chapter 4, Winter Pond -----------------------------------------------------------------

/** Snow algae: bead radius (player radii), seconds out of the light before they wilt, seconds before an eaten/wilted one regrows in a shaft. */
/** `near`: share of regrown snow algae that come up in the shaft nearest you. */
export const SNOW = { r: 0.24, wilt: 8, respawn: 3, near: 0.5 } as const;
/** Light shafts fade in/out over this many seconds; a point counts as lit/warm while the shaft is at least `lit` strong. */
export const SHAFT = { fade: 3, lit: 0.5 } as const;
/**
 * Toxin clouds: `dose` s inside a cloud poisons a cell: it is sick `sick` s (swims at `slow` of its rush, flees,
 * cannot bite). Cells steer away from a cloud within `repel` own radii of its edge; inside one they choke (`choke` × speed).
 */
export const POISON = { dose: 0.6, sick: 8, slow: 0.45, repel: 1.5, choke: 0.25 } as const;
/**
 * Sun-animalcule: arms reach `reach` own radii from its centre. Touching them: caught (a heart, held `hold` s at
 * `heldSpeed` of your speed; Dash breaks free); then the arms let go with a flick (`flick` player radii/s, out of
 * reach) and rest `rest` s. A toxin cloud on the arms: shut `shut` s.
 */
export const HELIO = { reach: 2.4, hold: 1.2, heldSpeed: 0.25, rest: 2.2, shut: 7, hurt: 1, flick: 4 } as const;
/** Lost Euglena: follows you once you come within `call` player radii, keeps `keep` radii back, is lost again beyond `lose`; popped, it is back home after `back` s. */
export const ESCORT = { call: 4.5, keep: 2.2, lose: 13, back: 3 } as const;

// --- chapter 5, The Old Lake ----------------------------------------------------------------

/**
 * Sisters: their meals give the player `share` of the growth and DNA; they keep `keep` player radii behind you,
 * forage food within `forage` radii of you and fight hunters within `fight` radii of you (when they have a weapon).
 */
/** Sisters: `share` of each meal is yours; follow `keep` radii behind; forage within `forage`; fight within `fight`; they swim at your speed. */
export const ALLY = { share: 0.5, keep: 2.6, forage: 6, fight: 7 } as const;
/** A Volvox you push: speed it takes (player radii/s); a filter/sucker nibble takes one of its hp every `nibble` s (a plant meal), never the last; it regrows one every `regrow` s. */
export const VOLVOX = { push: 2.4, nibble: 0.5, regrow: 5 } as const;
/** Copepod: aims `aim` s, leaps (an impulse of `speed` own radii/s), glides `glide` s, rests `rest` s. */
export const JUMP = { aim: 0.75, speed: 9, glide: 1.1, rest: 1.4 } as const;
/** Circling packs: ring `radius` own radii round their prey, one darts in for `dart` s every ~`every` s. */
export const CIRCLE = { radius: 5, dart: 1.3, every: 3.5 } as const;
