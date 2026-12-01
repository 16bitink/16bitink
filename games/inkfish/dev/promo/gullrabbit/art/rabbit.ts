import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, seeded, unitPx, within } from '../../pelican/art/ink';
import { dab, smoothLoop, softLine } from '../../seal/art/paint';

/**
 * A young wild rabbit, painted like the pelican short's capybara: grey-brown
 * agouti fur in layered washes (a darker back with black ticking, warm buff
 * flanks, a pale belly), dense soft hair strokes and a fuzzy edge instead of
 * a hard outline, a big dark eye with a pale ring and a catchlight, long ears
 * with dark tips, long furred hind feet with pale soles and the big white
 * cotton tail. Interior ink is thin; the outline is soft hair.
 *
 * Two drawings in the gull's units (about a millimetre):
 * - `drawRabbit`: sitting on the grass, facing right, feet on 0,0, about
 *   170 long and 165 tall to the ear tips;
 * - `drawRabbitStretched`: going into a bill headfirst, its own frame with the
 *   nose at 0,0, the body along +x, the back towards -y. Ears flat along the
 *   back, front paws tucked, mouth shut; the round rump, the cotton tail and
 *   the two hind legs (thigh, bent hock, long foot) kicking in turn are what
 *   sticks out of the bill.
 */

export interface RabbitPose {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly face: 1 | -1;
  /** 0 .. 1: head down to nibble the grass. */
  readonly nibble: number;
  /** 0 .. 1: ears up and alert. */
  readonly alert: number;
}

/** Agouti: grey-brown with a warm cast, black-ticked on the back. */
const BACK = '#5d5044';
const FUR = '#8b7864';
const FLANK = '#a68e6e';
const BELLY = '#ece3d2';
const SOLE = '#e6d6b8';
const EAR_IN = '#dcb3a6';

/** Dense short hair strokes over a box, laid along `dir`: dark ticking, grey, and pale tips. */
function hair(ctx: CanvasRenderingContext2D, seed: number, box: { x0: number; x1: number; y0: number; y1: number }, dir: number, count: number, len = 7): void {
  const px = unitPx(ctx);
  const rng = seeded(seed);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = box.x0 + rng() * (box.x1 - box.x0);
    const y = box.y0 + rng() * (box.y1 - box.y0);
    const l = len * (0.6 + rng() * 0.8);
    const a = dir + (rng() - 0.5) * 0.5;
    const r = rng();
    ctx.strokeStyle = r < 0.35 ? 'rgba(30,24,18,0.38)' : r < 0.7 ? 'rgba(120,108,96,0.35)' : 'rgba(245,232,205,0.42)';
    ctx.lineWidth = (0.7 + rng() * 0.6) * px;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 + 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.restore();
}

/** A soft hairy edge: short tufts along the outline's outward normal, the fill's own colour, then a thin broken ink. */
function fuzz(ctx: CanvasRenderingContext2D, shape: readonly Pt[], colour: string, len: number, boil: number, seed: number, ink = 0.5): void {
  const px = unitPx(ctx);
  const rng = seeded(seed);
  let cx = 0;
  let cy = 0;
  for (const p of shape) {
    cx += p.x / shape.length;
    cy += p.y / shape.length;
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = colour;
  const n = shape.length;
  for (let i = 0; i < n; i++) {
    const p = shape[i]!;
    const a = shape[(i - 1 + n) % n]!;
    const b = shape[(i + 1) % n]!;
    const l0 = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    let out = { x: (b.y - a.y) / l0, y: -(b.x - a.x) / l0 };
    if (out.x * (p.x - cx) + out.y * (p.y - cy) < 0) out = { x: -out.x, y: -out.y };
    for (let j = 0; j < 2; j++) {
      const t = rng();
      const q = { x: p.x + (b.x - p.x) * t, y: p.y + (b.y - p.y) * t };
      const l = len * (0.35 + 0.65 * rng());
      const tilt = (rng() - 0.5) * 0.8;
      ctx.lineWidth = (0.8 + 0.8 * rng()) * px;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(q.x - out.x * 2, q.y - out.y * 2);
      ctx.lineTo(q.x + (out.x - tilt * out.y) * l, q.y + (out.y + tilt * out.x) * l);
      ctx.stroke();
    }
  }
  ctx.restore();
  inkLine(ctx, shape, 0.7, ink * 0.8, boil, true);
}

function paintEye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, boil: number): void {
  dab(ctx, x, y, r * 2, '230,215,190', 0.7);
  ctx.fillStyle = '#e9dfc8';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.28, r * 1.18, 0, 0, Math.PI * 2);
  ctx.fill();
  const iris = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 0.5, x, y, r);
  iris.addColorStop(0, '#5a3418');
  iris.addColorStop(0.6, '#2a160a');
  iris.addColorStop(1, '#0c0604');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.38, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  inkLine(ctx, smoothLoop([{ x: x - r - 1, y }, { x, y: y - r - 1 }, { x: x + r + 1, y }, { x, y: y + r }], 5), 0.9, 0.7, boil, true);
}

