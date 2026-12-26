import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, inkLine, unitPx, within } from '../../pelican/art/ink';
import { dab, mix, smoothLoop, softLine, taper, type Stops } from '../../seal/art/paint';
import { hatch, oval, rod, shadow, washed } from './wash';

/**
 * Beetles from the side, on foot: the bombardier (Pheropsophus jessoensis:
 * yellow-orange head, chest and legs, dark squared-off wing cases with yellow
 * marks) and the little water beetle (Regimbartia attenuata: one glossy
 * brown-black dome, as beetle/art/beetle.ts paints it from above), which can
 * wear a headlamp, wax boots or a hero's cape.
 *
 * Own units: facing +x, feet on y = 0, about 100 long (rear -60, head +48).
 */

export type BugKind = 'bombardier' | 'water';

export interface BugPose {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly face?: 1 | -1;
  /** Turn of the whole body, radians. */
  readonly a?: number;
  /** The stride's phase, radians. */
  readonly step?: number;
  /** 0 standing still .. 1 striding. */
  readonly stride?: number;
  /** 0 .. 1 legs flailing in the air. */
  readonly flail?: number;
  /** 0 relaxed .. 1 angry brow; negative = worried. */
  readonly mood?: number;
  readonly blink?: number;
  readonly lamp?: number;
  readonly boots?: number;
  /** How many pairs of legs, front to back, have their boots on (all by default). */
  readonly booted?: number;
  readonly cape?: number;
  /** 0 .. 1 arms-up hero: the front legs raised, muscles flexed. */
  readonly flex?: number;
  /** 0 .. 1 sitting back on its tail with the front legs folded, waiting (tilt it back with `a`). */
  readonly sulk?: number;
  readonly t: number;
  readonly boil: number;
}

const ELYTRA = smoothLoop([{ x: 13, y: -17 }, { x: 14, y: -33 }, { x: 5, y: -42 }, { x: -14, y: -46 }, { x: -34, y: -43 }, { x: -47, y: -33 }, { x: -49, y: -20 }, { x: -30, y: -15 }, { x: -6, y: -14 }], 6);
const TAIL = smoothLoop([{ x: -40, y: -36 }, { x: -54, y: -30 }, { x: -62, y: -22 }, { x: -57, y: -15 }, { x: -38, y: -13 }, { x: -10, y: -11 }, { x: 10, y: -13 }, { x: 8, y: -20 }], 6);
const CHEST = smoothLoop([{ x: 10, y: -34 }, { x: 18, y: -38 }, { x: 27, y: -34 }, { x: 30, y: -24 }, { x: 26, y: -16 }, { x: 14, y: -14 }, { x: 9, y: -22 }], 6);
const HEAD_B = smoothLoop([{ x: 26, y: -31 }, { x: 33, y: -37 }, { x: 42, y: -35 }, { x: 49, y: -27 }, { x: 49, y: -20 }, { x: 40, y: -15 }, { x: 28, y: -17 }], 6);
const DOME = smoothLoop([{ x: 25, y: -13 }, { x: 28, y: -25 }, { x: 20, y: -39 }, { x: 0, y: -49 }, { x: -24, y: -47 }, { x: -44, y: -33 }, { x: -53, y: -15 }, { x: -30, y: -10 }, { x: 0, y: -9 }], 7);
const HEAD_W = smoothLoop([{ x: 23, y: -28 }, { x: 32, y: -33 }, { x: 42, y: -29 }, { x: 47, y: -21 }, { x: 43, y: -13 }, { x: 30, y: -11 }, { x: 22, y: -14 }], 6);

/** Where the bombardier's spray leaves it, own units. */
export const NOZZLE: Pt = { x: -62, y: -22 };

interface LegSpec { readonly hip: Pt; readonly foot: number; readonly set: 0 | 1 }
const LEGS: readonly LegSpec[] = [{ hip: { x: 15, y: -14 }, foot: 29, set: 0 }, { hip: { x: -3, y: -13 }, foot: 0, set: 1 }, { hip: { x: -21, y: -13 }, foot: -42, set: 0 }];

