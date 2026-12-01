import { INK, type Pt } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { type Brush, blit, bucketFor, columnWash, contour, dab, frames, lazily, px, softLine } from '../seal/art/paint';
import {
  ANAL_ROOT, BELLY_KEEL, BODY, BODY_BOX, bellyAt, DORSAL_ROOT, EYE, EYE_R, FACE_X, GILL, LEN, MOUTH, PEC_ROOT, PLATE_R, TAIL_ROOT, TOP_KEEL, topAt,
} from './boxShape';

/**
 * The painted yellow boxfish: the carapace baked per line-boil frame (a lit
 * top face, a bright yellow flank and a shaded underside split by hard keels,
 * a darker blunt front face, the hexagonal plates each with a black-ringed
 * white spot, a sheen, the gill slit, the puckered mouth shut), then the fins
 * (tiny, buzzing) and the eye live.
 */

const PLATE_INK = '#7a4f08';
const SPOT_RING = '#17120a';
const SPOT_WHITE = '#fbf8ee';
const FIN = '247,214,84';
const FIN_RAY = 'rgba(150,104,14,0.75)';

function paintPlates(k: Brush): void {
  const { pen } = k;
  const r = PLATE_R;
  let row = 0;
  for (let y = -130; y < 130; y += r * 1.5, row++) {
    for (let x = -120 + (row % 2) * r * 0.87; x < 215; x += r * 1.74) {
      const hex = Array.from({ length: 7 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        return { x: x + Math.cos(a) * r * 0.97, y: y + Math.sin(a) * r * 0.97 };
      });
      // Each plate a little domed: lit in the middle, its seams a fine warm ink.
      dab(k.ctx, x - 2, y - 3, r * 0.75, '255,246,176', 0.2);
      pen.hair(hex, px(k, 1.1), PLATE_INK, 0.5);
      if (Math.hypot(x - EYE.x, y - EYE.y) < EYE_R + 14 || Math.hypot(x - MOUTH.x, y - MOUTH.y) < 22) continue;
      // The spots on the top and bottom faces are seen edge-on, foreshortened.
      const depth = (y - topAt(x)) / Math.max(1, bellyAt(x) - topAt(x));
      const flat = depth < TOP_KEEL || depth > BELLY_KEEL ? 0.55 : 1;
      const ring = 6.4 * (0.9 + 0.2 * pen.rng());
      k.ctx.fillStyle = SPOT_RING;
      k.ctx.beginPath();
      k.ctx.ellipse(x, y, ring, ring * flat, 0, 0, Math.PI * 2);
      k.ctx.fill();
      k.ctx.fillStyle = SPOT_WHITE;
      k.ctx.beginPath();
      k.ctx.ellipse(x + 0.3, y - 0.3, ring * 0.64, ring * 0.64 * flat, 0, 0, Math.PI * 2);
      k.ctx.fill();
    }
  }
}

