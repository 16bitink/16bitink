import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, unitPx, within } from '../../pelican/art/ink';
import { dab, smoothLoop, softLine, taper } from '../../seal/art/paint';
import { haze } from './gullPaint';
import type { GullPose } from './gullRig';

/**
 * The gull's white body and its legs (body frame). The body in layered
 * washes: light on the upper breast, cool lilac shade under the belly and the
 * tail, green bounce off the grass, soft feather groups in thin interior ink.
 * The breast and flank feathers lie over the front of the folded wing. The
 * legs: thick pink shanks with the backward-bending ankle joint, scaled
 * tarsi, webbed feet with three front toes and a small hind toe.
 */

const BODY_PTS: readonly Pt[] = [
  { x: 116, y: -292 }, { x: 132, y: -250 }, { x: 114, y: -198 }, { x: 62, y: -164 }, { x: -20, y: -154 }, { x: -100, y: -166 },
  { x: -180, y: -198 }, { x: -250, y: -226 }, { x: -286, y: -243 }, { x: -256, y: -262 }, { x: -160, y: -296 }, { x: -50, y: -322 },
  { x: 40, y: -328 }, { x: 94, y: -316 },
];

/** The breast and flank feathers over the folded wing's front and lower edge. */
const FLANK_PTS: readonly Pt[] = [
  { x: 98, y: -304 }, { x: 128, y: -262 }, { x: 116, y: -208 }, { x: 60, y: -200 }, { x: 0, y: -208 }, { x: -46, y: -222 },
  { x: -10, y: -233 }, { x: 34, y: -244 }, { x: 58, y: -262 }, { x: 70, y: -286 },
];

function swollen(p: GullPose, pts: readonly Pt[]): Pt[] {
  const swell = 18 * p.crop + 10 * p.puff;
  return smoothLoop(pts.map((q) => (q.x > 100 ? { x: q.x + swell * (q.y > -280 && q.y < -230 ? 1 : 0.6), y: q.y - (q.y < -290 ? 4 * p.puff : 0) } : q)), 6);
}

/** The washes and feather groups of the white body, shared by the body and the flank over the wing. */
function bodyWashes(ctx: CanvasRenderingContext2D): void {
  const px = unitPx(ctx);
  const g = ctx.createLinearGradient(0, -332, 0, -150);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, '#f8f8fa');
  g.addColorStop(0.7, '#e4e4ec');
  g.addColorStop(0.88, '#c9c9da');
  g.addColorStop(1, '#b4b5ca');
  ctx.fillStyle = g;
  ctx.fillRect(-300, -340, 470, 200);
  dab(ctx, 104, -276, 74, '255,255,255', 0.9);
  dab(ctx, -10, -160, 110, '126,128,166', 0.3);
  dab(ctx, -160, -196, 64, '118,120,156', 0.34);
  dab(ctx, 40, -158, 84, '158,196,116', 0.24);
  dab(ctx, -80, -160, 60, '158,196,116', 0.14);
  dab(ctx, 120, -214, 34, '150,152,184', 0.22);
  dab(ctx, 50, -206, 70, '140,144,178', 0.2);
  // Sky-lit sheen round the front of the breast.
  haze(ctx, [{ x: 112, y: -296 }, { x: 130, y: -262 }, { x: 128, y: -228 }, { x: 112, y: -200 }], 16, '#e2eefc', 0.55);
  const ink = (pts: readonly Pt[], a: number): void => {
    softLine(ctx, pts, 1.1 * px, '#7f86a2', a, 1);
    softLine(ctx, pts.map((q) => ({ x: q.x + 1.2, y: q.y - 1.6 })), 1.5 * px, '#ffffff', 0.3, 1);
  };
  // Breast feather groups: long soft curves following the round of the breast.
  for (let k = 1; k <= 3; k++) ink([{ x: 108 - 14 * k, y: -292 + 3 * k }, { x: 124 - 16 * k, y: -252 }, { x: 106 - 15 * k, y: -206 + 4 * k }, { x: 80 - 14 * k, y: -178 + 2 * k }], 0.16);
  // Flank feathers in long layers, the belly's soft lower groups, the tail's layers.
  ink([{ x: 60, y: -214 }, { x: -20, y: -208 }, { x: -100, y: -218 }], 0.15);
  ink([{ x: 40, y: -190 }, { x: -40, y: -182 }, { x: -120, y: -196 }], 0.13);
  ink([{ x: -150, y: -212 }, { x: -210, y: -230 }, { x: -270, y: -244 }], 0.2);
  ink([{ x: -170, y: -226 }, { x: -230, y: -240 }, { x: -276, y: -250 }], 0.16);
  // A few feather tips, irregular, larger than scales.
  for (const [x, y] of [[112, -270], [98, -236], [116, -230], [86, -208], [100, -262], [70, -190], [20, -176], [-40, -172]] as const) {
    softLine(ctx, [{ x: x - 5, y: y - 2 }, { x, y: y + 2 }, { x: x + 4, y: y - 1 }], 1 * px, '#8d93ad', 0.16, 1);
  }
}

