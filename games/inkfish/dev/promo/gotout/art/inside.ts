import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, inkLine, seeded, within } from '../../pelican/art/ink';
import { dab, mix, softLine } from '../../seal/art/paint';
import { H, W } from '../contract';
import { baked, hatch, oval, rod, washed } from './wash';

/**
 * Inside the frog, as a storybook cutaway: a warm pink-and-amber theme-park
 * tunnel. World px along x: the stomach cavern (0 .. 2300), then the winding
 * tunnel, to the round door of daylight at DOOR_X. Dry, clean and funny:
 * quilted walls, string lights, signposts.
 */

export const DOOR_X = 5000;
/** The pool of "acid" on the cavern's floor. */
export const POOL = { x0: 330, x1: 1040 } as const;

const s01 = (x: number, a: number, b: number): number => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** The floor's height at world x. */
export function floorY(x: number): number {
  const wind = s01(x, 2100, 2800) * (1 - s01(x, 4350, 4750));
  return 830 + 14 * Math.sin(x / 170) - wind * 60 + wind * 105 * Math.sin((x - 2100) / 300);
}

/** The ceiling's height at world x: a high cavern, then a tunnel. */
export function ceilY(x: number): number {
  const cavern = 1 - s01(x, 1750, 2350);
  const back = s01(x, -250, 260);
  const gap = 430 + 50 * Math.sin(x / 210) + cavern * (330 + 60 * Math.sin(x / 260));
  return floorY(x) - gap * (0.35 + 0.65 * back);
}

/** The floor's slope at x, radians. */
export const slopeAt = (x: number): number => Math.atan2(floorY(x + 24) - floorY(x - 24), 48);

export interface InsideView {
  readonly camX: number;
  readonly camY?: number;
  readonly z?: number;
  readonly t: number;
  readonly boil: number;
  /** 1 lit .. 0 pitch dark. */
  readonly light: number;
  /** The headlamp: where it is in the world, its heading and strength. */
  readonly lamp?: { readonly x: number; readonly y: number; readonly a: number; readonly on: number };
  readonly door?: number;
  readonly signs?: boolean;
}

const edge = (f: (x: number) => number, x0: number, x1: number): Pt[] => {
  const n = Math.ceil((x1 - x0) / 34);
  return Array.from({ length: n + 1 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / n, y: f(x0 + ((x1 - x0) * i) / n) }));
};

/** The far wall: quilted folds, tiled sideways at a slower pace than the floor. */
const farWall = (): HTMLCanvasElement => baked('insideFar', 1600, 1300, (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 1300);
  for (const [at, c] of [[0, '#8e3a3a'], [0.35, '#d2705a'], [0.6, '#f0a274'], [0.8, '#d87a5c'], [1, '#8a3834']] as const) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1600, 1300);
  for (let i = -1; i <= 8; i++) {
    const x = i * 200;
    const fold = cubic({ x: x + 40, y: -20 }, { x: x - 60, y: 400 }, { x: x + 130, y: 800 }, { x: x + 40, y: 1320 }, 30);
    softLine(ctx, fold, 90, '#7a2c30', 0.4, 5);
    softLine(ctx, fold.map((p) => ({ x: p.x + 62, y: p.y })), 66, '#ffc890', 0.38, 5);
    inkLine(ctx, fold, 3, 0.55, 0, false, '#5a1c22');
    for (let j = 1; j < 9; j++) {
      const y = j * 146 + (i % 2 ? 70 : 0);
      const q = fold[Math.min(29, Math.floor((y / 1300) * 30))]!;
      const arc = cubic({ x: q.x, y }, { x: q.x + 60, y: y + 46 }, { x: q.x + 140, y: y + 46 }, { x: q.x + 200, y }, 12);
      inkLine(ctx, arc, 2, 0.4, 0, false, '#5a1c22');
      softLine(ctx, arc.map((p) => ({ x: p.x, y: p.y + 9 })), 14, '#ffd6a0', 0.24, 3);
    }
  }
  const rng = seeded(9);
  for (let i = 0; i < 260; i++) {
    const [x, y, l] = [rng() * 1600, rng() * 1300, 20 + rng() * 40];
    inkLine(ctx, [{ x, y }, { x: x + l, y: y + l * 0.5 }], 1.3, 0.2, 0, false, '#5a1c22');
  }
});

