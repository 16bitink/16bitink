import { cub, type Draw, makeDraw, oval, pt, ribbon } from '../../../src/art/kit';
import { LEAF_TONES, leaf } from '../../../src/art/chapters/junglePlaceKit';
import { INK } from '../../../src/art/palette';
import { makeCanvas, type Pen, releaseScratch } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';

/**
 * A dry Indian woodland in the evening: a pale gold sky with the sun low in
 * the haze, far trees washed in, a banyan with its hanging roots, then ochre
 * ground with grass, stones and fallen leaves, bigger the nearer they lie.
 * World px, painted once.
 */
const BOX = { x: -420, y: -260, w: 2240, h: 2700 } as const;
const RES = 1.15;
/** Where the ground meets the trees. */
const HORIZON = 640;

export interface Scene { readonly canvas: HTMLCanvasElement }

function sky(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, BOX.y, 0, HORIZON + 40);
  g.addColorStop(0, '#e9a869');
  g.addColorStop(0.5, '#f3c98a');
  g.addColorStop(1, '#fae6b8');
  ctx.fillStyle = g;
  ctx.fillRect(BOX.x, BOX.y, BOX.w, HORIZON - BOX.y + 60);
  const sun = ctx.createRadialGradient(760, 430, 20, 760, 430, 620);
  sun.addColorStop(0, 'rgba(255,250,224,1)');
  sun.addColorStop(0.13, 'rgba(255,246,208,0.95)');
  sun.addColorStop(0.17, 'rgba(255,236,178,0.55)');
  sun.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(BOX.x, BOX.y, BOX.w, HORIZON - BOX.y + 60);
}

/** One far band of trees: soft crowns massed along the horizon, their tops loosely inked. */
function treeLine(pen: Pen, seed: number, base: number, height: number, colour: string, alpha: number, line: number): void {
  const rng = createRng(seed);
  for (let x = BOX.x - 60; x < BOX.x + BOX.w + 60; x += 70 + rng() * 80) {
    const h = height * (0.6 + 0.6 * rng());
    const r = 60 + rng() * 60;
    pen.fill([pt(x - 7, base + 10), pt(x - 4, base - h * 0.6), pt(x + 5, base - h * 0.6), pt(x + 8, base + 10)], colour, alpha);
    for (let i = 0; i < 6; i++) {
      const [cx, cy, cr] = [x + (rng() - 0.5) * r * 1.7, base - h * (0.62 + 0.36 * rng()), r * (0.4 + 0.35 * rng())];
      const crown = oval(cx, cy, cr * 1.25, cr * 0.72, 18).map((p) => pt(p.x + (rng() - 0.5) * 9, p.y + (rng() - 0.5) * 9));
      pen.fill(crown, colour, alpha * 0.6);
      if (line > 0) pen.stroke(crown.slice(9, 18), 2, INK, line, false);
    }
  }
  pen.fill([pt(BOX.x, base - 14), pt(BOX.x + BOX.w, base - 20), pt(BOX.x + BOX.w, base + 30), pt(BOX.x, base + 30)], colour, alpha * 0.8);
}

