import { paintJungleGround } from '../../../src/art/chapters/junglePlaceGround';
import { makeDraw } from '../../../src/art/kit';
import { BOIL, INK } from '../../../src/art/palette';
import { makeCanvas, releaseScratch } from '../../../src/art/pen';
import { BOARD, type LevelDef } from '../../../src/level/types';
import { createRng } from '../../../src/logic/rng';
import { VIDEO } from '../short';

/**
 * A Southeast Asian riverbank from above, by the game's own jungle painter
 * (junglePlaceGround.ts): dark loam and leaf litter with a river across the
 * bottom of the frame, turned a quarter to suit the tall video, the river
 * tinted to muddy brown; mangrove prop roots arch in from both sides.
 */
const RES = 2;
/** The river on the board (it runs top to bottom there, so across the screen after the turn). */
const RIVER: readonly { x: number; y: number }[] = [
  { x: 870, y: -30 }, { x: 858, y: 80 }, { x: 880, y: 190 }, { x: 866, y: 300 }, { x: 850, y: 420 }, { x: 868, y: 570 },
  { x: 1010, y: 570 }, { x: 1010, y: -30 },
];

const level = (i: number): LevelDef => ({
  id: `promo-gulpmonitor-${i}`, name: 'Riverbank', snake: 'python', start: { x: 380, y: 270 }, heading: 0, length: 210, target: 500, par: 50,
  prey: [], zones: [{ kind: 'water', look: 'stream', shape: 'poly', points: RIVER }], solids: [], cover: [],
} as unknown as LevelDef);

/** One prop root: a bow from the trunk's foot into the mud, tapering, ink-edged, lit from the top left. */
function root(ctx: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }, lift: number, width: number, rng: () => number): void {
  const mid = { x: (from.x + to.x) / 2 + lift * (rng() - 0.5) * 0.6, y: (from.y + to.y) / 2 - lift };
  const steps = 22;
  const at = (u: number): { x: number; y: number } => ({
    x: (1 - u) * (1 - u) * from.x + 2 * (1 - u) * u * mid.x + u * u * to.x,
    y: (1 - u) * (1 - u) * from.y + 2 * (1 - u) * u * mid.y + u * u * to.y,
  });
  const pass = (w: number, colour: string, dx: number, dy: number, alpha: number): void => {
    ctx.strokeStyle = colour;
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    for (let i = 0; i < steps; i++) {
      const [a, b] = [at(i / steps), at((i + 1) / steps)];
      ctx.lineWidth = w * (1 - 0.7 * ((i + 0.5) / steps));
      ctx.beginPath();
      ctx.moveTo(a.x + dx, a.y + dy);
      ctx.lineTo(b.x + dx, b.y + dy);
      ctx.stroke();
    }
  };
  pass(width + 6, INK, 0, 0, 0.9);
  pass(width, '#4a3524', 0, 0, 1);
  pass(width * 0.5, '#7a5a38', -width * 0.12, -width * 0.14, 0.85);
  pass(width * 0.16, '#b69868', -width * 0.2, -width * 0.22, 0.6);
}

/** A cluster of prop roots round a trunk's foot at (x, y), arching out towards `facing`. */
function stilts(ctx: CanvasRenderingContext2D, x: number, y: number, facing: number, n: number, seed: number): void {
  const rng = createRng(seed);
  ctx.save();
  ctx.fillStyle = '#2d2116';
  ctx.beginPath();
  ctx.ellipse(x, y, 44, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const a = facing + (i / (n - 1) - 0.5) * 2.2 + (rng() - 0.5) * 0.25;
    const len = 220 + rng() * 120;
    const to = { x: x + Math.cos(a) * len, y: y + Math.sin(a) * len };
    root(ctx, { x: x + Math.cos(a) * 18, y: y + Math.sin(a) * 18 }, to, 90 + rng() * 70, 34 + rng() * 12, rng);
    // A pencil root or two standing up from the mud by it.
    const p = { x: to.x + (rng() - 0.5) * 60, y: to.y + (rng() - 0.5) * 60 };
    for (let k = 0; k < 3; k++) {
      ctx.globalAlpha = 1;
      const top = { x: p.x + k * 19 + 3, y: p.y - 34 - 12 * ((k + i) % 3) };
      ctx.fillStyle = '#5a4430';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x + k * 19 - 8, p.y);
      ctx.lineTo(top.x, top.y);
      ctx.lineTo(p.x + k * 19 + 8, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function paintFrame(f: number): HTMLCanvasElement {
  const board = makeCanvas(Math.ceil(BOARD.w * RES), Math.ceil(BOARD.h * RES));
  board.ctx.scale(RES, RES);
  paintJungleGround(makeDraw(board.ctx, 4417, f, 0), level(0));
  const { canvas, ctx } = makeCanvas(VIDEO.width, VIDEO.height);
  // Turn a quarter: the board's left edge becomes the top, so the river lands along the bottom.
  ctx.translate(VIDEO.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(board.canvas, 0, 0, VIDEO.height, VIDEO.width);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // The river: muddy and lit, a warm green-brown, not forest-dark, with sheen and ripples.
  const riverPath = (): void => {
    ctx.beginPath();
    RIVER.forEach((p, k) => {
      const [sx, sy] = [VIDEO.width - p.y * RES, p.x * RES];
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.closePath();
  };
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(120,112,64,0.55)';
  riverPath();
  ctx.fill();
  ctx.restore();
  ctx.save();
  riverPath();
  ctx.clip();
  const rng = createRng(900 + f);
  for (let k = 0; k < 26; k++) {
    const [x, y] = [rng() * VIDEO.width, 1760 + rng() * 170];
    const [rx, ry] = [30 + rng() * 60, 5 + rng() * 6];
    ctx.strokeStyle = k % 3 === 0 ? INK : '#f6ecc8';
    ctx.globalAlpha = k % 3 === 0 ? 0.5 : 0.65;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();
  }
  ctx.restore();
  // Warm the whole bank, a gentle vignette, no heavy darkening.
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = 'rgba(235,196,140,0.5)';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  const vignette = ctx.createRadialGradient(540, 960, 520, 540, 960, 1400);
  vignette.addColorStop(0, 'rgba(255,255,255,1)');
  vignette.addColorStop(1, 'rgba(176,150,120,1)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
  // Sun: a warm light flooding in from the top left, so the animals pop.
  const sun = ctx.createRadialGradient(200, 260, 40, 200, 260, 1100);
  sun.addColorStop(0, 'rgba(255,226,150,0.32)');
  sun.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  stilts(ctx, 1110, 320, Math.PI * 0.95, 4, 71);
  stilts(ctx, -40, 1240, 0.1, 5, 73);
  stilts(ctx, 1120, 1470, Math.PI * 0.9, 4, 75);
  // Mangrove roots standing in the river itself.
  stilts(ctx, 160, 1850, -0.9, 5, 79);
  stilts(ctx, 880, 1880, -2.2, 5, 81);
  releaseScratch();
  return canvas;
}

export interface Bank {
  readonly frames: readonly HTMLCanvasElement[];
}

export const paintBank = (): Bank => ({ frames: Array.from({ length: BOIL }, (_, f) => paintFrame(f)) });

export function drawBank(ctx: CanvasRenderingContext2D, bank: Bank, boil: number): void {
  ctx.drawImage(bank.frames[boil % bank.frames.length]!, 0, 0);
}
