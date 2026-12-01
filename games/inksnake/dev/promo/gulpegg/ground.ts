import { paintSavannaGround } from '../../../src/art/chapters/savannaPlaceGround';
import { makeDraw } from '../../../src/art/kit';
import { makeCanvas, releaseScratch } from '../../../src/art/pen';
import { BOARD, type LevelDef } from '../../../src/level/types';
import { VIDEO } from '../short';
import type { GroundLayer } from './camera';

/**
 * Chapter 4's savanna earth by the game's own painter (dust, short dry
 * grass, stones), dimmed to a darkish evening tone so the cream egg and the
 * grey-brown snake both stand off it, laid out with no mirroring as the rat
 * short's yard (../gulprat/ground.ts): a few boards painted from different
 * seeds, each cut to its middle and feathered, laid in an overlapping grid.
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
/** Where frame 1's camera falls in the grid: inside tile (0, 0). */
const IN_TILE = { x: 760, y: 1250 } as const;

/** How many boards are painted. */
const VARIANTS = 3;
/** The dimming laid over each board: the earth sinks to a darkish dusty brown. */
const DIM = { colour: '#3a2a1c', alpha: 0.5 } as const;

export interface Yard {
  readonly tiles: readonly HTMLCanvasElement[];
}

function paintTile(i: number): HTMLCanvasElement {
  const level: LevelDef = {
    id: `promo-gulpegg-${i}`, name: 'Savanna', snake: 'eggeater', start: { x: 480, y: 270 }, heading: 0, length: 210, target: 500, par: 50,
    prey: [], zones: [], solids: [], cover: [],
  };
  const board = makeCanvas(Math.ceil(BOARD.w * RES), Math.ceil(BOARD.h * RES));
  board.ctx.scale(RES, RES);
  const d = makeDraw(board.ctx, 1731 + i * 97, 0, 0);
  paintSavannaGround(d, level);
  board.ctx.globalAlpha = DIM.alpha;
  board.ctx.globalCompositeOperation = 'multiply';
  board.ctx.fillStyle = DIM.colour;
  board.ctx.fillRect(0, 0, BOARD.w, BOARD.h);
  board.ctx.globalCompositeOperation = 'source-over';
  board.ctx.globalAlpha = 1;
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
  return { tiles: Array.from({ length: VARIANTS }, (_, i) => paintTile(i)) };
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

/** The loam the feathered tiles lie on. */
export const LOAM_UNDER = '#5a4630';

export function drawYard(ctx: CanvasRenderingContext2D, yard: Yard, layers: readonly GroundLayer[]): void {
  for (const g of layers) drawLayer(ctx, yard, g);
}
