import { inkLine } from '../bearanim/brush';
import { drawGoldfish } from '../bearanim/goldfish';
import type { FishFace } from '../bearanim/fishFace';
import { pt, spline, type Pt } from '../bearanim/geom';
import { H, ORNAMENT, spotToWorld, W, type FishSpot } from './story';

/**
 * The golden fish turned into a Christmas ornament, a fish-shaped gold glass ornament: the fish itself (the rig's
 * painted body, veil tail and fins, drawn by bearanim/goldfish.ts) frozen stiff, then glazed in code: a cool-to-warm
 * glass shading, long bright highlight streaks along its back and across the tail, a small metal cap on its back and
 * a red ribbon loop tied to the branch with a bow. Its own face stays (eyes, brows, a mouth that talks).
 */

/** The rig's fins at a fixed moment: they hold still, like glass. */
const FROZEN_T = 2.1;
/** The cap and ring, px per cap unit at full size. */
const CAP_SCALE = 1.2;
/** Its face (fish units), kept free of the glaze. */
const FACE_OVAL = { x: -262, y: 4, rx: 118, ry: 104 } as const;

function path(ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/** A soft-ended streak along `line` (fish units), `w` wide. */
function streak(ctx: CanvasRenderingContext2D, line: readonly Pt[], w: number, alpha: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = `rgba(255,253,236,${alpha})`;
  ctx.lineWidth = w;
  ctx.beginPath();
  line.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

/** The glaze over the fish already in `layer` (source-atop keeps it inside its silhouette), in fish units. */
function glaze(layer: CanvasRenderingContext2D, s: FishSpot): void {
  const k = s.width / 1000;
  layer.save();
  layer.globalCompositeOperation = 'source-atop';
  layer.translate(s.x, s.y);
  layer.rotate(s.rot);
  layer.scale(k, k);
  // leave its face as it is: everything outside an oval round the eyes and mouth
  layer.beginPath();
  layer.rect(-800, -600, 1800, 1300);
  layer.ellipse(FACE_OVAL.x, FACE_OVAL.y, FACE_OVAL.rx, FACE_OVAL.ry, 0, 0, Math.PI * 2);
  layer.clip('evenodd');
  // metal gold: the pale veils saturated, a bright sky on top, a warm amber floor
  layer.fillStyle = 'rgba(246,184,40,0.26)';
  layer.fillRect(-800, -600, 1800, 1300);
  const g = layer.createLinearGradient(0, -330, 0, 460);
  g.addColorStop(0, 'rgba(255,255,236,0.55)');
  g.addColorStop(0.3, 'rgba(255,232,140,0.08)');
  g.addColorStop(0.62, 'rgba(232,150,20,0.14)');
  g.addColorStop(1, 'rgba(150,70,0,0.45)');
  layer.fillStyle = g;
  layer.fillRect(-800, -600, 1800, 1300);
  // mirror highlights: along the back, a twin under it, across the veil tail and down a fin
  streak(layer, spline([pt(-140, -76), pt(10, -98), pt(180, -76)], 8), 34, 1);
  streak(layer, spline([pt(-60, -36), pt(80, -44)], 6), 12, 0.95);
  streak(layer, spline([pt(250, -190), pt(400, -70), pt(480, 100)], 8), 28, 0.9);
  streak(layer, spline([pt(-110, 140), pt(-10, 210), pt(60, 320)], 6), 18, 0.75);
  layer.restore();
}

/** The metal cap on its back, with a little wire ring, at `cap` turned by `rot`, `k` px per cap unit. */
function drawCap(ctx: CanvasRenderingContext2D, cap: Pt, rot: number, k: number, boil: number): void {
  ctx.save();
  ctx.translate(cap.x, cap.y);
  ctx.rotate(rot);
  ctx.scale(k, k);
  ctx.save();
  ctx.strokeStyle = '#8f8775';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, -31, 8, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const body = [...spline([pt(-26, 8), pt(-24, -10), pt(-12, -22), pt(0, -24), pt(12, -22), pt(24, -10), pt(26, 8)], 4), ...spline([pt(14, 13), pt(0, 15), pt(-14, 13)], 3)];
  ctx.save();
  path(ctx, body);
  const cg = ctx.createLinearGradient(-27, 0, 27, 0);
  cg.addColorStop(0, '#efe9d8');
  cg.addColorStop(0.45, '#a9a08b');
  cg.addColorStop(1, '#666050');
  ctx.fillStyle = cg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,64,50,0.6)';
  ctx.lineWidth = 2;
  for (const x of [-14, -5, 4, 13]) {
    ctx.beginPath();
    ctx.moveTo(x, -16);
    ctx.lineTo(x + 1, 10);
    ctx.stroke();
  }
  ctx.restore();
  inkLine(ctx, [...body, body[0]!], 3.2, 1, boil);
  ctx.restore();
}

/** The ribbon from the branch (`pivot`) down to the cap's ring, and a bow on the branch. */
function drawRibbon(ctx: CanvasRenderingContext2D, pivot: Pt, ring: Pt, k: number, boil: number): void {
  ctx.save();
  ctx.strokeStyle = '#b8261f';
  ctx.lineWidth = 7 * k;
  ctx.lineCap = 'round';
  const mx = (pivot.x + ring.x) / 2;
  const my = (pivot.y + ring.y) / 2;
  ctx.beginPath();
  ctx.moveTo(ring.x - 5 * k, ring.y);
  ctx.quadraticCurveTo(mx - 14 * k, my, pivot.x, pivot.y);
  ctx.quadraticCurveTo(mx + 14 * k, my, ring.x + 5 * k, ring.y);
  ctx.stroke();
  ctx.restore();
  for (const s of [-1, 1] as const) {
    const bow = spline([pt(0, 2), pt(s * 24, -16), pt(s * 28, 8), pt(0, 2)], 5).map((p) => pt(pivot.x + p.x * k, pivot.y + p.y * k));
    path(ctx, bow);
    ctx.fillStyle = '#c8322b';
    ctx.fill();
    inkLine(ctx, [...bow, bow[0]!], 2.4, 1, boil);
  }
}

/** A four-point twinkle. */
function twinkle(ctx: CanvasRenderingContext2D, at: Pt, r: number, alpha: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#fffbe0';
  ctx.translate(at.x, at.y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 === 0 ? r : r * 0.2;
    ctx.lineTo(Math.cos((i * Math.PI) / 4) * rr, Math.sin((i * Math.PI) / 4) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * The ornament at `s` (the fish's place on screen), hanging by its ribbon from `pivot` (null: no ribbon, he holds
 * it). `layer` is a scratch canvas the size of the frame.
 */
export function drawOrnament(ctx: CanvasRenderingContext2D, layer: CanvasRenderingContext2D, s: FishSpot, pivot: Pt | null, face: FishFace, boil: number, glint: number): void {
  if (s.width <= 4) return;
  const k = s.width / ORNAMENT.width;
  const cap = spotToWorld(s, ORNAMENT.cap);
  const ring = spotToWorld(s, { x: ORNAMENT.cap.x, y: ORNAMENT.cap.y - (41 * CAP_SCALE * k) / (s.width / 1000) });
  if (pivot) drawRibbon(ctx, pivot, ring, k, boil);
  layer.save();
  layer.setTransform(1, 0, 0, 1, 0, 0);
  layer.clearRect(0, 0, W, H);
  drawGoldfish(layer, { ...s, alpha: 1, glow: 0 }, face, FROZEN_T, boil);
  glaze(layer, s);
  layer.restore();
  ctx.drawImage(layer.canvas, 0, 0);
  drawCap(ctx, cap, s.rot, k * CAP_SCALE, boil);
  twinkle(ctx, spotToWorld(s, pt(-20, -110)), 30 * k, glint);
  twinkle(ctx, spotToWorld(s, pt(430, -40)), 22 * k, 1 - glint);
  twinkle(ctx, spotToWorld(s, pt(120, 150)), 16 * k, glint * 0.8);
}
