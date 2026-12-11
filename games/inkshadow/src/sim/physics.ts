import { TILE } from './constants';
import { isSolidTile, T } from './rooms/legend';
import type { Body } from './state';

/** The tiles a body collides with. */
export interface TileGrid {
  readonly w: number;
  readonly h: number;
  readonly tiles: Uint8Array;
}

const EPS = 0.001;

export function tileAt(g: TileGrid, tx: number, ty: number): number {
  if (tx < 0 || ty < 0 || tx >= g.w || ty >= g.h) return T.SOLID;
  return g.tiles[ty * g.w + tx]!;
}

/** A one-way surface: a platform, or the top rung of a ladder. */
export function isPlatform(g: TileGrid, tx: number, ty: number): boolean {
  const t = tileAt(g, tx, ty);
  return t === T.ONEWAY || (t === T.LADDER && tileAt(g, tx, ty - 1) !== T.LADDER);
}

export interface MoveResult {
  hitX: boolean;
  hitUp: boolean;
  landed: boolean;
}

/** Moves a body by its velocity: x first, then y. One-way surfaces hold it unless `passOneWay`. */
export function moveBody(g: TileGrid, b: Body, dt: number, passOneWay: boolean): MoveResult {
  const res: MoveResult = { hitX: false, hitUp: false, landed: false };
  moveX(g, b, b.vx * dt, res);
  moveY(g, b, b.vy * dt, passOneWay, res);
  b.onGround = b.vy >= 0 && supported(g, b, passOneWay);
  return res;
}

function moveX(g: TileGrid, b: Body, dx: number, res: MoveResult): void {
  if (dx === 0) return;
  const nx = b.x + dx;
  const top = Math.floor(b.y / TILE);
  const bottom = Math.floor((b.y + b.h - EPS) / TILE);
  const col = dx > 0 ? Math.floor((nx + b.w - EPS) / TILE) : Math.floor(nx / TILE);
  for (let ty = top; ty <= bottom; ty++) {
    if (isSolidTile(tileAt(g, col, ty))) {
      b.x = dx > 0 ? col * TILE - b.w : (col + 1) * TILE;
      b.vx = 0;
      res.hitX = true;
      return;
    }
  }
  b.x = nx;
}

function moveY(g: TileGrid, b: Body, dy: number, passOneWay: boolean, res: MoveResult): void {
  if (dy === 0) return;
  const ny = b.y + dy;
  const left = Math.floor(b.x / TILE);
  const right = Math.floor((b.x + b.w - EPS) / TILE);
  if (dy > 0) {
    const prevBottom = b.y + b.h;
    const row = Math.floor((ny + b.h - EPS) / TILE);
    for (let tx = left; tx <= right; tx++) {
      const solid = isSolidTile(tileAt(g, tx, row));
      const platform = !passOneWay && isPlatform(g, tx, row) && prevBottom <= row * TILE + EPS;
      if (solid || platform) {
        b.y = row * TILE - b.h;
        b.vy = 0;
        res.landed = true;
        return;
      }
    }
  } else {
    const row = Math.floor(ny / TILE);
    for (let tx = left; tx <= right; tx++) {
      if (isSolidTile(tileAt(g, tx, row))) {
        b.y = (row + 1) * TILE;
        b.vy = 0;
        res.hitUp = true;
        return;
      }
    }
  }
  b.y = ny;
}

/** True when the body stands on something. */
export function supported(g: TileGrid, b: Body, passOneWay: boolean): boolean {
  const feet = b.y + b.h;
  const row = Math.floor((feet + 0.5) / TILE);
  if (Math.abs(row * TILE - feet) > 0.5) return false;
  const left = Math.floor(b.x / TILE);
  const right = Math.floor((b.x + b.w - EPS) / TILE);
  for (let tx = left; tx <= right; tx++) {
    if (isSolidTile(tileAt(g, tx, row))) return true;
    if (!passOneWay && isPlatform(g, tx, row)) return true;
  }
  return false;
}

/** Tiles of a kind under a box, as tile indices. */
export function tilesUnder(g: TileGrid, x: number, y: number, w: number, h: number, kind: number): number[] {
  const out: number[] = [];
  for (let ty = Math.floor(y / TILE); ty <= Math.floor((y + h - EPS) / TILE); ty++) {
    for (let tx = Math.floor(x / TILE); tx <= Math.floor((x + w - EPS) / TILE); tx++) {
      if (tileAt(g, tx, ty) === kind) out.push(ty * g.w + tx);
    }
  }
  return out;
}

export function overlap(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export const centerX = (b: Body): number => b.x + b.w / 2;
export const centerY = (b: Body): number => b.y + b.h / 2;