/** A leg's hip, knee, ankle and toe: a stepping tripod, a flail, or the front pair flexed. */
export function bugLeg(i: number, far: boolean, p: BugPose): readonly [Pt, Pt, Pt, Pt] {
  const L = LEGS[i]!;
  const phase = (p.step ?? 0) + (L.set + (far ? 1 : 0)) * Math.PI;
  const stride = p.stride ?? 0;
  const dx = far ? 5 : 0;
  const hip = { x: L.hip.x + dx, y: L.hip.y - (far ? 2 : 0) };
  const flail = p.flail ?? 0;
  const jx = flail * 12 * Math.sin(p.t * (19 + i * 3) + i * 2 + (far ? 1.6 : 0));
  const jy = flail * (-6 + 10 * Math.sin(p.t * (23 + i * 2) + i));
  const flex = i === 0 ? (p.flex ?? 0) : 0;
  const walk = { x: L.foot + dx + 9 * stride * Math.cos(phase) + jx, y: -Math.max(0, 8 * stride * Math.sin(phase)) + jy - (far ? 2 : 0) };
  const up = { x: far ? 74 : 62, y: far ? -60 : -40 };
  const ankle = { x: walk.x + (up.x - walk.x) * flex, y: walk.y - 1.5 + (up.y - walk.y) * flex };
  const side = i === 2 ? -1 : 1;
  // Flexed, the elbow drops below the chin and the fist comes up in front.
  const knee = { x: (hip.x + ankle.x) / 2 + side * 3 + 6 * flex, y: (hip.y + ankle.y) / 2 - 13 + (flex > 0 ? (far ? 44 : 40) * flex : 0) };
  const sulk = p.sulk ?? 0;
  if (sulk > 0 && i === 0) {
    // Folded arms: each forearm lies across the other's elbow.
    return far ? [hip, { x: 33, y: -3 }, { x: 45, y: -9 }, { x: 49, y: -11 }] : [hip, { x: 41, y: -5 }, { x: 27, y: -9 }, { x: 22, y: -10 }];
  }
  if (sulk > 0 && i === 2) return [hip, { x: knee.x, y: knee.y - 6 }, { x: ankle.x, y: ankle.y - 12 }, { x: ankle.x + 6, y: ankle.y - 9 }];
  const toe = flex > 0.5 ? { x: ankle.x - 5, y: ankle.y - 5 } : { x: ankle.x + 6, y: ankle.y + 1.2 };
  return [hip, knee, ankle, toe];
}

function paintBoot(ctx: CanvasRenderingContext2D, at: Pt, s: number, line: number, boil: number): void {
  const boot = smoothLoop([{ x: at.x - 5 * s, y: at.y - 9 * s }, { x: at.x + 3.6 * s, y: at.y - 9 * s }, { x: at.x + 4.4 * s, y: at.y - 3.6 * s }, { x: at.x + 11 * s, y: at.y - 2 * s }, { x: at.x + 11 * s, y: at.y + 2.4 * s }, { x: at.x - 5.6 * s, y: at.y + 2.4 * s }], 4);
  washed(ctx, boot, [[0, '#ffe9a0'], [0.6, '#f0bd4c'], [1, '#c98a28']], line * 0.8, boil, () => softLine(ctx, [{ x: at.x - 2 * s, y: at.y - 7 * s }, { x: at.x - 1.6 * s, y: at.y - 1 * s }], 2 * s, '#fffbe0', 0.9, 2));
  rod(ctx, [{ x: at.x - 5.4 * s, y: at.y - 9 * s }, { x: at.x + 4 * s, y: at.y - 9 * s }], 2.4 * s, '#ffe9a0', 1);
}

