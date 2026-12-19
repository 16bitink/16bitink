import { RAINFOREST_PLACE } from '../../../src/art/chapters/rainforestPlace';
import { makeDraw, pt } from '../../../src/art/kit';
import { leaf } from '../../../src/art/chapters/junglePlaceKit';
import { createRng } from '../../../src/logic/rng';
import { makeCanvas, releaseScratch } from '../../../src/art/pen';
import { BOARD, type LevelDef } from '../../../src/level/types';
import { VIDEO } from '../short';
import type { GroundLayer } from './camera';

/**
 * The Southeast Asian rainforest floor by the game's own painter
 * (rainforestPlaceFloor.ts: umber leaf litter, moss, mossy logs, the fans of
 * understory palms and ferns, flecks of sun, the blue-green haze), with a
 * big fallen leaves lying over the litter. Laid out as gulpkrat's
 * floor, with no mirroring: three boards painted from different seeds, each
 * cut to its middle and feathered, laid in an overlapping grid, turned a
 * quarter to suit the tall video.
 */

/** Ground units (world units at zoom 1) per board px, and canvas px per board px. */
const SCALE = 3.4;
const RES = 2.4;
/** The middle of a board kept (board px), and how far its edges feather. */
const CUT = { x: 150, y: 80, w: 660, h: 380 } as const;
const FEATHER = 46;
/** A tile on screen (ground units): the cut turned a quarter. */
const TILE = { w: CUT.h * SCALE, h: CUT.w * SCALE } as const;
const PITCH = { x: TILE.w - FEATHER * SCALE * 1.2, y: TILE.h - FEATHER * SCALE * 1.2 } as const;
/** Where frame 1's camera falls in the grid: inside tile (0, 0), clear. */
const IN_TILE = { x: 760, y: 1250 } as const;

const VARIANTS = [0, 1, 2] as const;

/** Big fallen leaves lying on the litter, board px: where, how big, how turned. */
const LEAVES: readonly (readonly [number, number, number, number])[] = Array.from({ length: 22 }, (_, i) => [
  160 + ((i * 197) % 640), 90 + ((i * 131) % 300), 26 + ((i * 37) % 22), (i * 2.399) % 6.283,
]);

export interface Yard {
  readonly tiles: readonly HTMLCanvasElement[];
}

function paintTile(i: number): HTMLCanvasElement {
  const level: LevelDef = {
    id: `promo-gulphornbill-${i}`, name: 'Rainforest', snake: 'greenpython', start: { x: 480 + i * 40, y: 270 }, heading: 0, length: 210, target: 500, par: 50,
    prey: [], zones: [], solids: [], cover: [],
  };
  const board = makeCanvas(Math.ceil(BOARD.w * RES), Math.ceil(BOARD.h * RES));
  board.ctx.scale(RES, RES);
  const d = makeDraw(board.ctx, 1831 + i * 97, 0, 0);
  const place = RAINFOREST_PLACE!;
  place.ground(d, level);
  LEAVES.forEach(([x, y, len, turn], k) => leaf(d, pt(x + i * 23, y + i * 17), turn, len, createRng(8100 + i * 50 + k), { age: (k % 4) * 0.12, lift: 0, tone: k % 3 === 0 ? '#c9a24a' : k % 3 === 1 ? '#8fb04a' : '#b9783a' }));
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

/** The floor the feathered tiles lie on. */
export const FLOOR_UNDER = '#44503a';

export function drawYard(ctx: CanvasRenderingContext2D, yard: Yard, layers: readonly GroundLayer[]): void {
  for (const g of layers) drawLayer(ctx, yard, g);
}