/** The banyan at the left: a fluted trunk, roots hanging off a long bough. */
function banyan(pen: Pen, x: number, flip: number): void {
  const { ctx } = pen;
  const at = (dx: number, y: number) => pt(x + dx * flip, y);
  const trunk = [...cub(at(-110, 700), at(-60, 560), at(-70, 200), at(-130, BOX.y), 16), ...cub(at(130, BOX.y), at(70, 160), at(60, 560), at(150, 706), 16)];
  const g = ctx.createLinearGradient(x - 120, 0, x + 120, 0);
  g.addColorStop(0, '#8a5f3e');
  g.addColorStop(0.45, '#c08a58');
  g.addColorStop(1, '#5d3d2a');
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  trunk.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.fill();
  ctx.restore();
  pen.clipped(trunk, () => {
    for (let i = 0; i < 16; i++) {
      const dx = -110 + i * 15;
      pen.stroke(cub(at(dx * 1.2, 710), at(dx * 0.55, 500), at(dx * 0.6, 200), at(dx, BOX.y), 14), 2 + (i % 3), INK, 0.35, false);
    }
    pen.hatch(trunk, 13, 0.5, 1.6, { color: '#3a2418', alpha: 0.22 });
  });
  pen.stroke(trunk.slice(0, 17), 4.5, INK, 0.75, false);
  pen.stroke(trunk.slice(17), 4.5, INK, 0.75, false);
  const rng = createRng(Math.round(x) + 9);
  for (let i = 0; i < 9; i++) {
    const dx = 150 + i * 46 + rng() * 20;
    const end = 120 + rng() * 260;
    const root = ribbon(cub(at(dx, BOX.y), at(dx + 12, -60), at(dx - 14, 80), at(dx + 4, end), 14), (u) => 9 - 6 * u);
    pen.fill(root.shape, '#9a6b46', 0.8);
    pen.stroke(root.bot, 2, INK, 0.55, false);
  }
}