/** The cut edge of the frog around the hollow: rind, cushion, lining. */
function rind(ctx: CanvasRenderingContext2D, line: readonly Pt[], out: number, boil: number): void {
  const off = (d: number): Pt[] => line.map((p) => ({ x: p.x, y: p.y + d * out }));
  const slab = [...line, ...off(900).reverse()];
  washed(ctx, slab, out > 0 ? [[0, '#ffb48c'], [0.1, '#e8806a'], [0.34, '#b04a48'], [1, '#54181f']] : [[0, '#54181f'], [0.66, '#b04a48'], [0.9, '#e8806a'], [1, '#ffb48c']], 5, boil, () => {
    softLine(ctx, off(16), 24, '#ffe0b4', 0.85, 4);
    softLine(ctx, off(66), 12, '#ffa47c', 0.6, 3);
    softLine(ctx, off(140), 8, '#7c2c32', 0.5, 2);
    // Quilted bumps along the lining.
    for (let i = 2; i < line.length; i += 4) {
      const p = line[i]!;
      inkLine(ctx, cubic({ x: p.x - 26, y: p.y + 34 * out }, { x: p.x - 10, y: p.y + 54 * out }, { x: p.x + 10, y: p.y + 54 * out }, { x: p.x + 26, y: p.y + 34 * out }, 8), 2, 0.45, 0, false, '#6a1c22');
    }
  });
  hatch(ctx, slab, 0.6 * out, 26, 0.16, 3, '#3a0c12');
}

function stringLights(ctx: CanvasRenderingContext2D, x0: number, x1: number, t: number, on: number): void {
  const step = 260;
  for (let i = Math.floor(x0 / step); i * step < x1; i++) {
    const [a, b] = [i * step, (i + 1) * step];
    const [ya, yb] = [ceilY(a) + 12, ceilY(b) + 12];
    const wire = cubic({ x: a, y: ya }, { x: a + 80, y: ya + 86 }, { x: b - 80, y: yb + 86 }, { x: b, y: yb }, 16);
    inkLine(ctx, wire, 3, 0.9, 0, false, '#3a1216');
    [3, 8, 13].forEach((k, j) => {
      const p = wire[k]!;
      const lit = on * (0.75 + 0.25 * Math.sin(t * 4 + i * 2 + j * 2.1));
      const c = ['#ffe27a', '#ff9d6b', '#fff2c4'][(i * 3 + j + 300) % 3]!;
      if (lit > 0.02) dab(ctx, p.x, p.y + 16, 66, '255,220,130', 0.5 * lit);
      washed(ctx, oval(p.x, p.y + 15, 9, 13, 0, 16), [[0, '#fffbe6'], [1, mix('#8a5a48', c, on)]], 2, 0);
      fillShape(ctx, [{ x: p.x - 6, y: p.y - 2 }, { x: p.x + 6, y: p.y - 2 }, { x: p.x + 5, y: p.y + 6 }, { x: p.x - 5, y: p.y + 6 }], '#3a2a24');
    });
  }
}

/** A little wooden signpost standing on the floor. */
export function signpost(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, boil: number, arrow = true, k = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  rod(ctx, [{ x: 0, y: 6 }, { x: 0, y: -170 }], 14, '#9a6a38', 2);
  ctx.font = '400 46px "Luckiest Guy"';
  const w = ctx.measureText(text).width / 2 + 26;
  const board = arrow ? [{ x: -w, y: -196 }, { x: w, y: -196 }, { x: w + 38, y: -156 }, { x: w, y: -116 }, { x: -w, y: -116 }] : [{ x: -w, y: -196 }, { x: w, y: -196 }, { x: w, y: -116 }, { x: -w, y: -116 }];
  washed(ctx, board, [[0, '#f4d08c'], [1, '#c48a44']], 3.4, boil, () => hatch(ctx, board, 0.02, 11, 0.3, 4, '#7a4a1c'));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3a1c10';
  ctx.fillText(text, 0, -138);
  ctx.restore();
}

