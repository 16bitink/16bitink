import { type Pt } from '../../../../src/art/pen';
import { unitPx } from '../../crows/art/ink';

/**
 * A slime-mould tube, painted: a soft yellow glow on the dark ground, a cast
 * shadow, a dark ochre rim (the firm outline), the yellow body, a lighter
 * band and a creamy core towards the light (upper left), and a broken wet
 * highlight. The width pulses along the tube in a wave that runs one way,
 * then back (shuttle streaming), with a slow whole-body contraction on top.
 *
 * Widths are in the caller's units; `dist0` is how far along the network
 * (from Tokyo, or from a fan's root) the line starts, so the pulse runs on
 * from tube to tube.
 */

export const MOULD = {
  glow: '255,206,48',
  rim: '#5e3a02',
  body: '#e0a00c',
  light: '#f6c62a',
  core: '#ffe57a',
  wet: '#fffbea',
  sheet: '246,190,30',
} as const;

const TAU = Math.PI * 2;
/** One shuttle (out and back) every 5.25 s: four in the 21 s loop. */
const SHUTTLE_S = 5.25;
/** The whole body's slower rhythmic squeeze: twelve in the loop. */
const SQUEEZE_S = 1.75;

/** The tube's width factor at `d` px along the network at time t. */
export function pulseAt(d: number, t: number, wave = 46): number {
  const phase = d / wave - 5.5 * Math.sin((TAU * t) / SHUTTLE_S);
  return 1 + 0.17 * Math.sin(phase) + 0.05 * Math.sin((TAU * t) / SQUEEZE_S);
}

export interface TubeStyle {
  readonly alpha?: number;
  readonly glow?: number;
  readonly dist0?: number;
  /** Pulse wavelength (in the caller's units). */
  readonly wave?: number;
  /** Wet highlight and the light bands; off for the finest veins. */
  readonly detail?: boolean;
  /** A width factor per point: the tube swells and narrows along its length. */
  readonly shape?: readonly number[];
}

function lengths(pts: readonly Pt[]): number[] {
  const out = [0];
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y));
  return out;
}

function stroke(ctx: CanvasRenderingContext2D, pts: readonly Pt[], dx = 0, dy = 0): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x + dx, p.y + dy) : ctx.moveTo(p.x + dx, p.y + dy)));
  ctx.stroke();
}

/** Stroke segment by segment so the width can pulse along the line. */
function pulsed(ctx: CanvasRenderingContext2D, pts: readonly Pt[], along: readonly number[], width: (d: number, i: number) => number, dx: number, dy: number): void {
  for (let i = 1; i < pts.length; i++) {
    ctx.lineWidth = width((along[i - 1]! + along[i]!) / 2, i);
    ctx.beginPath();
    ctx.moveTo(pts[i - 1]!.x + dx, pts[i - 1]!.y + dy);
    ctx.lineTo(pts[i]!.x + dx, pts[i]!.y + dy);
    ctx.stroke();
  }
}

export function drawTube(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: number, t: number, style: TubeStyle = {}): void {
  if (pts.length < 2 || w <= 0) return;
  const alpha = style.alpha ?? 1;
  if (alpha <= 0.002) return;
  const along = lengths(pts).map((d) => d + (style.dist0 ?? 0));
  const wave = style.wave ?? 46;
  const shape = style.shape;
  const k = (d: number, i = 0): number => w * pulseAt(d, t, wave) * (shape ? (shape[Math.max(0, i - 1)]! + shape[Math.min(shape.length - 1, i)]!) / 2 : 1);
  const px = unitPx(ctx);
  const detail = style.detail ?? true;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const glow = (style.glow ?? 1) * alpha;
  if (glow > 0) {
    ctx.strokeStyle = `rgba(${MOULD.glow},${0.07 * glow})`;
    ctx.lineWidth = w * 4.2;
    stroke(ctx, pts);
    ctx.strokeStyle = `rgba(${MOULD.glow},${0.13 * glow})`;
    ctx.lineWidth = w * 2.3;
    stroke(ctx, pts);
  }
  ctx.globalAlpha = alpha * 0.4;
  ctx.strokeStyle = '#050402';
  ctx.lineWidth = w * 1.15;
  stroke(ctx, pts, w * 0.18, w * 0.26);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = MOULD.rim;
  pulsed(ctx, pts, along, (d, i) => k(d, i) * 1.1 + 1.4 * px, 0, 0);
  ctx.strokeStyle = MOULD.body;
  pulsed(ctx, pts, along, (d, i) => k(d, i) * 0.92, 0, 0);
  if (detail) {
    const o = -w * 0.1;
    ctx.strokeStyle = MOULD.light;
    pulsed(ctx, pts, along, (d, i) => k(d, i) * 0.62, o, o);
    ctx.strokeStyle = MOULD.core;
    pulsed(ctx, pts, along, (d, i) => k(d, i) * 0.3, o * 1.7, o * 1.7);
    // The wet shine: broken, thin, nearest the light.
    ctx.strokeStyle = MOULD.wet;
    ctx.globalAlpha = alpha * 0.85;
    ctx.lineWidth = Math.max(1.1 * px, w * 0.1);
    ctx.setLineDash([w * 2.6, w * 1.7, w * 0.9, w * 2.2]);
    ctx.lineDashOffset = (style.dist0 ?? 0) * 0.7;
    stroke(ctx, pts, o * 2.6, o * 2.6);
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/** Many thin veins at once (the first web, the fans' reticulum): rim, body and core as three batched paths. */
export function drawVeins(ctx: CanvasRenderingContext2D, links: readonly (readonly Pt[])[], w: number, alpha: number): void {
  if (alpha <= 0.002 || links.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const path = (): void => {
    ctx.beginPath();
    for (const l of links) l.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  };
  path();
  ctx.globalAlpha = alpha * 0.5;
  ctx.strokeStyle = `rgba(${MOULD.glow},0.35)`;
  ctx.lineWidth = w * 3.2;
  ctx.stroke();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = MOULD.rim;
  ctx.lineWidth = w * 1.25;
  ctx.stroke();
  ctx.strokeStyle = MOULD.body;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.strokeStyle = MOULD.core;
  ctx.lineWidth = w * 0.4;
  ctx.stroke();
  ctx.restore();
}
