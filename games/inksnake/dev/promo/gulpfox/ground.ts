import { paintSavannaGround } from '../../../src/art/chapters/savannaPlaceGround';
import { makeDraw } from '../../../src/art/kit';
import { makeCanvas, releaseScratch } from '../../../src/art/pen';
import { BOARD, type LevelDef, type ZoneDef } from '../../../src/level/types';
import { VIDEO } from '../short';
import type { GroundLayer } from './camera';

/**
 * Chapter 4's savanna by the game's own painter (savannaPlaceGround.ts) in
 * the dry season: red laterite earth washed pale by the sun, short
 * straw-dry grass in tufts, stands of tall red oat grass round the edges of
 * each board and a game trail worn bare. Laid out as gulpkrat's dunes, with
 * no mirroring: a few boards painted from different seeds, each cut to its
 * middle (the painter darkens a board's edges) and feathered, laid in a
 * grid that overlaps, turned a quarter to suit the tall video. The render
 * lights it at midday.
 */

/** Ground units (world units at zoom 1) per board px, and canvas px per board px. */
const SCALE = 4;
const RES = 2.4;
/** The middle of a board kept (board px), and how far its edges feather. */
const CUT = { x: 150, y: 80, w: 660, h: 380 } as const;
const FEATHER = 46;
/** A tile on screen (ground units): the cut turned a quarter. */
const TILE = { w: CUT.h * SCALE, h: CUT.w * SCALE } as const;
const PITCH = { x: TILE.w - FEATHER * SCALE * 1.2, y: TILE.h - FEATHER * SCALE * 1.2 } as const;
/** Where frame 1's camera falls in the grid: inside tile (0, 0), clear of the tracks. */
const IN_TILE = { x: 760, y: 1250 } as const;

/** One board per seed. */
const VARIANTS = [0, 1, 2] as const;

/** Tall red oat grass, a stand or two per board, kept to the cut's edges so the snake's row stays open ground. */
const grass = (x: number, y: number, r: number): ZoneDef => ({ kind: 'grass', look: 'tall-grass', shape: 'circle', x, y, r });
const STANDS: readonly (readonly ZoneDef[])[] = [
  [grass(200, 120, 80), grass(760, 430, 90)],
  [grass(780, 110, 85), grass(230, 450, 70)],
  [grass(480, 90, 70), grass(160, 420, 80), grass(820, 400, 60)],
];

export interface Yard {
  readonly tiles: readonly HTMLCanvasElement[];
}

function paintTile(i: number): HTMLCanvasElement {
  const level: LevelDef = {
    id: `promo-gulpfox-${i}`, name: 'Savanna edge', snake: 'eggeater', start: { x: 480, y: 270 }, heading: 0, length: 210, target: 500, par: 50,
    prey: [], zones: STANDS[i]!, solids: [], cover: [],
  };
  const board = makeCanvas(Math.ceil(BOARD.w * RES), Math.ceil(BOARD.h * RES));
  board.ctx.scale(RES, RES);
  const d = makeDraw(board.ctx, 1831 + i * 97, 0, 0);
  paintSavannaGround(d, level);
  // Cut to the middle, turned a quarter, its edges feathered away.
  const { canvas, ctx } = makeCanvas(Math.ceil(CUT.h * RES), Math.ceil(CUT.w * RES));
  ctx.translate(canvas.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(board.canvas, CUT.x * RES, CUT.y * RES, CUT.w * RES, CUT.h * RES, 0, 0, CUT.w * RES, CUT.h * RES);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'destination-in';
  const f = FEATHER * RES;
  const fade = (g: CanvasGradient, len: number): CanvasGradient => {
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(f / len, 'rgba(0,0,0,1)');
    g.addColorStop(1 - f / len, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    return g;
  };
  ctx.fillStyle = fade(ctx.createLinearGradient(0, 0, canvas.width, 0), canvas.width);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = fade(ctx.createLinearGradient(0, 0, 0, canvas.height), canvas.height);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  releaseScratch();
  return canvas;
}

export function paintYard(): Yard {
  return { tiles: VARIANTS.map((i) => paintTile(i)) };
}

/** Which painting a grid cell gets: never the same as its left or upper neighbour. */
const variant = (ix: number, iy: number): number => (((ix * 2 + iy) % 3) + 3) % 3;

function drawLayer(ctx: CanvasRenderingContext2D, yard: Yard, g: GroundLayer): void {
  if (g.alpha <= 0) return;
  const [w, h, px, py] = [TILE.w * g.zoom, TILE.h * g.zoom, PITCH.x * g.zoom, PITCH.y * g.zoom];
  const x = g.x - IN_TILE.x * g.zoom;
  const y = g.y - IN_TILE.y * g.zoom;
  const ix0 = Math.floor(-x / px) - 1;
  const iy0 = Math.floor(-y / py) - 1;
  const ix1 = Math.floor((VIDEO.width - x) / px) + 1;
  const iy1 = Math.floor((VIDEO.height - y) / py) + 1;
  ctx.save();
  ctx.globalAlpha = g.alpha;
  for (let iy = iy0; iy <= iy1; iy++) {
    for (let ix = ix0; ix <= ix1; ix++) ctx.drawImage(yard.tiles[variant(ix, iy)]!, x + ix * px, y + iy * py, w, h);
  }
  ctx.restore();
}

/** The earth the feathered tiles lie on. */
export const EARTH_UNDER = '#dcbb8a';

export function drawYard(ctx: CanvasRenderingContext2D, yard: Yard, layers: readonly GroundLayer[]): void {
  for (const g of layers) drawLayer(ctx, yard, g);
}
