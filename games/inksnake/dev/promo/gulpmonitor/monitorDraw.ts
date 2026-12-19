import { MONITOR_ART } from '../../../src/art/chapters/rainforestCrittersMonitor';
import { ramp, VIDEO } from '../short';
import { bakeSprite, boilAt, type Sprite } from '../sprites';
import { arriveGap, gape, lizardHere, lunge, monitorPose, type MonitorPose, pulled, twist } from './story';
import { drawHeadSprite, HEAD_AT, MOUTH, type PythonCast, SM, SP } from './python';

/** The water monitor from above, facing the python, pulled up into its mouth. */

export type MonitorCast = Readonly<Record<MonitorPose, Sprite>>;

export function bakeMonitor(): MonitorCast {
  const poses: readonly MonitorPose[] = ['walk0', 'walk1', 'run0', 'run1', 'bite'];
  return Object.fromEntries(poses.map((p) => [p, bakeSprite(MONITOR_ART, p, 7, 900)])) as MonitorCast;
}

/** Water monitors are heavy: drawn this much wider across than the game's sprite, which is lean. */
export const HEAVY = 1.25;
/** The monitor art's nose sits this far in front of its centre, art units; on frame 1 the nose is this far into the open mouth (head units). */
const NOSE = 38;
const NOSE_AT_START = 22;
/** Where the lizard's centre is, px: on frame 1 the nose lies in the mouth; pulled up as the python takes it in. */
export function monitorAt(t: number): { readonly x: number; readonly y: number; readonly rot: number } {
  const centre = { x: HEAD_AT.x, y: HEAD_AT.y + NOSE_AT_START * SP + NOSE * SM - pulled(t) * SM + arriveGap(t) };
  // The thrash swings the body about the lips, so what's between them never slides sideways.
  const turn = twist(t);
  const pivot = { x: HEAD_AT.x, y: HEAD_AT.y + 26 * SP };
  const [dx, dy] = [centre.x - pivot.x, centre.y - pivot.y];
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return { x: pivot.x + dx * c - dy * s, y: pivot.y + dx * s + dy * c, rot: -Math.PI / 2 + turn };
}

/** Puts the head's own frame on the context: at the head, facing down, stretched across by the gape, so (x, y) are head art units. */
function inHeadFrame(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.translate(HEAD_AT.x, HEAD_AT.y + lunge(t));
  ctx.rotate(Math.PI / 2);
  ctx.scale(SP, SP * gape(t));
}

/** Clips to a path built in the head's frame, whatever the current transform, then restores it. */
function clipInHead(ctx: CanvasRenderingContext2D, t: number, build: (g: number) => void, rule: CanvasFillRule = 'nonzero'): void {
  const base = ctx.getTransform();
  ctx.save();
  inHeadFrame(ctx, t);
  ctx.beginPath();
  build(1);
  ctx.restore();
  ctx.setTransform(base);
  ctx.clip(rule);
}

/** A scratch layer the lizard is drawn on, so the mouth's shadow can be laid over just it. */
let layer: { readonly canvas: HTMLCanvasElement; readonly ctx: CanvasRenderingContext2D } | null = null;
function scratch(): NonNullable<typeof layer> {
  if (!layer) {
    const canvas = document.createElement('canvas');
    canvas.width = VIDEO.width;
    canvas.height = VIDEO.height;
    layer = { canvas, ctx: canvas.getContext('2d')! };
  }
  return layer;
}

/** The mouth's shadow over the lizard, darkest down the throat, gone just past the lips, so it slides in rather than being cut off. */
function shadeIntoMouth(ctx: CanvasRenderingContext2D, t: number): void {
  const y = (x: number): number => HEAD_AT.y + lunge(t) + x * SP;
  const g = ctx.createLinearGradient(0, y(MOUTH.backX), 0, y(MOUTH.frontX + 16));
  g.addColorStop(0, 'rgba(46,26,20,0.5)');
  g.addColorStop(0.55, 'rgba(46,26,20,0.3)');
  g.addColorStop(1, 'rgba(46,26,20,0)');
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  // And into the throat the lizard fades away, into the dark behind the lips, rather than ending at an edge.
  const fade = ctx.createLinearGradient(0, y(MOUTH.backX), 0, y(MOUTH.frontX - 2));
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(0.5, 'rgba(0,0,0,0.75)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = fade;
  ctx.fillRect(0, y(MOUTH.backX) - 400, VIDEO.width, y(MOUTH.frontX - 2) - y(MOUTH.backX) + 400);
  ctx.globalCompositeOperation = 'source-over';
}

/** How much the lizard's width is pulled in as it nears the lips (1 well away, down to this at the lips): the jaws draw the limbs in against the body. */
const SQUEEZE_MIN = 0.5;
const SQUEEZE_OVER = 240;
const SLICE = 2;

/** The lizard in thin slices across its length, each squeezed across by its distance from the lips. */
function drawLizard(ctx: CanvasRenderingContext2D, cast: MonitorCast, t: number): void {
  const at = monitorAt(t);
  const sprite = cast[monitorPose(t)];
  const tex = sprite.frames[boilAt(t) % sprite.frames.length]!;
  const lipY = HEAD_AT.y + lunge(t) + MOUTH.frontX * SP;
  const half = sprite.frame / 2;
  const [ux, uy] = [Math.cos(at.rot), Math.sin(at.rot)];
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(at.rot);
  ctx.scale(SM, SM * HEAVY);
  for (let x0 = -half; x0 < half; x0 += SLICE) {
    // This slice's distance below the lips, px (the lizard faces up, so its +x runs up the screen).
    const d = at.y + uy * (x0 + SLICE / 2) * SM - lipY;
    const k = SQUEEZE_MIN + (1 - SQUEEZE_MIN) * ramp(d, 0, SQUEEZE_OVER);
    const res = sprite.res;
    ctx.drawImage(tex, (x0 + half) * res, 0, SLICE * res, sprite.frame * res, x0, -half * k, SLICE + 0.5, sprite.frame * k);
  }
  void ux;
  ctx.restore();
}

/**
 * The lizard going in: all of it beyond the lips, and between the lips only
 * the width the stretched jaws open to; then the jaws are drawn again over
 * its sides, so the lips wrap over it instead of a line cutting it off.
 */
export function drawMonitor(ctx: CanvasRenderingContext2D, cast: MonitorCast, python: PythonCast, t: number): void {
  if (!lizardHere(t)) return;
  const { canvas, ctx: lctx } = scratch();
  lctx.clearRect(0, 0, VIDEO.width, VIDEO.height);
  lctx.save();
  clipInHead(lctx, t, () => {
    lctx.rect(MOUTH.frontX, -600, 1200, 1200);
    lctx.rect(MOUTH.backX, -MOUTH.halfWidth, MOUTH.frontX - MOUTH.backX + 1, MOUTH.halfWidth * 2);
  });
  drawLizard(lctx, cast, t);
  lctx.restore();
  shadeIntoMouth(lctx, t);
  ctx.drawImage(canvas, 0, 0);
  // The lips and jaws again, over everything but the mouth's opening.
  ctx.save();
  clipInHead(ctx, t, () => {
    ctx.rect(-600, -600, 1200, 1200);
    ctx.rect(MOUTH.backX, -MOUTH.halfWidth, MOUTH.frontX - MOUTH.backX, MOUTH.halfWidth * 2);
  }, 'evenodd');
  drawHeadSprite(ctx, python, t);
  ctx.restore();
}
