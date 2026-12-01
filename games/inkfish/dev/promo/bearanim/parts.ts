import { pt, type Pt } from './geom';

/**
 * The cut-out rig's parts (art/cut/*.png, cut by art/cut.py from generated part sheets in #174's style) and their
 * pivots, in each PNG's own pixels. No image imports here (partsLoad.ts loads them), so the tests can read it.
 *
 * Bear parts are drawn at BEAR_PX screen px per part px (arms squashed a little along their length, ARM_LEN);
 * fish parts at FISH_PX fish units per part px (fishFace.ts: 1000 units nose to tail).
 */

export type BearPart = 'torso' | 'head' | 'muzzle' | 'upper-l' | 'upper-r' | 'fore-l' | 'fore-r' | 'paw-open' | 'paw-grip' | 'paw-chin';
export type FishPart = 'body' | 'tail' | 'dorsal' | 'pectoral' | 'pelvic' | 'anal' | 'crown';
export type SalmonPart = 'salmon';
export type PartKey = BearPart | FishPart | SalmonPart;

export interface PartInfo {
  readonly w: number;
  readonly h: number;
}

export const SIZES: Readonly<Record<PartKey, PartInfo>> = {
  torso: { w: 702, h: 551 }, head: { w: 397, h: 377 }, muzzle: { w: 219, h: 191 },
  'upper-l': { w: 472, h: 230 }, 'upper-r': { w: 466, h: 230 }, 'fore-l': { w: 478, h: 229 }, 'fore-r': { w: 475, h: 227 },
  'paw-open': { w: 288, h: 311 }, 'paw-grip': { w: 264, h: 268 }, 'paw-chin': { w: 251, h: 285 },
  body: { w: 741, h: 307 }, tail: { w: 698, h: 880 }, dorsal: { w: 569, h: 343 }, pectoral: { w: 292, h: 301 },
  pelvic: { w: 422, h: 441 }, anal: { w: 520, h: 382 }, crown: { w: 225, h: 223 },
  salmon: { w: 751, h: 297 },
};

// ------------------------------------------------------------------ the bear

/** Screen px per part px. */
export const BEAR_PX = 1.2;
/** The arm parts were drawn long: they are squashed to this along their length (their thickness is kept). */
export const ARM_LEN = 0.84;
/** ...and drawn a little slimmer than painted, across. */
export const ARM_W = 0.82;
/** The extra paws' size (screen px per part px). */
export const PAW_PX = 0.84;

/** The torso's top-centre (the neck) and its shoulder sockets, in torso.png px. */
export const TORSO = { neck: pt(351, 0), shoulderL: pt(146, 196), shoulderR: pt(556, 196) } as const;
/** Where the torso's neck sits in bear space (origin at the base, y up negative). */
export const TORSO_TOP = -772;

/** The head's centre (the face circle's), in head.png px. The muzzle's centre and its nose, in muzzle.png px. */
export const HEAD_C = pt(203, 214);
export const MUZZLE = { c: pt(110, 100), nose: pt(132, 40), split: 72, scale: 0.98 } as const;

/** Each arm part's two joints (part px): the upper arm's shoulder and elbow, the forearm's elbow and wrist, its paw. */
export interface ArmPart {
  readonly a: Pt;
  readonly b: Pt;
}
export const UPPER: Readonly<Record<'l' | 'r', ArmPart>> = {
  l: { a: pt(92, 127), b: pt(386, 97) },
  r: { a: pt(378, 124), b: pt(86, 92) },
};
export const FORE: Readonly<Record<'l' | 'r', ArmPart & { readonly paw: Pt }>> = {
  l: { a: pt(92, 101), b: pt(318, 114), paw: pt(398, 126) },
  r: { a: pt(384, 106), b: pt(156, 112), paw: pt(76, 122) },
};

/** The extra paws: the wrist point (up into the stub, so it overlaps the forearm) and the paw's centre (part px). */
export interface PawPart {
  readonly wrist: Pt;
  readonly c: Pt;
}
export const PAWS: Readonly<Record<'paw-open' | 'paw-grip' | 'paw-chin', PawPart>> = {
  'paw-open': { wrist: pt(166, 272), c: pt(152, 138) },
  'paw-grip': { wrist: pt(92, 214), c: pt(150, 112) },
  'paw-chin': { wrist: pt(98, 244), c: pt(144, 114) },
};

// ------------------------------------------------------------------ the golden fish

/** Fish units per fish-part px. */
export const FISH_PX = 0.84;
/** Each fish part's root (part px) and where it attaches on the fish (fish units), its turn and its own scale. */
export interface FinPart {
  readonly root: Pt;
  readonly at: Pt;
  readonly rot: number;
  readonly k: number;
}
export const BODY_C = pt(488, 150);
/** The body is drawn a little shorter than painted (its length times this), plumper next to its veils. */
export const BODY_LEN = 0.86;
export const FINS: Readonly<Record<Exclude<FishPart, 'body'>, FinPart>> = {
  tail: { root: pt(14, 452), at: pt(128, 0), rot: 0, k: 0.92 },
  dorsal: { root: pt(40, 282), at: pt(-140, -86), rot: -0.1, k: 0.78 },
  pectoral: { root: pt(28, 26), at: pt(-168, 26), rot: -0.3, k: 0.6 },
  pelvic: { root: pt(148, 14), at: pt(-50, 96), rot: 0.45, k: 0.68 },
  anal: { root: pt(24, 22), at: pt(60, 76), rot: 0.05, k: 0.7 },
  crown: { root: pt(118, 196), at: pt(-226, -100), rot: -0.3, k: 0.56 },
};

// ------------------------------------------------------------------ the salmon (bearink's cut-out)

/** The salmon cut-out faces left; its body's mid-line runs at this height (salmon.png px). */
export const SALMON_MID_Y = 160;

/** The loaded pictures (partsLoad.ts fills this before the first frame). */
export interface LoadedParts {
  readonly img: Readonly<Record<PartKey, HTMLImageElement>>;
  /** The forearm without its paw (faded out past the wrist), and its paw alone. */
  readonly bare: Readonly<Record<'l' | 'r', HTMLCanvasElement>>;
  readonly pawOf: Readonly<Record<'l' | 'r', HTMLCanvasElement>>;
  /** The extra paws with their wrist stubs feathered into the forearm. */
  readonly paws: Readonly<Record<'paw-open' | 'paw-grip' | 'paw-chin', HTMLCanvasElement>>;
  /** The paw-less forearm with its elbow end feathered: laid over the upper arm when the arm folds across itself. */
  readonly foreTop: Readonly<Record<'l' | 'r', HTMLCanvasElement>>;
  /** Each upper arm with both ends feathered, so it grows out of the torso's fur and melts into the forearm. */
  readonly upper: Readonly<Record<'l' | 'r', HTMLCanvasElement>>;
}

let loaded: LoadedParts | null = null;
export const setParts = (p: LoadedParts): void => {
  loaded = p;
};
export function parts(): LoadedParts {
  if (!loaded) throw new Error('bearanim: parts not loaded (call loadParts first)');
  return loaded;
}
