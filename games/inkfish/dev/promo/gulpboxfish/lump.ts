import { C, heightAt, topAt, xAt } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import { fishLights } from '../../../src/art/fishArt';
import { INK } from '../../../src/art/pen';
import { halo } from '../../../src/art/glowArt';
import type { Pose } from '../chain';
import type { Sprite } from '../sprites';
import { pointOn, type SwimLook } from './swimmer';

interface Pt {
  readonly x: number;
  readonly y: number;
}

/** gape/render.ts's drawLights, on this folder's swimmer (so the lights stay on the squared jaws and the box-shaped belly). */
export function drawLights(ctx: CanvasRenderingContext2D, sprite: Sprite, pose: Pose, look: SwimLook, lure: number): void {
  const lights = fishLights('viperfish');
  const k = pose.length / sprite.bodyPx;
  const biggest = Math.max(...lights.map((l) => l.r));
  for (const l of lights) {
    const at = pointOn(sprite, pose, look, l);
    const isLure = l.r === biggest;
    halo(ctx, at.x, at.y, (isLure ? 8 : 4.5) * l.r * sprite.res * k, l.color, isLure ? lure : 0.3);
  }
}

/**
 * The box-shaped lump's outline, inked over the swollen body: the column
 * stretching leaves its steep shoulders as a staircase of short steps, so the
 * top and bottom edges are traced again, densely, round the hard corners.
 */
export function drawLump(ctx: CanvasRenderingContext2D, sprite: Sprite, pose: Pose, look: SwimLook): void {
  const b = look.belly;
  if (!b || b.size < 0.03 || !b.box) return;
  const a = ANATOMY.viperfish;
  const from = Math.max(0.02, b.at - b.width / 2 - 0.02);
  const to = Math.min(0.98, b.at + b.width / 2 + 0.02);
  const n = 90;
  const edge = (top: boolean): Pt[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = from + ((to - from) * i) / n;
      return pointOn(sprite, pose, look, { x: xAt(a, t), y: top ? topAt(a, t) + 0.6 : C + heightAt(a, t) - 0.6 });
    });
  ctx.save();
  ctx.strokeStyle = a.ink ?? INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, pose.length * 0.009) * Math.min(1, b.size * 4);
  for (const top of [true, false]) {
    const line = edge(top);
    ctx.beginPath();
    line.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }
  ctx.restore();
}
