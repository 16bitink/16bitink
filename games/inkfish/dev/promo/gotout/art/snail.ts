import { type Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, within } from '../../pelican/art/ink';
import { dab, smoothLoop, softLine, taper } from '../../seal/art/paint';
import { clamp01, hatch, mixN } from './brushes';

/**
 * The minute land snail (Tornatellides boeningi), 2.5 mm: a glossy brown
 * conical shell of five rounded whorls, a small pale foot and two pairs of
 * tentacles. The gag: it has a real little front door. Own units: crawling
 * towards +x on y = 0; the shell about 150 tall, its opening round (34, -34).
 */

export interface SnailPose {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly face?: 1 | -1;
  readonly rot?: number;
  /** 1 out and about .. 0 pulled right in. */
  readonly out: number;
  /** 0 the door open (swung back) .. 1 shut; undefined = no door in sight. */
  readonly door?: number;
  /** The crawl's phase. */
  readonly t?: number;
  /** A baby's head peeking beside it, 0 .. 1. */
  readonly baby?: number;
  readonly sign?: boolean;
  /** Eyes looking up (-1) .. ahead (0) .. down (1). */
  readonly look?: number;
}

const SHELL = smoothLoop([
  { x: 58, y: -34 }, { x: 52, y: -58 }, { x: 34, y: -76 }, { x: 14, y: -104 }, { x: -6, y: -126 }, { x: -28, y: -146 }, { x: -46, y: -150 }, { x: -56, y: -138 },
  { x: -60, y: -112 }, { x: -62, y: -84 }, { x: -62, y: -52 }, { x: -52, y: -22 }, { x: -24, y: -6 }, { x: 14, y: -2 }, { x: 44, y: -10 },
], 6);
const MOUTH = { x: 28, y: -35, rx: 25, ry: 30, a: -0.32 } as const;
/** The seams between the whorls, wide ones first. */
const SEAMS: readonly (readonly [Pt, Pt, Pt])[] = [
  [{ x: -62, y: -58 }, { x: -20, y: -46 }, { x: 40, y: -74 }],
  [{ x: -62, y: -90 }, { x: -26, y: -80 }, { x: 18, y: -100 }],
  [{ x: -60, y: -114 }, { x: -34, y: -106 }, { x: -2, y: -122 }],
  [{ x: -57, y: -133 }, { x: -40, y: -127 }, { x: -20, y: -140 }],
];
const bend = ([a, c, b]: readonly [Pt, Pt, Pt], n = 14): Pt[] => Array.from({ length: n + 1 }, (_, i) => {
  const u = i / n;
  const v = 1 - u;
  return { x: v * v * a.x + 2 * u * v * c.x + u * u * b.x, y: v * v * a.y + 2 * u * v * c.y + u * u * b.y };
});
const ring = (grow: number): Pt[] => Array.from({ length: 30 }, (_, i) => {
  const a = (i / 30) * Math.PI * 2;
  const [x, y] = [Math.cos(a) * (MOUTH.rx + grow), Math.sin(a) * (MOUTH.ry + grow)];
  return { x: MOUTH.x + x * Math.cos(MOUTH.a) - y * Math.sin(MOUTH.a), y: MOUTH.y + x * Math.sin(MOUTH.a) + y * Math.cos(MOUTH.a) };
});

function paintShell(ctx: CanvasRenderingContext2D, boil: number): void {
  const g = ctx.createLinearGradient(-66, -60, 60, -40);
  g.addColorStop(0, '#5b3216');
  g.addColorStop(0.3, '#a5652c');
  g.addColorStop(0.52, '#d79a50');
  g.addColorStop(0.75, '#a4622a');
  g.addColorStop(1, '#67391a');
  fillShape(ctx, SHELL, g);
  within(ctx, SHELL, () => {
    for (const s of SEAMS) {
      const line = bend(s);
      softLine(ctx, line.map((p) => ({ x: p.x, y: p.y + 6 })), 16, '#3a1d0b', 0.5, 5);
      softLine(ctx, line.map((p) => ({ x: p.x + 3, y: p.y - 11 })), 8, '#ffdf9e', 0.42, 4);
      inkLine(ctx, line, 2, 0.85, boil);
    }
    // Growth lines across each whorl.
    for (let i = 0; i < 26; i++) {
      const x = -58 + i * 4.6;
      softLine(ctx, bend([{ x, y: -8 }, { x: x + 9, y: -28 }, { x: x + 4, y: -52 }], 5), 1.1, i % 2 ? '#40210d' : '#f7cf8a', 0.35, 1);
      softLine(ctx, bend([{ x: x * 0.8 - 8, y: -58 }, { x: x * 0.8, y: -72 }, { x: x * 0.7 - 10, y: -92 }], 5), 1, i % 2 ? '#40210d' : '#f7cf8a', 0.3, 1);
    }
    dab(ctx, -14, -30, 22, '255,244,214', 0.6);
    dab(ctx, -30, -76, 13, '255,244,214', 0.55);
    dab(ctx, -40, -122, 8, '255,244,214', 0.5);
    softLine(ctx, [{ x: -58, y: -16 }, { x: -20, y: 0 }, { x: 24, y: 2 }], 18, '#2c1408', 0.6, 5);
  });
  hatch(ctx, SHELL.slice(48, 76), 1.1, 6, 1, 0.35);
  inkLine(ctx, SHELL, 2.8, 0.92, boil, true);
}

