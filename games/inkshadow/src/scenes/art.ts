import { px } from '../sim/constants';

/**
 * Sprite id → frames. Until the art lands every entry draws as a placeholder
 * shape; when a sheet arrives, fill `sheet` + `frames` and the renderer uses
 * them (one table, no draw code changes).
 */
export type Shape = 'capsule' | 'box' | 'blob' | 'puddle' | 'ring' | 'dot';

export interface SpriteDef {
  /** Texture key of the sprite sheet, once the art exists. */
  readonly sheet: string | null;
  /** Animation name → frame indices in the sheet. */
  readonly frames: Readonly<Record<string, readonly number[]>>;
  /** Frames per second for every animation. */
  readonly fps: number;
  /** Placeholder look. */
  readonly shape: Shape;
  readonly fill: number;
  readonly edge: number;
  /** Head colour for capsules (Flint's black head). */
  readonly head?: number;
}

const ph = (shape: Shape, fill: number, edge = 0x1b1712, head?: number): SpriteDef => ({ sheet: null, frames: {}, fps: 10, shape, fill, edge, head });

export const ART = {
  flint: ph('capsule', 0xfaf6ec, 0x1b1712, 0x1b1712),
  rat: ph('box', 0x8a7a6a),
  toad: ph('blob', 0x6f8a52),
  bat: ph('blob', 0x5a4a6a),
  newt: ph('box', 0xb7643a),
  gnash: ph('box', 0x6a4e3a),
  shadow: ph('box', 0x14110e),
  pool: ph('puddle', 0x14110e),
  chest: ph('box', 0xb8893c),
  desk: ph('box', 0x7b5a3a),
  circle: ph('ring', 0x6a8fd0),
  moss: ph('capsule', 0x9c7a55, 0x1b1712, 0x5b4630),
  inscription: ph('box', 0xcfc5b0),
  secret: ph('dot', 0xcfc5b0),
  pickup: ph('dot', 0xe9d27a),
  bolt: ph('dot', 0xfaf6ec),
  spark: ph('dot', 0xff8a3a),
  pellet: ph('dot', 0xfaf6ec),
  glob: ph('dot', 0xd9622b),
  key: ph('dot', 0xc9b25a),
  crate: ph('box', 0x9a7448),
  frost: ph('dot', 0x9ad0ff),
} as const satisfies Record<string, SpriteDef>;

export type SpriteId = keyof typeof ART;

/** Tile colours (cream blocks with ink edges). */
export const TILE_ART = {
  paper: 0xece4d2,
  block: 0xd9cfb8,
  ink: 0x1b1712,
  ladder: 0x7b5a3a,
  spikes: 0x3a3430,
  bars: 0x4a4440,
  crumble: 0xc4b79a,
  background: 0x2a241e,
  roomBack: 0xb5aa93,
} as const;

/** Rarity colours, grey → green → blue → violet → orange (shared across the games). */
export const RARITY_COLOURS = [0x9a9a9a, 0x4caf50, 0x3f7fd9, 0x9b59d0, 0xf08a24] as const;
export const RARITY_CSS = ['#9a9a9a', '#4caf50', '#3f7fd9', '#9b59d0', '#f08a24'] as const;

/** Thickness of ink edges in world pixels. */
export const EDGE = px(1);
