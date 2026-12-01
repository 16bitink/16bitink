import { driftwood, sandMarks, shells } from '../../../../src/art/backdrop/beach';
import { cloud, motu } from '../../../../src/art/backdrop/tropic';
import { swells } from '../../../../src/art/backdrop/water';
import { bezier, makeDraw, oval, pt } from '../../../../src/art/kit';
import { INK, PAPER, PAPER_FILL, SAND_DRY, SAND_GRAIN, SAND_WET } from '../../../../src/art/palette';
import { makeCanvas, type Pt } from '../../../../src/art/pen';
import { VIDEO } from '../../short';

/**
 * A sunny beach after the man o' war short's (manowar/beach.ts): a high blue
 * sky with the sun and fair-weather clouds, the sea, and coral sand that is
 * wet at the water's edge and paler towards us. The sky and sea are far off,
 * so they stay put; the sand is baked wide and slides under the camera as
 * the crabs walk. Screen px; sand x is world x.
 */
const { width: W, height: H } = VIDEO;
export const HORIZON = 560;
export const SHORE = 742;
/** World x the baked sand covers. */
export const SAND_X0 = -2300;
export const SAND_X1 = 1500;
/** The game's backdrop helpers are drawn for a half-size world. */
const K = 2;
const SKY_TOP = '#7cc0ea';
const SKY_LOW = '#d9f0f4';
const SEA_FAR = '#4f9fd0';
export const SEA_NEAR = '#8fd6d6';

export interface BeachArt {
  readonly sky: HTMLCanvasElement;
  readonly sand: HTMLCanvasElement;
}

function paintSky(ctx: CanvasRenderingContext2D): void {
  const { pen } = makeDraw(ctx, 6400, 0, 0);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, SHORE + 30);
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(0.7, SKY_LOW);
  sky.addColorStop(1, '#f4efdc');
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, HORIZON);
  // The sun, high on the right: a warm glow, a pale disc and a pen ring.
  const glow = ctx.createRadialGradient(900, 170, 10, 900, 170, 260);
  glow.addColorStop(0, 'rgba(255,246,200,0.95)');
  glow.addColorStop(0.3, 'rgba(255,240,190,0.5)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(600, 0, W - 600, HORIZON);
  ctx.restore();
  pen.fill(oval(900, 170, 58, 58, 40), '#fff6cf', 1);
  pen.stroke([...oval(900, 170, 58, 58, 40), oval(900, 170, 58, 58, 40)[0]!], 1.6, '#e0a73a', 0.8, false);
  ctx.save();
  ctx.scale(K, K);
  const far = makeDraw(ctx, 6401, 0, 0);
  for (const [x, y, w, n] of [[70, 150, 110, 5], [250, 230, 130, 6], [470, 255, 60, 4]] as const) cloud(far, x, y, w, n);
  motu(far, 110, HORIZON / K, 70);
  motu(far, 470, HORIZON / K, 26);
  ctx.restore();
  const sea = ctx.createLinearGradient(0, HORIZON, 0, SHORE);
  sea.addColorStop(0, SEA_FAR);
  sea.addColorStop(1, SEA_NEAR);
  ctx.fillStyle = sea;
  ctx.fillRect(0, HORIZON, W, SHORE - HORIZON + 30);
  pen.stroke([pt(0, HORIZON), pt(W, HORIZON)], 1.6, INK, 0.5, false);
  // The sun's path on the water.
  for (let k = 0; k < 9; k++) {
    const y = HORIZON + 12 + k * 18;
    pen.hair([pt(900 - 40 - k * 6, y), pt(900 + 30 + k * 7, y)], 2.4, PAPER_FILL, 0.6 - k * 0.05);
  }
  ctx.save();
  ctx.scale(K, K);
  swells(makeDraw(ctx, 6402, 0, 0), HORIZON / K + 6, SHORE / K - 8);
  ctx.restore();
}

