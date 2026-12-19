import { paintDunesGround } from '../../../src/art/chapters/dunesPlaceGround';
import { makeDraw } from '../../../src/art/kit';
import { INK } from '../../../src/art/palette';
import { makeCanvas, releaseScratch } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { BOARD, type LevelDef } from '../../../src/level/types';
import { VIDEO } from '../short';
import type { Pt } from '../sprites';
import type { GroundLayer } from './camera';

/**
 * A dry wash on the desert's edge, by the game's own Mojave painter
 * (dunesPlaceGround.ts): gravel flats of desert pavement with a winding
 * band of loose sand down each board, the wash's bed. Laid out as
 * gulpkrat's floor, with no mirroring: a few boards painted from different
 * seeds, each cut to its middle and feathered, in a grid that overlaps,
 * turned a quarter for the tall video. Over it a ranch fence line of
 * weathered posts and barbed wire (the edge of town), and the render tints
 * it all to dusk with the houses' lights glowing from beyond the fence.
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
const IN_TILE = { x: 520, y: 1250 } as const;

/** One board per seed. */
const VARIANTS = [0, 1, 2] as const;

export interface Yard {
  readonly tiles: readonly HTMLCanvasElement[];
  /** The fence line's two ends in ground units (the first layer's at frame 1). */
  readonly fence: readonly [Pt, Pt];
}

function paintTile(i: number): HTMLCanvasElement {
  // The wash: a band of sand across the board (down the tile, once turned), a little off the middle each time.
  const y = 190 + 30 * i;
  const level: LevelDef = {
    id: `promo-gulpcoyote-${i}`, name: 'Dry wash', snake: 'sidewinder', start: { x: 480, y: 270 }, heading: 0, length: 210, target: 500, par: 50,
    prey: [], solids: [], cover: [],
    zones: [{ kind: 'sand', shape: 'poly', points: [{ x: -60, y }, { x: 300, y: y - 30 }, { x: 640, y: y + 20 }, { x: BOARD.w + 60, y: y - 10 }, { x: BOARD.w + 60, y: y + 120 }, { x: 640, y: y + 150 }, { x: 300, y: y + 95 }, { x: -60, y: y + 125 }] }],
  };
  const board = makeCanvas(Math.ceil(BOARD.w * RES), Math.ceil(BOARD.h * RES));
  board.ctx.scale(RES, RES);
  const d = makeDraw(board.ctx, 2731 + i * 97, 0, 0);
  paintDunesGround(d, level);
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

/** Where the fence crosses frame 1's screen: low on the left, below the action. */
const FENCE_THROUGH: Pt = { x: -100, y: 1330 };

/**
 * `layers` are the two ground layers on frame 1. The fence line runs through
 * the one ground point both layers put on the same spot of the screen at
 * every moment (the zoom's fixed point), so the bigger copy's fence lies
 * along the first one's as it fades in: never two fences, only the posts
 * trading places.
 */
export function paintYard(layers: readonly [GroundLayer, GroundLayer]): Yard {
  const [a, b] = layers;
  const fixed = { x: (b.x - a.x) / (a.zoom - b.zoom), y: (b.y - a.y) / (a.zoom - b.zoom) };
  const through = { x: (FENCE_THROUGH.x - a.x) / a.zoom, y: (FENCE_THROUGH.y - a.y) / a.zoom };
  const len = Math.hypot(fixed.x - through.x, fixed.y - through.y);
  const dir = { x: (fixed.x - through.x) / len, y: (fixed.y - through.y) / len };
  const start = { x: through.x - dir.x * 6000, y: through.y - dir.y * 6000 };
  return { tiles: VARIANTS.map((i) => paintTile(i)), fence: [start, fixed] };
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

// ---------------------------------------------------------------- the fence

/** Ground units between posts, a post's height and width, the wires' heights up it. */
const POST_GAP = 300;
const POST_H = 120;
const POST_W = 20;
const WIRES = [0.32, 0.6, 0.88] as const;
/** Seen from high up, a post's height leans up the screen and a little left; its shadow falls down and right. */
const UP: Pt = { x: -0.12, y: -1 };
const SHADOW: Pt = { x: 0.9, y: 0.35 };

interface Post {
  readonly foot: Pt;
  readonly h: number;
  readonly lean: number;
}

function posts(yard: Yard, g: GroundLayer): Post[] {
  const [a, b] = yard.fence;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.floor(len / POST_GAP);
  const rng = createRng(4471);
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = (i * POST_GAP) / len;
    const jitter = rng() - 0.5;
    return {
      foot: { x: g.x + (a.x + (b.x - a.x) * u) * g.zoom, y: g.y + (a.y + (b.y - a.y) * u) * g.zoom },
      h: (POST_H + 14 * jitter) * g.zoom,
      lean: 0.06 * (rng() - 0.5),
    };
  });
}

const up = (p: Post, k: number): Pt => ({ x: p.foot.x + (UP.x + p.lean) * p.h * k, y: p.foot.y + UP.y * p.h * k });

