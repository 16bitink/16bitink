import { bodyProportions } from '../../../src/art/fishArt';
import { C, heightAt, xAt } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import { INK } from '../../../src/art/pen';
import type { Pose } from '../chain';
import { drawSwimmer } from '../gape/swimmer';
import { drawPufferFace, drawSpines } from '../gulppuffer/puffer';
import type { Sprite } from '../sprites';

/**
 * The puffer on screen: the game's own drawing (swimmer), its standing
 * spines and face, and the little extras this short puts on it: a bow tie
 * and a rose for the date, lashes, a bow and a blush for her, a flapping
 * fin for the work.
 */

const A = ANATOMY.puffer;
const HL = bodyProportions('puffer').hl;

export interface PufferLook {
  /** Screen centre and body length, px. */
  readonly x: number;
  readonly y: number;
  readonly length: number;
  /** Swimming direction, radians (0 = right, y down); the fish stays upright whichever way it goes. */
  readonly heading?: number;
  /** Nose-down droop, radians. */
  readonly droop?: number;
  readonly mirrored?: boolean;
  readonly beat: number;
  readonly effort: number;
  /** Spines out 0 .. 1, smugness 0 .. 1, tongue out 0 .. 1. */
  readonly spines?: number;
  readonly smug?: number;
  readonly tongue?: number;
  /** Extras, 0 .. 1 (their pop-in). */
  readonly dateOutfit?: number;
  readonly her?: boolean;
  readonly flap?: number;
}

/** The fish's own frame: origin at its centre, units texture px (the drawing faces right). */
function inFish(ctx: CanvasRenderingContext2D, pose: Pose): void {
  ctx.translate(pose.x, pose.y);
  ctx.scale(pose.facing, 1);
  ctx.rotate(-pose.tilt);
  const k = pose.length / (2 * HL);
  ctx.scale(k, k);
}

const eye = (): { x: number; y: number; r: number } => ({ x: xAt(A, A.eye.t) - C, y: -heightAt(A, A.eye.t) * 0.3, r: A.eye.r });

/** A bow tie under the chin, red with an ink edge. */
function drawBowTie(ctx: CanvasRenderingContext2D, s: number): void {
  const t = A.eye.t + 0.1;
  const x = xAt(A, t) - C;
  const y = heightAt(A, t) * 0.62;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#c8344a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(d * 20, -11);
    ctx.lineTo(d * 20, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** A rose held in the beak by its stem. */
function drawRose(ctx: CanvasRenderingContext2D, s: number): void {
  const nx = xAt(A, 0) - C;
  ctx.save();
  ctx.translate(nx - 4, 6);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(16, -4, 40, -22);
  ctx.stroke();
  ctx.strokeStyle = '#3f8f4a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(16, -4, 40, -22);
  ctx.stroke();
  ctx.fillStyle = '#4fa85a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(18, -2, 9, 4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d83a58';
  ctx.beginPath();
  ctx.arc(46, -28, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(46, -28, 6.5, 0.4, Math.PI * 1.7);
  ctx.arc(46.5, -28.5, 2.8, 0.2, Math.PI * 1.6);
  ctx.stroke();
  ctx.restore();
}

/** Lashes, a pink bow on the head and a blush: her. */
function drawHer(ctx: CanvasRenderingContext2D): void {
  const e = eye();
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  for (const a of [-1.1, -0.55, 0]) {
    const ax = e.x + Math.cos(a - Math.PI / 2 + 0.3) * e.r * 1.05;
    const ay = e.y + Math.sin(a - Math.PI / 2 + 0.3) * e.r * 1.05;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + Math.cos(a - Math.PI / 2 + 0.3) * e.r * 0.75, ay + Math.sin(a - Math.PI / 2 + 0.3) * e.r * 0.75 - 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,110,140,0.5)';
  ctx.beginPath();
  ctx.ellipse(e.x - e.r * 0.4, e.y + e.r * 2.0, e.r * 1.3, e.r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = e.x + 4;
  const by = -heightAt(A, A.eye.t) * 1.0;
  ctx.fillStyle = '#ee6fa0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + d * 24, by - 20, bx + d * 28, by - 2);
    ctx.quadraticCurveTo(bx + d * 22, by + 8, bx, by);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(bx, by, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** A pectoral fin beating, a fan of ink rays (`phase` in radians). */
function drawFlapFin(ctx: CanvasRenderingContext2D, phase: number, amount: number): void {
  const x = xAt(A, 0.34) - C;
  const y = heightAt(A, 0.34) * 0.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.55 * Math.sin(phase) * amount + 0.4);
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(244,237,200,0.82)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-18, 6, -40, 22);
  ctx.quadraticCurveTo(-26, 32, -4, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const [ex, ey] of [[-30, 18], [-22, 22], [-14, 20]] as const) {
    ctx.moveTo(-2, 4);
    ctx.lineTo(ex, ey);
  }
  ctx.stroke();
  ctx.restore();
}

/** The pose for a look: upright whichever way the fish heads, nose down by the droop. */
export function poseOf(look: PufferLook): Pose {
  const h = look.heading ?? 0;
  const goesLeft = look.mirrored ?? Math.cos(h) < 0;
  const tilt = -Math.atan2(Math.sin(h), Math.max(Math.abs(Math.cos(h)), 1e-6)) - (look.droop ?? 0);
  return {
    j: 0, shape: 'puffer', age: 0, x: look.x, y: look.y, length: look.length, facing: goesLeft ? -1 : 1, tilt, beat: look.beat, effort: look.effort,
  };
}

/** Draws the puffer with every extra its look asks for. */
export function drawPuffer(ctx: CanvasRenderingContext2D, sprite: Sprite, boil: number, look: PufferLook): void {
  const pose = poseOf(look);
  drawSwimmer(ctx, sprite, pose, boil);
  if ((look.flap ?? 0) > 0) {
    ctx.save();
    inFish(ctx, pose);
    drawFlapFin(ctx, look.beat * 0.5, look.flap!);
    ctx.restore();
  }
  if ((look.spines ?? 0) > 0.02) drawSpines(ctx, pose, look.spines!, 1, 1);
  drawPufferFace(ctx, pose, 1, 1, look.smug ?? 0, look.tongue ?? 0);
  if (look.her || (look.dateOutfit ?? 0) > 0.01) {
    ctx.save();
    inFish(ctx, pose);
    if (look.her) drawHer(ctx);
    if ((look.dateOutfit ?? 0) > 0.01) {
      drawBowTie(ctx, look.dateOutfit!);
      drawRose(ctx, look.dateOutfit!);
    }
    ctx.restore();
  }
}

/** A screen point on the fish (texture px from its centre) for the pose a look gives. */
export function onFish(look: PufferLook, tx: number, ty: number): { x: number; y: number } {
  const pose = poseOf(look);
  const k = pose.length / (2 * HL);
  const x = tx * k * pose.facing;
  const y = ty * k;
  const c = Math.cos(-pose.tilt);
  const s = Math.sin(-pose.tilt);
  return { x: pose.x + x * c - y * s, y: pose.y + x * s + y * c };
}

/** Where the fish's eye is on screen (for sweat and hearts). */
export const eyeOn = (look: PufferLook): { x: number; y: number } => onFish(look, eye().x, eye().y);