/** The round door of daylight. */
export function dayDoor(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, open: number, t: number, boil: number): void {
  dab(ctx, x, y, r * 3.6, '255,246,196', 0.75 * open);
  washed(ctx, oval(x, y, r * 1.16, r * 1.16, 0, 40), [[0, '#ffd09a'], [0.5, '#e08a5c'], [1, '#a04a3c']], 5, boil);
  const hole = oval(x, y, r, r, 0, 40);
  within(ctx, hole, () => {
    const g = ctx.createLinearGradient(0, y - r, 0, y + r);
    g.addColorStop(0, '#9ed8ee');
    g.addColorStop(0.55, '#fffbe0');
    g.addColorStop(0.62, '#a8cc5c');
    g.addColorStop(1, '#5c8a34');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    dab(ctx, x + r * 0.2, y - r * 0.2, r, '255,255,240', 0.95);
  });
  inkLine(ctx, hole, 5, 0.9, boil, true);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.25;
    ctx.save();
    ctx.globalAlpha = 0.16 * open;
    fillShape(ctx, [{ x: x + Math.cos(a - 0.05) * r, y: y + Math.sin(a - 0.05) * r }, { x: x + Math.cos(a + 0.05) * r, y: y + Math.sin(a + 0.05) * r }, { x: x + Math.cos(a + 0.13) * r * 3.4, y: y + Math.sin(a + 0.13) * r * 3.4 }, { x: x + Math.cos(a - 0.13) * r * 3.4, y: y + Math.sin(a - 0.13) * r * 3.4 }], '#fff6c8', 0.16 * open);
    ctx.restore();
  }
}

/** The pool: glowing lime fizz (a joke, not a fluid): round bubbles and a hazard sign. */
function pool(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const top = floorY((POOL.x0 + POOL.x1) / 2) - 8;
  const cx = (POOL.x0 + POOL.x1) / 2;
  const rx = (POOL.x1 - POOL.x0) / 2;
  dab(ctx, cx, top, rx * 1.3, '190,255,90', 0.35);
  washed(ctx, oval(cx, top + 20, rx, 27, 0, 40), [[0, '#efffa0'], [0.4, '#b4e64a'], [1, '#6aa028']], 4, boil, () => {
    for (let i = 0; i < 6; i++) {
      const y = top - 12 + i * 9;
      softLine(ctx, [{ x: cx - rx * 0.7 + 90 * Math.sin(i * 2 + t), y }, { x: cx - rx * 0.2 + 90 * Math.sin(i * 2 + t), y }], 5, '#fbffd8', 0.8, 2);
    }
  });
  const rng = seeded(3);
  for (let i = 0; i < 16; i++) {
    const u = (rng() + t * (0.3 + rng() * 0.3)) % 1;
    const x = cx + (rng() - 0.5) * rx * 1.6;
    const r = (7 + rng() * 15) * (0.5 + u * 0.5);
    const b = oval(x + Math.sin(u * 9 + i) * 8, top - u * 120, r, r, 0, 18);
    ctx.save();
    ctx.globalAlpha = Math.sin(Math.PI * u);
    fillShape(ctx, b, '#d8ff80', 0.4 * Math.sin(Math.PI * u));
    inkLine(ctx, b, 2.6, 0.75 * Math.sin(Math.PI * u), boil, true, '#4e7a18');
    ctx.restore();
  }
}

