import { FOX } from '../../../src/art/chapters/barrensFoxArtFur';
import { INK, RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { bakeSprite, drawSprite, type Pt, type Sprite } from '../sprites';
import type { UnderJaw } from './python';
import { toScreen, type View } from './camera';
import { BODY_A, FOX_BODY, FOX_LEG, JOINTS, PER_ART } from './foxArt';
import { alarmAnchor, BAND_FROM, type FoxPose, foxPoint, tailHalf, tailSpine, WHITE_FROM } from './foxPose';
import { FOX_K, TAIL_LEN } from './story';
import { alarmAt } from './words';

/** Draws the fox, its brush and its "!" (foxPose.ts has the poses). */

export interface FoxCast {
  readonly calm: Sprite;
  readonly alarm: Sprite;
  readonly fore: Sprite;
  readonly hind: Sprite;
  readonly trail: Sprite;
}

export function bakeFox(): FoxCast {
  return {
    calm: bakeSprite(FOX_BODY, 'calm', 7, 600),
    alarm: bakeSprite(FOX_BODY, 'alarm', 7, 600),
    fore: bakeSprite(FOX_LEG, 'fore', 7, 620),
    hind: bakeSprite(FOX_LEG, 'hind', 7, 630),
    trail: bakeSprite(FOX_LEG, 'trail', 7, 635),
  };
}

/** The ground under it: a soft shadow where its paws stand, fainter the higher it leaps. */
export function drawFoxShadow(ctx: CanvasRenderingContext2D, r: FoxPose, view: View): void {
  if (r.shadow <= 0) return;
  const stand = { ...r, bob: 0, tilt: r.tilt > 0 ? r.tilt : 0.24 };
  const p = toScreen(view, foxPoint(stand, 430 * FOX_K, 290 * FOX_K));
  const lift = 1 / (1 + Math.max(0, r.bob) / 160);
  ctx.save();
  ctx.globalAlpha = 0.32 * r.shadow * lift;
  ctx.filter = `blur(${Math.max(1, 14 * view.zoom)}px)`;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(p.x + 14 * view.zoom, p.y, 380 * FOX_K * view.zoom * lift, 40 * FOX_K * view.zoom, -0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- the brush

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

/** A stable pseudo-random 0..1 from two ints, so the fur doesn't flicker frame to frame. */
const hash = (a: number, b: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** A hair's colour at place u along the brush: red grizzled with black, darker towards the band, black in it, white at the tip. */
function hairColour(u: number, r: number): string {
  if (u >= WHITE_FROM) return r < 0.25 ? FOX.whiteDeep : r < 0.4 ? FOX.cream : FOX.white;
  if (u >= BAND_FROM) return r < 0.6 ? FOX.black : r < 0.85 ? FOX.blackSoft : FOX.grizzle;
  const guard = 0.1 + 0.4 * Math.max(0, u - 0.4);
  return r < guard ? FOX.black : r < guard + 0.2 ? FOX.rich : r < 0.75 ? FOX.base : r < 0.92 ? FOX.light : FOX.deep;
}

/** Long hairs combed along the brush and fanning out past its edges, so it reads bushy, not a sausage. */
function drawTailHairs(ctx: CanvasRenderingContext2D, scr: readonly TailPoint[], zoom: number, from: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = Math.max(1, from); i < scr.length; i += 1) {
    const [a, p] = [scr[i - 1]!, scr[i]!];
    const ang = Math.atan2(p.y - a.y, p.x - a.x);
    const u = p.s / TAIL_LEN;
    for (let k = -3; k <= 3; k++) {
      const r = hash(Math.round(p.s), k);
      const off = (k / 3.3) * p.w;
      const sx = p.x - Math.sin(ang) * off;
      const sy = p.y + Math.cos(ang) * off;
      const len = (14 + 12 * r) * zoom * FOX_K * (0.6 + 0.6 * Math.min(1, p.w / (30 * zoom * FOX_K)));
      // The hairs lie back along it (towards the tip) and splay out at the edges.
      const flare = ang + (k / 3) * 0.42 + (r - 0.5) * 0.2;
      ctx.strokeStyle = hairColour(u, hash(Math.round(p.s) + 7, k));
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = Math.max(1, 2.1 * zoom);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + Math.cos(ang) * len * 0.5, sy + Math.sin(ang) * len * 0.5, sx + Math.cos(flare) * len, sy + Math.sin(flare) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The fox's brush: a red wash grizzled darker along its top, golden lights, the dark band, the white tip; fur over all of it; inked. */
function drawTail(ctx: CanvasRenderingContext2D, r: FoxPose, t: number, view: View): void {
  const spine = tailSpine(r, t);
  if (spine.length < 2) return;
  const scr: TailPoint[] = spine.map((p) => ({ ...toScreen(view, p), w: tailHalf(p.s) * view.zoom, s: p.s }));
  const side = tailEdges(scr);
  const outline = [...side.l, ...[...side.r].reverse()];
  const at = (share: number): number => scr.findIndex((p) => p.s / TAIL_LEN >= share);
  const [bandAt, whiteAt] = [at(BAND_FROM), at(WHITE_FROM)];
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  trace(ctx, outline);
  ctx.closePath();
  ctx.fillStyle = FOX.base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Grizzled darker along its upper side, golden lower down.
  trace(ctx, side.l.map((q, i) => ({ x: (q.x * 2 + scr[i]!.x) / 3, y: (q.y * 2 + scr[i]!.y) / 3 })));
  ctx.strokeStyle = FOX.rich;
  ctx.lineWidth = Math.max(2, 22 * view.zoom * FOX_K);
  ctx.globalAlpha = 0.7;
  ctx.stroke();
  trace(ctx, side.r.map((q, i) => ({ x: (q.x * 2 + scr[i]!.x) / 3, y: (q.y * 2 + scr[i]!.y) / 3 })));
  ctx.strokeStyle = FOX.light;
  ctx.lineWidth = Math.max(2, 16 * view.zoom * FOX_K);
  ctx.globalAlpha = 0.55;
  ctx.stroke();
  ctx.globalAlpha = 1;
  const band = (from: number, colour: string): void => {
    if (from < 0) return;
    trace(ctx, [...side.l.slice(from), ...[...side.r.slice(from)].reverse()]);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
  };
  band(bandAt, FOX.blackSoft);
  band(whiteAt, FOX.white);
  // At the root, the rump's red fur over it.
  if (r.tail.inside <= 0) {
    const root = scr[0]!;
    const g = ctx.createRadialGradient(root.x, root.y, 0, root.x, root.y, 60 * view.zoom);
    g.addColorStop(0, FOX.rich);
    g.addColorStop(1, 'rgba(168,70,27,0)');
    ctx.fillStyle = g;
    ctx.fillRect(root.x - 90, root.y - 90, 180, 180);
  }
  ctx.restore();
  // The ink round the red part only; the hairs make the rest of its edge.
  trace(ctx, outline);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1.2, 2.4 * view.zoom);
  ctx.stroke();
  ctx.restore();
  drawTailHairs(ctx, scr, view.zoom, r.tail.inside > 0 ? 2 : 4);
}

// ---------------------------------------------------------------- the fox

export function drawFox(ctx: CanvasRenderingContext2D, cast: FoxCast, r: FoxPose, t: number, boil: number, view: View, underJaw: UnderJaw = (draw) => draw()): void {
  const rot = -r.tilt;
  const k = PER_ART * view.zoom;
  const place = (s: Sprite, a: number, y: number, rotation: number, extra = 1): void => {
    const q = toScreen(view, foxPoint(r, a, y * PER_ART));
    drawSprite(ctx, s, boil, { x: q.x, y: q.y, rotation, scale: k * extra });
  };
  const hindA = (j: { a: number }): number => j.a + r.hindBack;
  // The long legs stand on the ground under the snake's chin until the hips go in: not cut off at the jaw's tip.
  const legClip: UnderJaw = r.trail ? (draw) => draw() : underJaw;
  const hindLeg = r.trail ? cast.trail : cast.hind;
  // The far legs, in shade behind the body.
  const shaded = (draw: () => void): void => {
    ctx.save();
    ctx.filter = 'brightness(0.62)';
    draw();
    ctx.restore();
  };
  legClip(() => shaded(() => place(hindLeg, hindA(JOINTS.hindFar), JOINTS.hindFar.y, rot + r.hindFar, 0.97)));
  // The forelegs too, till they fold back in past the lips.
  const foreClip: UnderJaw = r.foreIn ? (draw) => draw() : underJaw;
  foreClip(() => shaded(() => place(cast.fore, JOINTS.foreFar.a, JOINTS.foreFar.y, rot + r.foreFar, 0.97)));
  // The brush grows from the rump, behind the body; slurped, it hangs from the snake's lips.
  // Once the hind legs trail out behind, the brush lies over them, so no thin leg crosses it.
  if (r.tail.inside <= 0 && !r.trail) drawTail(ctx, r, t, view);
  place(r.alarm ? cast.alarm : cast.calm, BODY_A, 0, rot, 1 + 0.02 * r.shudder);
  legClip(() => place(hindLeg, hindA(JOINTS.hindNear), JOINTS.hindNear.y, rot + r.hindNear));
  foreClip(() => place(cast.fore, JOINTS.foreNear.a, JOINTS.foreNear.y, rot + r.foreNear));
  if (r.tail.inside <= 0 && r.trail) drawTail(ctx, r, t, view);
}

/** The brush once it's going in at the lips: drawn on its own, after the body has gone. */
export function drawSlurpedTail(ctx: CanvasRenderingContext2D, r: FoxPose, t: number, view: View): void {
  if (r.tail.inside > 0) drawTail(ctx, r, t, view);
}

export function drawAlarm(ctx: CanvasRenderingContext2D, t: number, r: FoxPose | null, view: View): void {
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
