import { INK } from '../../../src/art/pen';
import { makePaper } from '../backdrop';
import { H, LOOP_S, W, WATERLINE, wrap } from '../bearfish/story';

/**
 * The river at sunset, drawn in code in the InkFish look (flat shapes, soft gradients, few details):
 * a pale sky warming to gold at the horizon with soft clouds, two flat pine treelines, a grassy far bank,
 * a few ink-outlined rocks, and the river as flat gradient water with light ripple lines.
 * The static part is drawn once (on the game's paper) into a canvas; clouds and ripples move, a whole number of times a loop.
 */

/** Where the far bank meets the water. */
export const BANK_Y = 820;

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function skyGradient(ctx: CanvasRenderingContext2D): CanvasGradient {
  const g = ctx.createLinearGradient(0, 0, 0, BANK_Y);
  g.addColorStop(0, '#b9d3dc');
  g.addColorStop(0.42, '#e6e3c8');
  g.addColorStop(0.72, '#f7d79a');
  g.addColorStop(1, '#f4bf72');
  return g;
}

/** The river's colour is a function of y only, so the water drawn over his legs matches the river round him. */
function waterGradient(ctx: CanvasRenderingContext2D): CanvasGradient {
  const g = ctx.createLinearGradient(0, BANK_Y, 0, H);
  g.addColorStop(0, '#e9cf92');
  g.addColorStop(0.08, '#9fbfb0');
  g.addColorStop(0.4, '#5d9aa0');
  g.addColorStop(1, '#2c5f6c');
  return g;
}

/** One flat pine: a trunk-less stack of drooping tiers, as one path. */
function pine(p: Path2D, x: number, base: number, h: number, w: number, seed: number): void {
  const tiers = 5 + Math.floor(hash(seed) * 3);
  const top = base - h;
  p.moveTo(x, top);
  for (let i = 1; i <= tiers; i++) {
    const v = i / tiers;
    const hw = (w / 2) * (0.25 + 0.75 * v) * (0.85 + 0.3 * hash(seed + i));
    const y = top + h * v;
    p.lineTo(x + hw, y);
    if (i < tiers) p.lineTo(x + hw * 0.45, y - h * 0.05);
  }
  for (let i = tiers; i >= 1; i--) {
    const v = i / tiers;
    const hw = (w / 2) * (0.25 + 0.75 * v) * (0.85 + 0.3 * hash(seed + i + 50));
    const y = top + h * v;
    if (i < tiers) p.lineTo(x - hw * 0.45, y - h * 0.05);
    p.lineTo(x - hw, y);
  }
  p.closePath();
}

/** A treeline: a soft hill line crowded with pines of varied heights. */
function treeline(seed: number, base: number, tree: number, gap: number): Path2D {
  const p = new Path2D();
  const ground = (x: number): number => base - 18 * Math.sin(x * 0.006 + seed) - 10 * Math.sin(x * 0.017 + seed * 2);
  p.moveTo(-40, BANK_Y + 40);
  for (let x = -40; x <= W + 40; x += 20) p.lineTo(x, ground(x) - tree * 0.12);
  p.lineTo(W + 40, BANK_Y + 40);
  p.closePath();
  let i = 0;
  for (let x = -30; x <= W + 30; i++) {
    const r = hash(seed * 31 + i);
    const h = tree * (0.6 + 0.6 * r + (hash(seed + i * 5) > 0.88 ? 0.35 : 0));
    pine(p, x, ground(x) + 6, h, h * (0.36 + 0.1 * hash(seed + i * 3)), seed * 100 + i);
    x += gap * (0.6 + 0.7 * hash(seed + i * 11));
  }
  return p;
}

