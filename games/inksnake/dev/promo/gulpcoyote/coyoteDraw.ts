import { COYOTE } from '../../../src/art/chapters/dunesCrittersCoyoteHead';
import { INK, RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { bakeSprite, drawSprite, type Pt, type Sprite } from '../sprites';
import type { UnderJaw } from './python';
import { toScreen, type View } from './camera';
import { BODY_A, COYOTE_BODY, COYOTE_LEG, GROUND_Y, JOINTS, PER_ART } from './coyoteArt';
import { alarmAnchor, type CoyotePose, coyotePoint, tailHalf, tailSpine, TIP_FROM } from './coyotePose';
import { COY_K, HIP_A, TAIL_LEN } from './story';
import { alarmAt } from './words';

/** Draws the coyote, its bushy tail, its shadow and its "!" (coyotePose.ts has the poses). */

export interface CoyoteCast {
  readonly calm: Sprite;
  readonly alarm: Sprite;
  readonly fore: Sprite;
  readonly foreFold: Sprite;
  readonly hind: Sprite;
  readonly trail: Sprite;
}

export function bakeCoyote(): CoyoteCast {
  return {
    calm: bakeSprite(COYOTE_BODY, 'calm', 7, 700),
    alarm: bakeSprite(COYOTE_BODY, 'alarm', 7, 700),
    fore: bakeSprite(COYOTE_LEG, 'fore', 7, 720),
    foreFold: bakeSprite(COYOTE_LEG, 'foreFold', 7, 720),
    hind: bakeSprite(COYOTE_LEG, 'hind', 7, 730),
    trail: bakeSprite(COYOTE_LEG, 'trail', 7, 735),
  };
}

const K = COYOTE;

/** Its shadow on the ground under its feet: a trot lifts the coyote, never its shadow. */
export function drawCoyoteShadow(ctx: CanvasRenderingContext2D, r: CoyotePose, view: View): void {
  if (r.shadow <= 0) return;
  const ground = { ...r, bob: 0 };
  const front = toScreen(view, coyotePoint(ground, JOINTS.foreNear.a - 40 * COY_K, GROUND_Y * PER_ART));
  const back = toScreen(view, coyotePoint(ground, HIP_A + 30 * COY_K, GROUND_Y * PER_ART));
  const lift = 1 / (1 + r.bob / 60);
  const [cx, cy] = [(front.x + back.x) / 2 + 10 * view.zoom, (front.y + back.y) / 2 + 4 * view.zoom];
  ctx.save();
  ctx.globalAlpha = 0.36 * r.shadow * lift;
  ctx.filter = `blur(${Math.max(1, 14 * view.zoom)}px)`;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.hypot(back.x - front.x, back.y - front.y) * 0.62 * lift, 34 * COY_K * view.zoom, Math.atan2(back.y - front.y, back.x - front.x), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- the tail

interface TailPoint extends Pt {
  readonly w: number;
  readonly s: number;
}

function tailEdges(scr: readonly TailPoint[]): { l: Pt[]; r: Pt[]; n: Pt[] } {
  const l: Pt[] = [];
  const r: Pt[] = [];
  const n: Pt[] = [];
  scr.forEach((p, i) => {
    const a = scr[Math.max(0, i - 1)]!;
    const b = scr[Math.min(scr.length - 1, i + 1)]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nn = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
    n.push(nn);
    l.push({ x: p.x + nn.x * p.w, y: p.y + nn.y * p.w });
    r.push({ x: p.x - nn.x * p.w, y: p.y - nn.y * p.w });
  });
  return { l, r, n };
}

const trace = (ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void => {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
};

/** Hairs combed back along the brush, flaring out past its edges: grizzled, then black at the tip. */
function drawTailHairs(ctx: CanvasRenderingContext2D, scr: readonly TailPoint[], zoom: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 2; i < scr.length; i += 2) {
    const [a, p] = [scr[i - 2]!, scr[i]!];
    const ang = Math.atan2(p.y - a.y, p.x - a.x);
    const u = p.s / TAIL_LEN;
    for (let k = -3; k <= 3; k++) {
      const off = (k / 3.2) * p.w;
      const sx = p.x - Math.sin(ang) * off;
      const sy = p.y + Math.cos(ang) * off;
      const len = (7 + 5 * (((i * 7 + k * 3) % 5) / 5)) * zoom * 2.2 * COY_K;
      const flare = ang + (k / 3) * 0.32;
      const pick = (i * 13 + k * 7) % 10;
      ctx.strokeStyle = u > TIP_FROM ? (pick < 7 ? K.dark : K.deep) : pick < 2 ? K.dark : pick < 5 ? K.light : pick < 8 ? K.base : K.tawny;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = Math.max(1, 1.8 * zoom * COY_K);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(flare) * len, sy + Math.sin(flare) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The bushy tail: grizzled, a dark spot on top near its root, darker along its top, a black tip; inked in broken, furry strokes. */
function drawTail(ctx: CanvasRenderingContext2D, r: CoyotePose, t: number, view: View): void {
  const spine = tailSpine(r, t);
  if (spine.length < 2) return;
  const scr: TailPoint[] = spine.map((p) => ({ ...toScreen(view, p), w: tailHalf(p.s) * view.zoom, s: p.s }));
  const side = tailEdges(scr);
  const outline = [...side.l, ...[...side.r].reverse()];
  const tipAt = scr.findIndex((p) => p.s / TAIL_LEN >= TIP_FROM);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  trace(ctx, outline);
  ctx.closePath();
  ctx.fillStyle = K.base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Darker along its top (the l side is the upper one as it hangs back and down), the cream under it.
  trace(ctx, side.l.map((q, i) => ({ x: (q.x * 3 + scr[i]!.x) / 4, y: (q.y * 3 + scr[i]!.y) / 4 })));
  ctx.strokeStyle = K.saddle;
  ctx.lineWidth = Math.max(2, 16 * view.zoom * COY_K);
  ctx.stroke();
  trace(ctx, side.r.map((q, i) => ({ x: (q.x * 3 + scr[i]!.x) / 4, y: (q.y * 3 + scr[i]!.y) / 4 })));
  ctx.strokeStyle = K.pale;
  ctx.lineWidth = Math.max(2, 12 * view.zoom * COY_K);
  ctx.stroke();
  // The dark spot over the tail gland, near the root.
  const spotAt = scr.findIndex((p) => p.s / TAIL_LEN >= 0.16);
  if (spotAt >= 0 && r.tail.inside < 0.16 * TAIL_LEN) {
    const q = side.l[spotAt]!;
    const c = scr[spotAt]!;
    ctx.fillStyle = K.dark;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.ellipse((q.x + c.x) / 2, (q.y + c.y) / 2, 16 * view.zoom * COY_K, 9 * view.zoom * COY_K, Math.atan2(q.y - c.y, q.x - c.x) + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (tipAt >= 0) {
    trace(ctx, [...side.l.slice(tipAt), ...[...side.r.slice(tipAt)].reverse()]);
    ctx.closePath();
    ctx.fillStyle = K.dark;
    ctx.fill();
  }
  // At the root, the rump's grizzled fur over it.
  if (r.tail.inside <= 0) {
    const root = scr[0]!;
    const g = ctx.createRadialGradient(root.x, root.y, 0, root.x, root.y, 60 * view.zoom * COY_K);
    g.addColorStop(0, K.base);
    g.addColorStop(1, 'rgba(173,152,119,0)');
    ctx.fillStyle = g;
    ctx.fillRect(root.x - 120, root.y - 120, 240, 240);
  }
  ctx.restore();
  drawTailHairs(ctx, scr, view.zoom);
  // Broken ink along both edges: a furry contour, not a hard tube.
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.2, 2.4 * view.zoom);
  for (const edge of [side.l, side.r]) {
    for (let i = 0; i + 4 < edge.length; i += 6) {
      trace(ctx, edge.slice(i, i + 5).map((q, k) => ({ x: q.x + side.n[i + k]!.x * (edge === side.l ? 4 : -4) * view.zoom, y: q.y + side.n[i + k]!.y * (edge === side.l ? 4 : -4) * view.zoom })));
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the coyote

export function drawCoyote(ctx: CanvasRenderingContext2D, cast: CoyoteCast, r: CoyotePose, t: number, boil: number, view: View, underJaw: UnderJaw = (draw) => draw()): void {
  const rot = -r.tilt;
  const k = PER_ART * view.zoom;
  const place = (s: Sprite, a: number, y: number, rotation: number, extra = 1): void => {
    const q = toScreen(view, coyotePoint(r, a, y * PER_ART));
    drawSprite(ctx, s, boil, { x: q.x, y: q.y, rotation, scale: k * extra });
  };
  // The legs stand on the ground under the snake's chin until they go in: not cut off at the jaw's tip.
  const foreClip: UnderJaw = r.fold ? (draw) => draw() : underJaw;
  const hindClip: UnderJaw = r.trail ? (draw) => draw() : underJaw;
  const foreLeg = r.fold ? cast.foreFold : cast.fore;
  const hindLeg = r.trail ? cast.trail : cast.hind;
  // The far legs, in shade behind the body.
  const shaded = (draw: () => void): void => {
    ctx.save();
    ctx.filter = 'brightness(0.62)';
    draw();
    ctx.restore();
  };
  hindClip(() => shaded(() => place(hindLeg, JOINTS.hindFar.a, JOINTS.hindFar.y, rot + r.hindFar, 0.97)));
  foreClip(() => shaded(() => place(foreLeg, JOINTS.foreFar.a, JOINTS.foreFar.y, rot + r.foreFar, 0.97)));
  // Its tail grows from the rump, behind the body; slurped, it hangs from the snake's lips.
  if (r.tail.inside <= 0) drawTail(ctx, r, t, view);
  place(r.alarm ? cast.alarm : cast.calm, BODY_A, 0, rot, 1 + 0.02 * r.shudder);
  hindClip(() => place(hindLeg, JOINTS.hindNear.a, JOINTS.hindNear.y, rot + r.hindNear));
  foreClip(() => place(foreLeg, JOINTS.foreNear.a, JOINTS.foreNear.y, rot + r.foreNear));
}

/** The tail once it's going in at the lips: drawn on its own, after the body has gone. */
export function drawSlurpedTail(ctx: CanvasRenderingContext2D, r: CoyotePose, t: number, view: View): void {
  if (r.tail.inside > 0) drawTail(ctx, r, t, view);
}

export function drawAlarm(ctx: CanvasRenderingContext2D, t: number, r: CoyotePose | null, view: View): void {
  const a = alarmAt(t);
  if (a <= 0 || !r) return;
  const q = toScreen(view, alarmAnchor(r));
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(-0.14);
  ctx.scale(a, a);
  drawTextLine(ctx, '!', 0, 80, 260 * view.zoom, 700, 1, { fill: RED, halo: '#fffaf0' });
  ctx.restore();
}