export function paintBody(ctx: CanvasRenderingContext2D, p: GullPose, boil: number): void {
  const body = swollen(p, BODY_PTS);
  within(ctx, body, () => bodyWashes(ctx));
  // The top front, where the neck joins, has no ink: the neck runs into the breast.
  inkLine(ctx, body.slice(6, 72), 1.3, 0.72, boil);
}

/** The breast and flank feathers laid over the front of the folded wing. */
export function paintFlank(ctx: CanvasRenderingContext2D, p: GullPose, boil: number): void {
  const flank = swollen(p, FLANK_PTS);
  within(ctx, flank, () => {
    bodyWashes(ctx);
    // The feathers' edge rounds away over the wing: a cool shade along it.
    haze(ctx, flank.slice(30, 60), 12, '#aab0c6', 0.45);
  });
  const edge = flank.slice(32, 58);
  inkLine(ctx, edge, 1.1, 0.55, boil);
  // Little steps where single feathers overlap the edge.
  for (let i = 4; i < edge.length - 2; i += 5) {
    const q = edge[i]!;
    inkLine(ctx, [q, { x: q.x + 4, y: q.y + 4 }], 0.8, 0.3, boil);
  }
}

// ---------------------------------------------------------------- legs

interface LegTones {
  readonly base: string;
  readonly lit: string;
  readonly dark: string;
  readonly web: string;
  readonly claw: string;
}

const NEAR: LegTones = { base: '#e7a29c', lit: '#f9cec7', dark: '#b6706c', web: '#efb3ac', claw: '#3d3236' };
const FAR: LegTones = { base: '#c88a86', lit: '#dda59f', dark: '#935d5b', web: '#d39a95', claw: '#3a3034' };

/** Both edges of a limb segment, `w0` to `w1` wide. */
function edges(a: Pt, b: Pt, w0: number, w1: number): readonly [Pt[], Pt[]] {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const n = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
  return [
    [{ x: a.x + (n.x * w0) / 2, y: a.y + (n.y * w0) / 2 }, { x: b.x + (n.x * w1) / 2, y: b.y + (n.y * w1) / 2 }],
    [{ x: a.x - (n.x * w0) / 2, y: a.y - (n.y * w0) / 2 }, { x: b.x - (n.x * w1) / 2, y: b.y - (n.y * w1) / 2 }],
  ];
}

function paintToe(ctx: CanvasRenderingContext2D, from: Pt, to: Pt, t: LegTones, boil: number): void {
  taper(ctx, [from, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - 0.6 }, to], 6.4, 3.6, t.base, 1);
  taper(ctx, [{ x: from.x, y: from.y + 1.6 }, { x: to.x, y: to.y + 1 }], 2.4, 1.2, t.dark, 0.6);
  taper(ctx, [{ x: from.x + 2, y: from.y - 1.8 }, { x: to.x - 3, y: to.y - 1.2 }], 1.4, 0.6, t.lit, 0.7);
  for (const u of [0.35, 0.65]) dab(ctx, from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u + 1.6, 2.4, '150,90,90', 0.35);
  const d = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const [ux, uy] = [(to.x - from.x) / d, (to.y - from.y) / d];
  taper(ctx, [to, { x: to.x + ux * 4, y: to.y + uy * 4 + 0.6 }, { x: to.x + ux * 6, y: to.y + uy * 6 + 2.4 }], 2.4, 0.5, t.claw, 0.95);
  inkLine(ctx, [from, to], 0.7, 0.3, boil);
}