interface Rock {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}
/** Rocks on the banks and in the shallows, to the sides (the bear fills the middle). */
const ROCKS: readonly Rock[] = [
  { x: 40, y: 872, rx: 92, ry: 48 },
  { x: 168, y: 892, rx: 58, ry: 30 },
  { x: 1000, y: 866, rx: 104, ry: 52 },
  { x: 888, y: 884, rx: 50, ry: 26 },
  { x: 70, y: 1180, rx: 74, ry: 36 },
  { x: 1030, y: 1260, rx: 86, ry: 42 },
];

/** A rounded rock with a flat top light, an even ink outline and a pale waterline round its foot. */
function rock(ctx: CanvasRenderingContext2D, r: Rock, i: number): void {
  const shape = new Path2D();
  const n = 14;
  for (let k = 0; k <= n; k++) {
    const a = Math.PI + (k / n) * Math.PI; // the top half: the foot is under water
    const wob = 1 + 0.08 * (hash(i * 13 + k) - 0.5);
    const x = r.x + Math.cos(a) * r.rx * wob;
    const y = r.y + Math.sin(a) * r.ry * 1.5 * wob;
    if (k === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.quadraticCurveTo(r.x, r.y + r.ry * 0.25, r.x - r.rx, r.y);
  shape.closePath();
  const g = ctx.createLinearGradient(0, r.y - r.ry * 1.5, 0, r.y);
  g.addColorStop(0, '#b9ab93');
  g.addColorStop(0.55, '#8f8370');
  g.addColorStop(1, '#6a6152');
  ctx.save();
  ctx.fillStyle = g;
  ctx.fill(shape);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke(shape);
  // a soft moss cap and one crack line
  ctx.clip(shape);
  ctx.fillStyle = 'rgba(112,138,74,0.55)';
  ctx.beginPath();
  ctx.ellipse(r.x - r.rx * 0.1, r.y - r.ry * 1.45, r.rx * 0.7, r.ry * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(r.x + r.rx * 0.2, r.y - r.ry * 1.1);
  ctx.lineTo(r.x + r.rx * 0.32, r.y - r.ry * 0.6);
  ctx.lineTo(r.x + r.rx * 0.24, r.y - r.ry * 0.25);
  ctx.stroke();
  ctx.restore();
  // the water round its foot
  ctx.save();
  ctx.strokeStyle = 'rgba(250,246,230,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(r.x, r.y + 2, r.rx * 1.08, r.ry * 0.22, 0, 0.05 * Math.PI, 0.95 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** Everything that doesn't move, once. */
export function makeScenery(): HTMLCanvasElement {
  const canvas = makePaper();
  const ctx = canvas.getContext('2d')!;
  ctx.globalAlpha = 0.94; // the paper's grain shows faintly through the washes, as on the game's pages
  ctx.fillStyle = skyGradient(ctx);
  ctx.fillRect(0, 0, W, BANK_Y + 2);
  // the low sun's glow, left of centre, behind the trees
  const sun = ctx.createRadialGradient(300, 640, 0, 300, 640, 520);
  sun.addColorStop(0, 'rgba(255,236,170,0.95)');
  sun.addColorStop(0.18, 'rgba(255,224,150,0.6)');
  sun.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, BANK_Y);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.arc(300, 640, 62, 0, Math.PI * 2);
  ctx.fill();
  // two pine treelines: the far one hazy blue-green, the near one dark green
  ctx.fillStyle = '#7f9a86';
  ctx.fill(treeline(5, 742, 170, 56));
  const near = ctx.createLinearGradient(0, 560, 0, BANK_Y);
  near.addColorStop(0, '#2f4d3c');
  near.addColorStop(1, '#203a2e');
  ctx.fillStyle = near;
  ctx.fill(treeline(11, 806, 250, 70));
  // the grassy far bank
  ctx.fillStyle = '#556f3e';
  ctx.beginPath();
  ctx.moveTo(0, BANK_Y - 16);
  for (let x = 0; x <= W; x += 30) ctx.lineTo(x, BANK_Y - 14 + 5 * Math.sin(x * 0.02));
  ctx.lineTo(W, BANK_Y + 6);
  ctx.lineTo(0, BANK_Y + 6);
  ctx.closePath();
  ctx.fill();
  // the river
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = waterGradient(ctx);
  ctx.fillRect(0, BANK_Y, W, H - BANK_Y);
  ctx.globalAlpha = 1;
  // the treeline's dark reflection just under the bank, and the sun's gold path on the water
  const refl = ctx.createLinearGradient(0, BANK_Y, 0, BANK_Y + 110);
  refl.addColorStop(0, 'rgba(32,58,46,0.5)');
  refl.addColorStop(1, 'rgba(32,58,46,0)');
  ctx.fillStyle = refl;
  ctx.fillRect(0, BANK_Y, W, 110);
  const path = ctx.createRadialGradient(300, BANK_Y + 40, 0, 300, BANK_Y + 40, 360);
  path.addColorStop(0, 'rgba(255,226,150,0.55)');
  path.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.save();
  ctx.translate(0, BANK_Y + 40);
  ctx.scale(1, 0.35);
  ctx.fillStyle = path;
  ctx.fillRect(-100, -400, W + 200, 800);
  ctx.restore();
  // a firm ink line along the far bank, the channel's one outline on the scenery
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 30) ctx.lineTo(x, BANK_Y + 4 + 2 * Math.sin(x * 0.03));
  ctx.stroke();
  ctx.globalAlpha = 1;
  ROCKS.forEach((r, i) => rock(ctx, r, i));
  return canvas;
}

/** Soft clouds that drift a little and come back each loop. */
export function drawClouds(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time);
  const clouds: readonly (readonly [number, number, number])[] = [[170, 210, 1], [820, 150, 1.25], [640, 420, 0.8], [980, 520, 0.7]];
  ctx.save();
  clouds.forEach(([x0, y, k], i) => {
    const x = x0 + 36 * Math.sin((2 * Math.PI * t) / LOOP_S + i * 1.7);
    for (let j = 0; j < 5; j++) {
      const bx = x + (j - 2) * 62 * k;
      const by = y - (j % 2 === 1 ? 22 : 0) * k;
      const r = (58 + 18 * hash(i * 7 + j)) * k;
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, r * 1.5);
      g.addColorStop(0, 'rgba(255,250,236,0.55)');
      g.addColorStop(0.6, 'rgba(255,250,236,0.28)');
      g.addColorStop(1, 'rgba(255,250,236,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(bx, by, r * 1.5, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

/** Short pale ripple lines on the river, drifting downstream and wrapping, a whole number of times a loop. */
export function drawRiverLines(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time) / LOOP_S;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const d = hash(i * 3.1);
    const y = BANK_Y + 30 + (H - BANK_Y - 30) * d ** 1.4;
    const near = (y - BANK_Y) / (H - BANK_Y);
    const laps = 1 + (i % 2);
    const x = ((hash(i * 7.7) + t * laps) % 1) * (W + 300) - 150;
    const len = 40 + 150 * near * (0.5 + hash(i));
    ctx.strokeStyle = `rgba(244,246,232,${0.25 + 0.3 * near})`;
    ctx.lineWidth = 2 + 4 * near;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.quadraticCurveTo(x, y - 3 - 6 * near, x + len / 2, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** The river below the waterline with a soft top edge, drawn over the bear's legs so he stands knee-deep. */
export function makeWaterFront(scenery: HTMLCanvasElement): HTMLCanvasElement {
  const top = WATERLINE - 16;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H - top;
  const g = c.getContext('2d')!;
  g.drawImage(scenery, 0, -top);
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createLinearGradient(0, 0, 0, c.height);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(28 / c.height, 'rgba(0,0,0,0.62)');
  fade.addColorStop(80 / c.height, 'rgba(0,0,0,0.88)');
  // flat cartoon water is opaque deeper down: his legs fade out before the cut-outs' flat bottom edge
  fade.addColorStop(190 / c.height, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fade;
  g.fillRect(0, 0, W, c.height);
  return c;
}
