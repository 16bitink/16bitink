import { INK, type Pt } from '../../../../src/art/pen';
import { dab, path, smoothLoop, softLine, taper } from '../../seal/art/paint';

/**
 * The barn swallow (Hirundo rustica), side on, painted to the series' bar: a
 * slim body with a small round head and a tiny shut bill; glossy steel-blue
 * back, crown and wings with a sheen; a rusty-red forehead and throat over a
 * dark blue breast band; a pale cream belly; long pointed wings of overlapping
 * primaries; and the deeply forked tail with its long outer streamers. A
 * small dark eye with a lid and a catchlight.
 *
 * Own units: about 100 from the bill's tip to the tail's root, facing +x, the
 * body's middle at the origin, y down. `face` -1 mirrors it to face left.
 */

export interface BirdPose {
  readonly x: number;
  readonly y: number;
  /** Stage px per own unit. */
  readonly k: number;
  /** Radians, the turn of the body (in its own facing). */
  readonly rot: number;
  readonly face: 1 | -1;
  /** Wingbeat phase, radians: sin > 0 wings up. */
  readonly flap: number;
  /** 0 flapping .. 1 wings held up and out (caught). */
  readonly spread: number;
  /** The tail streamers' spread, 0 closed .. 1 fanned. */
  readonly fan: number;
}

export const BIRD_AT = { bill: { x: 56, y: 2 }, eye: { x: 37, y: -6 }, belly: { x: 0, y: 13 }, back: { x: 0, y: -11 }, shoulder: { x: 8, y: -8 } } as const satisfies Record<string, Pt>;

const BODY = smoothLoop([
  { x: 47, y: -2 }, { x: 41, y: -8 }, { x: 33, y: -13 }, { x: 24, y: -13 }, { x: 12, y: -11 }, { x: -4, y: -10 }, { x: -22, y: -7 }, { x: -36, y: -3 },
  { x: -37, y: 3 }, { x: -22, y: 8 }, { x: -2, y: 13 }, { x: 16, y: 12 }, { x: 30, y: 8 }, { x: 42, y: 4 },
], 6);
const BILL: readonly Pt[] = [{ x: 46, y: -2.5 }, { x: 56, y: 1.6 }, { x: 46, y: 4 }];

export function placeBird(ctx: CanvasRenderingContext2D, b: BirdPose): void {
  ctx.translate(b.x, b.y);
  ctx.scale(b.face * b.k, b.k);
  ctx.rotate(b.rot);
}

/** A point of the bird in stage px. */
export function birdPoint(b: BirdPose, q: Pt): Pt {
  const [c, s] = [Math.cos(b.rot), Math.sin(b.rot)];
  const x = q.x * c - q.y * s;
  const y = q.x * s + q.y * c;
  return { x: b.x + b.face * b.k * x, y: b.y + b.k * y };
}