function paintBody(k: Brush): void {
  const { ctx, pen } = k;
  pen.clipped(BODY, () => {
    // The box's three faces: the lit top, the flank, the shaded underside, the keels between them hard.
    columnWash(ctx, -128, 216, 2, topAt, bellyAt, () => [
      [0, '#fff3a8'], [TOP_KEEL - 0.015, '#fbe372'], [TOP_KEEL + 0.015, '#f4c81e'], [0.45, '#f8d42a'], [BELLY_KEEL - 0.03, '#e0aa12'],
      [BELLY_KEEL + 0.01, '#ad7b0e'], [1, '#8a610b'],
    ], 40);
    // The blunt front face, turned from the light.
    const face = ctx.createLinearGradient(FACE_X - 8, 0, 204, 0);
    face.addColorStop(0, 'rgba(176,112,8,0)');
    face.addColorStop(0.35, 'rgba(176,112,8,0.26)');
    face.addColorStop(1, 'rgba(150,90,6,0.36)');
    ctx.fillStyle = face;
    ctx.fillRect(FACE_X - 8, -130, 60, 260);
    paintPlates(k);
    // The keels: a dark crease with a lit lip over it; the front face's edge.
    const keel = (v: number): Pt[] => contour(topAt, bellyAt, v, 176, -66, 4);
    softLine(ctx, keel(TOP_KEEL).map((p) => ({ x: p.x, y: p.y - 3 })), 6, '#fffbe0', 0.5, 4);
    pen.hair(keel(TOP_KEEL), px(k, 1.5), '#6b4206', 0.75);
    softLine(ctx, keel(BELLY_KEEL).map((p) => ({ x: p.x, y: p.y + 4 })), 10, '#4a2e04', 0.3, 4);
    pen.hair(keel(BELLY_KEEL), px(k, 1.5), '#6b4206', 0.7);
    const edge = [{ x: FACE_X - 2, y: topAt(FACE_X) + 12 }, { x: FACE_X + 14, y: -20 }, { x: FACE_X + 16, y: 30 }, { x: FACE_X + 4, y: bellyAt(FACE_X) - 12 }];
    pen.hair(edge, px(k, 1.3), '#6b4206', 0.55);
    // A sheen along the upper flank, a warm glow on the cheek.
    softLine(ctx, contour(topAt, bellyAt, 0.28, 150, -40, 6), 20, '#fffbe6', 0.16, 6);
    dab(ctx, 120, 10, 40, '255,236,150', 0.16);
  });
  softLine(ctx, GILL.map((p) => ({ x: p.x - 4, y: p.y })), 8, '#5a3a06', 0.25, 4);
  pen.stroke(GILL, px(k, 1.3), INK, 0.6, false);
  pen.stroke([...BODY, BODY[0]!], px(k, 2.6), INK, 1, true);
  // The small puckered mouth, pursed shut: a lip pad with the closed line across it.
  const { x, y } = MOUTH;
  const lip = ctx.createRadialGradient(x + 2, y - 3, 1, x, y, 10);
  lip.addColorStop(0, '#f7cf7a');
  lip.addColorStop(1, '#cf8a3a');
  ctx.fillStyle = lip;
  ctx.beginPath();
  ctx.ellipse(x - 1, y, 6.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = px(k, 1.6);
  ctx.strokeStyle = INK;
  ctx.stroke();
  pen.stroke([{ x: x + 5.5, y: y + 0.5 }, { x: x, y: y + 1.5 }, { x: x - 4.5, y: y + 0.8 }], px(k, 1.7), INK, 1, false);
}

const bodies = lazily((b) => frames(BODY_BOX, b, 52817, paintBody));

/** Where and how the boxfish is drawn: screen centre, length in screen px, facing, nose-up tilt, squash and stretch. */
export interface BoxPose {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly facing: 1 | -1;
  readonly tilt: number;
  readonly squash: number;
  readonly stretch: number;
}

export interface BoxLook {
  /** The fins' buzz, radians (a whole number of turns round the loop). */
  readonly buzz: number;
  /** How hard they buzz, 0 .. 1. */
  readonly frantic: number;
  /** The tail's swing, radians. */
  readonly tail: number;
  /** Eyes wide in alarm, 0 .. 1. */
  readonly wide: number;
}

/** A translucent fan of rays from `root`, pointing `a` (radians), `len` long, spreading `spread` either side, its root `base` wide. */
function fan(ctx: CanvasRenderingContext2D, root: Pt, a: number, len: number, spread: number, base: number, rays: number, lw: number): void {
  const edge = Array.from({ length: 13 }, (_, i) => {
    const th = -spread + (2 * spread * i) / 12;
    const l = len * (0.8 + 0.2 * Math.cos((th / spread) * (Math.PI / 2)));
    return { x: root.x + Math.cos(a + th) * l, y: root.y + Math.sin(a + th) * l };
  });
  const n = { x: -Math.sin(a), y: Math.cos(a) };
  const b0 = { x: root.x - n.x * base, y: root.y - n.y * base };
  const b1 = { x: root.x + n.x * base, y: root.y + n.y * base };
  const g = ctx.createRadialGradient(root.x, root.y, 0, root.x, root.y, len);
  g.addColorStop(0, `rgba(${FIN},0.92)`);
  g.addColorStop(1, `rgba(${FIN},0.5)`);
  ctx.beginPath();
  ctx.moveTo(b0.x, b0.y);
  edge.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(b1.x, b1.y);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = FIN_RAY;
  ctx.lineWidth = 1 * lw;
  for (let i = 0; i < rays; i++) {
    const p = edge[Math.round(((i + 0.5) / rays) * 12)]!;
    const from = { x: root.x + (b0.x - root.x) * (1 - (2 * (i + 0.5)) / rays), y: root.y + (b0.y - root.y) * (1 - (2 * (i + 0.5)) / rays) };
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1.4 * lw;
  ctx.beginPath();
  ctx.moveTo(b0.x, b0.y);
  edge.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(b1.x, b1.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawFinsBehind(ctx: CanvasRenderingContext2D, look: BoxLook, lw: number): void {
  const buzz = Math.sin(look.buzz) * (0.22 + 0.2 * look.frantic);
  fan(ctx, TAIL_ROOT, Math.PI + look.tail, 84, 0.62, 14, 9, lw);
  fan(ctx, DORSAL_ROOT, -2.2 + buzz, 46, 0.4, 12, 5, lw);
  fan(ctx, ANAL_ROOT, 2.2 - buzz, 44, 0.4, 12, 5, lw);
}

/** The eye: a ringed socket, a dark iris with a gold rim, a round pupil, a catchlight, the upper lid over its top. */
function drawEye(ctx: CanvasRenderingContext2D, wide: number, lw: number): void {
  const r = EYE_R * (1 + 0.12 * wide);
  const { x, y } = EYE;
  ctx.save();
  const socket = ctx.createRadialGradient(x, y, r * 0.95, x, y, r * 1.6);
  socket.addColorStop(0, 'rgba(90,54,4,0.55)');
  socket.addColorStop(1, 'rgba(90,54,4,0)');
  ctx.fillStyle = socket;
  ctx.fillRect(x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  const iris = ctx.createRadialGradient(x + 1, y + 2, r * 0.2, x, y, r);
  iris.addColorStop(0, '#3b4a52');
  iris.addColorStop(0.72, '#1f2a30');
  iris.addColorStop(0.86, '#b8902c');
  iris.addColorStop(1, '#5a4208');
  ctx.fillStyle = iris;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#05070a';
  ctx.beginPath();
  ctx.arc(x + 1.2, y + 0.8, r * (0.5 - 0.12 * wide), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.32, y - r * 0.34, r * 0.24, r * 0.17, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(x - r * 0.38, y + r * 0.42, r * 0.08, 0, Math.PI * 2);
  ctx.fill();
  // The upper lid: the carapace's yellow skin over the top of the eye, raised in alarm.
  const lid = r * (0.42 - 0.3 * wide);
  ctx.fillStyle = '#e9b81c';
  ctx.beginPath();
  ctx.ellipse(x, y - r - r * 0.55 + lid, r * 1.3, r * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7 * lw;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5 * lw;
  ctx.beginPath();
  ctx.ellipse(x, y - r - r * 0.55 + lid, r * 1.3, r * 0.75, 0, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();
  if (wide > 0.01) {
    // The brow lifts in alarm.
    ctx.globalAlpha = Math.min(1, wide * 2);
    ctx.lineWidth = 2.4 * lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y + 2, r * 1.5, -Math.PI * 0.8, -Math.PI * 0.25);
    ctx.stroke();
  }
  ctx.restore();
}

function enter(ctx: CanvasRenderingContext2D, p: BoxPose): number {
  const u = p.length / LEN;
  ctx.translate(p.x, p.y);
  ctx.scale(p.facing, 1);
  ctx.rotate(-p.tilt);
  ctx.scale(u * p.stretch, u * p.squash);
  return u * Math.max(p.stretch, p.squash);
}

/** A point of the boxfish (local units) on screen. */
export function boxPoint(p: BoxPose, q: Pt): Pt {
  const u = p.length / LEN;
  const lx = q.x * u * p.stretch;
  const ly = q.y * u * p.squash;
  const c = Math.cos(-p.tilt);
  const s = Math.sin(-p.tilt);
  return { x: p.x + p.facing * (lx * c - ly * s), y: p.y + lx * s + ly * c };
}

/** Bakes the size the short opens at. */
export function prepareBox(pxPerUnit: number): void {
  bodies(bucketFor(pxPerUnit));
}

export function drawBoxfish(ctx: CanvasRenderingContext2D, p: BoxPose, look: BoxLook, boil: number): void {
  ctx.save();
  const scale = enter(ctx, p);
  const lw = 1 / scale;
  const bucket = bucketFor(scale);
  const f = ((boil % BOIL_FRAMES) + BOIL_FRAMES) % BOIL_FRAMES;
  ctx.lineJoin = 'round';
  drawFinsBehind(ctx, look, lw);
  blit(ctx, bodies(bucket)[f]!, BODY_BOX, bucket.res);
  // The pectoral, a small fan behind the gill, buzzing.
  fan(ctx, PEC_ROOT, -2.75 + Math.sin(look.buzz + 1) * (0.3 + 0.2 * look.frantic), 30, 0.55, 6, 6, lw);
  drawEye(ctx, look.wide, lw);
  ctx.restore();
}
