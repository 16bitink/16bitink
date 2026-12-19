import { INK } from '../../../src/art/pen';
import { makePaper } from '../backdrop';
import { H, LOOP_S, W, WATERLINE, wrap } from './story';

/**
 * bearink's river in winter, drawn in code in the same flat InkFish look: a cool pale sky with a low white sun,
 * the same two pine treelines dusted with snow, a snowy far bank with an ink edge and a thin ice shelf, a colder
 * river, the same rocks wearing snow caps, and a snowy hump on the left bank where the little tree will pop up.
 * The static part is drawn once on the game's paper; clouds and ripples move, a whole number of times a loop.
 */

export const BANK_Y = 820;

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const SNOW = '#f6f8fb';
const SNOW_SHADE = '#c9d6e4';

function skyGradient(ctx: CanvasRenderingContext2D): CanvasGradient {
  const g = ctx.createLinearGradient(0, 0, 0, BANK_Y);
  g.addColorStop(0, '#9fb6c9');
  g.addColorStop(0.45, '#cfd9e0');
  g.addColorStop(0.78, '#ecdfd2');
  g.addColorStop(1, '#f1d3bf');
  return g;
}

/** The river's colour is a function of y only, so the water drawn over his legs matches the river round him. */
function waterGradient(ctx: CanvasRenderingContext2D): CanvasGradient {
  const g = ctx.createLinearGradient(0, BANK_Y, 0, H);
  g.addColorStop(0, '#dfe6ea');
  g.addColorStop(0.07, '#9db8c4');
  g.addColorStop(0.4, '#5b8597');
  g.addColorStop(1, '#2b4c60');
  return g;
}

