import { HORNBILL_ART } from '../../../src/art/chapters/rainforestCrittersHornbill';
import { casqueBill, type HornHead } from '../../../src/art/chapters/rainforestCrittersHornbillBill';
import type { SpriteArt } from '../../../src/art/types';
import { pt } from '../../../src/art/kit';
import { RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { bakeSprite, type Pt, type Sprite } from '../sprites';
import { toScreen, type View } from './camera';
import { type HornbillPose, type HornbillSprite } from './pose';
import { BODY_A, PER } from './shape';
import { alarmAt } from './words';

/** Draws the hornbill from above, as the game draws it, laid along the path (pose.ts has the poses). */

/** A bigger bill and casque than the game's, laid over its own: the joke of the swallow ("beak last"), so the silhouette says hornbill from above. */
const BIG_HEAD: HornHead = { c: pt(17, 0), rx: 6.4, ry: 5.8, bill: [22.5, 43], billW: 5.2, down: 0.55 };
const BIG_PECK: HornHead = { c: pt(21, 0), rx: 6.2, ry: 5.7, bill: [26, 36], billW: 5.4, down: 1 };
const HORNBILL_BIG: SpriteArt<HornbillSprite> = {
  ...HORNBILL_ART,
  draw: (d, pose) => {
    HORNBILL_ART.draw(d, pose);
    const { ctx } = d.pen;
    ctx.save();
    ctx.scale(1.25, 1.25);
    casqueBill(d, pose === 'peck' ? BIG_PECK : BIG_HEAD);
    ctx.restore();
  },
};

export interface HornbillCast {
  readonly sprites: Readonly<Record<HornbillSprite, Sprite>>;
}

export function bakeHornbill(): HornbillCast {
  const bake = (pose: HornbillSprite, seed: number): Sprite => bakeSprite(HORNBILL_BIG, pose, 6, seed);
  return { sprites: { fly0: bake('fly0', 700), fly1: bake('fly1', 710), hop: bake('hop', 720), stand: bake('stand', 730), peck: bake('peck', 740) } };
}

/** The bird's frame to the world: `a` along its axis (towards the bill), `h` off it, up on screen. */
export interface Frame {
  readonly place: (a: number, h: number) => Pt;
}

export function frameOf(c: HornbillPose): Frame {
  const [cos, sin] = [Math.cos(c.tilt), Math.sin(c.tilt)];
  return { place: (a, h) => ({ x: c.x - a * cos - h * sin, y: c.y + a * sin - h * cos }) };
}

/** The hornbill's sprite, its middle at the bird's body, turned by the pose's rock. */
export function drawHornbill(ctx: CanvasRenderingContext2D, cast: HornbillCast, c: HornbillPose, boil: number, view: View): void {
  const s = cast.sprites[c.sprite];
  const at = toScreen(view, frameOf(c).place(BODY_A, c.jerk));
  const k = PER * view.zoom;
  const half = s.frame / 2;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(Math.PI - c.tilt + c.rock);
  ctx.scale(k, -k);
  ctx.drawImage(s.frames[boil % s.frames.length]!, -half, -half, s.frame, s.frame);
  ctx.restore();
}

/** A soft shadow on the forest floor under it, further off the higher it's lifted. */
export function drawHornbillShadow(ctx: CanvasRenderingContext2D, c: HornbillPose, view: View): void {
  if (c.shadow <= 0) return;
  const f = frameOf(c);
  const p = toScreen(view, f.place(BODY_A, 0));
  const off = { x: (24 + 0.35 * c.lifted) * view.zoom, y: (36 + 0.9 * c.lifted) * view.zoom };
  const [rx, ry] = [(470 - 0.5 * c.lifted) * view.zoom, 120 * view.zoom];
  ctx.save();
  ctx.translate(p.x + off.x, p.y + off.y);
  ctx.rotate(Math.PI - c.tilt);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(20,26,14,${0.42 * c.shadow})`);
  g.addColorStop(0.7, `rgba(20,26,14,${0.24 * c.shadow})`);
  g.addColorStop(1, 'rgba(20,26,14,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawAlarm(ctx: CanvasRenderingContext2D, t: number, c: HornbillPose | null, view: View): void {
  const a = alarmAt(t);
  if (a <= 0 || !c) return;
  const q = toScreen(view, frameOf(c).place(BODY_A + 330, 250));
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(0.12);
  ctx.scale(a, a);
  drawTextLine(ctx, '!', 0, 0, 190 * view.zoom, 700, 1, { fill: RED, halo: '#fffaf0' });
  ctx.restore();
}