function paintEar(ctx: CanvasRenderingContext2D, root: Pt, tip: Pt, w: number, far: boolean, boil: number): void {
  const mid = { x: (root.x + tip.x) / 2, y: (root.y + tip.y) / 2 };
  const len = Math.hypot(tip.x - root.x, tip.y - root.y);
  const n = { x: -(tip.y - root.y) / len, y: (tip.x - root.x) / len };
  const ear = smoothLoop([
    { x: root.x + n.x * w * 0.4, y: root.y + n.y * w * 0.4 },
    { x: mid.x + n.x * w * 0.55, y: mid.y + n.y * w * 0.55 },
    tip,
    { x: mid.x - n.x * w * 0.5, y: mid.y - n.y * w * 0.5 },
    { x: root.x - n.x * w * 0.4, y: root.y - n.y * w * 0.4 },
  ], 5);
  fillShape(ctx, ear, far ? BACK : FUR);
  within(ctx, ear, () => {
    if (!far) softLine(ctx, [root, { x: mid.x - n.x * 2, y: mid.y - n.y * 2 }, { x: tip.x * 0.85 + root.x * 0.15, y: tip.y * 0.85 + root.y * 0.15 }], w * 0.45, EAR_IN, 0.7, 4);
    dab(ctx, tip.x, tip.y, w * 0.9, '30,24,18', 0.75);
    hair(ctx, 91, { x0: Math.min(root.x, tip.x) - 10, x1: Math.max(root.x, tip.x) + 10, y0: Math.min(root.y, tip.y) - 10, y1: Math.max(root.y, tip.y) + 10 }, Math.atan2(tip.y - root.y, tip.x - root.x), 30, 5);
  });
  inkLine(ctx, ear, 0.9, 0.6, boil, true);
}

