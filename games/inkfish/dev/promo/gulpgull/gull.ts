import { INK, type Pt } from '../../../src/art/pen';
import { feather } from '../pigeons/art/feather';
import { dab, path, smoothLoop, softLine, taper } from '../seal/art/paint';
import { paintHead } from './gullHead';
import { paintGullWing, primaryTips, type GullWing } from './gullWing';

/**
 * The herring gull (Larus argentatus), painted to the bar of the pigeon in
 * ../pigeons/art/pigeon.ts: white body in layered washes (light from above,
 * cool blue-grey shadow beneath, soft breast feathering in thin ink), the
 * head and shut bill in ./gullHead.ts, the wings feather by feather in
 * ./gullWing.ts (gliding: both raised in a shallow M, hands swept back;
 * frame 1: flung up in a V; folded along the back), a short white tail fan
 * and pink webbed feet. Own units: about 110 long bill to tail, facing +x,
 * the body's middle at the origin, y down.
 */

export interface GullLook {
  /** 0 folded .. 1 spread wide. */
  readonly wings: number;
  /** Wing angle offset, radians: the beat. */
  readonly beat: number;
  /** Raised wings' tilt: 0 a glider's shallow V .. 1 flung straight up. */
  readonly raise: number;
  /** The eye wide with alarm, 0 .. 1. */
  readonly alarm: number;
  /** Legs: 0 tucked .. 1 hanging; `kick` swings them, radians. */
  readonly legs: number;
  readonly kick: number;
  /** Legs swung back along the tail (going in head first), 0 .. 1. */
  readonly trail: number;
  /** Screen px per own unit. */
  readonly scale: number;
}

/** Back from the nape over the mantle to the tail's root; under the tail, belly, a deep breast, the front of the neck. */
const TORSO = smoothLoop([
  { x: 27, y: -18.5 }, { x: 12, y: -17.4 }, { x: -6, y: -15.2 }, { x: -22, y: -11.6 }, { x: -36, y: -6.6 }, { x: -43, y: -3.4 }, { x: -42, y: 1.6 }, { x: -30, y: 7.6 },
  { x: -12, y: 11.6 }, { x: 6, y: 13.4 }, { x: 19, y: 10.6 }, { x: 28, y: 3 }, { x: 33, y: -8 },
], 5);
const PINK = '#e8a3a6';
const PINK_DARK = '#c27580';
const PINK_LIT = '#f7c9c9';

function ink(ctx: CanvasRenderingContext2D, w: number, alpha: number): void {
  ctx.strokeStyle = INK;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = w;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

/** A leg from the hip: pink tarsus, its webbed foot (three toes joined by the web, the hind toe a nub). */
function paintLeg(ctx: CanvasRenderingContext2D, hip: Pt, a: number, px: number): void {
  const knee = { x: hip.x + Math.cos(a) * 8, y: hip.y + Math.sin(a) * 8 };
  const ankle = { x: knee.x + Math.cos(a + 0.35) * 12, y: knee.y + Math.sin(a + 0.35) * 12 };
  taper(ctx, [hip, knee, ankle], 3.4, 2.2, PINK_DARK, 1);
  taper(ctx, [{ x: hip.x + 0.5, y: hip.y }, { x: knee.x + 0.5, y: knee.y }, { x: ankle.x + 0.4, y: ankle.y }], 1.1, 0.7, PINK_LIT, 0.85);
  const toeDir = a + 0.35 - 0.9;
  const toes = [-0.4, 0, 0.4].map((d) => ({ x: ankle.x + Math.cos(toeDir + d) * 10.5, y: ankle.y + Math.sin(toeDir + d) * 10.5 }));
  ctx.save();
  ctx.fillStyle = PINK;
  ctx.beginPath();
  ctx.moveTo(ankle.x, ankle.y);
  ctx.lineTo(toes[0]!.x, toes[0]!.y);
  ctx.quadraticCurveTo((ankle.x + 2 * toes[0]!.x + 2 * toes[1]!.x) / 5, (ankle.y + 2 * toes[0]!.y + 2 * toes[1]!.y) / 5, toes[1]!.x, toes[1]!.y);
  ctx.quadraticCurveTo((ankle.x + 2 * toes[1]!.x + 2 * toes[2]!.x) / 5, (ankle.y + 2 * toes[1]!.y + 2 * toes[2]!.y) / 5, toes[2]!.x, toes[2]!.y);
  ctx.closePath();
  ctx.fill();
  ink(ctx, px * 0.9, 0.6);
  ctx.stroke();
  ctx.restore();
  for (const t of toes) taper(ctx, [ankle, t], 1.8, 1, PINK_DARK, 1);
  taper(ctx, [ankle, { x: ankle.x - Math.cos(toeDir) * 3, y: ankle.y - Math.sin(toeDir) * 3 }], 1.5, 0.6, PINK_DARK, 1);
}

/** The short white tail, a slightly spread fan of feathers. */
function paintTail(ctx: CanvasRenderingContext2D, px: number, spread: number): void {
  const root = { x: -34, y: -2.2 };
  const n = 7;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - 3) - Math.abs(a - 3));
  for (const i of order) {
    const v = i / (n - 1) - 0.5;
    const a = Math.PI + 0.04 + v * (0.1 + 0.14 * spread);
    const len = 24 - 4 * Math.abs(v);
    const stops = [[0, '#dfe6ec'], [0.5, '#f4f7f9'], [1, '#ffffff']] as const;
    feather(ctx, root, { x: root.x + Math.cos(a) * len, y: root.y + Math.sin(a) * len }, 7, stops, px);
  }
}