function drawPost(ctx: CanvasRenderingContext2D, p: Post, zoom: number, i: number): void {
  const w = POST_W * zoom;
  const top = up(p, 1);
  ctx.save();
  ctx.lineJoin = 'round';
  // The shadow on the ground, long in the low light.
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(p.foot.x - w / 2, p.foot.y);
  ctx.lineTo(p.foot.x + w / 2, p.foot.y + w * 0.3);
  ctx.lineTo(p.foot.x + SHADOW.x * p.h * 1.3 + w / 2, p.foot.y + SHADOW.y * p.h * 1.3 + w * 0.3);
  ctx.lineTo(p.foot.x + SHADOW.x * p.h * 1.3 - w / 2, p.foot.y + SHADOW.y * p.h * 1.3);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // The weathered post: grey wood, lit on its left, grain down it, a split top.
  const corners = [{ x: p.foot.x - w / 2, y: p.foot.y }, { x: top.x - w / 2, y: top.y }, { x: top.x + w / 2, y: top.y + w * 0.15 }, { x: p.foot.x + w / 2, y: p.foot.y + w * 0.15 }];
  const g = ctx.createLinearGradient(corners[0]!.x, 0, corners[3]!.x, 0);
  g.addColorStop(0, '#b4a48a');
  g.addColorStop(0.45, '#8f7f68');
  g.addColorStop(1, '#5c4f40');
  ctx.fillStyle = g;
  ctx.beginPath();
  corners.forEach((c, k) => (k === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1, 2.4 * zoom);
  ctx.stroke();
  ctx.lineWidth = Math.max(0.6, 1.1 * zoom);
  ctx.globalAlpha = 0.55;
  for (const f of [-0.2, 0.15, 0.32]) {
    ctx.beginPath();
    ctx.moveTo(p.foot.x + f * w, p.foot.y - 4 * zoom);
    ctx.lineTo(top.x + (f + 0.05 * ((i % 3) - 1)) * w, top.y + 10 * zoom);
    ctx.stroke();
  }
  ctx.restore();
}

/** Three strands of barbed wire from post to post, sagging a little, a barb every so often. */
function drawWires(ctx: CanvasRenderingContext2D, list: readonly Post[], zoom: number): void {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  for (let i = 0; i + 1 < list.length; i++) {
    const [p, q] = [list[i]!, list[i + 1]!];
    for (const k of WIRES) {
      const [a, b] = [up(p, k), up(q, k)];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 10 * zoom };
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = Math.max(0.8, 1.5 * zoom);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mid.x, mid.y, b.x, b.y);
      ctx.stroke();
      ctx.lineWidth = Math.max(0.6, 1.2 * zoom);
      for (const u of [0.25, 0.5, 0.75]) {
        const x = (1 - u) ** 2 * a.x + 2 * u * (1 - u) * mid.x + u * u * b.x;
        const y = (1 - u) ** 2 * a.y + 2 * u * (1 - u) * mid.y + u * u * b.y;
        const r = 4 * zoom;
        ctx.beginPath();
        ctx.moveTo(x - r, y - r);
        ctx.lineTo(x + r, y + r);
        ctx.moveTo(x - r, y + r);
        ctx.lineTo(x + r, y - r);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawFence(ctx: CanvasRenderingContext2D, yard: Yard, g: GroundLayer): void {
  if (g.alpha <= 0) return;
  const list = posts(yard, g).filter((p) => p.foot.x > -400 && p.foot.x < VIDEO.width + 400 && p.foot.y > -300 && p.foot.y < VIDEO.height + 400);
  if (list.length === 0) return;
  ctx.save();
  ctx.globalAlpha = g.alpha;
  list.forEach((p, i) => drawPost(ctx, p, g.zoom, i));
  drawWires(ctx, list, g.zoom);
  ctx.restore();
}

/** The dry ground the feathered tiles lie on. */
export const GROUND_UNDER = '#cdb995';

export function drawYard(ctx: CanvasRenderingContext2D, yard: Yard, layers: readonly GroundLayer[]): void {
  for (const g of layers) drawLayer(ctx, yard, g);
  // Each layer's fence as strongly as its ground shows: the bigger copy's tiles cover the first one's as they fade in.
  layers.forEach((g, i) => {
    const covered = layers.slice(i + 1).reduce((k, over) => k * (1 - over.alpha), 1);
    drawFence(ctx, yard, { ...g, alpha: g.alpha * covered });
  });
}

/**
 * Dusk: the ground cooled to violet-grey, a warm afterglow from the west
 * (top left), deeper at the edges, and the houses' porch and window lights
 * glowing warm from beyond the fence (bottom right).
 */
export function drawDusk(ctx: CanvasRenderingContext2D): void {
  const [W, H] = [VIDEO.width, VIDEO.height];
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#8f8197';
  ctx.fillRect(-40, -40, W + 80, H + 80);
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  const glow = ctx.createLinearGradient(0, 0, W * 0.6, H * 0.7);
  glow.addColorStop(0, 'rgba(255,150,70,0.85)');
  glow.addColorStop(0.5, 'rgba(255,150,90,0.25)');
  glow.addColorStop(1, 'rgba(255,150,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-40, -40, W + 80, H + 80);
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const [x, y, r, a] of [[W + 60, H - 120, 520, 0.42], [W * 0.55, H + 90, 360, 0.3], [W + 30, H * 0.62, 260, 0.22]] as const) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,196,110,${a})`);
    g.addColorStop(0.45, `rgba(255,170,90,${a * 0.45})`);
    g.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  ctx.restore();
  const v = ctx.createRadialGradient(W / 2, 820, 380, W / 2, 900, 1250);
  v.addColorStop(0, 'rgba(30,22,48,0)');
  v.addColorStop(0.6, 'rgba(30,22,48,0.25)');
  v.addColorStop(1, 'rgba(20,14,34,0.6)');
  ctx.fillStyle = v;
  ctx.fillRect(-40, -40, W + 80, H + 80);
}