/** The sitting rabbit. */
export function drawRabbit(ctx: CanvasRenderingContext2D, p: RabbitPose, boil: number): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.face * p.k, p.k);
  dab(ctx, 0, 2, 110, '30,50,25', 0.3);
  const dip = p.nibble;
  const head = { x: 58 + 10 * dip, y: -78 + 44 * dip };
  const earRoot = { x: head.x - 14, y: head.y - 18 };
  const lift = 0.6 + 0.4 * p.alert;
  paintEar(ctx, { x: earRoot.x + 6, y: earRoot.y }, { x: earRoot.x - 30 + 20 * lift, y: earRoot.y - 80 * lift - 10 }, 24, true, boil);
  // A hunched loaf with a big round haunch.
  const body = smoothLoop([
    { x: -86, y: -30 }, { x: -78, y: -70 }, { x: -44, y: -98 }, { x: 0, y: -98 }, { x: 34, y: -84 + 20 * dip }, { x: 52, y: -50 + 20 * dip },
    { x: 54, y: -14 }, { x: 30, y: 0 }, { x: -60, y: 0 }, { x: -84, y: -8 },
  ], 6);
  within(ctx, body, () => {
    const g = ctx.createLinearGradient(0, -100, 0, 0);
    g.addColorStop(0, BACK);
    g.addColorStop(0.4, FUR);
    g.addColorStop(0.8, FLANK);
    g.addColorStop(1, '#c9b494');
    ctx.fillStyle = g;
    ctx.fillRect(-100, -110, 170, 120);
    dab(ctx, 42, -28, 38, '236,227,210', 0.9);
    dab(ctx, -40, -44, 44, '70,58,48', 0.3);
    dab(ctx, -20, -92, 50, '200,186,160', 0.3);
    dab(ctx, 30, -76, 22, '180,130,80', 0.4);
    hair(ctx, 7, { x0: -86, x1: 50, y0: -100, y1: -6 }, Math.PI * 0.9, 420, 7);
    softLine(ctx, [{ x: -8, y: -8 }, { x: -12, y: -46 }, { x: -40, y: -74 }, { x: -72, y: -62 }], 8, '#3e3228', 0.25, 4);
  });
  fuzz(ctx, body, '#6e5f50', 5, boil, 3);
  // The cotton tail, the hind foot along the grass, the front paw.
  const tail = smoothLoop([{ x: -100, y: -36 }, { x: -90, y: -54 }, { x: -70, y: -50 }, { x: -70, y: -24 }, { x: -92, y: -20 }], 5);
  fillShape(ctx, tail, '#fbf8f2');
  within(ctx, tail, () => dab(ctx, -76, -48, 14, '180,175,170', 0.4));
  fuzz(ctx, tail, '#ffffff', 4, boil, 5, 0.25);
  const foot = smoothLoop([{ x: -62, y: -12 }, { x: 4, y: -9 }, { x: 16, y: -3 }, { x: 10, y: 1 }, { x: -60, y: 1 }], 4);
  fillShape(ctx, foot, FLANK);
  within(ctx, foot, () => softLine(ctx, [{ x: -58, y: 0 }, { x: 12, y: -1 }], 5, SOLE, 0.8, 3));
  fuzz(ctx, foot, '#8b7864', 3, boil, 9, 0.4);
  const paw = smoothLoop([{ x: 36, y: -36 }, { x: 52, y: -30 }, { x: 62, y: -4 }, { x: 54, y: 1 }, { x: 40, y: -2 }], 4);
  fillShape(ctx, paw, '#cdb999');
  fuzz(ctx, paw, '#a68e6e', 3, boil, 11, 0.4);
  // The head.
  const skull = smoothLoop([
    { x: head.x - 30, y: head.y + 4 }, { x: head.x - 24, y: head.y - 20 }, { x: head.x, y: head.y - 27 }, { x: head.x + 24, y: head.y - 16 },
    { x: head.x + 36, y: head.y + 2 }, { x: head.x + 32, y: head.y + 14 }, { x: head.x + 14, y: head.y + 22 }, { x: head.x - 14, y: head.y + 22 },
  ], 6);
  within(ctx, skull, () => {
    const g = ctx.createLinearGradient(0, head.y - 28, 0, head.y + 22);
    g.addColorStop(0, BACK);
    g.addColorStop(0.5, FUR);
    g.addColorStop(1, '#d9c9ad');
    ctx.fillStyle = g;
    ctx.fillRect(head.x - 40, head.y - 30, 80, 60);
    dab(ctx, head.x + 26, head.y + 10, 16, '238,228,210', 0.85);
    dab(ctx, head.x - 22, head.y - 8, 16, '180,130,80', 0.4);
    hair(ctx, 13, { x0: head.x - 28, x1: head.x + 30, y0: head.y - 24, y1: head.y + 18 }, Math.PI, 140, 5);
  });
  fuzz(ctx, skull, '#7a6a58', 3, boil, 17);
  fillShape(ctx, smoothLoop([{ x: head.x + 32, y: head.y - 2 }, { x: head.x + 37, y: head.y }, { x: head.x + 34, y: head.y + 4 }], 3), '#c98a82');
  inkLine(ctx, [{ x: head.x + 34, y: head.y + 4 }, { x: head.x + 32, y: head.y + 10 }, { x: head.x + 26, y: head.y + 12 }], 0.8, 0.6, boil);
  for (const dy of [-1, 4, 9]) inkLine(ctx, [{ x: head.x + 28, y: head.y + 4 }, { x: head.x + 56, y: head.y + dy - 2 }], 0.5, 0.35, boil);
  paintEye(ctx, head.x + 6, head.y - 6, 7.5, boil);
  paintEar(ctx, { x: earRoot.x + 2, y: earRoot.y + 2 }, { x: earRoot.x - 46 + 30 * lift, y: earRoot.y - 84 * lift - 6 }, 26, false, boil);
  ctx.restore();
}

