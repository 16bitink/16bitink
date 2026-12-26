import { createRng } from '../../../src/logic/rng';
import { cub, pt, ribbon } from '../../../src/art/kit';
import { makeCanvas, Pen, type Pt } from '../../../src/art/pen';
import { VIDEO } from '../short';
import { GROUND_Y } from './story';

/**
 * The edge of a Central American forest at dusk, seen from the side: a warm
 * low sky, two rows of trees and palms going blue with distance, broad
 * heliconia leaves at the sides, and a clearing of trodden earth, grass and
 * fallen leaves lit gold where the animals are. Painted once; it stands still.
 */
const HORIZON = 812;
const INK = '#17162c';

const MARGIN = 110;
/** The painting goes this far up for the jump, and is painted finer than the screen: the camera comes close. */
const SKY_TOP = -1440;
const FINE = 1.3;
const MOON = { x: 770, y: -985, r: 78 } as const;

function sky(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  [[0, '#1d2350'], [0.34, '#3f3a72'], [0.6, '#8a5580'], [0.82, '#dd8a68'], [1, '#f6c27c']].forEach(([at, c]) => g.addColorStop(at as number, c as string));
  ctx.fillStyle = g;
  ctx.fillRect(-MARGIN, 0, VIDEO.width + 2 * MARGIN, HORIZON + 40);
  const rng = createRng(6101);
  for (let i = 0; i < 70; i++) {
    const y = rng() * 420;
    ctx.fillStyle = `rgba(255,244,220,${0.25 + 0.5 * rng() * (1 - y / 460)})`;
    ctx.beginPath();
    ctx.arc(rng() * VIDEO.width, y, 1 + rng() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Long thin clouds, brushed and hatched along their undersides.
  const pen = new Pen(ctx, 6111, 1.4);
  for (let i = 0; i < 7; i++) {
    const [x, y, w] = [rng() * VIDEO.width, 560 + i * 34, 220 + rng() * 260];
    const cloud = ribbon(cub(pt(x - w, y), pt(x - w * 0.3, y - 16), pt(x + w * 0.3, y + 12), pt(x + w, y - 6), 24), (u) => 26 * Math.sin(Math.PI * u) + 1).shape;
    pen.fill(cloud, i % 2 ? '#f0a27a' : '#6d4a78', 0.28);
    pen.hatch(cloud, 7, 0.04, 1.2, { color: '#5b3c68', alpha: 0.25 });
  }
}

function crown(pen: Pen, x: number, y: number, r: number, fill: string, seed: number): void {
  const rng = createRng(seed);
  const n = 26;
  const shape = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = r * (0.84 + 0.26 * rng());
    return pt(x + Math.cos(a) * k * 1.15, y + Math.sin(a) * k * 0.82);
  });
  pen.fill(shape, fill, 1);
  pen.clipped(shape, () => {
    for (let i = 0; i < 46; i++) {
      const [px, py] = [x + (rng() - 0.5) * r * 2.2, y + (rng() - 0.5) * r * 1.6];
      pen.hair(cub(pt(px - 9, py + 3), pt(px - 5, py - 6), pt(px + 5, py - 6), pt(px + 9, py + 3), 6), 1.5, INK, 0.3);
    }
  });
  pen.stroke([...shape, shape[0]!], 2.2, INK, 0.55, false);
}

