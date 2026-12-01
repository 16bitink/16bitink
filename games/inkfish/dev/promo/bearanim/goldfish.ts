import { LOOP_S } from '../bearfish/story';
import { clipped, dab, fill, inkLine, softLine } from './brush';
import { bandLoop, pt, spline, type Pt } from './geom';
import { EYE_FAR, EYE_NEAR, EYE_R, FISH_UNITS, MOUTH_AT, type FishFace } from './fishFace';
import { BODY_C, BODY_LEN, FINS, FISH_PX, parts, type FinPart, type FishPart } from './parts';

export type { FishFaceKey } from './fishFace';

/**
 * The golden fish, the hero, as a cut-out rig of painted parts generated in #174's style (parts.ts): a slender gold
 * body, the veil tail, the dorsal fin, the pectoral fin, the pelvic and anal veils and a little crown, each attached
 * at its root. The veils flow: each is sliced into thin strips shifted by a travelling wave (a mesh-like warp) that
 * grows towards the tip, and sways a little about its root. The face (eyes with lids, brows, a mouth that talks)
 * is drawn in code on the body's blank face. Fish units: 1000 nose to tail, facing left, the body's middle at 0,0.
 */

export interface FishPlace {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly rot: number;
  readonly alpha: number;
  readonly glow: number;
}

/** Waves run out along the fins, 1.5 a second (a whole number a loop). */
const wave = (t: number, s: number): number => Math.sin((2 * Math.PI * 27 * t) / LOOP_S - s * 5.2);
const sway = (t: number, phase: number): number => Math.sin((2 * Math.PI * 9 * t) / LOOP_S + phase);

/** How each veil flows: along x (out to the right of its root) or down y, how far its tip swings, its phase. */
const FLOW: Readonly<Record<Exclude<FishPart, 'body' | 'crown'>, { readonly axis: 'x' | 'y'; readonly amp: number; readonly phase: number; readonly swing: number }>> = {
  tail: { axis: 'x', amp: 34, phase: 0.4, swing: 0.07 },
  dorsal: { axis: 'x', amp: 22, phase: 1.7, swing: 0.06 },
  pectoral: { axis: 'x', amp: 14, phase: 3.1, swing: 0.22 },
  pelvic: { axis: 'y', amp: 22, phase: 2.3, swing: 0.1 },
  anal: { axis: 'x', amp: 24, phase: 4.4, swing: 0.08 },
};

const STRIP = 4;

/** Draws a veil part (in its own px, root at 0,0 already applied) as strips shifted by the travelling wave. */
function warped(ctx: CanvasRenderingContext2D, img: HTMLImageElement, root: Pt, axis: 'x' | 'y', amp: number, t: number, phase: number): void {
  const len = axis === 'x' ? img.width - root.x : img.height - root.y;
  const n = axis === 'x' ? img.width : img.height;
  for (let i = 0; i < n; i += STRIP) {
    const s = Math.max(0, (i - (axis === 'x' ? root.x : root.y)) / len);
    const d = amp * s ** 1.25 * wave(t, s + phase * 0.3);
    if (axis === 'x') ctx.drawImage(img, i, 0, STRIP + 1, img.height, i - root.x, d - root.y, STRIP + 1, img.height);
    else ctx.drawImage(img, 0, i, img.width, STRIP + 1, d - root.x, i - root.y, img.width, STRIP + 1);
  }
}

function fin(ctx: CanvasRenderingContext2D, key: Exclude<FishPart, 'body' | 'crown'>, t: number, alpha = 1): void {
  const f: FinPart = FINS[key];
  const fl = FLOW[key];
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(f.at.x, f.at.y);
  ctx.rotate(f.rot + fl.swing * sway(t, fl.phase));
  ctx.scale(FISH_PX * f.k, FISH_PX * f.k);
  warped(ctx, parts().img[key], f.root, fl.axis, fl.amp / (FISH_PX * f.k) * 0.5, t, fl.phase);
  ctx.restore();
}

