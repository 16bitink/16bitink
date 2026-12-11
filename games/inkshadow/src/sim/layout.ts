import type { MarkerKind } from './rooms/legend';
import type { RoomKind, Side } from './rooms/types';

export interface Pos {
  readonly x: number;
  readonly y: number;
}

/** A room placed in the loop's tilemap (tile coords). */
export interface PlacedRoom {
  readonly id: number;
  readonly chunkId: string;
  readonly kind: RoomKind;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Rooms from the door along the main path (branch rooms take their parent's). */
  readonly depth: number;
  readonly main: boolean;
  readonly parent: number;
  readonly dark: boolean;
  /** Art anchors in world tile coords: where props go, and where candles or lamps hang. */
  readonly decor: readonly Pos[];
  readonly lights: readonly Pos[];
}

export interface Door {
  readonly a: number;
  readonly b: number;
  readonly side: Side;
  /** First tile of the opening (world tile coords) and its length along the edge. */
  readonly x: number;
  readonly y: number;
  readonly len: number;
}

export interface Spawn {
  readonly kind: MarkerKind;
  readonly x: number;
  readonly y: number;
  readonly room: number;
  readonly tier: number;
}

/** One loop's dungeon: a single connected tilemap. */
export interface Layout {
  readonly seed: number;
  readonly w: number;
  readonly h: number;
  readonly tiles: Uint8Array;
  /** Room id per tile, -1 outside rooms. */
  readonly roomAt: Int16Array;
  readonly rooms: readonly PlacedRoom[];
  readonly doors: readonly Door[];
  readonly spawns: readonly Spawn[];
  /** Main path room ids, door first, then boss and pool. */
  readonly path: readonly number[];
  readonly scripted: boolean;
}
