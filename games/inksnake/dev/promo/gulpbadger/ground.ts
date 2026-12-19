import { paintSavannaGround } from '../../../src/art/chapters/savannaPlaceGround';
import { makeDraw } from '../../../src/art/kit';
import { makeCanvas, releaseScratch } from '../../../src/art/pen';
import { type LevelDef } from '../../../src/level/types';

/**
 * The Kalahari at golden hour from above, by the game's own painters: the
 * savanna's red earth and its dry straw grass (savannaPlaceGround.ts), the
 * board laid in the world, warmed
 * to red sand by a multiply, with the low sun's glow raking in from the
 * right and the edges darkened.
 */

/** Texture px per board px, and world px per board px. */
const RES = 3;
const SCALE = 1.5;
/** The painted rectangle in the world (the board turned a quarter): its corner and size. */
export const VELD = { x: 0, y: 395, w: 960 * SCALE, h: 540 * SCALE } as const;

/** Tall dry grass in clumps either side of the sand line the animals use (board px; the lane is the board's middle, y = 270). */
const GRASS: LevelDef['zones'] = [
  { kind: 'grass', shape: 'circle', x: 300, y: 125, r: 50 },
  { kind: 'grass', shape: 'circle', x: 540, y: 135, r: 52 },
  { kind: 'grass', shape: 'circle', x: 770, y: 110, r: 50 },
  { kind: 'grass', shape: 'circle', x: 280, y: 420, r: 52 },
  { kind: 'grass', shape: 'circle', x: 520, y: 410, r: 50 },
  { kind: 'grass', shape: 'circle', x: 750, y: 435, r: 55 },
  { kind: 'grass', shape: 'circle', x: 90, y: 270, r: 60 },
  { kind: 'grass', shape: 'circle', x: 905, y: 270, r: 55 },
];

export interface Veld {
  readonly canvas: HTMLCanvasElement;
}

function paintBoard(): HTMLCanvasElement {
  const level: LevelDef = {
    id: 'promo-gulpbadger', name: 'Kalahari', snake: 'sidewinder', start: { x: 480, y: 270 }, heading: 0, length: 120, target: 500, par: 50,
    prey: [], zones: GRASS, solids: [], cover: [],
  };
  const board = makeCanvas(960 * RES, 540 * RES);
  board.ctx.scale(RES, RES);
  paintSavannaGround(makeDraw(board.ctx, 4471, 0, 0), level);
  releaseScratch();
  return board.canvas;
}

/** The sun's warmth: a multiply that turns the straw-coloured earth to red sand, a glow from the right, darker edges. */
function warm(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#f2a77c';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  const glow = ctx.createRadialGradient(w + 120, h * 0.45, 40, w + 120, h * 0.45, w * 1.3);
  glow.addColorStop(0, 'rgba(255,208,120,0.40)');
  glow.addColorStop(1, 'rgba(255,208,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.45, w / 2, h / 2, h * 0.6);
  v.addColorStop(0, 'rgba(60,20,10,0)');
  v.addColorStop(1, 'rgba(60,20,10,0.4)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}

/** The whole veld, painted once. */
export function paintVeld(): Veld {
  const board = paintBoard();
  const { canvas, ctx } = makeCanvas(board.width, board.height);
  ctx.drawImage(board, 0, 0);
  warm(ctx, canvas.width, canvas.height);
  return { canvas };
}

/** Drawn in world coordinates. */
export function drawVeld(ctx: CanvasRenderingContext2D, veld: Veld): void {
  ctx.drawImage(veld.canvas, VELD.x, VELD.y, VELD.w, VELD.h);
}
