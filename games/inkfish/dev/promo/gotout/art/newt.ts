import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, inkLine, seeded, unitPx, within } from '../../pelican/art/ink';
import { columnWash, dab, edgeAt, mix, smoothLoop, softLine, taper } from '../../seal/art/paint';
import { hatch, mirrored, oval, scatterWarts, shadow, washed } from './wash';

/**
 * The rough-skinned newt (Taricha granulosa): grainy chocolate-brown above,
 * vivid orange below with a sharp line between, a yellow eye with a dark bar,
 * a flat blunt head and stubby four-toed hands.
 *
 * Side view, own units: facing +x, feet at y = 0, snout at x +150, tail tip
 * at x -210. Front view (drawNewtFront): standing on its hind legs, feet at
 * y = 0, about 300 tall.
 */

const C = { dark: '#2e1c10', back: '#59381f', side: '#7a4f2c', orange: '#ff8a1c', deep: '#d85f0c', pale: '#ffb347' } as const;

export interface NewtPose {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly face?: 1 | -1;
  readonly a?: number;
  readonly step?: number;
  readonly stride?: number;
  readonly blink?: number;
  readonly smile?: number;
  /** 0 .. 1 a purple shimmer of poison on the skin. */
  readonly toxic?: number;
  readonly t: number;
  readonly boil: number;
}

const TOP: readonly Pt[] = [
  { x: 151, y: -44 }, { x: 146, y: -58 }, { x: 130, y: -67 }, { x: 112, y: -72 }, { x: 92, y: -68 }, { x: 70, y: -63 }, { x: 34, y: -68 }, { x: -10, y: -70 }, { x: -50, y: -62 }, { x: -78, y: -52 },
];
const BOT: readonly Pt[] = [{ x: 151, y: -44 }, { x: 142, y: -32 }, { x: 112, y: -24 }, { x: 78, y: -25 }, { x: 40, y: -16 }, { x: -10, y: -13 }, { x: -50, y: -19 }, { x: -78, y: -28 }];
const GRAIN = scatterWarts([...TOP, ...[...BOT].reverse().slice(1)], 150, 0.8, 2.3, 61);

/** The tail's middle line, waving. */
const tailLine = (t: number, stride: number): Pt[] =>
  Array.from({ length: 12 }, (_, i) => {
    const u = i / 11;
    return { x: -70 - u * 145, y: -40 + u * u * 26 + Math.sin(u * 4.2 - t * 5) * (4 + 7 * stride) * u };
  });

function hand(ctx: CanvasRenderingContext2D, at: Pt, dir: number, line: number, dim: number): void {
  const e = 1.6 * line * unitPx(ctx);
  for (let i = 0; i < 4; i++) {
    const tip = { x: at.x + dir * (15 - Math.abs(i - 1.4) * 2.4), y: at.y - 5 + i * 3.1 };
    taper(ctx, [at, tip], 4.6 + e, 2.4 + e, '#1b1a1f', 1);
    taper(ctx, [at, tip], 4.6, 2.4, mix(C.orange, C.dark, dim), 1);
  }
}

function leg(ctx: CanvasRenderingContext2D, hip: Pt, foot: Pt, bendX: number, line: number, boil: number, dim: number): void {
  const knee = { x: (hip.x + foot.x) / 2 + bendX, y: (hip.y + foot.y) / 2 - 5 };
  hand(ctx, foot, 1, line, dim);
  const shape = smoothLoop([{ x: hip.x - 12, y: hip.y }, { x: hip.x + 12, y: hip.y - 1 }, { x: knee.x + 9, y: knee.y }, { x: foot.x + 6, y: foot.y - 3 }, { x: foot.x - 3, y: foot.y + 3 }, { x: knee.x - 7, y: knee.y + 4 }], 5);
  washed(ctx, shape, [[0, mix(C.back, C.dark, dim)], [0.6, mix(C.side, C.dark, dim)], [1, mix(C.deep, C.dark, dim)]], line, boil, () => hatch(ctx, shape, 1, 4, 0.3, 4, '#180d06', 0.4, 1));
}

function stops(x: number): readonly (readonly [number, string])[] {
  const cut = x > 90 ? 0.6 : 0.63;
  return [[0, C.dark], [0.16, C.back], [cut - 0.05, C.side], [cut, C.deep], [cut + 0.07, C.orange], [0.86, C.pale], [1, C.deep]];
}