function palm(pen: Pen, x: number, top: number, foot: number, size: number, fill: string, seed: number): void {
  const rng = createRng(seed);
  const trunk = ribbon(cub(pt(x + size * 0.3, foot), pt(x + size * 0.1, foot - (foot - top) * 0.4), pt(x - 6, top + 60), pt(x, top), 18), (u) => size * (0.13 - 0.05 * u)).shape;
  pen.fill(trunk, fill, 1);
  pen.stroke(trunk, 2, INK, 0.5, false);
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * (0.02 + (i / 10) * 0.96) + (rng() - 0.5) * 0.1;
    const l = size * (0.86 + 0.25 * rng());
    const end = pt(x + Math.cos(a) * l, top + Math.sin(a) * l * 0.55 + size * 0.36);
    const rib = cub(pt(x, top), pt(x + Math.cos(a) * l * 0.4, top + Math.sin(a) * l * 0.8), pt(x + Math.cos(a) * l * 0.9, top + Math.sin(a) * l * 0.7), end, 20);
    rib.slice(2).forEach((p, k) => {
      const s = size * 0.2 * Math.sin(Math.PI * Math.min(1, (k + 3) / 20));
      const q = rib[k + 1]!;
      const dir = Math.atan2(p.y - q.y, p.x - q.x);
      for (const side of [-1, 1]) pen.hair([p, pt(p.x + Math.cos(dir + side * 0.9) * s, p.y + Math.sin(dir + side * 0.9) * s + s * 0.45)], size * 0.055, fill, 1);
    });
    pen.hair(rib, size * 0.03, fill, 1);
  }
}

function fern(pen: Pen, x: number, y: number, size: number, fill: string, seed: number): void {
  const rng = createRng(seed);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i / 8 - 0.5) * 2.6 + (rng() - 0.5) * 0.15;
    const l = size * (0.75 + 0.4 * rng());
    const rib = cub(pt(x, y), pt(x + Math.cos(a) * l * 0.3, y + Math.sin(a) * l * 0.7), pt(x + Math.cos(a) * l * 0.8, y + Math.sin(a) * l), pt(x + Math.cos(a) * l * 1.15, y + Math.sin(a) * l * 0.62), 12);
    pen.hair(rib, 2, fill, 1);
    rib.slice(1).forEach((p, k) => {
      const w = size * 0.17 * (1 - k / 13);
      pen.fill([pt(p.x - w, p.y + w * 0.7), pt(p.x, p.y - 2), pt(p.x + w, p.y + w * 0.7), pt(p.x, p.y + 2.5)], fill, 1);
    });
  }
}

/** A tall trunk with buttress roots and hanging lianas. */
function giant(pen: Pen, x: number, w: number, foot: number, fill: string, seed: number): void {
  const rng = createRng(seed);
  const side = (s: number): Pt[] => cub(pt(x + s * w * 0.42, SKY_TOP - 20), pt(x + s * w * 0.4, foot * 0.2), pt(x + s * w * 0.5, foot - 150), pt(x + s * w * 1.25, foot), 20);
  const shape = [...side(-1), ...side(1).reverse()];
  pen.fill(shape, fill, 1);
  pen.clipped(shape, () => {
    for (let i = 0; i < 60; i++) {
      const sx = (rng() - 0.5) * w * 0.8;
      const y0 = SKY_TOP + rng() * (foot * 0.8 - SKY_TOP);
      pen.hair(cub(pt(x + sx, y0), pt(x + sx + 5, y0 + 60), pt(x + sx - 4, y0 + 120), pt(x + sx * 1.3, y0 + 200), 8), 2, INK, 0.4);
    }
  });
  pen.stroke(shape, 3, INK, 0.7, false);
}

function treeLines(ctx: CanvasRenderingContext2D): void {
  const pen = new Pen(ctx, 6131, 1.2);
  const far = '#7a5880';
  const mid = '#4a4470';
  const near = '#2b3a50';
  // The far forest closes the clearing off; it stands taller towards the sides.
  for (let i = 0; i < 15; i++) {
    const x = i * 80 - 20;
    const rise = 40 + 120 * Math.abs(x / 540 - 1) ** 1.5 + ((i * 37) % 30);
    crown(pen, x, HORIZON - rise * 0.4, 78, far, 6140 + i);
    crown(pen, x + 34, HORIZON - rise, 62 + ((i * 23) % 26), far, 6540 + i);
  }
  palm(pen, 330, 620, HORIZON, 130, far, 6161);
  palm(pen, 800, 636, HORIZON, 118, far, 6163);
  [[40, 90, 110], [150, 60, 96], [235, 24, 74], [1050, 96, 112], [945, 62, 92], [862, 24, 70], [-20, 210, 110], [1110, 220, 120]].forEach(([x, up, r], i) => crown(pen, x!, HORIZON - up!, r!, mid, 6170 + i));
  palm(pen, 190, 540, HORIZON + 10, 176, mid, 6181);
  palm(pen, 912, 556, HORIZON + 10, 164, mid, 6183);
  giant(pen, 24, 92, HORIZON + 34, near, 6191);
  giant(pen, 1066, 84, HORIZON + 34, near, 6193);
  for (let i = 0; i < 17; i++) fern(pen, i * 68 - 10 + ((i * 29) % 22), HORIZON + 16, 44 + ((i * 17) % 22) + 34 * Math.abs(i / 8 - 1) ** 2, i % 2 ? near : '#3a3f63', 6400 + i);
}