/** One pine's tiers (as bearink draws them), returning each tier's tip so snow can sit on it. */
function pine(p: Path2D, tips: [number, number, number][], x: number, base: number, h: number, w: number, seed: number): void {
  const tiers = 5 + Math.floor(hash(seed) * 3);
  const top = base - h;
  p.moveTo(x, top);
  for (let i = 1; i <= tiers; i++) {
    const v = i / tiers;
    const hw = (w / 2) * (0.25 + 0.75 * v) * (0.85 + 0.3 * hash(seed + i));
    const y = top + h * v;
    p.lineTo(x + hw, y);
    tips.push([x, y - h * 0.05, hw]);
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

function treeline(seed: number, base: number, tree: number, gap: number): { readonly shape: Path2D; readonly tips: readonly [number, number, number][] } {
  const p = new Path2D();
  const tips: [number, number, number][] = [];
  const ground = (x: number): number => base - 18 * Math.sin(x * 0.006 + seed) - 10 * Math.sin(x * 0.017 + seed * 2);
  p.moveTo(-40, BANK_Y + 40);
  for (let x = -40; x <= W + 40; x += 20) p.lineTo(x, ground(x) - tree * 0.12);
  p.lineTo(W + 40, BANK_Y + 40);
  p.closePath();
  let i = 0;
  for (let x = -30; x <= W + 30; i++) {
    const r = hash(seed * 31 + i);
    const h = tree * (0.6 + 0.6 * r + (hash(seed + i * 5) > 0.88 ? 0.35 : 0));
    pine(p, tips, x, ground(x) + 6, h, h * (0.36 + 0.1 * hash(seed + i * 3)), seed * 100 + i);
    x += gap * (0.6 + 0.7 * hash(seed + i * 11));
  }
  return { shape: p, tips };
}

/** Snow lying along each tier: a pale crescent sagging between the tier's tips. */
function snowOnTiers(ctx: CanvasRenderingContext2D, tips: readonly [number, number, number][], colour: string, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  for (const [x, y, hw] of tips) {
    ctx.beginPath();
    ctx.moveTo(x - hw * 0.75, y + hw * 0.08);
    ctx.quadraticCurveTo(x, y - hw * 0.28, x + hw * 0.75, y + hw * 0.08);
    ctx.quadraticCurveTo(x, y + hw * 0.08, x - hw * 0.75, y + hw * 0.08);
    ctx.fill();
  }
  ctx.restore();
}

interface Rock {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}
const ROCKS: readonly Rock[] = [
  { x: 40, y: 872, rx: 92, ry: 48 },
  { x: 168, y: 892, rx: 58, ry: 30 },
  { x: 1000, y: 866, rx: 104, ry: 52 },
  { x: 888, y: 884, rx: 50, ry: 26 },
  { x: 70, y: 1180, rx: 74, ry: 36 },
  { x: 1030, y: 1260, rx: 86, ry: 42 },
];

/** A rock (bearink's), its top under a soft cap of snow with a blue shadow line and the ink outline over it. */
function rock(ctx: CanvasRenderingContext2D, r: Rock, i: number): void {
  const shape = new Path2D();
  const n = 14;
  for (let k = 0; k <= n; k++) {
    const a = Math.PI + (k / n) * Math.PI;
    const wob = 1 + 0.08 * (hash(i * 13 + k) - 0.5);
    const x = r.x + Math.cos(a) * r.rx * wob;
    const y = r.y + Math.sin(a) * r.ry * 1.5 * wob;
    if (k === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.quadraticCurveTo(r.x, r.y + r.ry * 0.25, r.x - r.rx, r.y);
  shape.closePath();
  const g = ctx.createLinearGradient(0, r.y - r.ry * 1.5, 0, r.y);
  g.addColorStop(0, '#a7a49f');
  g.addColorStop(0.55, '#7f7d7a');
  g.addColorStop(1, '#5a5a5c');
  ctx.save();
  ctx.fillStyle = g;
  ctx.fill(shape);
  ctx.clip(shape);
  // the snow cap: a lumpy band over the top with a blue underside
  const cap = new Path2D();
  const capY = (x: number): number => r.y - r.ry * (1.5 - 0.95 * ((x - r.x) / r.rx) ** 2) + r.ry * 0.35 + 5 * Math.sin(x * 0.11 + i);
  cap.moveTo(r.x - r.rx * 1.1, r.y - r.ry * 2);
  for (let x = r.x - r.rx * 1.1; x <= r.x + r.rx * 1.1; x += 6) cap.lineTo(x, capY(x));
  cap.lineTo(r.x + r.rx * 1.1, r.y - r.ry * 2);
  cap.closePath();
  ctx.fillStyle = SNOW_SHADE;
  ctx.translate(0, 6);
  ctx.fill(cap);
  ctx.translate(0, -6);
  ctx.fillStyle = SNOW;
  ctx.fill(cap);
  ctx.restore();
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke(shape);
  ctx.restore();
  // a few hatching strokes in the rock's shadow side
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const x = r.x + r.rx * (0.35 + 0.12 * k);
    ctx.beginPath();
    ctx.moveTo(x, r.y - r.ry * 0.15);
    ctx.lineTo(x + r.rx * 0.12, r.y - r.ry * 0.55);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(250,252,255,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(r.x, r.y + 2, r.rx * 1.08, r.ry * 0.22, 0, 0.05 * Math.PI, 0.95 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** The far bank under snow: a white strip, blue shade along its foot, a thin ice shelf on the water, the ink edge. */
function snowyBank(ctx: CanvasRenderingContext2D): void {
  const top = (x: number): number => BANK_Y - 22 + 6 * Math.sin(x * 0.02) + 4 * Math.sin(x * 0.051 + 1);
  ctx.save();
  ctx.fillStyle = SNOW;
  ctx.beginPath();
  ctx.moveTo(0, top(0));
  for (let x = 0; x <= W; x += 15) ctx.lineTo(x, top(x));
  ctx.lineTo(W, BANK_Y + 8);
  ctx.lineTo(0, BANK_Y + 8);
  ctx.closePath();
  ctx.fill();
  const shade = ctx.createLinearGradient(0, BANK_Y - 8, 0, BANK_Y + 8);
  shade.addColorStop(0, 'rgba(160,184,210,0)');
  shade.addColorStop(1, 'rgba(160,184,210,0.8)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, BANK_Y - 8, W, 16);
  // the ice shelf: a pale band with short ink cracks
  ctx.fillStyle = 'rgba(232,242,248,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, BANK_Y + 6);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, BANK_Y + 16 + 6 * Math.sin(x * 0.037) + 4 * hash(x));
  ctx.lineTo(W, BANK_Y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 15) ctx.lineTo(x, top(x));
  ctx.stroke();
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 118 + 30 * hash(i + 3);
    ctx.beginPath();
    ctx.moveTo(x, BANK_Y + 9);
    ctx.lineTo(x + 14, BANK_Y + 16);
    ctx.lineTo(x + 8, BANK_Y + 22);
    ctx.stroke();
  }
  ctx.restore();
}

/** A snowy hump on the left bank (the little tree's place), outlined in ink with a few shade hatches. */
function hump(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  const p = new Path2D();
  p.moveTo(40, BANK_Y + 30);
  p.bezierCurveTo(70, BANK_Y - 30, 150, BANK_Y - 46, 210, BANK_Y - 40);
  p.bezierCurveTo(280, BANK_Y - 36, 340, BANK_Y - 10, 372, BANK_Y + 30);
  p.closePath();
  ctx.fillStyle = SNOW;
  ctx.fill(p);
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 3;
  ctx.stroke(p);
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const x = 250 + i * 16;
    ctx.beginPath();
    ctx.moveTo(x, BANK_Y + 24);
    ctx.lineTo(x + 18, BANK_Y + 4 - i * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function makeScenery(): HTMLCanvasElement {
  const canvas = makePaper();
  const ctx = canvas.getContext('2d')!;
  ctx.globalAlpha = 0.94;
  ctx.fillStyle = skyGradient(ctx);
  ctx.fillRect(0, 0, W, BANK_Y + 2);
  // a low, pale winter sun behind the trees
  const sun = ctx.createRadialGradient(300, 640, 0, 300, 640, 480);
  sun.addColorStop(0, 'rgba(255,248,232,0.9)');
  sun.addColorStop(0.2, 'rgba(255,240,222,0.45)');
  sun.addColorStop(1, 'rgba(255,240,222,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, BANK_Y);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.arc(300, 640, 54, 0, Math.PI * 2);
  ctx.fill();
  const far = treeline(5, 742, 170, 56);
  ctx.fillStyle = '#8fa3ad';
  ctx.fill(far.shape);
  snowOnTiers(ctx, far.tips, '#eef3f7', 0.75);
  const near = treeline(11, 806, 250, 70);
  const g = ctx.createLinearGradient(0, 560, 0, BANK_Y);
  g.addColorStop(0, '#2c4744');
  g.addColorStop(1, '#1f3634');
  ctx.fillStyle = g;
  ctx.fill(near.shape);
  snowOnTiers(ctx, near.tips, SNOW, 0.92);
  snowyBank(ctx);
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = waterGradient(ctx);
  ctx.fillRect(0, BANK_Y + 14, W, H - BANK_Y - 14);
  ctx.globalAlpha = 1;
  const refl = ctx.createLinearGradient(0, BANK_Y, 0, BANK_Y + 110);
  refl.addColorStop(0, 'rgba(30,54,52,0.42)');
  refl.addColorStop(1, 'rgba(30,54,52,0)');
  ctx.fillStyle = refl;
  ctx.fillRect(0, BANK_Y + 14, W, 110);
  const path = ctx.createRadialGradient(300, BANK_Y + 40, 0, 300, BANK_Y + 40, 360);
  path.addColorStop(0, 'rgba(255,246,230,0.5)');
  path.addColorStop(1, 'rgba(255,246,230,0)');
  ctx.save();
  ctx.translate(0, BANK_Y + 40);
  ctx.scale(1, 0.35);
  ctx.fillStyle = path;
  ctx.fillRect(-100, -400, W + 200, 800);
  ctx.restore();
  hump(ctx);
  ROCKS.forEach((r, i) => rock(ctx, r, i));
  return canvas;
}

/** Soft grey-white winter clouds that drift a little and come back each loop. */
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
      const cg = ctx.createRadialGradient(bx, by, 0, bx, by, r * 1.5);
      cg.addColorStop(0, 'rgba(246,248,250,0.6)');
      cg.addColorStop(0.6, 'rgba(240,244,248,0.3)');
      cg.addColorStop(1, 'rgba(240,244,248,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(bx, by, r * 1.5, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

/** Short pale ripple lines on the river, drifting downstream, a whole number of times a loop. */
export function drawRiverLines(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time) / LOOP_S;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const d = hash(i * 3.1);
    const y = BANK_Y + 40 + (H - BANK_Y - 40) * d ** 1.4;
    const near = (y - BANK_Y) / (H - BANK_Y);
    const laps = 1 + (i % 2);
    const x = ((hash(i * 7.7) + t * laps) % 1) * (W + 300) - 150;
    const len = 40 + 150 * near * (0.5 + hash(i));
    ctx.strokeStyle = `rgba(240,246,250,${0.25 + 0.3 * near})`;
    ctx.lineWidth = 2 + 4 * near;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.quadraticCurveTo(x, y - 3 - 6 * near, x + len / 2, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Rings that spread from his middle at the waterline, a whole number per loop. */
export function drawRipples(ctx: CanvasRenderingContext2D, time: number, x: number): void {
  const t = wrap(time);
  const period = LOOP_S / 10;
  ctx.save();
  ctx.strokeStyle = '#f6fbff';
  for (let k = 0; k < 3; k++) {
    const u = (((t / period + k / 3) % 1) + 1) % 1;
    ctx.globalAlpha = 0.42 * (1 - u);
    ctx.lineWidth = 4 - 2 * u;
    ctx.beginPath();
    ctx.ellipse(x, WATERLINE + 6, 400 + 170 * u, 26 + 30 * u, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

/** The river below the waterline with a soft top edge, drawn over his legs so he stands knee-deep (bearink's). */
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
  fade.addColorStop(190 / c.height, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fade;
  g.fillRect(0, 0, W, c.height);
  return c;
}