function paintEye(ctx: CanvasRenderingContext2D, e: Pt, r: number, blink: number, line: number, boil: number, look = 0): void {
  washed(ctx, oval(e.x, e.y, r * 1.35, r * 1.25, 0, 22), [[0, C.side], [1, C.back]], line * 0.8, boil);
  const g = ctx.createRadialGradient(e.x, e.y, r * 0.2, e.x, e.y, r);
  g.addColorStop(0, '#ffe88a');
  g.addColorStop(0.75, '#f0b82a');
  g.addColorStop(1, '#8a5410');
  const ball = oval(e.x, e.y, r, r, 0, 22);
  fillShape(ctx, ball, g);
  within(ctx, ball, () => {
    softLine(ctx, [{ x: e.x - r, y: e.y }, { x: e.x + r, y: e.y }], r * 0.5, '#6a3a0c', 0.7, 2);
    fillShape(ctx, oval(e.x + look * r * 0.3, e.y, r * 0.52, r * 0.6, 0, 16), '#0a0604');
    dab(ctx, e.x, e.y - r, r, '40,20,4', 0.5);
    if (blink > 0.02) fillShape(ctx, [{ x: e.x - r, y: e.y - r }, { x: e.x + r, y: e.y - r }, { x: e.x + r, y: e.y - r + 2 * r * blink }, { x: e.x - r, y: e.y - r + 2 * r * blink }], C.side);
  });
  if (blink < 0.6) fillShape(ctx, oval(e.x - r * 0.28, e.y - r * 0.36, r * 0.26, r * 0.22, 0, 12), '#ffffff', 0.97);
  inkLine(ctx, ball, line * 0.9, 0.95, boil, true);
}

/** Little violet motes rising off the skin: the poison, comic, never dripping. */
function motes(ctx: CanvasRenderingContext2D, amt: number, t: number, w: number, y0: number, x0 = 0): void {
  if (amt <= 0) return;
  const rng = seeded(7);
  for (let i = 0; i < 22; i++) {
    const u = (rng() + t * (0.22 + rng() * 0.2)) % 1;
    const x = x0 + (rng() - 0.5) * w + Math.sin(u * 8 + i) * 6;
    const a = amt * Math.sin(Math.PI * u);
    dab(ctx, x, y0 - u * 74, 12, '190,90,255', 0.4 * a);
    fillShape(ctx, oval(x, y0 - u * 74, 2.6 + 2 * rng(), 2.6 + 2 * rng(), 0, 12), '#d9a0ff', 0.9 * a);
  }
}

export function drawNewt(ctx: CanvasRenderingContext2D, p: NewtPose): void {
  const stride = p.stride ?? 0;
  const s = p.step ?? 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.k * (p.face ?? 1), p.k);
  ctx.rotate(p.a ?? 0);
  const line = Math.max(1.5, Math.min(4.2, 1.2 + p.k * 0.5));
  if (!p.a) shadow(ctx, -20, 1, 190, 16, 0.65);
  const foot = (x: number, ph: number): Pt => ({ x: x + 17 * stride * Math.cos(s + ph), y: -3 - Math.max(0, 13 * stride * Math.sin(s + ph)) });
  leg(ctx, { x: 72, y: -32 }, foot(88, Math.PI), -4, line, p.boil, 0.4);
  leg(ctx, { x: -44, y: -32 }, foot(-34, 0), -8, line, p.boil, 0.4);
  // The tail: a flattened blade, brown over orange.
  const mid = tailLine(p.t, stride);
  const w = (i: number): number => 15 * (1 - (i / 11) ** 1.6) + 1.5;
  const upE = mid.map((q, i) => ({ x: q.x, y: q.y - w(i) }));
  const loE = mid.map((q, i) => ({ x: q.x, y: q.y + w(i) * 0.9 }));
  const tail = [...upE, ...[...loE].reverse()];
  within(ctx, tail, () => {
    columnWash(ctx, -216, -66, 2, (x) => edgeAt(upE, x), (x) => edgeAt(loE, x), () => [[0, C.dark], [0.2, C.back], [0.6, C.side], [0.68, C.deep], [1, C.orange]], 20);
  });
  inkLine(ctx, tail, line, 0.9, p.boil, true);
  const body = smoothLoop([...TOP, ...[...BOT].reverse().slice(0, -1)], 5);
  within(ctx, body, () => {
    columnWash(ctx, -84, 154, Math.max(0.6, 2 * unitPx(ctx)), (x) => edgeAt(TOP, x), (x) => edgeAt(BOT, x), stops, 30);
    for (const g of GRAIN) {
      const split = edgeAt(TOP, g.x) + (edgeAt(BOT, g.x) - edgeAt(TOP, g.x)) * 0.58;
      if (g.y > split) continue;
      fillShape(ctx, oval(g.x + 0.5, g.y + 0.8, g.r, g.r, 0, 8), '#1c1008', 0.6);
      fillShape(ctx, oval(g.x, g.y, g.r * 0.8, g.r * 0.7, 0, 8), '#a4764a', 0.85);
    }
    softLine(ctx, [{ x: 118, y: -69 }, { x: 80, y: -62 }, { x: 30, y: -64 }, { x: -30, y: -64 }], 6, '#f0cc9c', 0.4, 4);
    for (let x = 40; x > -60; x -= 15) inkLine(ctx, cubic({ x, y: -58 }, { x: x - 5, y: -46 }, { x: x - 5, y: -36 }, { x: x - 1, y: -26 }, 6), 1.3, 0.35, p.boil);
    softLine(ctx, [{ x: 118, y: -27 }, { x: 60, y: -22 }, { x: 0, y: -17 }], 5, '#ffe2a0', 0.6, 3);
  });
  inkLine(ctx, body, line, 0.92, p.boil, true);
  // The mouth, with its corner turned up.
  const sm = p.smile ?? 0.4;
  inkLine(ctx, cubic({ x: 150, y: -42 }, { x: 134, y: -37 }, { x: 118, y: -36 }, { x: 104, y: -39 - 7 * sm }, 12), line * 1.1, 0.95, p.boil);
  fillShape(ctx, oval(145, -52, 1.8, 1.3), '#140b05');
  paintEye(ctx, { x: 118, y: -62 }, 8.6, p.blink ?? 0, line, p.boil, 0.3);
  leg(ctx, { x: 62, y: -30 }, foot(74, 0), -4, line, p.boil, 0);
  leg(ctx, { x: -54, y: -30 }, foot(-48, Math.PI), -8, line, p.boil, 0);
  motes(ctx, p.toxic ?? 0, p.t, 300, -40, -10);
  ctx.restore();
}