function crown(ctx: CanvasRenderingContext2D): void {
  const f = FINS.crown;
  const img = parts().img.crown;
  ctx.save();
  ctx.translate(f.at.x, f.at.y);
  ctx.rotate(f.rot);
  ctx.scale(FISH_PX * f.k, FISH_PX * f.k);
  ctx.drawImage(img, -f.root.x, -f.root.y);
  ctx.restore();
}

function body(ctx: CanvasRenderingContext2D): void {
  const img = parts().img.body;
  ctx.save();
  ctx.scale(FISH_PX * BODY_LEN, FISH_PX);
  ctx.drawImage(img, -BODY_C.x, -BODY_C.y);
  ctx.restore();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number): void {
  if (r <= 0 || a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y);
  ctx.fillStyle = '#fffbe0';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 === 0 ? r : r * 0.22;
    ctx.lineTo(Math.cos((i * Math.PI) / 4 - Math.PI / 2) * rr, Math.sin((i * Math.PI) / 4 - Math.PI / 2) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,120,20,0.8)';
  ctx.lineWidth = r * 0.07;
  ctx.stroke();
  ctx.restore();
}

function fishEye(ctx: CanvasRenderingContext2D, c: Pt, rx: number, ry: number, f: FishFace, shut: number, boil: number, seed: number): void {
  if (shut > 0.5) {
    // a happy closed eye: an arc with lashes
    const arc = spline([pt(c.x - rx * 0.9, c.y + 6), pt(c.x, c.y - ry * 0.45), pt(c.x + rx * 0.9, c.y + 6)], 8);
    inkLine(ctx, arc, 5, 1, boil);
    return;
  }
  const n = 30;
  const white = Array.from({ length: n }, (_, i) => pt(c.x + Math.cos((i / n) * Math.PI * 2) * rx, c.y + Math.sin((i / n) * Math.PI * 2) * ry));
  fill(ctx, white, '#fffef8');
  const pr = Math.min(rx, ry) * 0.6 / f.eyeOpen ** 1.2;
  const p = pt(c.x + f.lookX * (rx - pr - 4), c.y + f.lookY * (ry - pr - 4));
  clipped(ctx, white, () => {
    dab(ctx, c.x, c.y - ry, ry * 1.2, '200,190,170', 0.5);
    ctx.fillStyle = '#5a3412';
    ctx.beginPath();
    ctx.arc(p.x, p.y, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#120c08';
    ctx.beginPath();
    ctx.arc(p.x, p.y, pr * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x - pr * 0.35, p.y - pr * 0.38, pr * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x + pr * 0.38, p.y + pr * 0.32, pr * 0.14, 0, Math.PI * 2);
    ctx.fill();
    const lid = Math.max(f.lid, shut * 2);
    if (lid > 0.01) {
      const ey = c.y - ry + 2 * ry * Math.min(1, lid);
      fill(ctx, [pt(c.x - rx - 4, c.y - ry - 6), pt(c.x + rx + 4, c.y - ry - 6), pt(c.x + rx + 4, ey), pt(c.x, ey + 8), pt(c.x - rx - 4, ey)], '#f2b437');
      inkLine(ctx, spline([pt(c.x - rx, ey - 1), pt(c.x, ey + 8), pt(c.x + rx, ey - 1)], 6), 4, 1, boil);
    }
  });
  inkLine(ctx, [...white, white[0]!], 3.4, 1, boil + seed);
}

function fishBrow(ctx: CanvasRenderingContext2D, c: Pt, rx: number, ry: number, f: FishFace, inner: 1 | -1, boil: number): void {
  const y = c.y - ry - 26 - 30 * f.brow;
  const inX = c.x + inner * rx * 0.9;
  const outX = c.x - inner * rx * 0.9;
  const line = spline([pt(outX, y - f.browTilt * 12 + 8), pt(c.x, y - 8), pt(inX, y + f.browTilt * 18)], 6);
  fill(ctx, bandLoop(line, (u) => 6 + 9 * Math.sin(Math.PI * (0.2 + 0.7 * u)), 4), '#6a3208');
}

function fishMouth(ctx: CanvasRenderingContext2D, f: FishFace, boil: number): void {
  const c = MOUTH_AT;
  const open = f.mouth;
  if (open > 0.05) {
    const rx = 34 + 22 * (1 - f.round) + 16 * open;
    const ry = 22 + 78 * open;
    const hole = Array.from({ length: 24 }, (_, i) => pt(c.x + Math.cos((i / 24) * Math.PI * 2) * rx, c.y + 8 + Math.sin((i / 24) * Math.PI * 2) * ry * (i < 12 ? 1 : 0.7)));
    fill(ctx, hole, '#f08a5a');
    const inner = hole.map((p) => pt(c.x + (p.x - c.x) * 0.78, c.y + 8 + (p.y - c.y - 8) * 0.8));
    fill(ctx, inner, '#6a1a14');
    clipped(ctx, inner, () => {
      ctx.fillStyle = '#ee8a8a';
      ctx.beginPath();
      ctx.ellipse(c.x + 4, c.y + 8 + ry * 0.72, rx * 0.6, ry * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    inkLine(ctx, [...hole, hole[0]!], 3.2, 1, boil);
    inkLine(ctx, [...inner, inner[0]!], 1.6, 0.6, boil);
    return;
  }
  const w = 34;
  const pts = Array.from({ length: 11 }, (_, i) => {
    const u = i / 10 - 0.5;
    return pt(c.x + u * 2 * w, c.y + 10 + f.smile * 22 * (1 - 4 * u * u) + f.wavy * 7 * Math.sin(u * Math.PI * 4));
  });
  softLine(ctx, pts.map((p) => pt(p.x, p.y + 4)), 16, '#f0905a', 0.5, 2);
  inkLine(ctx, pts, 4.4, 1, boil);
}

/** Draws the golden fish at a place, with a face, at time t. */
export function drawGoldfish(ctx: CanvasRenderingContext2D, s: FishPlace, f: FishFace, t: number, boil: number): void {
  if (s.alpha <= 0.01 || s.width <= 1) return;
  const k = s.width / FISH_UNITS;
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha *= s.alpha;
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);
  ctx.scale(k, k);
  if (s.glow > 0) {
    const g = ctx.createRadialGradient(-60, 0, 40, -60, 0, 640);
    g.addColorStop(0, `rgba(255,232,140,${0.5 * s.glow})`);
    g.addColorStop(0.45, `rgba(255,220,120,${0.2 * s.glow})`);
    g.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-700, -640, 1400, 1280);
  }
  // the veils behind the body, then the body, the near pectoral fin and the crown
  fin(ctx, 'dorsal', t);
  fin(ctx, 'anal', t);
  fin(ctx, 'pelvic', t);
  fin(ctx, 'tail', t);
  body(ctx);
  fin(ctx, 'pectoral', t);
  // the face
  const shut = f.closed;
  fishEye(ctx, EYE_FAR, EYE_R * 0.78 * f.eyeOpen, EYE_R * 1.02 * f.eyeOpen, { ...f, lid: f.lid }, Math.max(shut, f.wink), boil, 409);
  fishEye(ctx, EYE_NEAR, EYE_R * 0.95 * f.eyeOpen, EYE_R * 1.1 * f.eyeOpen, f, shut, boil, 410);
  fishBrow(ctx, EYE_FAR, EYE_R * 0.78, EYE_R * 1.02 * f.eyeOpen, f, 1, boil);
  fishBrow(ctx, EYE_NEAR, EYE_R * 0.95, EYE_R * 1.1 * f.eyeOpen, f, -1, boil);
  fishMouth(ctx, f, boil);
  crown(ctx);
  const tw = 0.6 + 0.4 * Math.sin((2 * Math.PI * 12 * t) / LOOP_S);
  star(ctx, -120, -250, (30 + 22 * f.sparkle) * tw, 0.9);
  star(ctx, -40, -200, (12 + 9 * f.sparkle) * (1.4 - tw), 0.8);
  ctx.restore();
}