function paintSand(ctx: CanvasRenderingContext2D): void {
  const d = makeDraw(ctx, 6410, 0, 0);
  const { pen } = d;
  const top: Pt[] = [];
  for (let x = SAND_X0; x <= SAND_X1; x += 27) top.push(pt(x, SHORE + 4 * Math.sin(x * 0.03) + 2 * Math.sin(x * 0.077)));
  const sand = [...top, pt(SAND_X1, H), pt(SAND_X0, H)];
  pen.fill(sand, PAPER_FILL, 1);
  const g = ctx.createLinearGradient(0, SHORE, 0, 1400);
  g.addColorStop(0, SAND_WET);
  g.addColorStop(0.5, '#dfcb9c');
  g.addColorStop(1, SAND_DRY);
  pen.clipped(sand, () => {
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(SAND_X0, SHORE - 10, SAND_X1 - SAND_X0, H - SHORE + 10);
    ctx.globalAlpha = 1;
    for (let k = 0; k < 90; k++) {
      const y = SHORE + 14 + (k % 26) * 11 + 4 * Math.sin(k * 3.1);
      const x = SAND_X0 + ((k * 263) % (SAND_X1 - SAND_X0));
      pen.hair(bezier(pt(x, y), pt(x + 120, y - 1.5), pt(x + 260 + (k % 3) * 60, y), 10), 2.2, PAPER_FILL, 0.3 * (1 - (k % 26) / 30));
    }
  });
  pen.stipple(sand, 26000, (_, y) => Math.max(0.15, Math.min(1, (y - SHORE) / 600)) * 0.65, 1.2, SAND_GRAIN);
  pen.stroke(top, 2.4, INK, 0.55, false);
  ctx.save();
  ctx.scale(K, K);
  const near = makeDraw(ctx, 6411, 0, 0);
  sandMarks(near, SAND_X0 / K, SAND_X1 / K, () => 1100 / K);
  shells(near, SAND_X0 / K, SAND_X1 / K, (x) => 1300 / K + 40 * Math.sin(x * 0.05));
  sandMarks(near, SAND_X0 / K, SAND_X1 / K, () => 1450 / K);
  for (const x of [-1700, -700, 300, 1200]) driftwood(near, x / K, 1560 / K, 110);
  ctx.restore();
}

export function makeBeach(): BeachArt {
  const s = makeCanvas(W, SHORE + 30);
  paintSky(s.ctx);
  const b = makeCanvas(SAND_X1 - SAND_X0, H - SHORE + 20);
  b.ctx.translate(-SAND_X0, -(SHORE - 20));
  paintSand(b.ctx);
  return { sky: s.canvas, sand: b.canvas };
}

/** The surf's last reach sliding up the wet sand and back, `wash` 0..1. */
function drawWash(ctx: CanvasRenderingContext2D, x0: number, x1: number, wash: number, boil: number): void {
  const reach = SHORE + 10 + 40 * wash;
  const edge: Pt[] = [];
  for (let x = x0; x <= x1; x += 20) edge.push(pt(x, reach + 7 * Math.sin(x * 0.013 + 1.3) + 4 * Math.sin(x * 0.041)));
  const d = makeDraw(ctx, 6420 + boil, boil, 0);
  d.pen.fill([pt(x0, SHORE - 6), pt(x1, SHORE - 6), ...[...edge].reverse()], SEA_NEAR, 0.35);
  d.pen.stroke(edge, 4, PAPER_FILL, 0.9, false);
  d.pen.hair(edge.map((p) => pt(p.x, p.y + 4)), 0.9, INK, 0.35);
}

/**
 * The beach with the camera's world x at the screen's middle (`camX`), and
 * zoomed `zoom` about screen point (ax, ay) (1 = as baked). `wash` 0..1 is the
 * surf's reach.
 */
export function drawBeach(ctx: CanvasRenderingContext2D, art: BeachArt, camX: number, wash: number, boil: number): void {
  ctx.drawImage(art.sky, 0, 0);
  const left = camX - W / 2;
  ctx.drawImage(art.sand, left - SAND_X0, 0, W, art.sand.height, 0, SHORE - 20, W, art.sand.height);
  drawWash(ctx, -20, W + 20, wash, boil);
}

/** World x to screen x for the beach's camera. */
export const screenX = (camX: number, worldX: number): number => worldX - camX + W / 2;