export interface NewtFrontPose {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly step?: number;
  readonly stride?: number;
  /** 0 .. 1 brushing the dust off its shoulder. */
  readonly brush?: number;
  readonly blink?: number;
  /** 0 .. 1 one brow up, smug. */
  readonly smug?: number;
  readonly t: number;
  readonly boil: number;
}

const BODY_F = mirrored([{ x: 0, y: -196 }, { x: 34, y: -190 }, { x: 50, y: -150 }, { x: 54, y: -96 }, { x: 40, y: -50 }, { x: 0, y: -40 }]);
const HEAD_F = mirrored([{ x: 0, y: -292 }, { x: 40, y: -288 }, { x: 66, y: -268 }, { x: 80, y: -238 }, { x: 72, y: -206 }, { x: 38, y: -186 }, { x: 0, y: -181 }]);
const GRAIN_F = scatterWarts(HEAD_F, 80, 1, 3, 17, [{ x: -58, y: -262, r: 22 }, { x: 58, y: -262, r: 22 }]).filter((w) => w.y < -232);

function limb(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, c: Pt, w: number, line: number): void {
  const pts = cubic(a, { x: a.x + (b.x - a.x) * 0.9, y: a.y + (b.y - a.y) * 0.9 }, { x: b.x + (c.x - b.x) * 0.3, y: b.y + (c.y - b.y) * 0.3 }, c, 12);
  const e = 2 * line * unitPx(ctx);
  taper(ctx, pts, w + e, w * 0.62 + e, '#1b1a1f', 1);
  taper(ctx, pts, w, w * 0.62, C.back, 1);
  taper(ctx, pts.map((q) => ({ x: q.x + w * 0.1, y: q.y + w * 0.16 })), w * 0.4, w * 0.26, C.orange, 0.95);
}

function palm(ctx: CanvasRenderingContext2D, c: Pt, a: number, line: number): void {
  const e = 2 * line * unitPx(ctx);
  for (let i = 0; i < 4; i++) {
    const d = a + (i - 1.5) * 0.42;
    const tip = { x: c.x + Math.cos(d) * 23, y: c.y + Math.sin(d) * 23 };
    taper(ctx, [c, tip], 9 + e, 5 + e, '#1b1a1f', 1);
    taper(ctx, [c, tip], 9, 5, C.orange, 1);
  }
  fillShape(ctx, oval(c.x, c.y, 9, 9), C.pale);
}