// ---------------------------------------------------------------- the stretched rabbit

const rotate = (v: Pt, a: number): Pt => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });

/**
 * A hind leg from the hip, `side` +1 (belly side, near) or -1 (back side, far),
 * `kick` -1 (tucked) .. 1 (kicked out): a round furry thigh, the shin to the
 * bent hock, then the long foot with its pale sole and toe tufts.
 */
function paintHindLeg(ctx: CanvasRenderingContext2D, hip: Pt, side: 1 | -1, kick: number, boil: number, seed: number): void {
  const far = side < 0;
  const k = Math.max(-1, Math.min(1, kick));
  const knee = { x: hip.x + rotate({ x: 40, y: 0 }, side * (0.75 - 0.35 * k)).x, y: hip.y + rotate({ x: 40, y: 0 }, side * (0.75 - 0.35 * k)).y };
  const shinA = side * (-0.55 - 0.45 * k);
  const hock = { x: knee.x + Math.cos(shinA) * 36, y: knee.y + Math.sin(shinA) * 36 };
  const footA = side * (0.35 + 0.25 * k);
  const toe = { x: hock.x + Math.cos(footA) * 58, y: hock.y + Math.sin(footA) * 58 };
  const base = far ? '#6f6151' : FUR;
  // The shin: hock to knee, furred.
  const shinN = { x: -Math.sin(shinA), y: Math.cos(shinA) };
  const shin = smoothLoop([
    { x: knee.x + shinN.x * 13, y: knee.y + shinN.y * 13 }, { x: hock.x + shinN.x * 8, y: hock.y + shinN.y * 8 },
    { x: hock.x - shinN.x * 8, y: hock.y - shinN.y * 8 }, { x: knee.x - shinN.x * 13, y: knee.y - shinN.y * 13 },
  ], 4);
  fillShape(ctx, shin, base);
  within(ctx, shin, () => hair(ctx, seed, { x0: Math.min(knee.x, hock.x) - 14, x1: Math.max(knee.x, hock.x) + 14, y0: Math.min(knee.y, hock.y) - 14, y1: Math.max(knee.y, hock.y) + 14 }, shinA, 40, 5));
  fuzz(ctx, shin, base, 3, boil, seed + 1, 0.35);
  // The long foot: narrow heel, wide furry toes, the pale sole on the side away from the body.
  const d = { x: Math.cos(footA), y: Math.sin(footA) };
  const n = { x: -d.y * side, y: d.x * side };
  const at = (u: number, w: number): Pt => ({ x: hock.x + d.x * 58 * u + n.x * w, y: hock.y + d.y * 58 * u + n.y * w });
  const foot = smoothLoop([at(-0.08, -7), at(0.45, -9), at(0.88, -11), at(1.04, -7), at(1.1, 0), at(1.04, 8), at(0.88, 12), at(0.45, 10), at(-0.08, 8)], 5);
  within(ctx, foot, () => {
    ctx.fillStyle = far ? '#7c6c5a' : FLANK;
    ctx.fillRect(Math.min(hock.x, toe.x) - 30, Math.min(hock.y, toe.y) - 30, Math.abs(toe.x - hock.x) + 60, Math.abs(toe.y - hock.y) + 60);
    softLine(ctx, [at(0, 9), at(0.55, 11), at(1, 9)], 13, far ? '#bfae92' : SOLE, 0.95, 4);
    dab(ctx, at(0.1, -4).x, at(0.1, -4).y, 12, '50,40,30', 0.35);
    hair(ctx, seed + 2, { x0: Math.min(hock.x, toe.x) - 12, x1: Math.max(hock.x, toe.x) + 12, y0: Math.min(hock.y, toe.y) - 12, y1: Math.max(hock.y, toe.y) + 12 }, footA, 50, 5);
  });
  fuzz(ctx, foot, far ? '#8a7a66' : '#c2ab88', 3, boil, seed + 3, 0.45);
  for (const w of [-5.5, 0, 5.5]) inkLine(ctx, [at(0.9, w), at(1.06, w * 1.05)], 0.6, 0.4, boil);
  // The thigh: a round furry haunch over the top of the shin.
  const thigh = smoothLoop([
    { x: hip.x - 18, y: hip.y - 16 * side }, { x: hip.x + 14, y: hip.y - 20 * side }, { x: knee.x + 10, y: knee.y - 6 * side },
    { x: knee.x + 2, y: knee.y + 12 * side }, { x: hip.x - 6, y: hip.y + 22 * side }, { x: hip.x - 24, y: hip.y + 4 * side },
  ], 6);
  within(ctx, thigh, () => {
    const g = ctx.createRadialGradient(hip.x, hip.y - 8 * side, 4, hip.x + 8, hip.y, 46);
    g.addColorStop(0, far ? '#8a7a66' : '#b49c7c');
    g.addColorStop(1, far ? '#5f5244' : FUR);
    ctx.fillStyle = g;
    ctx.fillRect(hip.x - 60, hip.y - 60, 140, 120);
    hair(ctx, seed + 4, { x0: hip.x - 30, x1: knee.x + 16, y0: Math.min(hip.y, knee.y) - 24, y1: Math.max(hip.y, knee.y) + 24 }, 0.3 * side, 70, 6);
  });
  fuzz(ctx, thigh, base, 3, boil, seed + 5, 0.15);
}

