import { bakeSprite, drawSprite, type Pt, type Sprite } from '../sprites';
import { pathAt } from '../gulphen/path';
import { toScreen, type View } from './camera';
import { ART_K, EGG_ART, SHELL_ART } from './eggArt';
import { CRACK_AT, EGG, EGG_CX, EGG_LEN, EGG_WIDEST, eggAt, shellAt, type ShellPose } from './story';

/** Places the egg, its shadow, the spat shell and the crack's burst on screen. */

export interface EggCast {
  readonly egg: Sprite;
  readonly shell: Sprite;
}

export function bakeEggs(): EggCast {
  return { egg: bakeSprite(EGG_ART, 'egg', 14, 610), shell: bakeSprite(SHELL_ART, 'folded', 14, 620) };
}

/** The egg's middle in the world and its turn, for an egg whose pointed end is at u0. */
function eggPlace(u0: number): { c: Pt; rotation: number } {
  const c = pathAt(u0 + EGG_CX);
  return { c, rotation: c.heading + Math.PI };
}

function softEllipse(ctx: CanvasRenderingContext2D, c: Pt, rx: number, ry: number, rotation: number, alpha: number): void {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(rotation);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
  g.addColorStop(0, `rgba(26,18,10,${alpha})`);
  g.addColorStop(0.6, `rgba(26,18,10,${alpha * 0.6})`);
  g.addColorStop(1, 'rgba(26,18,10,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The egg's shadow on the ground under it, cast a little to the lower right. */
export function drawEggShadow(ctx: CanvasRenderingContext2D, t: number, view: View): void {
  const egg = eggAt(t);
  if (!egg) return;
  const { c, rotation } = eggPlace(egg.u0);
  const at = toScreen(view, { x: c.x + 30, y: c.y + EGG.ry * 0.86 });
  softEllipse(ctx, at, (EGG_LEN / 2) * 1.02 * view.zoom, EGG.ry * 0.3 * view.zoom, rotation, 0.5);
}

export function drawEgg(ctx: CanvasRenderingContext2D, cast: EggCast, t: number, boil: number, view: View): void {
  const egg = eggAt(t);
  if (!egg) return;
  const { c, rotation } = eggPlace(egg.u0);
  const at = toScreen(view, c);
  drawSprite(ctx, cast.egg, boil, { x: at.x, y: at.y, rotation, flip: 1, scale: view.zoom * ART_K });
}

function placeShell(ctx: CanvasRenderingContext2D, cast: EggCast, s: ShellPose, boil: number, view: View): void {
  const at = toScreen(view, s);
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(s.rot);
  ctx.scale(1 / s.squash, s.squash);
  drawSprite(ctx, cast.shell, boil, { x: 0, y: 0, scale: view.zoom * ART_K });
  ctx.restore();
}

/** The spat shell: under the snake once it is lying on the ground, over it while in flight. */
export function drawShell(ctx: CanvasRenderingContext2D, cast: EggCast, t: number, boil: number, view: View, flying: boolean): void {
  const s = shellAt(t);
  if (!s) return;
  const inAir = t < 7.4;
  if (inAir !== flying) return;
  if (!flying) softEllipse(ctx, toScreen(view, { x: s.x + 12, y: s.y + 46 }), 150 * view.zoom, 22 * view.zoom, 0, 0.42);
  placeShell(ctx, cast, s, boil, view);
}

/** The crack: short white strokes springing out round the lump in the neck. */
export function drawCrack(ctx: CanvasRenderingContext2D, t: number, view: View): void {
  const s = (t - CRACK_AT) / 0.4;
  if (s < 0 || s >= 1) return;
  const c = toScreen(view, pathAt(EGG_WIDEST));
  const out = 1 - (1 - s) ** 3;
  ctx.save();
  ctx.globalAlpha = 1 - s * s;
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + ((i - 4) / 4) * 1.25 + (i % 2 ? 0.1 : -0.06);
    const [r0, r1] = [(150 + 50 * out) * view.zoom, (190 + 110 * out) * view.zoom];
    const p = { x: c.x + Math.cos(a) * r0 * 1.2, y: c.y + Math.sin(a) * r0 };
    const q = { x: c.x + Math.cos(a) * r1 * 1.2, y: c.y + Math.sin(a) * r1 };
    ctx.strokeStyle = '#2a1f14';
    ctx.lineWidth = 16 * view.zoom;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
    ctx.strokeStyle = '#fff6dc';
    ctx.lineWidth = 9 * view.zoom;
    ctx.stroke();
  }
  ctx.restore();
}