function paintLegs(ctx: CanvasRenderingContext2D, p: BugPose, far: boolean, bomb: boolean, line: number): void {
  const col = bomb ? (far ? '#b0701c' : '#f0aa34') : far ? '#22140a' : '#5c3818';
  const joint = bomb ? '#3a2410' : '#1a0f08';
  for (let i = 2; i >= 0; i--) {
    const [hip, knee, ankle, toe] = bugLeg(i, far, p);
    const thick = p.flex ? 1 + 0.8 * p.flex : 1;
    const seg = (a: Pt, b: Pt, w0: number, w1: number): void => {
      const e = line * unitPx(ctx) * 1.5;
      taper(ctx, [a, b], w0 + e, w1 + e, '#140e08', 1);
      taper(ctx, [a, b], w0, w1, col, 1);
      if (!far) taper(ctx, [{ x: a.x - 0.4, y: a.y - 0.7 }, { x: b.x - 0.4, y: b.y - 0.7 }], w0 * 0.3, w1 * 0.3, '#fff2cc', 0.45);
    };
    seg(ankle, toe, 2, 1.2);
    seg(knee, ankle, 3.4 * thick, 2);
    seg(hip, knee, 4.4 * thick, 3.4 * thick);
    fillShape(ctx, oval(hip.x, hip.y, 2.3 * thick, 2.3 * thick, 0, 12), col);
    fillShape(ctx, oval(knee.x, knee.y, 2.4, 2.2, 0, 10), joint);
    if (p.boots && i < (p.booted ?? 3)) paintBoot(ctx, { x: ankle.x + 1, y: ankle.y + 0.4 }, p.boots, line, p.boil);
  }
}

function paintEye(ctx: CanvasRenderingContext2D, e: Pt, r: number, p: BugPose, line: number): void {
  const g = ctx.createRadialGradient(e.x + 1, e.y + 1, 0.4, e.x, e.y, r);
  g.addColorStop(0, '#5a3418');
  g.addColorStop(0.7, '#1a0e08');
  g.addColorStop(1, '#060403');
  fillShape(ctx, oval(e.x, e.y, r * 1.18, r * 1.18, 0, 20), '#f8e2b0', 0.95);
  fillShape(ctx, oval(e.x, e.y, r, r, 0, 20), g);
  fillShape(ctx, oval(e.x + r * 0.2, e.y - r * 0.38, r * 0.34, r * 0.3, 0, 12), '#ffffff', 0.97);
  fillShape(ctx, oval(e.x - r * 0.36, e.y + r * 0.4, r * 0.14, r * 0.14, 0, 8), '#ffffff', 0.6);
  const blink = p.blink ?? 0;
  if (blink > 0.02) within(ctx, oval(e.x, e.y, r * 1.18, r * 1.18, 0, 20), () => {
    ctx.fillStyle = '#3a2210';
    ctx.fillRect(e.x - r * 1.3, e.y - r * 1.3, r * 2.6, r * 2.5 * blink);
  });
  inkLine(ctx, oval(e.x, e.y, r * 1.18, r * 1.18, 0, 20), line * 0.7, 0.9, p.boil, true);
  const m = p.mood ?? 0;
  if (Math.abs(m) > 0.05) inkLine(ctx, [{ x: e.x - r * 1.3, y: e.y - r * (1.5 + 0.5 * m) }, { x: e.x + r * 1.3, y: e.y - r * (1.5 - 0.7 * m) }], line * 1.6, 0.95, p.boil);
}