/** White in layered washes: the light from above, cool blue-grey shadow underneath (the sea's colour), a grey mantle line along the back. */
function paintTorso(ctx: CanvasRenderingContext2D, px: number, wings: number): void {
  ctx.save();
  path(ctx, TORSO);
  ctx.clip();
  const g = ctx.createLinearGradient(0, -19, 0, 17);
  g.addColorStop(0, wings < 0.5 ? '#a6b5c3' : '#bfcad5');
  g.addColorStop(0.16, '#e9eef2');
  g.addColorStop(0.34, '#fbfcfd');
  g.addColorStop(0.5, '#eaeff3');
  g.addColorStop(0.7, '#c8d2dc');
  g.addColorStop(0.9, '#9fadbd');
  g.addColorStop(1, '#94a3b4');
  ctx.fillStyle = g;
  ctx.fillRect(-50, -25, 90, 50);
  dab(ctx, 16, -4, 15, '255,255,255', 0.75);
  dab(ctx, -14, 12, 22, '100,122,150', 0.38);
  dab(ctx, 10, 13, 14, '110,130,155', 0.25);
  dab(ctx, 24, 8, 8, '140,156,178', 0.25);
  // Soft breast and flank feathering: short tips in rows that follow the body round, thin and faint.
  ctx.lineWidth = px * 0.75;
  for (let row = 0; row < 5; row++) {
    const y = -6 + row * 4.4;
    for (let i = 0; i < 8 - row; i++) {
      const x = 22 - i * 6.4 - row * 2.2 + (row % 2) * 3;
      const curveY = y + 0.012 * (x - 8) ** 2 * 0.4;
      if ((i * 7 + row * 3) % 5 === 0) continue;
      ctx.strokeStyle = row > 2 ? 'rgba(80,98,122,0.13)' : 'rgba(110,126,148,0.09)';
      ctx.beginPath();
      ctx.moveTo(x + 3, curveY - 0.6);
      ctx.quadraticCurveTo(x, curveY + 1.6, x - 3, curveY - 0.6);
      ctx.stroke();
    }
  }
  softLine(ctx, [{ x: -30, y: 4 }, { x: -12, y: 10 }, { x: 10, y: 11 }], 3, '#8697aa', 0.18, 4);
  ctx.restore();
  ctx.save();
  ink(ctx, px * 1.4, 0.72);
  path(ctx, TORSO);
  ctx.stroke();
  ctx.restore();
}

interface WingPose { readonly angle: number; readonly sweep: number }

const FAR_ROOT: Pt = { x: 14, y: -15 };
const FAR_BACK: Pt = { x: -8, y: -14.6 };
const NEAR_ROOT: Pt = { x: 9, y: -12 };
const NEAR_BACK: Pt = { x: -15, y: -10.6 };

/**
 * The arms, far and near: gliding, both raised in a shallow M over the back
 * (arm up from the shoulder, the hand swept back at the wrist, the tips
 * behind); flung up in a panicked V on frame 1; folded along the back.
 */
function wingPoses(look: GullLook): readonly [WingPose, WingPose] {
  const up = -Math.PI / 2;
  const r = look.raise;
  const far = { angle: up + 0.3 + 0.2 * r + look.beat * 0.8, sweep: 1.25 - 1.0 * r };
  const near = { angle: up + 0.9 - 1.45 * r + look.beat, sweep: 1.95 - 1.75 * r };
  const fold = Math.PI - 0.12;
  const blend = (p: WingPose): WingPose => ({ angle: fold + (p.angle - fold) * look.wings, sweep: p.sweep });
  return [blend(far), blend(near)];
}

function wingsOf(look: GullLook, px: number): readonly [GullWing, GullWing] {
  const [far, near] = wingPoses(look);
  return [
    { root: FAR_ROOT, back: FAR_BACK, ...far, open: look.wings, under: 0, reach: 1, far: true, px },
    { root: NEAR_ROOT, back: NEAR_BACK, ...near, open: look.wings, under: look.wings * look.raise, reach: 1 - 0.4 * look.wings * (1 - look.raise), far: false, px },
  ];
}

/** The gull, in its own units under the current transform. */
export function paintGull(ctx: CanvasRenderingContext2D, look: GullLook): void {
  const px = 1 / look.scale;
  const [far, near] = wingsOf(look, px);
  paintGullWing(ctx, far);
  if (look.legs > 0.02) {
    const a = 1.65 - 0.4 * look.legs + 0.95 * look.trail + 0.45 * Math.sin(look.kick);
    paintLeg(ctx, { x: -6, y: 12 }, a, px);
    paintLeg(ctx, { x: 2, y: 13 }, a - 0.25 + 0.5 * Math.sin(look.kick + 2), px);
  }
  paintTail(ctx, px, look.wings);
  paintTorso(ctx, px, look.wings);
  paintHead(ctx, look.alarm, px);
  paintGullWing(ctx, near);
}

/** The wingtips (the outer primaries' tips), own units, for keeping words clear of them. */
export function wingTips(look: GullLook): readonly Pt[] {
  return wingsOf(look, 1).flatMap((w) => primaryTips(w));
}

/** Where a point of the gull is, for the "!" and the feather. */
export const GULL_AT = { head: { x: 37, y: -26 }, bill: { x: 60, y: -18 }, body: { x: 0, y: 0 }, feet: { x: -4, y: 34 } } as const satisfies Record<string, Pt>;
