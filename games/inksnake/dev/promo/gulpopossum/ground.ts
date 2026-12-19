import { paintSavannaGround } from '../../../src/art/chapters/savannaPlaceGround';
import { makeDraw } from '../../../src/art/kit';
import { makeCanvas, releaseScratch } from '../../../src/art/pen';
import { BOARD, type LevelDef } from '../../../src/level/types';
import { VIDEO } from '../short';
import type { GroundLayer } from './camera';
import { drawFence, drawLantern, drawLightPool, drawPalmettos, type ToScreen } from './props';

/**
 * A Florida backyard by the game's own savanna painter (savannaPlaceGround.ts),
 * turned green: the lawn's grass and earth, laid out as the krat short's
 * floor (a few boards painted from different seeds, each cut to its middle
 * and feathered, laid in an overlapping grid, turned a quarter to suit the
 * tall video). On it, in ground space so they zoom with it: a wooden fence
 * along the back with a porch light on it, its warm pool on the grass, and
 * clumps of saw palmetto. The render darkens it all to night.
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
/** Where frame 1's camera falls in the grid. */
const IN_TILE = { x: 760, y: 1250 } as const;

/** The filter that turns the savanna's golds to grass. */
const LAWN = 'hue-rotate(62deg) saturate(1.05) brightness(0.92)';

/** One board per seed. */
const VARIANTS = [0, 1, 2] as const;

export interface Yard {
  readonly tiles: readonly HTMLCanvasElement[];
}

function paintTile(i: number): HTMLCanvasElement {
  const level: LevelDef = {
    id: `promo-gulpopossum-${i}`, name: 'Backyard', snake: 'greenpython', start: { x: 480, y: 270 }, heading: 0, length: 210, target: 500, par: 50,
    prey: [], zones: [{ kind: 'grass', shape: 'poly', points: [{ x: 60, y: 60 }, { x: 160, y: 40 }, { x: 200, y: 120 }, { x: 90, y: 150 }] }, { kind: 'grass', shape: 'poly', points: [{ x: 700, y: 330 }, { x: 800, y: 310 }, { x: 840, y: 400 }, { x: 730, y: 420 }] }], solids: [], cover: [],
  };
  const raw = makeCanvas(Math.ceil(BOARD.w * RES), Math.ceil(BOARD.h * RES));
  raw.ctx.scale(RES, RES);
  const d = makeDraw(raw.ctx, 1831 + i * 97, 0, 0);
  paintSavannaGround(d, level);
  // Turned from dry savanna gold to a lawn's green.
  const board = makeCanvas(raw.canvas.width, raw.canvas.height);
  board.ctx.filter = LAWN;
  board.ctx.drawImage(raw.canvas, 0, 0);
  board.ctx.filter = 'none';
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
  const at = placeOf(g);
  drawFence(ctx, at, g.zoom, (-x) / g.zoom - 80, (VIDEO.width - x) / g.zoom + 80 - 0);
  drawPalmettos(ctx, at, g.zoom);
  drawLantern(ctx, at, g.zoom);
  ctx.restore();
}

/** A ground point as a screen point, on layer `g`. */
const placeOf = (g: GroundLayer): ToScreen => (gx, gy) => ({ x: g.x + (gx - IN_TILE.x) * g.zoom, y: g.y + (gy - IN_TILE.y) * g.zoom });

/** The porch light's glow over the night, on every layer showing. */
export function drawPorchLight(ctx: CanvasRenderingContext2D, layers: readonly GroundLayer[]): void {
  // The bigger copy fades in over the first: the light crossfades with it.
  const top = layers[layers.length - 1]!.alpha;
  layers.forEach((g, i) => drawLightPool(ctx, placeOf(g), g.zoom, i === layers.length - 1 ? top : 1 - top));
}

/** What the feathered tiles lie on: the lawn's green-brown. */
export const SAND_UNDER = '#6f7a3e';

export function drawYard(ctx: CanvasRenderingContext2D, yard: Yard, layers: readonly GroundLayer[]): void {
  for (const g of layers) drawLayer(ctx, yard, g);
}