/** Small curved motion lines by a kicking foot. */
function kickLines(ctx: CanvasRenderingContext2D, at: Pt, dir: number, amount: number, boil: number): void {
  if (amount < 0.15) return;
  for (let i = 0; i < 3; i++) {
    const r = 70 + i * 13;
    const a0 = dir - 0.35;
    const pts = Array.from({ length: 7 }, (_, j) => {
      const a = a0 + (0.7 * j) / 6;
      return { x: at.x + Math.cos(a) * r - Math.cos(dir) * 60, y: at.y + Math.sin(a) * r - Math.sin(dir) * 60 };
    });
    inkLine(ctx, pts, 1.4, 0.55 * amount, boil);
  }
}

/** The stretched rabbit, nose first, in its own frame (nose at 0,0, body along +x); `kickNear`, `kickFar` -1 .. 1. */
export function drawRabbitStretched(ctx: CanvasRenderingContext2D, boil: number, kickNear = 0, kickFar = 0): void {
  // The far hind leg first, behind the rump.
  paintHindLeg(ctx, { x: 168, y: -16 }, -1, kickFar, boil, 41);
  // Body: slim shoulders to a big round rump.
  const body = smoothLoop([
    { x: 6, y: -10 }, { x: 40, y: -26 }, { x: 96, y: -34 }, { x: 150, y: -44 }, { x: 186, y: -40 }, { x: 206, y: -18 }, { x: 208, y: 8 },
    { x: 194, y: 30 }, { x: 160, y: 42 }, { x: 100, y: 34 }, { x: 44, y: 24 }, { x: 8, y: 14 },
  ], 6);
  within(ctx, body, () => {
    const g = ctx.createLinearGradient(0, -44, 0, 42);
    g.addColorStop(0, BACK);
    g.addColorStop(0.35, FUR);
    g.addColorStop(0.65, FLANK);
    g.addColorStop(1, BELLY);
    ctx.fillStyle = g;
    ctx.fillRect(0, -50, 215, 100);
    dab(ctx, 176, -6, 44, '170,150,124', 0.4);
    dab(ctx, 120, -38, 46, '60,50,42', 0.3);
    dab(ctx, 130, 36, 40, '240,232,218', 0.75);
    dab(ctx, 190, -26, 26, '210,196,172', 0.35);
    hair(ctx, 21, { x0: 8, x1: 208, y0: -44, y1: 40 }, 0.08, 620, 7);
  });
  fuzz(ctx, body, '#7a6a58', 4, boil, 23, 0.45);
  // Ears laid flat along the back, a front paw tucked under the chin.
  for (const [dy, tone] of [[-4, BACK], [4, FUR]] as const) {
    const ear = smoothLoop([{ x: 30, y: -20 + dy }, { x: 70, y: -32 + dy }, { x: 118, y: -30 + dy * 0.5 }, { x: 72, y: -22 + dy }], 5);
    fillShape(ctx, ear, tone);
    within(ctx, ear, () => dab(ctx, 116, -30 + dy * 0.5, 12, '30,24,18', 0.7));
    inkLine(ctx, ear, 0.8, 0.55, boil, true);
  }
  const paw = smoothLoop([{ x: 24, y: 14 }, { x: 8, y: 24 }, { x: -2, y: 22 }, { x: 18, y: 8 }], 4);
  fillShape(ctx, paw, '#cdb999');
  inkLine(ctx, paw, 0.8, 0.5, boil, true);
  // The head, mouth shut, eye shut.
  const head = smoothLoop([{ x: -2, y: -2 }, { x: 10, y: -18 }, { x: 34, y: -22 }, { x: 50, y: -10 }, { x: 46, y: 14 }, { x: 24, y: 18 }, { x: 4, y: 12 }], 6);
  within(ctx, head, () => {
    const g = ctx.createLinearGradient(0, -22, 0, 18);
    g.addColorStop(0, BACK);
    g.addColorStop(1, '#d9c9ad');
    ctx.fillStyle = g;
    ctx.fillRect(-5, -25, 60, 45);
  });
  inkLine(ctx, head, 0.9, 0.6, boil, true);
  inkLine(ctx, [{ x: 22, y: -8 }, { x: 28, y: -6 }, { x: 34, y: -8 }], 0.9, 0.7, boil);
  // The near hind leg, then the big white cotton tail on top of the rump.
  paintHindLeg(ctx, { x: 170, y: 18 }, 1, kickNear, boil, 51);
  const tail = smoothLoop([{ x: 196, y: -34 }, { x: 212, y: -50 }, { x: 234, y: -44 }, { x: 238, y: -22 }, { x: 222, y: -8 }, { x: 202, y: -12 }], 5);
  fillShape(ctx, tail, '#f7f4ee');
  within(ctx, tail, () => {
    // A ball of fluff: soft white puffs, a cool grey shade on the side away from the light.
    for (const [x, y, r] of [[208, -40, 12], [226, -42, 11], [230, -24, 12], [212, -20, 11], [220, -32, 14]] as const) dab(ctx, x, y, r, '255,255,255', 0.9);
    dab(ctx, 200, -16, 18, '150,148,150', 0.45);
    hair(ctx, 63, { x0: 196, x1: 238, y0: -50, y1: -8 }, -0.6, 60, 5);
  });
  fuzz(ctx, tail, '#e6e2da', 5, boil, 61, 0.2);
}

/** Motion lines for the kicking feet (same frame as `drawRabbitStretched`): drawn on top, past the feet. */
export function drawKickLines(ctx: CanvasRenderingContext2D, boil: number, kickNear: number, kickFar: number): void {
  kickLines(ctx, { x: 270, y: 40 }, 0.45, Math.max(0, kickNear), boil);
  kickLines(ctx, { x: 262, y: -60 }, -0.5, Math.max(0, kickFar), boil);
}
