import { paintDunesGround } from '../../../src/art/chapters/dunesPlaceGround';
import { makeDraw } from '../../../src/art/kit';
import { makeCanvas, releaseScratch } from '../../../src/art/pen';
import { BOARD, type LevelDef, type ZoneDef } from '../../../src/level/types';
import { VIDEO } from '../short';
import type { GroundLayer } from './story';

/**
 * Chapter 3's dunes, painted by the game's own painter (dunesPlaceGround.ts):
 * gravel flats of desert pavement with a low dune or two of loose sand. As
 * the turtle short's ground (gulpturtle/ground.ts), laid out with no
 * mirroring: every tile is its own painting (its own level seed), each
 * overlapping and fading into the ones before it. Boards are drawn turned a
 * quarter, to suit the tall video.
 */
const SCALE = 3.2;
const RES = 2.4;
const EDGE_PX = 8;
/** A tile's size in world units, its board edges (which the painter darkens) left off. */
const TILE = { w: (BOARD.h - 2 * EDGE_PX) * SCALE, h: (BOARD.w - 2 * EDGE_PX) * SCALE } as const;
const OVERLAP = 220;
const PITCH = { x: TILE.w - OVERLAP, y: TILE.h - OVERLAP } as const;
/** Where frame 1's camera falls in its tile. */
const IN_TILE = { x: 760, y: 1200 } as const;

const dune = (x: number, y: number, r: number): ZoneDef => ({ kind: 'sand', look: 'dune', shape: 'circle', x, y, r });

function levelOf(i: number, j: number): LevelDef {
  const k = ((i * 7 + j * 13) % 5 + 5) % 5;
  const zones = [[dune(160, 120, 110)], [dune(820, 430, 130)], [], [dune(500, 470, 100), dune(900, 90, 90)], [dune(80, 420, 120)]][k]!;
  return {
    id: `promo-gulprattle-${i}-${j}`, name: 'The Dunes', snake: 'sidewinder', start: { x: 480, y: 270 }, heading: 0, length: 210, target: 500, par: 50,
    prey: [], zones, solids: [], cover: [],
  };
}

/** Fades a tile's left and top edges, over the overlap. */
function feather(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'destination-in';
  for (const [x, y] of [[(OVERLAP / TILE.w) * w, 0], [0, (OVERLAP / TILE.h) * h]] as const) {
    const g = ctx.createLinearGradient(0, 0, x, y);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.5)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}

function paintTile(i: number, j: number): HTMLCanvasElement {
  const board = makeCanvas(BOARD.h * RES, BOARD.w * RES);
  board.ctx.translate(board.canvas.width, 0);
  board.ctx.rotate(Math.PI / 2);
  board.ctx.scale(RES, RES);
  paintDunesGround(makeDraw(board.ctx, 1761 + i * 31 + j * 57, 0, 0), levelOf(i, j));
  const e = Math.round(EDGE_PX * RES);
  const tile = makeCanvas(board.canvas.width - 2 * e, board.canvas.height - 2 * e);
  tile.ctx.drawImage(board.canvas, -e, -e);
  feather(tile.ctx, tile.canvas.width, tile.canvas.height);
  board.canvas.width = 0;
  releaseScratch();
  return tile.canvas;
}

/** Ground drawn past the frame's edges, for the camera's shake. */
const MARGIN = 40;
/** Tiles repeat only this many apart, each way. */
const REPEAT = 4;

export interface Ground {
  readonly tile: (i: number, j: number) => HTMLCanvasElement;
  readonly scratch: { readonly canvas: HTMLCanvasElement; readonly ctx: CanvasRenderingContext2D };
}

export function paintGround(): Ground {
  const cache = new Map<string, HTMLCanvasElement>();
  const mod = (n: number): number => ((n % REPEAT) + REPEAT) % REPEAT;
  return {
    scratch: makeCanvas(VIDEO.width + 2 * MARGIN, VIDEO.height + 2 * MARGIN),
    tile: (i, j) => {
      const key = `${mod(i)} ${mod(j)}`;
      const found = cache.get(key) ?? paintTile(mod(i), mod(j));
      cache.set(key, found);
      return found;
    },
  };
}

function drawTiles(ctx: CanvasRenderingContext2D, ground: Ground, g: GroundLayer): void {
  const [w, h] = [TILE.w * g.zoom, TILE.h * g.zoom];
  const [px, py] = [PITCH.x * g.zoom, PITCH.y * g.zoom];
  const x = g.x - IN_TILE.x * g.zoom + MARGIN;
  const y = g.y - IN_TILE.y * g.zoom + MARGIN;
  const { width, height } = ctx.canvas;
  const i0 = Math.floor((-x - w) / px);
  const j0 = Math.floor((-y - h) / py);
  for (let j = j0; y + j * py < height; j++) {
    for (let i = i0; x + i * px < width; i++) {
      if (x + i * px + w < 0 || y + j * py + h < 0) continue;
      ctx.drawImage(ground.tile(i, j), x + i * px, y + j * py, w, h);
    }
  }
}

export function drawGround(ctx: CanvasRenderingContext2D, ground: Ground, layers: readonly GroundLayer[]): void {
  for (const g of layers) {
    if (g.alpha <= 0) continue;
    // Composed whole, then faded in as one, so the tiles' overlaps never show through.
    const s = ground.scratch;
    s.ctx.clearRect(0, 0, s.canvas.width, s.canvas.height);
    drawTiles(s.ctx, ground, g);
    ctx.save();
    ctx.globalAlpha = g.alpha;
    ctx.drawImage(s.canvas, -MARGIN, -MARGIN);
    ctx.restore();
  }
}
