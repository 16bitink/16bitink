import { pathOf, type Pt } from '../../../../src/art/pen';
import { eelProfile } from '../../eelescape/eelArt';
import { alongTrack, lerpPt, trackAt, tube } from '../../eelescape/geom';
import { drawWater, mixRgb, type Rgb } from '../../eelescape/water';
import { makeSkeleton } from '../../eelescape/xray';
import { STOMACH, X_EEL_HALF, X_EEL_LEN, X_GILL_S, X_GULLET_S, X_THROAT_S, X_TRACK } from '../../eelescape/xshape';
import { ramp } from '../../short';
import { H, W } from '../contract';
import { AT, type Look, stretched, theSheet } from './riverWide';

/**
 * The X-ray, wide: the dark sleeper a glowing skeleton on blue-black, the
 * eel a bright line in its stomach that backs up, tail first, feels about
 * in the throat and finds the gap under the gill cover.
 */

export { X_EEL_LEN, X_GILL_S, X_GULLET_S, X_THROAT_S };

const COOL: readonly [Rgb, Rgb, Rgb] = [[14, 44, 78], [6, 20, 42], [2, 6, 16]];
const WARM: readonly [Rgb, Rgb, Rgb] = [[66, 26, 74], [28, 10, 44], [8, 3, 16]];
/** Where eelescape/xray.ts bakes its skeleton, world px. */
const BOX = { x: 60, y: 560, w: 1000, h: 420 } as const;

let bones: HTMLCanvasElement[] | undefined;

export interface XrayPose {
  /** How far along its path the eel's tail is (X_EEL_LEN: curled up in the stomach). */
  readonly tail: number;
  /** 0 .. 1 how brightly the eel glows. */
  readonly eel: number;
  /** 0 .. 1 how warm and tense the picture is. */
  readonly drama: number;
  /** 0 .. 1 the gill slit lit up as the way out. */
  readonly gap: number;
  /** How hard it wriggles, 0 .. 1. */
  readonly wriggle: number;
}

/** A point on the eel's path, world px. */
export const pathPoint = (s: number): Pt => trackAt(X_TRACK, s).p;

export function drawXrayWide(ctx: CanvasRenderingContext2D, v: Look, p: XrayPose, t: number): void {
  bones ??= makeSkeleton();
  const boil = Math.floor(t * 8) % bones.length;
  const tone = (i: 0 | 1 | 2): Rgb => mixRgb(COOL[i], WARM[i], p.drama);
  stretched(ctx, () => drawWater(ctx, theSheet(), tone(0), tone(1), tone(2)));
  const halo = ctx.createRadialGradient(AT.x, AT.y, 60, AT.x, AT.y, 900);
  halo.addColorStop(0, p.drama > 0.5 ? 'rgba(190,90,210,0.22)' : 'rgba(80,160,230,0.24)');
  halo.addColorStop(1, 'rgba(80,160,230,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);
  drawGrid(ctx);
  ctx.save();
  ctx.translate(AT.x, AT.y);
  ctx.scale(v.zoom, v.zoom);
  ctx.translate(-v.x, -v.y);
  drawStomach(ctx, t, p.drama);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.95;
  ctx.drawImage(bones[boil]!, BOX.x, BOX.y, BOX.w, BOX.h);
  ctx.globalAlpha = 0.4;
  ctx.drawImage(bones[boil]!, BOX.x, BOX.y, BOX.w, BOX.h);
  ctx.restore();
  if (p.gap > 0) drawGap(ctx, t, p.gap);
  const spine = alongTrack(X_TRACK, p.tail - X_EEL_LEN, p.tail, 52, (s, f) => (1.2 + 4.2 * p.wriggle * f) * Math.sin(s / 14 + t * 13));
  drawXEel(ctx, spine, p.eel);
  ctx.restore();
}

/** The monitor's faint grid and scan lines. */
function drawGrid(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.fillStyle = 'rgba(150,200,255,0.05)';
  for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
  ctx.strokeStyle = 'rgba(150,210,255,0.11)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 330; x < W; x += 130) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = 20; y < H; y += 130) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawStomach(ctx: CanvasRenderingContext2D, t: number, drama: number): void {
  const k = 1 + 0.025 * Math.sin(t * 5);
  ctx.save();
  ctx.translate(STOMACH.x, STOMACH.y);
  ctx.scale(k, k);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, STOMACH.rx);
  g.addColorStop(0, `rgba(255,140,90,${0.34 + 0.12 * drama})`);
  g.addColorStop(1, 'rgba(255,90,80,0.06)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, STOMACH.rx, STOMACH.ry, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = 'rgba(255,186,140,0.8)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

/** The way out, shining at the edge of the gill cover. */
function drawGap(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const p = pathPoint(X_GILL_S);
  const r = 62 + 7 * Math.sin(t * 7);
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  g.addColorStop(0, `rgba(255,240,150,${0.85 * a})`);
  g.addColorStop(0.4, `rgba(255,214,80,${0.4 * a})`);
  g.addColorStop(1, 'rgba(255,214,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
}

function drawXEel(ctx: CanvasRenderingContext2D, spine: readonly Pt[], glow: number): void {
  const body = tube(spine, (f) => X_EEL_HALF * 1.25 * eelProfile(f));
  const shape = [...body.left, ...[...body.right].reverse()];
  ctx.save();
  ctx.shadowColor = `rgba(255,236,150,${0.95 * glow})`;
  ctx.shadowBlur = 60;
  pathOf(ctx, shape);
  ctx.fillStyle = glow > 0.5 ? '#fff3b0' : '#eaf6ff';
  ctx.fill();
  ctx.fill();
  ctx.restore();
  // Its backbone, and its eye.
  ctx.strokeStyle = 'rgba(140,90,30,0.7)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  spine.slice(3, -3).forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  const eye = lerpPt(spine[1]!, body.left[1]!, 0.35);
  ctx.fillStyle = '#27445e';
  ctx.beginPath();
  ctx.arc(eye.x, eye.y, 2.8, 0, Math.PI * 2);
  ctx.fill();
}

/** The scan bar coming down the frame at `y`. */
export function drawScan(ctx: CanvasRenderingContext2D, y: number): void {
  const g = ctx.createLinearGradient(0, y - 200, 0, y);
  g.addColorStop(0, 'rgba(120,230,255,0)');
  g.addColorStop(1, 'rgba(120,230,255,0.4)');
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, y - 200, W, 200);
  ctx.shadowColor = 'rgba(140,240,255,1)';
  ctx.shadowBlur = 40;
  ctx.fillStyle = '#e8fcff';
  ctx.fillRect(0, y - 5, W, 10);
  ctx.restore();
}

/** Fades a value in over `d` s from `at`. */
export const fadeIn = (t: number, at: number, d = 0.25): number => ramp(t, at, at + d);