function ground(ctx: CanvasRenderingContext2D, pen: Pen): void {
  const bottom = BOX.y + BOX.h;
  const g = ctx.createLinearGradient(0, HORIZON, 0, bottom);
  g.addColorStop(0, '#ecc98a');
  g.addColorStop(0.2, '#dfa963');
  g.addColorStop(0.55, '#c98647');
  g.addColorStop(1, '#8f5530');
  ctx.fillStyle = g;
  ctx.fillRect(BOX.x, HORIZON, BOX.w, bottom - HORIZON);
  const rng = createRng(515);
  // Washes laid wet, long across the ground, and the evening light raking over it.
  for (let i = 0; i < 90; i++) {
    const y = HORIZON + 20 + rng() ** 1.3 * (bottom - HORIZON);
    const k = 0.35 + (y - HORIZON) / 1100;
    const [cx, rx, ry] = [BOX.x + rng() * BOX.w, (90 + rng() * 260) * k, (10 + rng() * 26) * k];
    const s = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    const tone = pickTone(rng());
    s.addColorStop(0, `rgba(${tone},0.24)`);
    s.addColorStop(1, `rgba(${tone},0)`);
    ctx.save();
    ctx.translate(cx, y);
    ctx.scale(rx, ry);
    ctx.fillStyle = s;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  for (let i = 0; i < 2600; i++) {
    const y = HORIZON + rng() ** 1.2 * (bottom - HORIZON);
    const k = 0.4 + (y - HORIZON) / 900;
    pen.dot(BOX.x + rng() * BOX.w, y, (0.6 + rng() * 1.5) * k, rng() > 0.35 ? '#6b3c1e' : '#fbe3b0', 0.35);
  }
}
const pickTone = (r: number): string => (r < 0.4 ? '120,62,28' : r < 0.75 ? '255,224,160' : '176,96,60');

function tuft(pen: Pen, x: number, y: number, k: number, seed: number): void {
  const rng = createRng(seed);
  pen.fill(oval(x + 6 * k, y + 2 * k, 34 * k, 6 * k, 18), '#5a3018', 0.25);
  for (let i = 0; i < 15; i++) {
    const lean = (i / 14 - 0.5) * 2;
    const h = (34 + rng() * 40) * k;
    const blade = [pt(x + lean * 12 * k, y), pt(x + lean * 20 * k, y - h * 0.6), pt(x + lean * (34 + rng() * 22) * k, y - h)];
    pen.stroke(blade, 4 * k, ['#b98a34', '#8f8a3a', '#d9b35a'][i % 3]!, 0.95, false);
    pen.hair(blade.map((p) => pt(p.x + k, p.y)), 1.3 * k, INK, 0.65);
  }
}

function stone(pen: Pen, x: number, y: number, k: number, seed: number): void {
  const rng = createRng(seed);
  const shape = oval(x, y, 30 * k, 17 * k, 14).map((p) => pt(p.x + (rng() - 0.5) * 7 * k, p.y + (rng() - 0.5) * 5 * k));
  pen.fill(shape.map((p) => pt(p.x + 8 * k, p.y + 7 * k)), '#5a3018', 0.3);
  pen.fill(shape, '#cdb294', 1);
  pen.crescent(shape, pt(-6 * k, -7 * k), () => pen.fill(shape, '#7d5f4a', 0.75));
  pen.hatch(shape, 5 * k, 0.8, 0.9 * k, { color: INK, alpha: 0.3, onlyBelow: y });
  pen.stroke([...shape, shape[0]!], 2.4 * k, INK, 0.85, false);
}

/** The banyan's leaves, massed along the top of the frame. */
function canopy(d: Draw): void {
  const rng = createRng(4410);
  for (let i = 0; i < 620; i++) {
    const x = BOX.x + rng() * BOX.w;
    const edge = 130 + 70 * Math.sin(x / 170) + 50 * Math.sin(x / 61);
    const y = BOX.y + rng() * (edge - BOX.y);
    leaf(d, pt(x, y), 0.6 + rng() * 2, 54 + rng() * 40, createRng(8800 + i), { age: rng() * 0.3, lift: 0, tone: ['#6f7a34', '#8b8a3a', '#55632e', '#a3923f'][i % 4]! });
  }
}

export function paintScene(): Scene {
  const { canvas, ctx } = makeCanvas(Math.ceil(BOX.w * RES), Math.ceil(BOX.h * RES));
  ctx.scale(RES, RES);
  ctx.translate(-BOX.x, -BOX.y);
  const d = makeDraw(ctx, 5501, 0, 0);
  sky(ctx);
  treeLine(d.pen, 31, HORIZON - 6, 330, '#dba36c', 0.4, 0);
  treeLine(d.pen, 57, HORIZON + 4, 210, '#b9804e', 0.5, 0.14);
  ground(ctx, d.pen);
  banyan(d.pen, -120, 1);
  banyan(d.pen, 1480, -1);
  canopy(d);
  // Grass and roots round the banyans' feet, so they stand in the ground.
  for (const [x, seed] of [[-120, 21], [1480, 22]] as const) {
    d.pen.fill(oval(x, 708, 210, 22, 30), '#5a3018', 0.35);
    for (let i = 0; i < 9; i++) tuft(d.pen, x - 170 + i * 42, 716 + 8 * Math.sin(i * 2.3), 0.75, 400 + seed * 10 + i);
  }
  const rng = createRng(909);
  for (let i = 0; i < 30; i++) tuft(d.pen, BOX.x + rng() * BOX.w, HORIZON + 10 + rng() * 60, 0.45 + rng() * 0.3, 60 + i);
  // Nearer things are bigger; the ground where the action stands is left clear.
  const things = Array.from({ length: 74 }, (_, i) => ({ i, x: BOX.x + rng() * BOX.w, y: HORIZON + 90 + rng() * 1650, kind: rng() })).sort((a, b) => a.y - b.y);
  for (const { i, x, y, kind } of things) {
    const k = 0.5 + (y - HORIZON) / 1000;
    if (kind < 0.62) leaf(d, pt(x, y), rng() * 6.28, 40 * k, createRng(7000 + i), { age: rng() * 0.5, lift: 0, tone: LEAF_TONES[i % LEAF_TONES.length]! });
    else if (kind < 0.8) stone(d.pen, x, y, k * 0.8, 300 + i);
    else if (y > 1250 || y < 820) tuft(d.pen, x, y, k * 0.85, 500 + i);
  }
  releaseScratch();
  return { canvas };
}

export function drawScene(ctx: CanvasRenderingContext2D, scene: Scene): void {
  ctx.drawImage(scene.canvas, BOX.x, BOX.y, BOX.w, BOX.h);
}
