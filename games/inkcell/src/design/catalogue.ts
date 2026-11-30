import type { PartKind, Tier } from './types';

/**
 * The part catalogue: costs, limits, slots, sizes and effects per kind and
 * tier. Plain numbers, tune here. Units: lengths in body radii (the cell's
 * radius is 1), speeds in body radii per second, turn in radians per second,
 * damage in hearts, times in seconds.
 */

export type Slot = 'front' | 'back' | 'anywhere';
export type Button = 'dash' | 'toxin' | 'shock';
export type Diet = 'plant' | 'meat' | 'both';
/**
 * Where a part sits: on the membrane (footprints may not overlap), inside it
 * (eyespots: only overlap each other) or over it (shell plates: only overlap
 * each other).
 */
export type Layer = 'membrane' | 'inner' | 'shell';

/** Additive effects of one copy of a part. Missing = 0. */
export interface Effects {
  /** + top speed (radii/s). */
  readonly speed?: number;
  /** + turn rate (rad/s). */
  readonly turn?: number;
  /** Food taken per second while the mouth touches food (× base). */
  readonly eat?: number;
  /** Hearts per bite (jaws). */
  readonly bite?: number;
  /** Hearts per second drained from a touching cell (sucker). */
  readonly drain?: number;
  /** Hearts dealt to what touches the spike tip. */
  readonly sting?: number;
  /** Fraction of damage taken away on the side the plates cover (0..1). */
  readonly armor?: number;
  /** + view fraction (camera zooms out by this much). */
  readonly view?: number;
  /** Food/ring sensing range of feelers (radii). */
  readonly sense?: number;
  /** Dash burst speed (radii/s), toxin cloud radius, shock zap radius (radii). */
  readonly power?: number;
  /** Dash/toxin/shock damage (hearts; toxin per second). */
  readonly hurt?: number;
  /** Button cooldown (s). */
  readonly cooldown?: number;
}

export interface TierSpec {
  /** DNA price of this tier. */
  readonly cost: number;
  /** How far the part reaches out from the membrane (radii); the art and the hit areas both use it. */
  readonly size: number;
  /** Half of the membrane arc the part covers (rad): its footprint, mouth width, plate cover. */
  readonly span: number;
  readonly effects: Effects;
}

export interface PartSpec {
  readonly kind: PartKind;
  readonly name: string;
  readonly slot: Slot;
  readonly layer: Layer;
  /** Most copies on one cell (a mirrored pair counts two). */
  readonly max: number;
  readonly button?: Button;
  readonly diet?: Diet;
  readonly tiers: Readonly<Record<Tier, TierSpec>>;
}

const t = (cost: number, size: number, span: number, effects: Effects): TierSpec => ({ cost, size, span, effects });

