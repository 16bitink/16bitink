import { makeDraw, pt } from '../../../src/art/kit';
import { makeCanvas } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { createRng } from '../../../src/logic/rng';
import { rgba } from '../../../src/art/wash';

/**
 * The short-grass savanna of Queen Elizabeth National Park, Uganda, painted
 * once (adapted from mongoose/ground.ts): a soft hazy sky, a low line of far
 * trees with a few candelabra euphorbias, then red-brown earth worn bare
 * between patches of green-gold grass, pebbles with their shadows, cracks,
 * and grass tufts. `light` is the day, or the sunset's gold.
 */
export type Light = 'day' | 'gold';

const SKY: Record<Light, readonly [string, string]> = {
  day: ['#a9c6d2', '#f6dcab'],
  gold: ['#d98a5a', '#f4c98a'],
};
const EARTH: Record<Light, readonly [string, string, string]> = {
  day: ['#b8864e', '#ad5f34', '#924a26'],
  gold: ['#b8804c', '#a85e36', '#8a4a2a'],
};
const GRASS: Record<Light, readonly [string, string]> = {
  day: ['#b5a650', '#86923e'],
  gold: ['#c49a50', '#8f7a3c'],
};

/** A candelabra euphorbia far off: a short trunk, arms curving up into a rounded crown. */
function euphorbia(ctx: CanvasRenderingContext2D, x: number, base: number, h: number, ink: string): void {
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineWidth = h * 0.06;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x, base - h * 0.45);
  ctx.stroke();
  ctx.lineWidth = h * 0.035;
  for (let i = -3; i <= 3; i++) {
    const sx = x + i * h * 0.03;
    ctx.beginPath();
    ctx.moveTo(sx, base - h * 0.42);
    ctx.quadraticCurveTo(x + i * h * 0.13, base - h * 0.5, x + i * h * 0.11, base - h * (0.95 - Math.abs(i) * 0.06));
    ctx.stroke();
  }
}

export function paintGround(w: number, h: number, horizon: number, light: Light, seed: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(w, h);
  const rng = createRng(seed);
  const d = makeDraw(ctx, seed, 0, 0);
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, SKY[light][0]);
  sky.addColorStop(1, SKY[light][1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon + 4);
  // Far scrub: soft round crowns along the horizon, pale with distance.
  for (let i = 0; i < 26; i++) {
    const x = rng() * w;
    const r = 30 + rng() * 60;
    glaze(ctx, x, horizon - r * 0.35, r, r * 0.55, 0, light === 'gold' ? '#8a6a52' : '#7f9080', 0.5);
  }
  for (let i = 0; i < 7; i++) {
    const x = rng() * w;
    const tall = 60 + rng() * 70;
    ctx.strokeStyle = rgba('#6d7064', 0.45);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, horizon);
    ctx.lineTo(x + (rng() - 0.5) * 10, horizon - tall * 0.6);
    ctx.stroke();
    glaze(ctx, x, horizon - tall * 0.7, 50 + rng() * 30, 22, 0, '#7f8576', 0.55);
  }
  [[150, 90], [820, 120], [960, 70]].forEach(([x, tall]) => euphorbia(ctx, x!, horizon + 2, tall!, rgba(light === 'gold' ? '#5a3c34' : '#5f6a5c', 0.75)));
  const earth = ctx.createLinearGradient(0, horizon, 0, h);
  earth.addColorStop(0, EARTH[light][0]);
  earth.addColorStop(0.45, EARTH[light][1]);
  earth.addColorStop(1, EARTH[light][2]);
  ctx.fillStyle = earth;
  ctx.fillRect(0, horizon, w, h - horizon);
  ctx.fillStyle = rgba('#fff6e0', 0.25);
  ctx.fillRect(0, horizon, w, 6);
  // Patches of darker and paler dust, flattened by distance.
  for (let i = 0; i < 70; i++) {
    const y = horizon + rng() ** 0.8 * (h - horizon);
    const k = (y - horizon) / (h - horizon);
    const r = 40 + rng() * 140 * (0.3 + k);
    glaze(ctx, rng() * w, y, r, r * (0.15 + 0.2 * k), 0, rng() < 0.4 ? '#6e3a22' : rng() < 0.6 ? GRASS[light][0] : GRASS[light][1], 0.22 + rng() * 0.16);
  }
  // Pebbles and their shadows, bigger nearer.
  for (let i = 0; i < 90; i++) {
    const y = horizon + 20 + rng() * (h - horizon - 20);
    const k = (y - horizon) / (h - horizon);
    const r = (2 + rng() * 6) * (0.4 + 1.4 * k);
    const x = rng() * w;
    glaze(ctx, x + r * 0.5, y + r * 0.5, r * 1.4, r * 0.6, 0, '#4d3518', 0.4);
    ctx.fillStyle = rng() < 0.5 ? '#c9a585' : '#8f6a50';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba('#fff7e4', 0.5);
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    d.pen.hair([pt(x - r, y), pt(x, y + r * 0.72), pt(x + r, y)], 0.9, '#3d2b14', 0.6);
  }
  // Cracks in the baked earth.
  for (let i = 0; i < 16; i++) {
    let x = rng() * w;
    let y = horizon + 80 + rng() * (h - horizon - 80);
    const pts = [pt(x, y)];
    for (let j = 0; j < 5; j++) {
      x += 20 + rng() * 40;
      y += (rng() - 0.5) * 16;
      pts.push(pt(x, y));
    }
    d.pen.hair(pts, 1.2, '#5a3e1e', 0.45);
  }
  // Dry grass tufts: fans of thin blades, straw over olive.
  for (let i = 0; i < 70; i++) {
    const y = horizon + 10 + rng() * (h - horizon - 10);
    const k = (y - horizon) / (h - horizon);
    const x = rng() * w;
    const tall = (14 + rng() * 26) * (0.4 + 1.5 * k);
    const n = 6 + Math.floor(rng() * 6);
    for (let j = 0; j < n; j++) {
      const a = -Math.PI / 2 + (j / (n - 1) - 0.5) * 1.3 + (rng() - 0.5) * 0.2;
      const l = tall * (0.6 + rng() * 0.5);
      const tip = pt(x + Math.cos(a) * l, y + Math.sin(a) * l);
      const colour = rng() < 0.6 ? GRASS[light][0] : GRASS[light][1];
      d.pen.hair([pt(x + (j - n / 2) * 0.8, y), pt(x + Math.cos(a) * l * 0.5 + (rng() - 0.5) * 3, y + Math.sin(a) * l * 0.5), tip], 1.4 * (0.5 + k), colour, 0.9);
      d.pen.hair([pt(x, y), tip], 0.5 * (0.5 + k), '#3b2d14', 0.4);
    }
  }
  return canvas;
}
