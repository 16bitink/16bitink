/**
 * The one description of a cell (player, daughters and every NPC species).
 * Body space: the cell faces +x, its outline fits a circle of radius 1,
 * y points down as on screen, angles run from +x towards +y (clockwise on
 * screen). Plain JSON, so saves and level files can carry it.
 */

export const PART_KINDS = [
  'whip', // whip tail (flagellum)
  'cilia', // cilia fringe
  'jet', // jet vacuole
  'filter', // filter mouth
  'jaws',
  'sucker',
  'spike',
  'toxin', // toxin gland
  'shock', // shock organelle
  'plates', // shell plates
  'eyespot',
  'feelers',
] as const;
export type PartKind = (typeof PART_KINDS)[number];

export const TIERS = [1, 2, 3] as const;
export type Tier = (typeof TIERS)[number];

export const INKS = ['moss', 'teal', 'sky', 'violet', 'rose', 'madder', 'ochre', 'sepia', 'gold'] as const;
/** One of the 9 named watercolour washes (gold, the ninth, is chapter 5's). */
export type InkName = (typeof INKS)[number];

/** Chapter 1: plain, stipple, stripes, rings; chapters 2-5 add spots, scales, frost, glow (one each). */
export const PATTERNS = ['plain', 'stipple', 'stripes', 'rings', 'spots', 'scales', 'frost', 'glow'] as const;
export type Pattern = (typeof PATTERNS)[number];

/** How the eyespots look: the species' temper, drawn as lids and brows. */
export const EYE_LOOKS = ['bright', 'sleepy', 'grumpy', 'worried', 'starry', 'brave', 'glowing', 'crown'] as const;
export type EyeLook = (typeof EYE_LOOKS)[number];
/** Looks every player (and every NPC) may wear; the rest are rewards, locked until earned. */
export const FREE_EYE_LOOKS: readonly EyeLook[] = ['bright', 'sleepy', 'grumpy', 'worried'];
/** Membrane trims (a body edge style): none, or Hydra's frost-white edge. */
export const TRIMS = ['none', 'frost'] as const;
export type Trim = (typeof TRIMS)[number];

/** Body sizes I-III: each makes membrane/shell footprints smaller (room for more parts), adds a heart and slows the cell (BODY_SIZE in bodySize.ts). */
export const BODY_SIZES = [1, 2, 3] as const;
export type BodySize = (typeof BODY_SIZES)[number];
/** The mutation key of a body-size unlock (rings, goals, boss drops): not a PartKind, so the tray never places it. */
export const BODY_SIZE_KEY = 'body';
/** What a mutation (ring, boss drop, ring goal) unlocks: a part, or a body size. */
export type MutationKey = PartKind | typeof BODY_SIZE_KEY;

export interface PlacedPart {
  readonly kind: PartKind;
  readonly tier: Tier;
  /** Where on the membrane, radians: 0 = front, ±π = back, positive = the cell's right (screen down). */
  readonly angle: number;
  /** A paired copy at -angle on the other side (counts as a second part). */
  readonly mirror?: boolean;
}

export interface BodyShape {
  /** Length / width: 1 = round, BODY_LIMITS.aspect.max = long. */
  readonly aspect: number;
  /** -1 heavy back … 0 even … +1 heavy front. */
  readonly bulge: number;
}

export interface CellDesign {
  readonly body: BodyShape;
  readonly ink: InkName;
  readonly pattern: Pattern;
  readonly parts: readonly PlacedPart[];
  /** Eyespot look; defaults to 'bright'. */
  readonly eyes?: EyeLook;
  /** Membrane trim; defaults to 'none'. */
  readonly trim?: Trim;
  /** Body size I-III; defaults to 1 (old saves and every NPC species). */
  readonly size?: BodySize;
}

/** One drawn and simulated copy of a part (mirrored pairs expand to two). */
export interface PartInstance {
  readonly kind: PartKind;
  readonly tier: Tier;
  readonly angle: number;
  /** True for the mirrored copy of a pair (drawn flipped). */
  readonly flipped: boolean;
  /** Index into design.parts. */
  readonly source: number;
}

/** Highest unlocked tier per kind (missing = locked). */
export type Unlocked = Partial<Readonly<Record<PartKind, Tier>>>;

export const BODY_LIMITS = {
  aspect: { min: 1, max: 2.2 },
  bulge: { min: -1, max: 1 },
} as const;