export const CATALOGUE: Readonly<Record<PartKind, PartSpec>> = {
  whip: {
    kind: 'whip', name: 'Whip tail', slot: 'back', layer: 'membrane', max: 2,
    tiers: { 1: t(10, 1.0, 0.12, { speed: 1.0 }), 2: t(25, 1.25, 0.14, { speed: 1.5 }), 3: t(45, 1.5, 0.16, { speed: 2.1 }) },
  },
  cilia: {
    kind: 'cilia', name: 'Cilia fringe', slot: 'anywhere', layer: 'membrane', max: 4,
    tiers: {
      1: t(8, 0.2, 0.5, { turn: 0.6, speed: 0.25 }),
      2: t(18, 0.24, 0.62, { turn: 0.9, speed: 0.4 }),
      3: t(32, 0.28, 0.75, { turn: 1.3, speed: 0.6 }),
    },
  },
  jet: {
    kind: 'jet', name: 'Jet vacuole', slot: 'back', layer: 'membrane', max: 1, button: 'dash',
    tiers: {
      1: t(20, 0.4, 0.28, { power: 4, cooldown: 4 }),
      2: t(40, 0.52, 0.35, { power: 5.5, cooldown: 3.2 }),
      3: t(70, 0.64, 0.42, { power: 7, cooldown: 2.5 }),
    },
  },
  filter: {
    kind: 'filter', name: 'Filter mouth', slot: 'front', layer: 'membrane', max: 2, diet: 'plant',
    tiers: { 1: t(6, 0.3, 0.32, { eat: 1 }), 2: t(16, 0.36, 0.38, { eat: 1.4 }), 3: t(30, 0.42, 0.44, { eat: 1.9 }) },
  },
  jaws: {
    kind: 'jaws', name: 'Jaws', slot: 'front', layer: 'membrane', max: 2, diet: 'meat',
    tiers: {
      1: t(15, 0.38, 0.3, { eat: 1, bite: 1 }),
      2: t(30, 0.46, 0.34, { eat: 1.3, bite: 1.5 }),
      3: t(55, 0.54, 0.38, { eat: 1.7, bite: 2.2 }),
    },
  },
  sucker: {
    kind: 'sucker', name: 'Sucker', slot: 'front', layer: 'membrane', max: 1, diet: 'both',
    tiers: {
      1: t(18, 0.5, 0.16, { eat: 0.6, drain: 0.6 }),
      2: t(34, 0.64, 0.18, { eat: 0.8, drain: 0.9 }),
      3: t(60, 0.78, 0.22, { eat: 1.0, drain: 1.3 }),
    },
  },
  spike: {
    kind: 'spike', name: 'Spike', slot: 'anywhere', layer: 'membrane', max: 6,
    tiers: { 1: t(10, 0.4, 0.12, { sting: 1 }), 2: t(22, 0.55, 0.14, { sting: 1.5 }), 3: t(40, 0.7, 0.16, { sting: 2.2 }) },
  },
  toxin: {
    kind: 'toxin', name: 'Toxin gland', slot: 'back', layer: 'membrane', max: 1, button: 'toxin',
    tiers: {
      1: t(25, 0.3, 0.24, { power: 1.5, hurt: 0.5, cooldown: 6 }),
      2: t(45, 0.4, 0.3, { power: 2, hurt: 0.8, cooldown: 5 }),
      3: t(75, 0.5, 0.36, { power: 2.6, hurt: 1.2, cooldown: 4 }),
    },
  },
  shock: {
    kind: 'shock', name: 'Shock organelle', slot: 'anywhere', layer: 'membrane', max: 1, button: 'shock',
    tiers: {
      1: t(30, 0.24, 0.22, { power: 2, hurt: 1, cooldown: 7 }),
      2: t(55, 0.32, 0.28, { power: 2.6, hurt: 1.6, cooldown: 6 }),
      3: t(90, 0.4, 0.34, { power: 3.2, hurt: 2.4, cooldown: 5 }),
    },
  },
  plates: {
    kind: 'plates', name: 'Shell plates', slot: 'anywhere', layer: 'shell', max: 4,
    tiers: { 1: t(12, 0.1, 0.45, { armor: 0.3 }), 2: t(26, 0.13, 0.55, { armor: 0.45 }), 3: t(45, 0.16, 0.65, { armor: 0.6 }) },
  },
  eyespot: {
    kind: 'eyespot', name: 'Eyespot', slot: 'anywhere', layer: 'inner', max: 4,
    tiers: { 1: t(5, 0.13, 0.17, { view: 0.08 }), 2: t(14, 0.15, 0.2, { view: 0.14 }), 3: t(28, 0.17, 0.23, { view: 0.2 }) },
  },
  feelers: {
    kind: 'feelers', name: 'Feelers', slot: 'front', layer: 'membrane', max: 1,
    tiers: { 1: t(8, 0.6, 0.22, { sense: 6 }), 2: t(18, 0.8, 0.26, { sense: 9 }), 3: t(30, 1.0, 0.3, { sense: 13 }) },
  },
};

/** Slot arcs: a front part sits within ±FRONT_ARC of 0, a back part within ±BACK_ARC of π. */
export const FRONT_ARC = 0.96;
export const BACK_ARC = 1.05;
/** Most part copies on one cell. */
export const MAX_PARTS = 16;
/** A mirrored pair needs its two copies at least this far apart (rad). */
export const MIRROR_MIN_GAP = 0.2;

export function tierSpec(kind: PartKind, tier: Tier): TierSpec {
  return CATALOGUE[kind].tiers[tier];
}
