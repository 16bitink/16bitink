/** The open sea is far too big to make at once, so it is cut into pieces side by side. This makes one of them, without graphics: it runs in a worker. */
import { distanceField, type Box, type RockGrid } from '../levels/distance';
import { outlineOf } from '../levels/field';
import type { Block, Point, Terrain, Tunnel } from '../levels/types';
import { backLayer, CELL, CHUNK, frontLayer, traceRock, type Layer, type RockArrays } from '../engine/rockShape';

/** How wide a piece is. A whole number of chunks and of both grids, so neighbours meet without a gap. */
export const PIECE = 64;
/** Rock is measured this far beyond the piece, so a distance near its edge is right too. */
const MARGIN = 8;
/** What lies this far outside changes nothing inside. */
const FELT = MARGIN + 6;

export interface PieceShape {
  readonly grid: RockGrid;
  readonly front: readonly RockArrays[];
  readonly back: readonly RockArrays[];
}

export const pieceCount = (world: Terrain['world']): number => Math.ceil((world.right - world.left) / PIECE);
export const pieceAt = (world: Terrain['world'], x: number): number =>
  Math.max(0, Math.min(pieceCount(world) - 1, Math.floor((x - world.left) / PIECE)));
export function pieceBox({ world, sky }: Terrain, i: number): Box {
  const left = world.left + i * PIECE;
  return { left, right: left + PIECE, bottom: world.bottom, top: sky ?? world.top };
}

/** The sea near one piece: the rest only costs time. */
export function crop(t: Terrain, from: number, to: number): Terrain {
  const [a, b] = [from - FELT, to + FELT];
  const tunnel = ({ path, r }: Tunnel): boolean => path.some(([x]) => x + r > a) && path.some(([x]) => x - r < b);
  const block = ([left, , right]: Block): boolean => right > a && left < b;
  const line = (points: readonly Point[]): readonly Point[] => {
    const first = Math.max(0, points.filter(([x]) => x <= a).length - 1);
    const last = points.findIndex(([x]) => x >= b);
    return points.slice(first, last < 0 ? undefined : last + 1);
  };
  return {
    ...t,
    ground: line(t.ground),
    ...(t.roof ? { roof: line(t.roof) } : {}),
    masses: t.masses.filter(([x, , w]) => x + w > a && x - w < b),
    caves: t.caves.filter(tunnel),
    roots: (t.roots ?? []).filter(tunnel),
    cracks: (t.cracks ?? []).filter(tunnel),
    blocks: (t.blocks ?? []).filter(block),
    halls: (t.halls ?? []).filter(block),
    pillars: (t.pillars ?? []).filter(block),
    eels: (t.eels ?? []).filter((e) => e.x > a && e.x < b),
    secrets: (t.secrets ?? []).filter((s) => (s.caves ?? []).some(tunnel) || (s.halls ?? []).some(block)),
  };
}

/** Only these secrets are open; the others are still solid rock. */
export const withOpen = (t: Terrain, open: readonly number[]): Terrain => ({ ...t, secrets: (t.secrets ?? []).filter((_, i) => open.includes(i)) });

function chunks(box: Box, inner: Box, layer: Layer): RockArrays[] {
  const trace = traceRock(box, layer);
  const from = Math.round((inner.left - box.left) / CELL);
  const to = Math.round((inner.right - box.left) / CELL);
  const out: RockArrays[] = [];
  for (let cy = 0; cy < trace.ny; cy += CHUNK) {
    for (let cx = from; cx < to; cx += CHUNK) {
      const made = trace.build(cx, cy);
      if (made) out.push(made);
    }
  }
  return out;
}

export function shapePiece(sea: Terrain, i: number, open: readonly number[]): PieceShape {
  const inner = pieceBox(sea, i);
  const near = crop(withOpen(sea, open), inner.left, inner.right);
  const { outline, uncut } = outlineOf(near);
  const wide: Box = { left: inner.left - MARGIN, right: inner.right + MARGIN, bottom: inner.bottom, top: inner.top };
  const { at, grid } = distanceField(outline, { ...wide, bottom: wide.bottom - 1, top: wide.top + 1 });
  // The wall behind is always whole: a secret may open in front of it later.
  return { grid, front: chunks(wide, inner, frontLayer(at)), back: chunks(wide, inner, backLayer(at, uncut, true)) };
}

/** The memory a piece can hand over instead of copying it. */
export const parcels = ({ grid, front, back }: PieceShape): ArrayBuffer[] =>
  [grid.dist, grid.nx, grid.ny, ...[...front, ...back].flatMap((a) => [a.pos, a.nor, a.col])].map((a) => a.buffer as ArrayBuffer);