/** The newt on its hind legs, facing us: the swagger. */
export function drawNewtFront(ctx: CanvasRenderingContext2D, p: NewtFrontPose): void {
  const s = p.step ?? 0;
  const st = p.stride ?? 0;
  const br = p.brush ?? 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.k, p.k);
  const line = Math.max(1.6, Math.min(5.5, 1.3 + p.k * 1.1));
  shadow(ctx, 0, 2, 120, 16, 0.75);
  const sway = Math.sin(s) * 7 * st;
  // The tail swinging behind.
  const tail = cubic({ x: sway, y: -70 }, { x: 60, y: -40 }, { x: 110 + 14 * Math.sin(p.t * 4), y: -20 }, { x: 146 + 18 * Math.sin(p.t * 4), y: -66 }, 16);
  const e = 2 * line * unitPx(ctx);
  taper(ctx, tail, 34 + e, 4 + e, '#1b1a1f', 1);
  taper(ctx, tail, 34, 4, C.back, 1);
  for (const side of [-1, 1]) {
    const lift = Math.max(0, Math.sin(s + (side > 0 ? 0 : Math.PI))) * 22 * st;
    const foot = { x: side * 36 + sway * 0.4, y: -6 - lift };
    limb(ctx, { x: side * 26 + sway, y: -66 }, { x: side * 50 + sway, y: -40 }, foot, 28, line);
    palm(ctx, foot, Math.PI / 2 - side * 0.4, line);
  }
  ctx.translate(sway, 0);
  washed(ctx, BODY_F, [[0, C.deep], [0.3, C.orange], [0.75, C.pale], [1, C.deep]], line, p.boil, () => {
    for (const side of [-1, 1]) softLine(ctx, [{ x: side * 54, y: -180 }, { x: side * 60, y: -110 }, { x: side * 46, y: -50 }], 26, C.back, 1, 3);
    for (let y = -150; y < -50; y += 18) inkLine(ctx, cubic({ x: -24, y }, { x: -8, y: y + 5 }, { x: 8, y: y + 5 }, { x: 24, y }, 8), 1.6, 0.3, p.boil);
    dab(ctx, 0, -120, 40, '255,240,190', 0.45);
  });
  const swing = Math.sin(s) * 16 * st;
  limb(ctx, { x: -44, y: -172 }, { x: -86, y: -140 }, { x: -78, y: -96 + swing }, 26, line);
  palm(ctx, { x: -78, y: -92 + swing }, 1.7, line);
  ctx.save();
  ctx.rotate(Math.sin(s) * 0.04 * st);
  within(ctx, HEAD_F, () => {
    const g = ctx.createLinearGradient(0, -292, 0, -181);
    for (const [at, c] of [[0, C.dark], [0.2, C.back], [0.6, C.side], [0.66, C.deep], [0.74, C.orange], [1, C.pale]] as const) g.addColorStop(at, c);
    ctx.fillStyle = g;
    ctx.fillRect(-90, -300, 180, 130);
    for (const w of GRAIN_F) {
      fillShape(ctx, oval(w.x + 0.6, w.y + 1, w.r, w.r, 0, 8), '#1c1008', 0.6);
      fillShape(ctx, oval(w.x, w.y, w.r * 0.8, w.r * 0.7, 0, 8), '#a4764a', 0.85);
    }
    dab(ctx, 0, -278, 40, '255,226,176', 0.35);
    hatch(ctx, HEAD_F, -0.3, 5, 0.2, 5, '#180d06', 0.1, 0.55);
  });
  inkLine(ctx, HEAD_F, line, 0.93, p.boil, true);
  const sm = p.smug ?? 0.5;
  inkLine(ctx, cubic({ x: -54, y: -226 }, { x: -26, y: -206 }, { x: 28, y: -204 }, { x: 58, y: -228 - 8 * sm }, 16), line * 1.3, 0.97, p.boil);
  for (const side of [-1, 1]) {
    fillShape(ctx, oval(side * 10, -246, 2.8, 2), '#140b05');
    const eye = { x: side * 58, y: -262 };
    paintEye(ctx, eye, 16, Math.max(p.blink ?? 0, side < 0 ? 0.3 * sm : 0.1), line, p.boil);
    inkLine(ctx, [{ x: eye.x - 16, y: eye.y - 19 - (side > 0 ? 8 * sm : -5 * sm) }, { x: eye.x + 16, y: eye.y - 19 - (side > 0 ? 5 * sm : 0) }], line * 1.8, 0.9 * sm, p.boil);
  }
  ctx.restore();
  // The near arm: hanging, or up at the other shoulder flicking the dust off.
  const flick = Math.sin(p.t * 15) * 9 * br;
  const h = { x: 78 + (-34 - 78) * br + flick, y: (-96 - swing) * (1 - br) + -176 * br };
  limb(ctx, { x: 44, y: -172 }, { x: 88 - 20 * br, y: -140 + 6 * br }, h, 26, line);
  palm(ctx, h, 1.5 + 1.8 * br, line);
  if (br > 0.3) for (let i = 0; i < 6; i++) {
    const u = (p.t * 2.3 + i / 6) % 1;
    dab(ctx, -52 - u * 50, -180 + (i - 3) * 8 * u - 10 * u, 5 + 9 * u, '240,220,180', 0.6 * br * (1 - u));
  }
  ctx.restore();
}
