import { JAW_ART } from '../heartbeat/boaHead';
import { ramp, window01 } from '../short';
import type { Pt } from '../sprites';
import type { HeadPose } from './pose';
import { BOING_AT, CLONK_FROM, type EyeState, GULP_AT, HOPS, OFF_AT, POP_AT, POP_END } from './story';

/** The boa's live eye (it rolls to follow the armadillo) and its tongue. */

/** Where the eye sits on the head art, and its radius there. */
const EYE = { x: 25.4, y: -5.8, r: 4.3 } as const;

interface Look {
  readonly t: number;
  readonly fwd: number;
  readonly up: number;
}
/** Where it looks, as shares of the eye: out along the snout, and up towards the crown. */
const LOOKS: readonly Look[] = [
  { t: 0, fwd: 0.35, up: 0 }, { t: CLONK_FROM, fwd: 0.4, up: 0 }, { t: OFF_AT, fwd: 0.4, up: 0.1 }, { t: BOING_AT, fwd: 0.4, up: 0.3 }, { t: BOING_AT + 0.12, fwd: 0.2, up: 0.55 },
  { t: BOING_AT + 0.6, fwd: 0.5, up: 0 }, { t: GULP_AT + 1, fwd: 0, up: 0 },
  { t: HOPS[0]!.at, fwd: 0, up: 0 }, { t: HOPS[0]!.at + 0.12, fwd: -0.5, up: 0.3 }, { t: HOPS[0]!.at + 0.9, fwd: -0.5, up: 0.3 }, { t: HOPS[0]!.at + 1.1, fwd: 0.1, up: 0 },
  { t: HOPS[1]!.at, fwd: 0.1, up: 0 }, { t: HOPS[1]!.at + 0.12, fwd: -0.55, up: 0.25 }, { t: POP_AT, fwd: -0.55, up: 0.25 }, { t: POP_END, fwd: 0.35, up: 0 },
];
function lookAt(t: number): Look {
  const i = Math.max(0, LOOKS.findIndex((k) => t < k.t) - 1);
  const [a, b] = t >= POP_END ? [LOOKS[LOOKS.length - 1]!, LOOKS[LOOKS.length - 1]!] : [LOOKS[i]!, LOOKS[i + 1]!];
  const s = a === b ? 0 : ramp(t, a.t, b.t);
  return { t, fwd: a.fwd + (b.fwd - a.fwd) * s, up: a.up + (b.up - a.up) * s };
}

/** Thrown wide: at the jump, at the first boing inside, and through the last ones. */
export const wideAt = (t: number): number => 1 + Math.max(
  0.16 * ramp(t, BOING_AT, BOING_AT + 0.08) * (1 - ramp(t, GULP_AT, GULP_AT + 0.2)),
  0.42 * window01(t, HOPS[0]!.at + 0.02, HOPS[0]!.at + 1.05, 0.1),
  0.3 * ramp(t, HOPS[1]!.at, HOPS[1]!.at + 0.1) * (1 - ramp(t, POP_AT + 0.2, POP_END)),
);

function drawOpenEye(ctx: CanvasRenderingContext2D, t: number): void {
  const r = EYE.r * wideAt(t);
  const look = lookAt(t);
  const p = { x: look.fwd * r * 0.62, y: -look.up * r * 0.62 };
  ctx.fillStyle = '#22140e';
  ctx.beginPath();
  ctx.arc(0, 0, r + 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  const g = ctx.createRadialGradient(p.x * 0.6, p.y * 0.6, 0.3, 0, 0, r * 1.05);
  g.addColorStop(0, '#fbe6a0');
  g.addColorStop(0.55, '#d9a63e');
  g.addColorStop(1, '#6e4a1c');
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.strokeStyle = 'rgba(94,60,20,0.5)';
  ctx.lineWidth = 0.22;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * 1.5, p.y + Math.sin(a) * 1.5);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = '#0e0a08';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 1.05, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(34,20,14,0.45)';
  // The lid, up out of the way when it stares.
  ctx.fillRect(-r, -r, 2 * r, r * 0.42 * Math.max(0, 1 - (wideAt(t) - 1) * 4));
  ctx.restore();
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.arc(p.x * 0.5 + 1.3, p.y * 0.5 - 1.4, 0.85, 0, Math.PI * 2);
  ctx.fill();
}

function drawShutEye(ctx: CanvasRenderingContext2D, happy: boolean): void {
  const r = EYE.r;
  ctx.fillStyle = '#b89a6c';
  ctx.beginPath();
  ctx.ellipse(0, 0, r + 0.5, r + 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22140e';
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-r * 0.85, happy ? 1.4 : -0.6);
  ctx.quadraticCurveTo(0, happy ? -4.2 : 2.6, r * 0.85, happy ? 1.4 : -0.6);
  ctx.stroke();
}

export function drawBoaEye(ctx: CanvasRenderingContext2D, hinge: Pt, tip: Pt, state: EyeState, t: number): void {
  ctx.save();
  ctx.translate(hinge.x, hinge.y);
  ctx.rotate(Math.atan2(tip.y - hinge.y, tip.x - hinge.x));
  const k = Math.hypot(tip.x - hinge.x, tip.y - hinge.y) / JAW_ART;
  ctx.scale(k, -k);
  ctx.translate(EYE.x, EYE.y);
  if (state === 'open') drawOpenEye(ctx, t);
  else drawShutEye(ctx, state === 'happy');
  ctx.restore();
}

/** A dark forked tongue flicking out between the lips. */
export function drawTongue(ctx: CanvasRenderingContext2D, h: HeadPose, out: number): void {
  if (out <= 0) return;
  const at = (f: number, up: number): Pt => ({ x: h.p.x + h.e.x * f + h.up.x * up, y: h.p.y + h.e.y * f + h.up.y * up });
  const reach = 105 * out;
  ctx.save();
  ctx.strokeStyle = '#6a1f2c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 8;
  for (const side of [1, -1]) {
    const [a, b, c, d] = [at(-30, 0), at(reach * 0.62, 4), at(reach * 0.8, 6 * side), at(reach, 22 * side)];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.quadraticCurveTo(c.x, c.y, d.x, d.y);
    ctx.stroke();
    ctx.lineWidth = 6;
  }
  ctx.restore();
}
