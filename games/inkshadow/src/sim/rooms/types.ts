import type { MarkerKind } from './legend';

export type RoomKind =
  | 'door' | 'corridor' | 'climb' | 'drop' | 'arena' | 'treasure' | 'desk' | 'circle'
  | 'tea' | 'inscription' | 'elite' | 'boss' | 'pool';
export type Side = 'L' | 'R' | 'T' | 'B';

/** A hand-made room: one string per tile row. */
export interface Chunk {
  readonly id: string;
  /** The room kinds this chunk can stand for (markers that don't fit the kind are dropped). */
  readonly kinds: readonly RoomKind[];
  /** Dark until Glow: newts hide, the dark-room sign is met. */
  readonly dark?: boolean;
  /** Only used by the scripted first loop. */
  readonly scripted?: boolean;
  readonly rows: readonly string[];
}

export interface Socket {
  readonly side: Side;
  /** Row (L/R) or column (T/B) of the opening's first tile. */
  readonly pos: number;
  readonly len: number;
}

export interface Marker {
  readonly kind: MarkerKind;
  readonly x: number;
  readonly y: number;
  readonly tier: number;
}

export interface ParsedChunk extends Chunk {
  readonly w: number;
  readonly h: number;
  readonly sockets: readonly Socket[];
  readonly markers: readonly Marker[];
}

export const OPPOSITE: Readonly<Record<Side, Side>> = { L: 'R', R: 'L', T: 'B', B: 'T' };