function paintBombardier(ctx: CanvasRenderingContext2D, p: BugPose, line: number): void {
  const orange: Stops = [[0, '#ffcf5a'], [0.5, '#f2a02e'], [1, '#a85c14']];
  washed(ctx, TAIL, [[0, '#d98a2c'], [0.5, '#b46420'], [1, '#6e3a12']], line, p.boil, () => {
    for (let x = -56; x < 6; x += 9) inkLine(ctx, [{ x, y: -38 }, { x: x + 2, y: -10 }], 1.2, 0.5, p.boil);
  });
  washed(ctx, ELYTRA, [[0, '#4a4650'], [0.4, '#26232c'], [1, '#100e14']], line, p.boil, () => {
    // The yellow marks: a shoulder spot and a jagged band across the middle.
    const band = smoothLoop([{ x: -12, y: -47 }, { x: -20, y: -40 }, { x: -13, y: -34 }, { x: -21, y: -28 }, { x: -14, y: -20 }, { x: -26, y: -19 }, { x: -31, y: -27 }, { x: -25, y: -34 }, { x: -31, y: -41 }, { x: -24, y: -48 }], 3);
    fillShape(ctx, band, '#f6b53a');
    fillShape(ctx, oval(8, -31, 4.4, 6.4, 0.3), '#f6b53a');
    for (let i = 0; i < 6; i++) inkLine(ctx, cubic({ x: 14, y: -38 + i * 4.4 }, { x: -8, y: -44 + i * 5 }, { x: -32, y: -42 + i * 4.8 }, { x: -50, y: -30 + i * 2.6 }), 1, 0.45, p.boil);
    softLine(ctx, [{ x: 4, y: -39 }, { x: -14, y: -43 }, { x: -34, y: -39 }], 3.6, '#ffffff', 0.55, 4);
    softLine(ctx, [{ x: 0, y: -40 }, { x: -11, y: -42 }], 1.2, '#ffffff', 0.95, 1);
  });
  washed(ctx, CHEST, orange, line, p.boil, () => {
    softLine(ctx, [{ x: 14, y: -38 }, { x: 21, y: -36 }, { x: 28, y: -33 }], 4, '#2e1a0a', 0.85, 2);
    softLine(ctx, [{ x: 17, y: -31 }, { x: 24, y: -30 }], 2, '#fff3c4', 0.8, 2);
    hatch(ctx, CHEST, 0.9, 2.4, 0.3, 2, '#5a2c08', 0.5, 1);
  });
  // Long thread antennae, the near one over the face.
  for (const [dx, up2, c] of [[4, 6, '#8a5418'], [0, 0, '#c47a24']] as const) {
    const sway = 3 * Math.sin(p.t * 5 + dx);
    softLine(ctx, cubic({ x: 43 + dx, y: -32 }, { x: 56 + dx, y: -48 - up2 }, { x: 68, y: -54 - up2 + sway }, { x: 82, y: -46 - up2 + sway * 1.6 }, 12), 2.8, '#1b1206', 1, 1);
    softLine(ctx, cubic({ x: 43 + dx, y: -32 }, { x: 56 + dx, y: -48 - up2 }, { x: 68, y: -54 - up2 + sway }, { x: 82, y: -46 - up2 + sway * 1.6 }, 12), 1.5, c, 1, 1);
  }
  taper(ctx, [{ x: 46, y: -18 }, { x: 53, y: -17 }, { x: 55, y: -20 }], 3, 0.8, '#3a1e0a', 1);
  washed(ctx, HEAD_B, orange, line, p.boil, () => {
    softLine(ctx, [{ x: 27, y: -34 }, { x: 34, y: -37 }, { x: 40, y: -36 }], 4, '#2e1a0a', 0.8, 2);
    dab(ctx, 44, -25, 5, '255,244,200', 0.6);
  });
  paintEye(ctx, { x: 38, y: -27.5 }, 4.6, p, line);
}

function paintWater(ctx: CanvasRenderingContext2D, p: BugPose, line: number): void {
  washed(ctx, DOME, [[0, '#7a5028'], [0.3, '#4a2d15'], [0.75, '#1e120a'], [1, '#3a2210']], line, p.boil, () => {
    for (let i = 0; i < 6; i++) softLine(ctx, cubic({ x: 10, y: -42 + i * 5.4 }, { x: -10, y: -47 + i * 6 }, { x: -34, y: -42 + i * 5.8 }, { x: -53, y: -17 + i * 1.4 }), 0.9, '#a47442', 0.45, 1);
    softLine(ctx, [{ x: 14, y: -38 }, { x: -4, y: -45 }, { x: -24, y: -43 }, { x: -38, y: -34 }], 6.5, '#ffe6b4', 0.5, 5);
    softLine(ctx, [{ x: 0, y: -44.6 }, { x: -20, y: -43.6 }], 2.2, '#ffffff', 0.95, 2);
    softLine(ctx, [{ x: 20, y: -13 }, { x: -20, y: -13 }, { x: -44, y: -17 }], 3, '#b06a30', 0.5, 3);
    dab(ctx, 21, -31, 5, '255,226,170', 0.5);
  });
  inkLine(ctx, cubic({ x: 14, y: -43 }, { x: 11, y: -34 }, { x: 11, y: -22 }, { x: 15, y: -9 }), line * 0.8, 0.85, p.boil, false, '#080402');
  for (const d of [4, 0]) {
    taper(ctx, [{ x: 41 + d, y: -26 }, { x: 47 + d, y: -33 }, { x: 52 + d, y: -34 }], 1.8, 1.4, '#3a2210', 1);
    fillShape(ctx, oval(54.5 + d, -34.4, 3.4, 2.2, 0.2, 12), '#6a4220');
    inkLine(ctx, oval(54.5 + d, -34.4, 3.4, 2.2, 0.2, 12), line * 0.6, 0.9, p.boil, true);
  }
  washed(ctx, HEAD_W, [[0, '#7c5228'], [0.6, '#38200e'], [1, '#160c06']], line, p.boil, () => dab(ctx, 40, -25, 5, '255,226,170', 0.45));
  paintEye(ctx, { x: 35.5, y: -22.5 }, 5, p, line);
}

