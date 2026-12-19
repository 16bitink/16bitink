import { OPOSSUM } from '../../../src/art/chapters/barrensCrittersOpossumHead';
import { INK, RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { bakeSprite, drawSprite, type Pt, type Sprite } from '../sprites';
import type { UnderJaw } from './python';
import { toScreen, type View } from './camera';
import { BODY_A, JOINTS, OPOSSUM_BODY, OPOSSUM_LEG, PER_ART } from './opossumArt';
import { alarmAnchor, type OpossumPose, opossumPoint, tailHalf, tailSpine } from './opossumPose';
import { TAIL_LEN } from './story';
import { alarmAt } from './words';

/** Draws the opossum, its bare tail and its "!" (opossumPose.ts has the poses). */

const O = OPOSSUM;

export interface OpossumCast {
  readonly calm: Sprite;
  readonly alarm: Sprite;
  readonly fore: Sprite;
  readonly hind: Sprite;
}

export function bakeOpossum(): OpossumCast {
  return {
    calm: bakeSprite(OPOSSUM_BODY, 'calm', 7, 600),
    alarm: bakeSprite(OPOSSUM_BODY, 'alarm', 7, 600),
    fore: bakeSprite(OPOSSUM_LEG, 'fore', 7, 620),
    hind: bakeSprite(OPOSSUM_LEG, 'hind', 7, 630),
  };
}

export function drawOpossumShadow(ctx: CanvasRenderingContext2D, r: OpossumPose, view: View): void {
  if (r.shadow <= 0) return;
  // On the ground under its feet: a waddle lifts the opossum, never its shadow.
  const p = toScreen(view, opossumPoint({ ...r, bob: 0 }, 400, 150));
  ctx.save();
  ctx.globalAlpha = 0.4 * r.shadow;
  ctx.filter = `blur(${Math.max(1, 14 * view.zoom)}px)`;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(p.x + 10 * view.zoom, p.y, 410 * view.zoom, 36 * view.zoom, -r.tilt * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- the tail

interface TailPoint extends Pt {
  readonly w: number;
  readonly s: number;
}

function tailEdges(scr: readonly TailPoint[]): { l: Pt[]; r: Pt[] } {
  const l: Pt[] = [];
  const r: Pt[] = [];
  scr.forEach((p, i) => {
    const a = scr[Math.max(0, i - 1)]!;
    const b = scr[Math.min(scr.length - 1, i + 1)]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const n = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
    l.push({ x: p.x + n.x * p.w, y: p.y + n.y * p.w });
    r.push({ x: p.x - n.x * p.w, y: p.y - n.y * p.w });
  });
  return { l, r };
}

const trace = (ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void => {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
};

/** The long bare tail: furred dark grey at the root, then scaly, dark paling to pink, ringed with fine scales; inked. */
function drawTail(ctx: CanvasRenderingContext2D, r: OpossumPose, t: number, view: View): void {
  const spine = tailSpine(r, t);
  if (spine.length < 2) return;
  const scr: TailPoint[] = spine.map((p) => ({ ...toScreen(view, p), w: tailHalf(p.s) * view.zoom, s: p.s }));
  const side = tailEdges(scr);
  const outline = [...side.l, ...[...side.r].reverse()];
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  trace(ctx, outline);
  ctx.closePath();
  ctx.fillStyle = O.tail;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Colour along it: dark at the root, paling to pink.
  const root = scr[0]!;
  const end = scr[scr.length - 1]!;
  const g = ctx.createLinearGradient(root.x, root.y, end.x, end.y);
  // Dark for the first quarter of the whole tail, whatever of it is still out.
  const left = TAIL_LEN - spine[0]!.s;
  const dark = Math.max(0, Math.min(1, (0.25 * TAIL_LEN - spine[0]!.s) / left));
  g.addColorStop(0, dark > 0 ? O.tailBase : O.tail);
  g.addColorStop(Math.min(1, dark * 0.6), dark > 0 ? O.tailBase : O.tail);
  g.addColorStop(Math.min(1, dark + 0.001), O.tail);
  g.addColorStop(1, O.tail);
  ctx.fillStyle = g;
  ctx.fillRect(-200, -200, 1500, 2300);
  // The lower edge in shade, and fine rings of scales across it.
  trace(ctx, side.r.map((q, i) => ({ x: (q.x * 2 + scr[i]!.x) / 3, y: (q.y * 2 + scr[i]!.y) / 3 })));
  ctx.strokeStyle = O.tailDeep;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(2, 7 * view.zoom);
  ctx.stroke();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = O.tailDeep;
  ctx.lineWidth = Math.max(1, 1.6 * view.zoom);
  for (let i = 3; i < scr.length - 1; i += 2) {
    ctx.beginPath();
    ctx.moveTo(side.l[i]!.x, side.l[i]!.y);
    ctx.lineTo(side.r[i]!.x, side.r[i]!.y);
    ctx.stroke();
  }
  ctx.restore();
  trace(ctx, outline);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, 3 * view.zoom);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- the opossum

export function drawOpossum(ctx: CanvasRenderingContext2D, cast: OpossumCast, r: OpossumPose, t: number, boil: number, view: View, underJaw: UnderJaw = (draw) => draw()): void {
  const rot = -r.tilt;
  const k = PER_ART * view.zoom;
  const place = (s: Sprite, a: number, y: number, rotation: number, extra = 1): void => {
    const q = toScreen(view, opossumPoint(r, a, y * PER_ART));
    drawSprite(ctx, s, boil, { x: q.x, y: q.y, rotation, scale: k * extra });
  };
  const hindA = (j: { a: number }): number => j.a + r.hindBack;
  // Its legs stand on the ground under the snake's chin until they go in: not cut off at the jaw's tip.
  const shaded = (draw: () => void): void => {
    ctx.save();
    ctx.filter = 'brightness(0.66)';
    draw();
    ctx.restore();
  };
  underJaw(() => shaded(() => place(cast.hind, hindA(JOINTS.hindFar), JOINTS.hindFar.y, rot + r.hindFar, 0.96)));
  underJaw(() => shaded(() => place(cast.fore, JOINTS.foreFar.a, JOINTS.foreFar.y, rot + r.foreFar, 0.96)));
  // Its tail grows from the rump, behind the body; slurped, it hangs from the snake's lips.
  if (r.tail.inside <= 0) drawTail(ctx, r, t, view);
  place(r.alarm ? cast.alarm : cast.calm, BODY_A, 0, rot, 1 + 0.02 * r.shudder);
  underJaw(() => place(cast.hind, hindA(JOINTS.hindNear), JOINTS.hindNear.y, rot + r.hindNear));
  underJaw(() => place(cast.fore, JOINTS.foreNear.a, JOINTS.foreNear.y, rot + r.foreNear));
}

/** The tail once it's going in at the lips: drawn on its own, after the body has gone. */
export function drawSlurpedTail(ctx: CanvasRenderingContext2D, r: OpossumPose, t: number, view: View): void {
  if (r.tail.inside > 0) drawTail(ctx, r, t, view);
}

export function drawAlarm(ctx: CanvasRenderingContext2D, t: number, r: OpossumPose | null, view: View): void {
  const a = alarmAt(t);
  if (a <= 0 || !r) return;
  const q = toScreen(view, alarmAnchor(r));
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(-0.14);
  ctx.scale(a, a);
  drawTextLine(ctx, '!', 0, 80, 280 * view.zoom, 700, 1, { fill: RED, halo: '#fffaf0' });
  ctx.restore();
}
