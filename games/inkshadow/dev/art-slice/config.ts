// Art slice: one Cellars room. Native 960x540, drawn at x2. All art lives in ./assets (built by tools/build.py).

export const VIEW_W = 960;
export const VIEW_H = 540;
export const ROOM_W = 1920;
export const ROOM_H = 540;
export const TILE = 32;
export const ASSET = './assets/';

// Palette direction: cool ink-blue/teal ambient vs warm amber lantern, violet ink for foes.
export const COLOR = {
  backdrop: 0x04060c,
  ambient: 0x5a6c96,
  lantern: 0xffb460,
  candle: 0xff9a48,
  teal: 0x3fd8c8,
  spell: 0xffe7a8,
  ink: 0x8a5cff,
  inkDark: 0x1a1030,
  shadowRim: 0x4a8dff, // rarity: blue
  silhouette: 0x04060c,
  frontRim: 0x2a4a6e,
  mid: 0x34405c,
  floorFill: 0x3a7aa0,
  far: 0x3a5078,
  hp: 0xd8574a,
  mana: 0x4a8dff,
} as const;

// Surfaces (y of the walkable top) for placing things.
export const FLOOR_Y = 448;
export const SLAB_A = { x0: 224, x1: 416, y: 256 };
export const SLAB_B = { x0: 640, x1: 864, y: 352 };
export const PLATEAU = { x0: 1024, x1: 1792, y: 352 };

export type PropKey =
  | 'candles' | 'candle' | 'crate' | 'books' | 'spellbook' | 'inkpot' | 'barrel' | 'birdcage'
  | 'chain' | 'roots' | 'scrolls' | 'lamp' | 'runestone' | 'stool' | 'crystals' | 'sack';

export const PROP_KEYS: PropKey[] = [
  'candles', 'candle', 'crate', 'books', 'spellbook', 'inkpot', 'barrel', 'birdcage',
  'chain', 'roots', 'scrolls', 'lamp', 'runestone', 'stool', 'crystals', 'sack',
];

/** A play-layer prop. `y` is where its lowest pixel sits (or its top, when hang is set). */
export interface PropPlacement {
  key: PropKey;
  x: number;
  y: number;
  hang?: boolean;
  flip?: boolean;
  depth?: number;
}

export const PROPS: PropPlacement[] = [
  { key: 'runestone', x: 112, y: FLOOR_Y },
  { key: 'crate', x: 268, y: FLOOR_Y },
  { key: 'sack', x: 306, y: FLOOR_Y, depth: 1 },
  { key: 'books', x: 252, y: SLAB_A.y },
  { key: 'candles', x: 382, y: SLAB_A.y },
  { key: 'scrolls', x: 470, y: FLOOR_Y },
  { key: 'stool', x: 566, y: FLOOR_Y },
  { key: 'candle', x: 566, y: FLOOR_Y - 27, depth: 1 },
  { key: 'barrel', x: 980, y: FLOOR_Y },
  { key: 'crystals', x: 668, y: SLAB_B.y, flip: true },
  { key: 'inkpot', x: 1322, y: PLATEAU.y },
  { key: 'spellbook', x: 1486, y: PLATEAU.y },
  { key: 'candle', x: 1640, y: PLATEAU.y, flip: true },
  { key: 'crystals', x: 1748, y: PLATEAU.y },
  { key: 'roots', x: 170, y: 92, hang: true },
  { key: 'chain', x: 700, y: 60, hang: true },
  { key: 'birdcage', x: 700, y: 104, hang: true },
  { key: 'chain', x: 1236, y: 92, hang: true },
  { key: 'lamp', x: 1236, y: 136, hang: true },
  { key: 'roots', x: 1610, y: 60, hang: true, flip: true },
  // ledge dressing: roots and a chain anchor under the slabs, so the lips are not bare lines
  { key: 'roots', x: 300, y: SLAB_A.y + 50, hang: true },
  { key: 'chain', x: 382, y: SLAB_A.y + 56, hang: true },
  { key: 'roots', x: 790, y: SLAB_B.y + 46, hang: true, flip: true },
  { key: 'roots', x: 1180, y: PLATEAU.y + 30, hang: true },
];

/** Fixed light sources besides Flint's lantern: [x, y, color, radius, intensity]. */
export const LIGHTS: Array<[number, number, number, number, number]> = [
  [382, 232, COLOR.candle, 300, 2.4],
  [566, 400, COLOR.candle, 260, 2.6],
  [1236, 168, COLOR.candle, 360, 2.8],
  [112, 426, COLOR.teal, 240, 2.4],
  [1486, 338, COLOR.teal, 190, 2.0],
  [1748, 330, COLOR.teal, 260, 2.6],
  [668, 330, COLOR.teal, 240, 2.4],
  // cool fill low in the room, so the floor body reads as stone rather than a black band
  [160, 530, COLOR.floorFill, 380, 1.5],
  [820, 530, COLOR.floorFill, 420, 1.6],
  [1500, 530, COLOR.floorFill, 420, 1.5],
];

/** Visible halos (additive) over flames and runes: [x, y, color, radius, intensity]. */
export const HALOS: Array<[number, number, number, number, number]> = [
  [382, 226, COLOR.candle, 26, 0.55],
  [566, 397, COLOR.candle, 18, 0.5],
  [1236, 167, COLOR.candle, 28, 0.55],
  [1640, 318, COLOR.candle, 16, 0.45],
  [112, 424, COLOR.teal, 16, 0.22],
  [1748, 334, COLOR.teal, 30, 0.35],
  [1486, 344, COLOR.teal, 18, 0.3],
  [668, 336, COLOR.teal, 28, 0.32],
];

/** Screen-anchored placement for a parallax layer: where X must be so the piece shows at worldX when the camera centres there. */
export function para(worldX: number, scroll: number): number {
  return Math.round(VIEW_W / 2 + scroll * (worldX - VIEW_W / 2));
}

export const QUERY = new URLSearchParams(location.search);
export const DEMO = QUERY.get('demo') === '1';
