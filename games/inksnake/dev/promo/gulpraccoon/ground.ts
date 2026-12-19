import { FLOODED_PLACE } from '../../../src/art/chapters/floodedPlace';
import { makeDraw } from '../../../src/art/kit';
import { makeCanvas, releaseScratch } from '../../../src/art/pen';
import { BOARD, type CoverDef, type LevelDef, type ZoneDef } from '../../../src/level/types';
import { VIDEO } from '../short';
import type { GroundLayer } from './camera';

/**
 * A Florida Everglades marsh from above, by the game's own flooded-forest
 * painter (floodedPlace.ts): low sawgrass-and-mud land cut by a meandering
 * slough of tea-dark water, sawgrass (the painter's
 * reeds) thickest along the water. Laid out as gulpkrat's dunes, with no
 * mirroring: a few boards painted from different seeds, each cut to its
 * middle and feathered, laid in a grid that overlaps, turned a quarter to
 * suit the tall video.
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

export interface Yard {
  readonly tiles: readonly HTMLCanvasElement[];
}

/** A board's land, either side of a slough that winds across it, varied per seed. */
function marsh(i: number): { zones: readonly ZoneDef[]; cover: readonly CoverDef[] } {
  const k = [0, 1, 2][i % 3]!;
  const mid = 300 + 40 * Math.sin(k * 2.1);
  const sl = (x: number, side: 1 | -1): number => Math.round(mid + 70 * Math.sin(x / 150 + k) + 24 * Math.cos(x / 61 - k) + side * (26 + 8 * Math.sin(x / 90 + k * 3)));
  const xs = Array.from({ length: 21 }, (_, j) => -60 + j * 54);
  const upper: ZoneDef = { kind: 'land', look: 'bank', shape: 'poly', points: [{ x: -60, y: -60 }, { x: 1020, y: -60 }, ...[...xs].reverse().map((x) => ({ x, y: sl(x, -1) }))] };
  const lower: ZoneDef = { kind: 'land', look: 'bank', shape: 'poly', points: [...xs.map((x) => ({ x, y: sl(x, 1) })), { x: 1020, y: 620 }, { x: -60, y: 620 }] };
  const zones: readonly ZoneDef[] = [{ kind: 'water', look: 'blackwater', shape: 'rect', x: -60, y: -60, w: BOARD.w + 120, h: BOARD.h + 120 }, upper, lower];
  const cover: CoverDef[] = [
    ...xs.filter((_, j) => j % 3 === k % 3).map((x, j): CoverDef => ({ look: 'reeds', x: x + 20, y: sl(x + 20, j % 2 ? 1 : -1) + (j % 2 ? 30 : -30), r: 30 + 6 * (j % 3) })),
    { look: 'reeds', x: 160 + 300 * k, y: 470, r: 36 },
    { look: 'reeds', x: 700 - 200 * k, y: 90, r: 32 },
    { look: 'lily', x: 250 + 220 * k, y: sl(250 + 220 * k, 1) - 26, r: 18 },
  ];
  return { zones, cover };
}

function paintTile(i: number): HTMLCanvasElement {
  const { zones, cover } = marsh(i);
  const level: LevelDef = {
    id: `promo-gulpraccoon-${i}`, name: 'Everglades', snake: 'anaconda', start: { x: 480, y: 270 }, heading: 0, length: 210, target: 500, par: 50,
    prey: [], zones, solids: [], cover,
  };
  const board = makeCanvas(Math.ceil(BOARD.w * RES), Math.ceil(BOARD.h * RES));
  board.ctx.scale(RES, RES);
  const d = makeDraw(board.ctx, 1831 + i * 97, 0, 0);
  FLOODED_PLACE?.ground(d, level);
  for (const c of level.cover ?? []) FLOODED_PLACE?.cover?.(d, c);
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

/** The marsh mud the feathered tiles lie on. */
export const MARSH_UNDER = '#6f6a44';

export function drawYard(ctx: CanvasRenderingContext2D, yard: Yard, layers: readonly GroundLayer[]): void {
  for (const g of layers) drawLayer(ctx, yard, g);
}