function eyes(ctx: CanvasRenderingContext2D, base: Pt, size: number, sway: number, look: number, boil: number): void {
  for (const [i, dx] of [[0, 6], [1, 22]] as const) {
    const tip = { x: base.x + dx * size + 6 * size + sway * (i ? 1 : -1), y: base.y - (44 - i * 7) * size };
    const root = { x: base.x + dx * size * 0.6, y: base.y - 8 * size };
    taper(ctx, [root, { x: (root.x + tip.x) / 2 - 2 * size, y: (root.y + tip.y) / 2 }, tip], 9 * size, 5 * size, '#c7ab84', 1);
    inkLine(ctx, [{ x: root.x - 3 * size, y: root.y }, { x: tip.x - 3 * size, y: tip.y }], 1.3, 0.6, boil);
    ctx.fillStyle = '#fbf5e6';
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 7.4 * size, 0, Math.PI * 2);
    ctx.fill();
    inkLine(ctx, Array.from({ length: 16 }, (_, j) => ({ x: tip.x + Math.cos((j * Math.PI) / 8) * 7.4 * size, y: tip.y + Math.sin((j * Math.PI) / 8) * 7.4 * size })), 1.6, 0.9, boil, true);
    const pupil = { x: tip.x + 2.4 * size, y: tip.y + 2.4 * look * size };
    ctx.fillStyle = '#17110c';
    ctx.beginPath();
    ctx.arc(pupil.x, pupil.y, 4.1 * size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pupil.x - 1.4 * size, pupil.y - 1.6 * size, 1.5 * size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintBody(ctx: CanvasRenderingContext2D, p: SnailPose, boil: number): void {
  const o = clamp01(p.out);
  if (o < 0.03) return;
  const t = p.t ?? 0;
  const wave = Math.sin(t * 3.2) * 3 * o;
  const reach = mixN(26, 104, o) + wave;
  const back = mixN(20, -92, o);
  const foot = smoothLoop([
    { x: back, y: -1 }, { x: mixN(20, -50, o), y: -11 * o - 2 }, { x: 10, y: -28 * o - 4 }, { x: mixN(30, 60, o), y: -34 }, { x: reach - 12, y: -34 * o - 6 }, { x: reach, y: -18 * o - 2 }, { x: reach - 4, y: -1 },
  ], 6);
  const g = ctx.createLinearGradient(0, -36, 0, 2);
  g.addColorStop(0, '#d9c09a');
  g.addColorStop(0.6, '#b2946c');
  g.addColorStop(1, '#816544');
  fillShape(ctx, foot, g);
  within(ctx, foot, () => {
    for (let i = 0; i < 20; i++) softLine(ctx, [{ x: back + i * 10, y: -1 }, { x: back + i * 10 + 5, y: -9 - 5 * Math.sin(i * 2.1 + t * 2) }], 2, i % 2 ? '#6d5236' : '#f3e2c0', 0.5, 1);
    dab(ctx, reach - 14, -28, 14, '255,246,220', 0.6);
  });
  inkLine(ctx, foot, 2.2, 0.88, boil, true);
  // A small smile and the short lower feelers.
  softLine(ctx, bend([{ x: reach - 13, y: -11 * o }, { x: reach - 8, y: -6 * o }, { x: reach - 2, y: -11 * o }], 6), 2, '#4a2c1c', o, 1);
  taper(ctx, [{ x: reach - 2, y: -15 * o }, { x: reach + 11, y: -10 }], 4 * o, 2, '#c7ab84', 1);
  if (o > 0.3) eyes(ctx, { x: reach - 30, y: -26 * o }, 0.4 + 0.6 * ((o - 0.3) / 0.7), Math.sin(t * 2.1) * 3, p.look ?? 0, boil);
}

function paintDoor(ctx: CanvasRenderingContext2D, shut: number, sign: boolean, boil: number): void {
  const hinge = { x: MOUTH.x + MOUTH.rx * 0.92, y: MOUTH.y };
  // Swinging on its right-hand edge: narrow while open, and out past the hinge.
  const swing = mixN(-0.55, 1, clamp01(shut));
  const door = ring(-1).map((q) => ({ x: hinge.x + (q.x - hinge.x) * swing, y: q.y }));
  const g = ctx.createLinearGradient(hinge.x - 50 * swing, 0, hinge.x, 0);
  g.addColorStop(0, '#c98d4a');
  g.addColorStop(1, '#96602c');
  fillShape(ctx, door, g);
  within(ctx, door, () => {
    for (let i = 1; i < 5; i++) inkLine(ctx, [{ x: hinge.x - i * 11 * swing, y: -76 }, { x: hinge.x - i * 11 * swing, y: 6 }], 1.5, 0.6, boil);
    for (const y of [-52, -20]) softLine(ctx, [{ x: hinge.x - 56 * swing, y }, { x: hinge.x + 2, y: y - 2 }], 5, '#565b63', 1, 2);
  });
  inkLine(ctx, door, 2.4, 0.95, boil, true);
  ctx.fillStyle = '#f5cf4a';
  ctx.beginPath();
  ctx.arc(hinge.x - 42 * swing, -34, 3.6, 0, Math.PI * 2);
  ctx.fill();
  if (sign && shut > 0.97) {
    ctx.save();
    ctx.translate(MOUTH.x - 1, -40);
    ctx.rotate(-0.07);
    inkLine(ctx, [{ x: -13, y: -2 }, { x: 0, y: -13 }, { x: 13, y: -2 }], 1.4, 0.8, boil);
    fillShape(ctx, [{ x: -18, y: -3 }, { x: 18, y: -3 }, { x: 18, y: 15 }, { x: -18, y: 15 }], '#fbf3dc');
    inkLine(ctx, [{ x: -18, y: -3 }, { x: 18, y: -3 }, { x: 18, y: 15 }, { x: -18, y: 15 }], 1.5, 0.9, boil, true);
    ctx.fillStyle = '#a3271f';
    ctx.font = '400 11px "Luckiest Guy"';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CLOSED', 0, 7);
    ctx.restore();
  }
}

export function drawSnail(ctx: CanvasRenderingContext2D, p: SnailPose, boil: number): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale((p.face ?? 1) * p.k, p.k);
  ctx.rotate(p.rot ?? 0);
  const out = clamp01(p.out);
  const under = out > 0.35;
  // The foot under the shell when it walks; tucked in the doorway when it peeks.
  if (under) paintBody(ctx, p, boil);
  ctx.save();
  if (under) ctx.translate(0, -12 * out);
  paintShell(ctx, boil);
  fillShape(ctx, ring(4), '#e3b679');
  inkLine(ctx, ring(4), 1.8, 0.8, boil, true);
  if (!under || p.door !== undefined) {
    fillShape(ctx, ring(-1), '#241007');
    within(ctx, ring(-1), () => dab(ctx, MOUTH.x - 6, MOUTH.y + 12, 26, '150,84,36', 0.6));
  } else {
    fillShape(ctx, ring(-1), '#b2946c');
    within(ctx, ring(-1), () => dab(ctx, MOUTH.x - 8, MOUTH.y - 14, 26, '40,20,10', 0.7));
  }
  if (!under && out > 0.03) {
    ctx.save();
    const pop = out / 0.35;
    eyes(ctx, { x: MOUTH.x - 8, y: MOUTH.y + 30 - 14 * pop }, 0.75 * pop, 0, p.look ?? 0, boil);
    ctx.restore();
  }
  if (p.door !== undefined) paintDoor(ctx, p.door, p.sign ?? false, boil);
  ctx.restore();
  ctx.restore();
}