/** A leafy bough reaching in from a trunk: `reach` px, to the right when positive. */
function bough(pen: Pen, x: number, y: number, reach: number, seed: number): void {
  const rng = createRng(seed);
  const arm = cub(pt(x, y), pt(x + reach * 0.3, y - 46), pt(x + reach * 0.7, y - 40), pt(x + reach, y + 26), 24);
  pen.fill(ribbon(arm, (u) => 24 * (1 - u) + 3).shape, '#22304a', 1);
  for (let i = 0; i < 74; i++) {
    const at = arm[Math.min(24, 3 + Math.floor(rng() * 22))]!;
    const [px, py] = [at.x + (rng() - 0.5) * 46, at.y + (rng() - 0.6) * 60];
    const l = 34 + 28 * rng();
    const a = Math.PI / 2 + (rng() - 0.5) * 2;
    const tip = pt(px + Math.cos(a) * l, py + Math.sin(a) * l);
    const leaf = ribbon(cub(pt(px, py), pt(px + 6, py + l * 0.3), pt(tip.x + 4, tip.y - l * 0.3), tip, 10), (u) => l * 0.42 * Math.sin(Math.PI * u) + 0.4).shape;
    pen.fill(leaf, ['#1f3346', '#2a4456', '#1c2947'][i % 3]!, 1);
    pen.stroke([...leaf, leaf[0]!], 1.2, INK, 0.7, false);
    pen.hair([pt(px, py), tip], 1.4, INK, 0.7);
  }
}

function canopy(ctx: CanvasRenderingContext2D): void {
  const pen = new Pen(ctx, 6351, 1.2);
  [[40, 120, 230], [36, -330, 300], [30, -800, 210], [34, -1210, 320]].forEach(([x, y, r], i) => bough(pen, x!, y!, r!, 6360 + i));
  [[1050, 90, -210], [1054, -190, -280], [1056, -640, -190], [1056, -1120, -250]].forEach(([x, y, r], i) => bough(pen, x!, y!, r!, 6370 + i));
}

