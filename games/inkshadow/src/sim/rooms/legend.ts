/**
 * One char per tile in a room chunk. Edges hold the door sockets: a run of three `D` on the
 * left or right edge is a side door; one `L` on the top or bottom edge is a ladder hole.
 * Sockets the generator doesn't connect turn into wall.
 */
export const T = {
  EMPTY: 0,
  SOLID: 1,
  ONEWAY: 2,
  LADDER: 3,
  SPIKES: 4,
  CRATE: 5,
  /** A wall that only shows under Glow; once seen, a hit or Shove breaks it. */
  HIDDEN: 6,
  /** Arena bars: solid while the arena is locked. */
  BARS: 7,
  /** A floor that falls away after Flint stands on it (the loop-1 collapse). */
  CRUMBLE: 8,
} as const;
export type TileId = (typeof T)[keyof typeof T];

/** Chars that are tiles. */
export const TILE_CHARS: Readonly<Record<string, TileId>> = {
  '#': T.SOLID,
  '.': T.EMPTY,
  '=': T.ONEWAY,
  H: T.LADDER,
  '^': T.SPIKES,
  C: T.CRATE,
  h: T.HIDDEN,
  x: T.CRUMBLE,
};

/** Anchor marks for the art: where props go (decor) and where candles or lamps hang (light). The sim ignores them. */
export type AnchorKind = 'decor' | 'light';
export type MarkerKind = AnchorKind | 'start' | 'foe' | 'elite' | 'chest' | 'secret' | 'desk' | 'circle' | 'moss' | 'inscription' | 'boss' | 'pool';

/** Chars that are spawn markers (the tile under them is empty). Digits are foe slots of that tier. */
export const MARKER_CHARS: Readonly<Record<string, MarkerKind>> = {
  S: 'start',
  '1': 'foe',
  '2': 'foe',
  '3': 'foe',
  E: 'elite',
  c: 'chest',
  v: 'secret',
  k: 'desk',
  o: 'circle',
  m: 'moss',
  i: 'inscription',
  G: 'boss',
  T: 'pool',
  d: 'decor',
  l: 'light',
};

export const SOCKET_SIDE_CHAR = 'D';
export const SOCKET_LADDER_CHAR = 'L';

export function isSolidTile(t: number): boolean {
  return t === T.SOLID || t === T.CRATE || t === T.HIDDEN || t === T.BARS || t === T.CRUMBLE;
}