function paintLamp(ctx: CanvasRenderingContext2D, on: number, line: number, boil: number): void {
  rod(ctx, cubic({ x: 26, y: -30 }, { x: 28, y: -36 }, { x: 34, y: -36 }, { x: 39, y: -32 }, 8), 3, '#d8382e', 1.3);
  washed(ctx, oval(38, -35, 5, 4.4, 0.3, 16), [[0, '#f4f0e0'], [1, '#8a8678']], line * 0.8, boil);
  fillShape(ctx, oval(41.4, -34.4, 2.6, 3.6, 0.3, 14), mix('#6a5a30', '#fffbd0', on));
  if (on > 0) dab(ctx, 42, -34.4, 16, '255,244,180', 0.8 * on);
}

function paintCape(ctx: CanvasRenderingContext2D, t: number, amt: number, line: number, boil: number): void {
  const edge = Array.from({ length: 9 }, (_, i) => {
    const u = i / 8;
    return { x: 16 - u * 92 * amt, y: -44 - u * 16 * amt + Math.sin(u * 6 - t * 7) * 7 * u };
  });
  const under = edge.map((q, i) => ({ x: q.x + 4 - i * 0.6, y: q.y + 12 + (i / 8) * 30 + Math.sin(i * 0.9 - t * 7) * 3 })).reverse();
  const shape = [...edge, ...under];
  washed(ctx, shape, [[0, '#ff5a48'], [0.6, '#d42a26'], [1, '#8c1418']], line, boil, () => {
    for (let i = 2; i < 8; i += 2) softLine(ctx, [edge[i]!, under[8 - i]!], 3, '#7a0e14', 0.5, 3);
  });
}

export function drawBug(ctx: CanvasRenderingContext2D, kind: BugKind, p: BugPose): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale((p.face ?? 1) * p.k, p.k);
  ctx.translate(0, -24);
  ctx.rotate(p.a ?? 0);
  const bob = (p.stride ?? 0) * 1.6 * Math.abs(Math.sin(p.step ?? 0));
  ctx.translate(0, 24);
  const line = Math.max(1.4, Math.min(4.6, 1 + p.k * 0.42));
  if (!p.flail && !p.a) shadow(ctx, -4, 1, 62, 9, 0.7);
  paintLegs(ctx, p, true, kind === 'bombardier', line);
  ctx.translate(0, -bob);
  if (p.cape) paintCape(ctx, p.t, p.cape, line, p.boil);
  if (kind === 'bombardier') paintBombardier(ctx, p, line);
  else paintWater(ctx, p, line);
  if (p.lamp !== undefined) paintLamp(ctx, p.lamp, line, p.boil);
  ctx.translate(0, bob);
  paintLegs(ctx, p, false, kind === 'bombardier', line);
  ctx.restore();
}

/** A point of the beetle on screen. */
export function bugPoint(p: BugPose, q: Pt): Pt {
  const [c, s] = [Math.cos(p.a ?? 0), Math.sin(p.a ?? 0)];
  const [dx, dy] = [q.x, q.y + 24];
  return { x: p.x + (p.face ?? 1) * p.k * (dx * c - dy * s), y: p.y + p.k * (dx * s + dy * c - 24) };
}