/** The night above the trees, for the jump: deep blue, thick with stars, a big hatched moon and thin clouds. */
function highSky(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, SKY_TOP, 0, 1);
  g.addColorStop(0, '#0d1236');
  g.addColorStop(1, '#1d2350');
  ctx.fillStyle = g;
  ctx.fillRect(-MARGIN, SKY_TOP, VIDEO.width + 2 * MARGIN, 1 - SKY_TOP);
  const rng = createRng(6103);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(255,244,220,${0.3 + 0.6 * rng()})`;
    ctx.beginPath();
    ctx.arc(rng() * VIDEO.width, SKY_TOP + rng() * -SKY_TOP, 1 + rng() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const halo = ctx.createRadialGradient(MOON.x, MOON.y, MOON.r, MOON.x, MOON.y, MOON.r * 3);
  halo.addColorStop(0, 'rgba(255,236,190,0.32)');
  halo.addColorStop(1, 'rgba(255,236,190,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(MOON.x - 300, MOON.y - 300, 600, 600);
  const pen = new Pen(ctx, 6113, 1.4);
  const disc = (dx: number, dy: number, r: number): Pt[] => Array.from({ length: 49 }, (_, i) => pt(MOON.x + dx + Math.cos((i / 48) * Math.PI * 2) * r, MOON.y + dy + Math.sin((i / 48) * Math.PI * 2) * r));
  const moon = disc(0, 0, MOON.r);
  pen.fill(moon, '#f4e3b6', 1);
  pen.clipped(moon, () => {
    [[-26, -20, 22], [24, 14, 28], [-14, 38, 14], [34, -36, 11]].forEach(([x, y, r]) => pen.fill(disc(x!, y!, r!), '#cfb98e', 0.55));
    pen.crescent(moon, pt(-14, -10), () => pen.hatch(moon, 6, 0.8, 1.3, { color: INK, alpha: 0.5 }));
  });
  pen.stroke(moon, 2.6, INK, 0.85, false);
  [[250, -1010, 260], [640, -760, 240], [900, -420, 280], [220, -190, 250]].forEach(([x, y, w]) => {
    const cloud = ribbon(cub(pt(x! - w!, y!), pt(x! - w! * 0.3, y! - 18), pt(x! + w! * 0.3, y! + 14), pt(x! + w!, y! - 6), 24), (u) => 30 * Math.sin(Math.PI * u) + 1).shape;
    pen.fill(cloud, '#4a4a7c', 0.5);
    pen.hatch(cloud, 7, 0.04, 1.2, { color: '#a9a4c8', alpha: 0.3 });
  });
}

/** One broad banana-like leaf, its midrib and side veins inked. */
function broadLeaf(pen: Pen, from: Pt, to: Pt, width: number, bow: number, fill: string): void {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const len = Math.hypot(dx, dy);
  const n = pt(-dy / len, dx / len);
  const c = (s: number, k: number): Pt => pt(from.x + dx * s + n.x * bow * k, from.y + dy * s + n.y * bow * k);
  const leaf = ribbon(cub(from, c(0.35, 1), c(0.7, 1), to, 26), (u) => width * Math.sin(Math.PI * Math.min(1, 0.04 + u * 0.96)) ** 0.7);
  pen.fill(leaf.shape, fill, 1);
  pen.clipped(leaf.shape, () => pen.fill([...leaf.top, ...cub(from, c(0.35, 1), c(0.7, 1), to, 26).reverse()], '#7d9a6a', 0.2));
  const rib = cub(from, c(0.35, 1), c(0.7, 1), to, 26);
  pen.hair(rib, 3, INK, 0.7);
  for (let i = 3; i < 25; i += 2) {
    pen.hair([rib[i]!, leaf.top[Math.min(26, i + 2)]!], 1.2, INK, 0.45);
    pen.hair([rib[i]!, leaf.bot[Math.min(26, i + 2)]!], 1.2, INK, 0.45);
  }
  pen.stroke([...leaf.shape, leaf.shape[0]!], 2.6, INK, 0.85, false);
}

function ground(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, HORIZON - 10, 0, VIDEO.height);
  [[0, '#5a4a62'], [0.1, '#7a6458'], [0.24, '#8d7355'], [0.37, '#5c4e50'], [1, '#231f3a']].forEach(([at, c]) => g.addColorStop(at as number, c as string));
  ctx.fillStyle = g;
  ctx.fillRect(-MARGIN, HORIZON - 4, VIDEO.width + 2 * MARGIN, VIDEO.height - HORIZON + MARGIN + 4);
  const glow = ctx.createRadialGradient(520, 0, 40, 520, 0, 640);
  glow.addColorStop(0, 'rgba(255,205,126,0.5)');
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.save();
  ctx.beginPath();
  ctx.rect(-MARGIN, HORIZON, VIDEO.width + 2 * MARGIN, 1200);
  ctx.clip();
  ctx.translate(0, GROUND_Y + 10);
  ctx.scale(1, 0.27);
  ctx.fillStyle = glow;
  ctx.fillRect(-200, -900, 1500, 1800);
  ctx.restore();
}

function grassTuft(pen: Pen, x: number, y: number, size: number, tone: string, rng: () => number): void {
  const n = 5 + Math.floor(rng() * 5);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 1.7 + (rng() - 0.5) * 0.2;
    const l = size * (0.6 + 0.5 * rng());
    pen.hair(cub(pt(x + (i - n / 2) * 2, y), pt(x + Math.cos(a) * l * 0.2, y - l * 0.5), pt(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.85), pt(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.8), 8), Math.max(1.4, size * 0.08), tone, 0.9);
  }
}

function litter(ctx: CanvasRenderingContext2D): void {
  const rng = createRng(6201);
  const pen = new Pen(ctx, 6203, 0.8);
  // Strokes of earth, then stones, leaves and grass, bigger towards the front.
  for (let i = 0; i < 620; i++) {
    const y = HORIZON + 14 + rng() ** 0.8 * (VIDEO.height - HORIZON);
    const k = 0.4 + (y - HORIZON) / 700;
    const x = rng() * (VIDEO.width + 2 * MARGIN) - MARGIN;
    pen.hair(cub(pt(x, y), pt(x + 12 * k, y - 3 * k), pt(x + 24 * k, y + 3 * k), pt(x + 38 * k, y), 6), 1.4 * k, rng() > 0.45 ? INK : '#e4b878', 0.2);
  }
  for (let i = 0; i < 46; i++) {
    const y = HORIZON + 40 + rng() * 1020;
    const k = 0.5 + (y - HORIZON) / 640;
    const x = rng() * (VIDEO.width + 2 * MARGIN) - MARGIN;
    const r = (6 + rng() * 9) * k;
    const leaf = ribbon(cub(pt(x - r * 1.6, y), pt(x - r * 0.5, y - r * 0.5), pt(x + r * 0.5, y - r * 0.3), pt(x + r * 1.6, y + r * 0.3), 10), (u) => r * Math.sin(Math.PI * u) + 0.4).shape;
    pen.fill(leaf.map((p) => pt(p.x + 3, p.y + 4)), INK, 0.3);
    pen.fill(leaf, ['#a8683e', '#7c5a48', '#c08a4a', '#6d6a48'][i % 4]!, 0.9);
    pen.hair([leaf[0]!, leaf[10]!], 1.1, INK, 0.6);
    pen.stroke([...leaf, leaf[0]!], 1.3, INK, 0.65, false);
  }
  for (let i = 0; i < 86; i++) {
    const y = HORIZON + 12 + rng() * 1090;
    if (Math.abs(y - GROUND_Y) < 60 && rng() > 0.25) continue;
    const size = 16 + ((y - HORIZON) / 1100) * 62;
    grassTuft(pen, rng() * VIDEO.width, y, size, ['#4c5a4a', '#66704a', '#3c4552', '#8a8250'][i % 4]!, rng);
  }
}

export function paintScene(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas((VIDEO.width + 2 * MARGIN) * FINE, (VIDEO.height + 40 - SKY_TOP) * FINE);
  ctx.scale(FINE, FINE);
  ctx.translate(MARGIN, -SKY_TOP);
  highSky(ctx);
  sky(ctx);
  ground(ctx);
  treeLines(ctx);
  canopy(ctx);
  litter(ctx);
  const pen = new Pen(ctx, 6301, 1.2);
  // Broad leaves reaching in at the bottom corners, dark in front.
  broadLeaf(pen, pt(-60, 1960), pt(230, 1660), 120, -40, '#2c4148');
  broadLeaf(pen, pt(-70, 1900), pt(90, 1540), 110, -30, '#243640');
  broadLeaf(pen, pt(1140, 1960), pt(800, 1720), 120, 40, '#2c4148');
  broadLeaf(pen, pt(1150, 1920), pt(960, 1570), 110, 30, '#243640');
  return canvas;
}

export const drawScene = (ctx: CanvasRenderingContext2D, scene: HTMLCanvasElement): void => ctx.drawImage(scene, -MARGIN, SKY_TOP, scene.width / FINE, scene.height / FINE);
