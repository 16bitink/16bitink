import { cub, type Draw, makeDraw, pt, ribbon } from '../../../src/art/kit';
import { PAPER_FILL, RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { bakeSprite, type Pt, type Sprite } from '../sprites';
import { pathAt } from './path';
import { toScreen, type View } from './camera';
import { BODY_A, E, EGRET_BODY_ART, EGRET_HEAD_ART, EGRET_TUFT_ART, EGRET_WING_ART, PER_ART, WING_PER } from './egretArt';
import { drawLeg, type Frame, frameOf } from './legs';
import { type EgretPose, GROUND_DROP } from './pose';
import { JOINTS } from './shape';
import { headU } from './story';
import { alarmAt, tuftAt } from './words';

/** Draws the egret, its shadow, its "!" and the tuft of down left at the snake's lips (pose.ts has the poses). */

export interface EgretCast {
  readonly body: Sprite;
  readonly calm: Sprite;
  readonly alarm: Sprite;
  readonly wing: Sprite;
  readonly farWing: Sprite;
  readonly tuft: Sprite;
}

export function bakeEgret(): EgretCast {
  return {
    body: bakeSprite(EGRET_BODY_ART, 'body', 7, 600),
    calm: bakeSprite(EGRET_HEAD_ART, 'calm', 8, 610),
    alarm: bakeSprite(EGRET_HEAD_ART, 'alarm', 8, 610),
    wing: bakeSprite(EGRET_WING_ART, 'near', 6, 620),
    farWing: bakeSprite(EGRET_WING_ART, 'far', 6, 630),
    tuft: bakeSprite(EGRET_TUFT_ART, 'tuft', 8, 640),
  };
}

/** The head drawn a touch bigger than the body's scale, so its eye and bill read. */
const HEAD_SCALE = 1.15;

/** A sprite at a place in the egret's frame, turned by φ in that frame, scaled along and across. */
function place(ctx: CanvasRenderingContext2D, s: Sprite, boil: number, c: EgretPose, at: Pt, phi: number, sx: number, sy: number, alpha = 1): void {
  if (alpha <= 0 || sx <= 0 || sy <= 0) return;
  const canvas = s.frames[boil % s.frames.length]!;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(at.x, at.y);
  ctx.rotate(Math.PI - c.tilt + phi);
  // Mirrored top to bottom: the art faces +x with y down, the egret faces the other way along the path.
  ctx.scale(sx, -sy);
  const half = s.frame / 2;
  ctx.drawImage(canvas, -half, -half, s.frame, s.frame);
  ctx.restore();
}

/** The neck's spine from its root to the nape, in the world. */
function neckSpine(f: Frame, c: EgretPose): Pt[] {
  const { c1, c2, head } = c.neck;
  const w = (p: { a: number; h: number }): Pt => f.place(p.a, p.h);
  return cub(w(JOINTS.neck), w(c1), w(c2), w(head), 28);
}

/** The long white neck: soft slim feathers along it, shaded on its underside and the far side of each bend. */
function drawNeck(d: Draw, spine: readonly Pt[], zoom: number): void {
  const { pen } = d;
  const { shape, top, bot } = ribbon(spine, (u) => (28 - 10 * Math.sqrt(u)) * zoom);
  pen.fill(shape, PAPER_FILL, 1);
  pen.fill(shape, E.white, 0.9);
  pen.clipped(shape, () => {
    pen.crescent(shape, pt(-7 * zoom, -9 * zoom), () => pen.fill(shape, E.cool, 0.75));
    pen.crescent(shape, pt(-3 * zoom, -4 * zoom), () => pen.fill(shape, E.shade, 0.3));
    pen.crescent(shape, pt(6 * zoom, 7 * zoom), () => pen.fill(shape, PAPER_FILL, 0.7));
    for (let i = 2; i < spine.length - 2; i += 2) {
      const [a, b, s, p] = [top[i]!, bot[i]!, spine[i]!, spine[i - 1]!];
      const back = { x: s.x - (s.x - p.x) * 1.6, y: s.y - (s.y - p.y) * 1.6 };
      pen.hair([pt((a.x + s.x) / 2, (a.y + s.y) / 2), back], 0.9 * zoom + 0.4, E.cool, 0.55);
      pen.hair([pt((b.x + 2 * s.x) / 3, (b.y + 2 * s.y) / 3), pt(back.x + (b.x - s.x) * 0.4, back.y + (b.y - s.y) * 0.4)], 0.9 * zoom + 0.4, E.shade, 0.45);
    }
  });
  // Its two edges, open at the root where it grows out of the body.
  const w = Math.max(1.6, 3.4 * zoom);
  pen.stroke(top.slice(3), w, d.ink, 0.95, false);
  pen.stroke(bot.slice(3), w, d.ink, 0.95, false);
  pen.stroke([top[top.length - 1]!, bot[bot.length - 1]!], w, d.ink, 0.95, false);
}

/** The wings' angle in its frame: 0 straight up, positive swept back. */
const wingPhi = (c: EgretPose, far: boolean): number => 0.42 - 0.35 * (1 - c.wing) + c.flap * (far ? 0.8 : 1) + (far ? -0.18 : 0);

export function drawEgret(ctx: CanvasRenderingContext2D, cast: EgretCast, c: EgretPose, boil: number, view: View): void {
  const f = frameOf(c);
  const k = PER_ART * view.zoom;
  const scr = (p: Pt): Pt => toScreen(view, p);
  const d = makeDraw(ctx, 640 + boil, boil, 0);
  const shoulder = scr(f.place(JOINTS.shoulder.a, JOINTS.shoulder.h));
  const farShoulder = scr(f.place(JOINTS.shoulder.a - 20, JOINTS.shoulder.h + 14));
  const open = c.wing;
  const wk = WING_PER * view.zoom;
  drawLeg(d, f, c.far, scr, view.zoom, false);
  place(ctx, cast.farWing, boil, c, farShoulder, wingPhi(c, true), wk * 0.92, wk * (0.3 + 0.62 * open), Math.min(1, open * 4));
  drawLeg(d, f, c.near, scr, view.zoom, true);
  place(ctx, cast.body, boil, c, scr(f.place(BODY_A, 0)), 0, k, k);
  const spine = neckSpine(f, c).map(scr);
  drawNeck(d, spine, view.zoom);
  place(ctx, c.alarm ? cast.alarm : cast.calm, boil, c, scr(f.place(c.neck.head.a, c.neck.head.h)), c.neck.ang, k * HEAD_SCALE, k * HEAD_SCALE);
  place(ctx, cast.wing, boil, c, shoulder, wingPhi(c, false), wk, wk * (0.3 + 0.7 * open), Math.min(1, open * 4));
}

/** A soft shadow on the ground under it. */
export function drawEgretShadow(ctx: CanvasRenderingContext2D, c: EgretPose, view: View): void {
  if (c.shadow <= 0) return;
  const p = toScreen(view, { x: c.x - 330, y: c.y + GROUND_DROP + c.lifted });
  const [rx, ry] = [(300 - 0.6 * c.lifted) * view.zoom, 46 * view.zoom];
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(27,26,31,${0.34 * c.shadow})`);
  g.addColorStop(0.7, `rgba(27,26,31,${0.2 * c.shadow})`);
  g.addColorStop(1, 'rgba(27,26,31,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawAlarm(ctx: CanvasRenderingContext2D, t: number, c: EgretPose | null, view: View): void {
  const a = alarmAt(t);
  if (a <= 0 || !c) return;
  const f = frameOf(c);
  const q = toScreen(view, f.place(c.neck.head.a - 240, c.neck.head.h - 40));
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(0.12);
  ctx.scale(a, a);
  drawTextLine(ctx, '!', 0, 0, 190 * view.zoom, 700, 1, { fill: RED, halo: '#fffaf0' });
  ctx.restore();
}

/** The tuft of down caught at the lips after the gulp, then puffed away. */
export function drawTuft(ctx: CanvasRenderingContext2D, cast: EgretCast, t: number, boil: number, view: View): void {
  const tuft = tuftAt(t);
  if (!tuft) return;
  const lips = pathAt(headU(t) - 18);
  const fwd = { x: Math.cos(lips.heading), y: Math.sin(lips.heading) };
  const at = { x: lips.x + fwd.x * tuft.out, y: lips.y + fwd.y * tuft.out + 26 - tuft.rise };
  const q = toScreen(view, at);
  ctx.save();
  ctx.globalAlpha = tuft.alpha;
  ctx.translate(q.x, q.y);
  ctx.rotate(lips.heading + tuft.spin);
  const s = 7 * view.zoom;
  const half = cast.tuft.frame / 2;
  ctx.scale(s, s);
  ctx.drawImage(cast.tuft.frames[boil % cast.tuft.frames.length]!, -half, -half, cast.tuft.frame, cast.tuft.frame);
  ctx.restore();
}