export function paintLeg(ctx: CanvasRenderingContext2D, hip: Pt, foot: Pt, boil: number, far: boolean): void {
  const t = far ? FAR : NEAR;
  const px = unitPx(ctx);
  // The bare lower tibia, the ankle joint bending back, the scaled tarsus.
  const ankle = { x: hip.x + (foot.x - hip.x) * 0.46 - 9, y: hip.y + (foot.y - hip.y) * 0.46 };
  const heel = { x: foot.x - 1, y: foot.y - 6 };
  taper(ctx, [hip, ankle], 16, 12, t.base, 1);
  taper(ctx, [ankle, heel], 10.5, 9.6, t.base, 1);
  ctx.fillStyle = t.base;
  ctx.beginPath();
  ctx.arc(ankle.x - 0.5, ankle.y, 6.8, 0, Math.PI * 2);
  ctx.fill();
  // Shade down the back of the leg, light down the front.
  taper(ctx, [{ x: hip.x - 4.5, y: hip.y }, { x: ankle.x - 4, y: ankle.y }, { x: heel.x - 3.4, y: heel.y }], 4.5, 3, t.dark, 0.55);
  taper(ctx, [{ x: hip.x + 4, y: hip.y + 4 }, { x: ankle.x + 3.6, y: ankle.y }, { x: heel.x + 3, y: heel.y }], 2.4, 1.6, t.lit, 0.75);
  dab(ctx, ankle.x - 2, ankle.y + 1, 7, '140,80,80', 0.35);
  // The tarsus's scutes.
  for (let i = 1; i < 7; i++) {
    const u = i / 7;
    const q = { x: ankle.x + (heel.x - ankle.x) * u, y: ankle.y + (heel.y - ankle.y) * u };
    softLine(ctx, [{ x: q.x - 1, y: q.y }, { x: q.x + 4.6, y: q.y + 0.8 }], 0.9 * px, '#8a5250', 0.4, 1);
  }
  const [l1, r1] = edges(hip, ankle, 16, 12);
  const [l2, r2] = edges(ankle, heel, 10.5, 9.6);
  inkLine(ctx, [l1[0]!, { x: ankle.x - 7, y: ankle.y - 1 }, l2[1]!], 1, 0.5, boil);
  inkLine(ctx, [r1[0]!, { x: ankle.x + 5.5, y: ankle.y + 1 }, r2[1]!], 1, 0.5, boil);
  // The foot: the web between three spread front toes, the far toe highest; the small hind toe raised behind.
  const toes = [{ x: foot.x + 36, y: foot.y - 5 }, { x: foot.x + 52, y: foot.y - 1.2 }, { x: foot.x + 42, y: foot.y + 2.4 }];
  const base = { x: foot.x + 2, y: foot.y - 3.5 };
  const web = smoothLoop([
    { x: foot.x - 3, y: foot.y - 6.5 }, toes[0]!, { x: (toes[0]!.x + toes[1]!.x) / 2 - 6, y: (toes[0]!.y + toes[1]!.y) / 2 }, toes[1]!,
    { x: (toes[1]!.x + toes[2]!.x) / 2 - 5, y: (toes[1]!.y + toes[2]!.y) / 2 + 0.6 }, toes[2]!, { x: foot.x - 2, y: foot.y + 1.5 },
  ], 4);
  fillShape(ctx, web, t.web, 0.9);
  within(ctx, web, () => dab(ctx, foot.x + 26, foot.y - 1, 16, '255,220,214', 0.35));
  inkLine(ctx, web, 0.8, 0.4, boil, true);
  paintToe(ctx, base, toes[0]!, far ? FAR : { ...t, base: t.dark }, boil);
  paintToe(ctx, base, toes[1]!, t, boil);
  paintToe(ctx, { x: base.x, y: base.y + 1 }, toes[2]!, t, boil);
  taper(ctx, [{ x: foot.x - 2, y: foot.y - 7 }, { x: foot.x - 10, y: foot.y - 8 }, { x: foot.x - 14, y: foot.y - 6.4 }], 4.2, 1.4, t.base, 1);
  taper(ctx, [{ x: foot.x - 14, y: foot.y - 6.4 }, { x: foot.x - 16.5, y: foot.y - 4.6 }], 1.6, 0.4, t.claw, 0.9);
}
