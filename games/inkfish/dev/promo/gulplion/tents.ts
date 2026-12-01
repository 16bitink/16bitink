import { C, heightAt, topAt, xAt } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import { INK } from '../../../src/art/pen';
import type { Pose } from '../chain';
import { pointOn, type SwimLook } from '../gape/swimmer';
import type { Sprite } from '../sprites';

/**
 * The swallowed lionfish's spines pressing out through the viper's belly:
 * little tent points of the viper's own skin, stretched pale at the tip, a
 * faint red-brown spine showing through each. The meal went in head first,
 * so they rake towards the viper's head. The dorsal spines tent the back, the
 * pectorals' rays the underside. One pokes out further at the poke.
 */

const SKIN = '#8597c1';
const SKIN_STRETCHED = '#d6dff5';
const SKIN_GONE = 'rgba(133,151,193,0)';

/** Where (0 nose .. 1 tail base), which side, and how tall (body lengths). The one that pokes is marked. */
const TENTS: readonly { readonly at: number; readonly top: boolean; readonly tall: number; readonly pokes?: boolean }[] = [
  { at: 0.33, top: true, tall: 0.045 },
  { at: 0.39, top: true, tall: 0.07 },
  { at: 0.45, top: true, tall: 0.08, pokes: true },
  { at: 0.51, top: true, tall: 0.068 },
  { at: 0.57, top: true, tall: 0.05 },
  { at: 0.4, top: false, tall: 0.05 },
  { at: 0.5, top: false, tall: 0.062 },
  { at: 0.6, top: false, tall: 0.045 },
];
const HALF = 0.018;

interface P { readonly x: number; readonly y: number }

export function drawTents(ctx: CanvasRenderingContext2D, sprite: Sprite, pose: Pose, look: SwimLook, amount: number, poke: number): void {
  const a = ANATOMY.viperfish;
  TENTS.forEach((tent, i) => {
    const edge = (t: number): P => pointOn(sprite, pose, look, { x: xAt(a, t), y: tent.top ? topAt(a, t) : C + heightAt(a, t) });
    const front = edge(tent.at - HALF);
    const back = edge(tent.at + HALF);
    const root = { x: (front.x + back.x) / 2, y: (front.y + back.y) / 2 };
    const centre = pointOn(sprite, pose, look, { x: xAt(a, tent.at), y: C });
    const d = Math.hypot(root.x - centre.x, root.y - centre.y) || 1;
    const out = { x: (root.x - centre.x) / d, y: (root.y - centre.y) / d };
    const along = { x: (front.x - back.x) / (2 * HALF), y: (front.y - back.y) / (2 * HALF) };
    const wiggle = 1 + 0.12 * Math.sin(i * 2.1 + amount * 9);
    const h = pose.length * tent.tall * amount * wiggle * (tent.pokes ? 1 + 0.9 * poke : 1);
    if (h < 1) return;
    const rake = 0.012;
    const apex = { x: root.x + out.x * h + along.x * rake, y: root.y + out.y * h + along.y * rake };
    const sink = pose.length * 0.025;
    const inner = { x: root.x - out.x * sink, y: root.y - out.y * sink };
    const sides = (): void => {
      ctx.moveTo(back.x, back.y);
      ctx.quadraticCurveTo(root.x + out.x * h * 0.35, root.y + out.y * h * 0.35, apex.x, apex.y);
      ctx.quadraticCurveTo(root.x + out.x * h * 0.3 + along.x * 0.004, root.y + out.y * h * 0.3 + along.y * 0.004, front.x, front.y);
    };
    const skin = ctx.createLinearGradient(apex.x, apex.y, inner.x, inner.y);
    skin.addColorStop(0, SKIN_STRETCHED);
    skin.addColorStop(0.55, SKIN);
    skin.addColorStop(1, SKIN_GONE);
    ctx.save();
    ctx.beginPath();
    sides();
    ctx.quadraticCurveTo(inner.x, inner.y, back.x, back.y);
    ctx.closePath();
    ctx.fillStyle = skin;
    ctx.fill();
    // The spine itself, faint through the thin skin.
    ctx.strokeStyle = 'rgba(140,40,26,0.45)';
    ctx.lineCap = 'round';
    ctx.lineWidth = pose.length * 0.006;
    ctx.beginPath();
    ctx.moveTo(inner.x, inner.y);
    ctx.lineTo(apex.x - out.x * pose.length * 0.008, apex.y - out.y * pose.length * 0.008);
    ctx.stroke();
    ctx.beginPath();
    sides();
    ctx.lineWidth = pose.length * 0.012;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = a.ink ?? INK;
    ctx.stroke();
    ctx.restore();
  });
}