function ink(ctx: CanvasRenderingContext2D, w: number, alpha: number): void {
  ctx.strokeStyle = INK;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = w;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

// ---------------------------------------------------------------- wings

/** The wing's outline with the span along +u (shoulder 0, tip 100) and the chord along +v (back), own units. */
const WING = smoothLoop([
  { x: 0, y: -4 }, { x: 22, y: -6 }, { x: 50, y: -5 }, { x: 78, y: -1 }, { x: 100, y: 5 }, { x: 100, y: 5 }, { x: 80, y: 7 }, { x: 58, y: 9 },
  { x: 36, y: 12 }, { x: 16, y: 14 }, { x: 0, y: 10 },
], 5);

/** How a wing lies: its direction (radians, in the bird's frame: -π/2 straight up) and how long it looks (foreshortened). */
interface WingLie { readonly a: number; readonly len: number }

function wingLie(b: BirdPose, far: boolean): WingLie {
  const e = Math.sin(b.flap) * (1 - b.spread) + 0.92 * b.spread;
  const up = e >= 0;
  const sweep = far ? 0.32 : 0.18;
  const a = up ? -Math.PI / 2 - sweep - 0.2 * (1 - Math.abs(e)) : Math.PI / 2 + sweep + 0.2 * (1 - Math.abs(e));
  const len = 0.74 * Math.max(0.2, Math.abs(e)) + (far ? -0.04 : 0);
  // Held up and out (caught): raised and reaching a little forward, both wings showing.
  const held = -Math.PI / 2 + (far ? 0.12 : 0.5);
  return { a: a + (held - a) * b.spread, len: len + (0.7 - len) * b.spread };
}

function paintWing(ctx: CanvasRenderingContext2D, lie: WingLie, far: boolean, px: number): void {
  ctx.save();
  ctx.translate(BIRD_AT.shoulder.x, BIRD_AT.shoulder.y);
  ctx.rotate(lie.a);
  ctx.scale(lie.len, 1);
  // The rotation puts +u along the wing; the chord must point back (the bird's -x): mirror v when the wing points up.
  if (Math.sin(lie.a) < 0) ctx.scale(1, -1);
  const lw = px / Math.max(0.2, lie.len);
  const g = ctx.createLinearGradient(0, -8, 0, 20);
  g.addColorStop(0, far ? '#0d1533' : '#203f86');
  g.addColorStop(0.45, far ? '#121c3e' : '#172c62');
  g.addColorStop(1, far ? '#0a0f22' : '#0f1a3c');
  ctx.fillStyle = g;
  path(ctx, WING);
  ctx.fill();
  ctx.save();
  path(ctx, WING);
  ctx.clip();
  if (!far) {
    dab(ctx, 20, -2, 26, '120,160,230', 0.45);
    softLine(ctx, [{ x: 4, y: -3 }, { x: 40, y: -5 }, { x: 80, y: 0 }], 4, '#9fc0f0', 0.5, 3);
  }
  // The coverts' rows near the shoulder, then the long primaries and secondaries.
  ctx.strokeStyle = far ? 'rgba(140,160,210,0.25)' : 'rgba(170,196,240,0.42)';
  ctx.lineWidth = lw * 1.1;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(2, 4 + i * 3.5);
    ctx.quadraticCurveTo(14 + i * 4, 2 + i * 3.5, 24 + i * 6, 6 + i * 3.5);
    ctx.stroke();
  }
  ctx.strokeStyle = far ? 'rgba(0,0,0,0.4)' : 'rgba(8,12,30,0.55)';
  for (let i = 0; i < 9; i++) {
    const root = 26 + i * 3;
    ctx.beginPath();
    ctx.moveTo(root, 14 - i * 0.6);
    ctx.lineTo(Math.min(99, 44 + i * 7), 9 - i * 1.1);
    ctx.stroke();
  }
  ctx.restore();
  ink(ctx, lw * 1.8, 0.85);
  path(ctx, WING);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- tail, body, head

function paintTail(ctx: CanvasRenderingContext2D, b: BirdPose, px: number): void {
  const f = 0.15 + 0.6 * b.fan;
  const root = { x: -34, y: 0 };
  const streamers: readonly (readonly Pt[])[] = [
    [root, { x: -60, y: -2 - 6 * f }, { x: -76, y: -5 - 11 * f }, { x: -90, y: -7 - 16 * f }],
    [root, { x: -60, y: 2 + 5 * f }, { x: -76, y: 5 + 9 * f }, { x: -88, y: 7 + 13 * f }],
  ];
  // The short inner feathers: a shallow fork between the streamers.
  ctx.save();
  ctx.fillStyle = '#152551';
  path(ctx, smoothLoop([{ x: -30, y: -4 }, { x: -52, y: -6 - 3 * f }, { x: -47, y: 0 }, { x: -52, y: 6 + 3 * f }, { x: -30, y: 4 }], 4));
  ctx.fill();
  ink(ctx, px * 1.4, 0.75);
  ctx.stroke();
  ctx.restore();
  for (const s of streamers) {
    taper(ctx, s, 5.5, 0.8, '#0b1330', 1);
    taper(ctx, s.slice(0, 3), 3, 1, '#2a4a96', 0.6);
  }
}

function paintBody(ctx: CanvasRenderingContext2D, px: number): void {
  ctx.save();
  path(ctx, BODY);
  ctx.clip();
  // Countershading: steel-blue back to a cream belly.
  const g = ctx.createLinearGradient(0, -14, 0, 14);
  g.addColorStop(0, '#16285c');
  g.addColorStop(0.32, '#25458e');
  g.addColorStop(0.5, '#5a6c94');
  g.addColorStop(0.62, '#eadfca');
  g.addColorStop(1, '#d6c6a6');
  ctx.fillStyle = g;
  ctx.fillRect(-40, -16, 92, 32);
  // Gloss on the back.
  softLine(ctx, [{ x: -24, y: -7 }, { x: -4, y: -9 }, { x: 18, y: -10 }], 3.2, '#8fb2ee', 0.7, 3);
  dab(ctx, 4, -8, 12, '110,150,226', 0.35);
  // The throat and forehead: rusty red; the dark blue breast band under it.
  ctx.fillStyle = '#b0472a';
  path(ctx, smoothLoop([{ x: 44, y: 3 }, { x: 38, y: 0 }, { x: 30, y: 1 }, { x: 24, y: 6 }, { x: 28, y: 10 }, { x: 38, y: 7 }], 4));
  ctx.fill();
  dab(ctx, 36, 4, 7, '210,110,70', 0.5);
  ctx.fillStyle = '#1a2c66';
  path(ctx, smoothLoop([{ x: 25, y: 4 }, { x: 18, y: 7 }, { x: 16, y: 12 }, { x: 22, y: 12 }, { x: 28, y: 9 }], 4));
  ctx.fill();
  ctx.fillStyle = '#a84428';
  path(ctx, smoothLoop([{ x: 46, y: -2 }, { x: 42, y: -6 }, { x: 39, y: -8 }, { x: 41, y: -3 }], 3));
  ctx.fill();
  // Soft feather texture on the belly and flank.
  ctx.strokeStyle = 'rgba(150,120,90,0.35)';
  ctx.lineWidth = px * 0.9;
  for (let i = 0; i < 7; i++) {
    const x = 12 - i * 6;
    ctx.beginPath();
    ctx.arc(x, 7 + (i % 2), 3, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }
  dab(ctx, -6, 10, 12, '120,100,80', 0.2);
  ctx.restore();
}

function paintHead(ctx: CanvasRenderingContext2D, px: number): void {
  const { x, y } = BIRD_AT.eye;
  ctx.save();
  // The dark mask round the eye.
  dab(ctx, x, y, 5, '10,16,40', 0.6);
  ctx.fillStyle = '#0a0a0c';
  ctx.beginPath();
  ctx.arc(x, y, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - 0.7, y - 0.8, 0.75, 0, Math.PI * 2);
  ctx.fill();
  ink(ctx, px * 1.1, 0.6);
  ctx.beginPath();
  ctx.arc(x, y, 2.6, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  // The bill: short, dark, shut.
  ctx.fillStyle = '#16151a';
  path(ctx, BILL);
  ctx.fill();
  ink(ctx, px * 1.2, 0.9);
  path(ctx, BILL);
  ctx.stroke();
  ink(ctx, px * 0.9, 0.7);
  ctx.beginPath();
  ctx.moveTo(46, 1.6);
  ctx.lineTo(55, 1.6);
  ctx.stroke();
  ctx.restore();
}

/** The whole bird in stage space; `zoom` is screen px per stage px. */
export function drawSwallow(ctx: CanvasRenderingContext2D, b: BirdPose, zoom = 1): void {
  const px = 1 / (b.k * zoom);
  ctx.save();
  placeBird(ctx, b);
  paintWing(ctx, wingLie(b, true), true, px);
  paintTail(ctx, b, px);
  paintBody(ctx, px);
  ink(ctx, px * 2, 0.9);
  path(ctx, BODY);
  ctx.stroke();
  paintHead(ctx, px);
  paintWing(ctx, wingLie(b, false), false, px);
  ctx.restore();
}