/** The whole inside, seen from a camera whose middle is (camX, camY); `paint` draws the travellers, in world px, under the dark. */
export function drawInside(ctx: CanvasRenderingContext2D, v: InsideView, paint?: () => void): void {
  const z = v.z ?? 1;
  const camY = v.camY ?? 560;
  const half = W / 2 / z + 60;
  const [x0, x1] = [v.camX - half, v.camX + half];
  const far = farWall();
  const shift = -(((v.camX * 0.5) % 1600) + 1600) % 1600;
  ctx.save();
  for (let x = shift; x < W; x += 1600) ctx.drawImage(far, x, -110 - (camY - 560) * 0.3);
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-v.camX, -camY);
  dab(ctx, v.camX + 100, camY - 40, 800, '255,214,140', 0.4);
  if ((v.door ?? 1) > 0 && x1 > DOOR_X - 900) dayDoor(ctx, DOOR_X, floorY(DOOR_X) - 176, 190, v.door ?? 1, v.t, v.boil);
  rind(ctx, edge(ceilY, x0, x1), -1, v.boil);
  rind(ctx, edge(floorY, x0, x1), 1, v.boil);
  if (x0 < POOL.x1 + 200) pool(ctx, v.t, v.boil);
  stringLights(ctx, x0, x1, v.t, v.light);
  if (v.signs !== false) {
    for (const [x, text] of [[1780, 'STOMACH'], [2330, 'GUT'], [3380, 'KEEP GOING'], [4420, 'EXIT']] as const) if (x > x0 - 200 && x < x1 + 200) signpost(ctx, x, floorY(x) + 4, text, v.boil);
  }
  paint?.();
  ctx.restore();
  if (v.light < 1) darkness(ctx, v, z, camY);
}

const darkLayer = (): HTMLCanvasElement => baked('insideDark', W / 2, H / 2, () => undefined);

/** Darkness over the picture, with the headlamp's cone and the pool's glow cut out of it. */
function darkness(ctx: CanvasRenderingContext2D, v: InsideView, z: number, camY: number): void {
  const c = darkLayer().getContext('2d')!;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.clearRect(0, 0, W / 2, H / 2);
  c.fillStyle = `rgba(20,6,26,${0.9 * (1 - v.light)})`;
  c.fillRect(0, 0, W / 2, H / 2);
  c.globalCompositeOperation = 'destination-out';
  c.scale(0.5, 0.5);
  const at = (x: number, y: number): Pt => ({ x: W / 2 + (x - v.camX) * z, y: H / 2 + (y - camY) * z });
  const p = at((POOL.x0 + POOL.x1) / 2, floorY(700));
  dab(c, p.x, p.y, 420 * z, '0,0,0', 0.5);
  if (v.door) {
    const d = at(DOOR_X, floorY(DOOR_X) - 176);
    dab(c, d.x, d.y, 1250 * z, '0,0,0', v.door);
  }
  const L = v.lamp;
  if (L && L.on > 0) {
    const l = at(L.x, L.y);
    dab(c, l.x - 40 * z, l.y + 20 * z, 230 * z, '0,0,0', 0.8 * L.on);
    c.translate(l.x, l.y);
    c.rotate(L.a);
    const g = c.createLinearGradient(0, 0, 980 * z, 0);
    g.addColorStop(0, `rgba(0,0,0,${0.95 * L.on})`);
    g.addColorStop(0.7, `rgba(0,0,0,${0.6 * L.on})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    for (const w of [330, 260, 190]) {
      c.globalAlpha = 0.55;
      c.beginPath();
      c.moveTo(0, -5);
      c.lineTo(980 * z, -w * z);
      c.lineTo(980 * z, w * z);
      c.lineTo(0, 5);
      c.fill();
    }
  }
  c.restore();
  ctx.drawImage(darkLayer(), 0, 0, W, H);
  if (L && L.on > 0) {
    const l = at(L.x, L.y);
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    dab(ctx, l.x + 260 * z, l.y, 560 * z, '255,236,160', 0.5 * L.on);
    ctx.restore();
  }
}
