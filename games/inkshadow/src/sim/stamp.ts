import type { Door, Layout, PlacedRoom, Pos, Spawn } from './layout';
import { MARKER_CHARS, SOCKET_LADDER_CHAR, SOCKET_SIDE_CHAR, T, TILE_CHARS } from './rooms/legend';
import type { Marker, ParsedChunk, RoomKind, Socket } from './rooms/types';

/** A room as the generator holds it before the tilemap exists. */
export interface Draft {
  readonly chunk: ParsedChunk;
  readonly kind: RoomKind;
  readonly x: number;
  readonly y: number;
  readonly depth: number;
  readonly main: boolean;
  readonly parent: number;
  /** Indices into chunk.sockets that are connected. */
  readonly used: Set<number>;
}

export interface Link {
  readonly a: number;
  readonly b: number;
  readonly socketA: number;
}

const MARGIN = 2;

/** Turns placed drafts into the loop's tilemap, room map, doors and spawns. */
export function stampLayout(seed: number, drafts: readonly Draft[], links: readonly Link[], path: readonly number[], scripted: boolean): Layout {
  const minX = Math.min(...drafts.map((d) => d.x)) - MARGIN;
  const minY = Math.min(...drafts.map((d) => d.y)) - MARGIN;
  const w = Math.max(...drafts.map((d) => d.x + d.chunk.w)) - minX + MARGIN;
  const h = Math.max(...drafts.map((d) => d.y + d.chunk.h)) - minY + MARGIN;
  const tiles = new Uint8Array(w * h).fill(T.SOLID);
  const roomAt = new Int16Array(w * h).fill(-1);
  const spawns: Spawn[] = [];
  const rooms: PlacedRoom[] = drafts.map((d, id) => {
    const ox = d.x - minX;
    const oy = d.y - minY;
    stampChunk(d, ox, oy, w, tiles);
    for (let y = 0; y < d.chunk.h; y++) for (let x = 0; x < d.chunk.w; x++) roomAt[(oy + y) * w + ox + x] = id;
    for (const m of d.chunk.markers) if (!isAnchor(m) && markerFits(m, d.kind)) spawns.push({ kind: m.kind, x: ox + m.x, y: oy + m.y, room: id, tier: m.tier });
    const anchors = (kind: Marker['kind']): Pos[] => d.chunk.markers.filter((m) => m.kind === kind).map((m) => ({ x: ox + m.x, y: oy + m.y }));
    return { id, chunkId: d.chunk.id, kind: d.kind, x: ox, y: oy, w: d.chunk.w, h: d.chunk.h, depth: d.depth, main: d.main, parent: d.parent, dark: d.chunk.dark === true, decor: anchors('decor'), lights: anchors('light') };
  });
  const doors: Door[] = links.map((l) => {
    const d = drafts[l.a]!;
    const s = d.chunk.sockets[l.socketA]!;
    const r = rooms[l.a]!;
    const x = s.side === 'L' ? r.x : s.side === 'R' ? r.x + r.w - 1 : r.x + s.pos;
    const y = s.side === 'T' ? r.y : s.side === 'B' ? r.y + r.h - 1 : r.y + s.pos;
    return { a: l.a, b: l.b, side: s.side, x, y, len: s.len };
  });
  return { seed, w, h, tiles, roomAt, rooms, doors, spawns, path, scripted };
}

function stampChunk(d: Draft, ox: number, oy: number, w: number, tiles: Uint8Array): void {
  const { chunk } = d;
  chunk.rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      tiles[(oy + y) * w + ox + x] = tileFor(ch, socketUsed(d, x, y));
    }),
  );
}

function socketUsed(d: Draft, x: number, y: number): boolean {
  return d.chunk.sockets.some((s, i) => d.used.has(i) && onSocket(s, x, y, d.chunk.w, d.chunk.h));
}

function onSocket(s: Socket, x: number, y: number, w: number, h: number): boolean {
  if (s.side === 'L') return x === 0 && y >= s.pos && y < s.pos + s.len;
  if (s.side === 'R') return x === w - 1 && y >= s.pos && y < s.pos + s.len;
  if (s.side === 'T') return y === 0 && x >= s.pos && x < s.pos + s.len;
  return y === h - 1 && x >= s.pos && x < s.pos + s.len;
}

function tileFor(ch: string, open: boolean): number {
  if (ch === SOCKET_SIDE_CHAR) return open ? T.EMPTY : T.SOLID;
  if (ch === SOCKET_LADDER_CHAR) return open ? T.LADDER : T.SOLID;
  if (MARKER_CHARS[ch]) return T.EMPTY;
  return TILE_CHARS[ch] ?? T.SOLID;
}

/** Kind-bound markers: a hall is a desk room, a circle room or a treasure room, not all three. */
function markerFits(m: Marker, kind: RoomKind): boolean {
  if (m.kind === 'chest') return kind === 'treasure';
  if (m.kind === 'desk') return kind === 'desk';
  if (m.kind === 'circle') return kind === 'circle';
  return true;
}

const isAnchor = (m: Marker): boolean => m.kind === 'decor' || m.kind === 'light';
