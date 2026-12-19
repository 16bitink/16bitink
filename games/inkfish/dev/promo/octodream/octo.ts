import { INK, Pen } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { curlArm } from '../octopus/geom';
import { ARM_W, type Body, drawArm, drawBody, drawWeb, eyeOnScreen, FAR, NEAR, ROOTS, rootOf } from '../octopus/octoArt';
import { VIDEO } from '../short';
import { cycles, type OctoPose, type PatternKind, type Skin } from './story';

/**
 * The game's giant Pacific octopus (octopus/octoArt.ts), asleep: eyes shut,
 * arms curled, the whole body drawn on its own layer so its skin can be
 * graded (pale, dark) and a flashing pattern laid over it, outlines kept.
 */

import type { Pt } from '../../../src/art/pen';

const ARM_LEN = 330;
const BAND_DARK = '#4a130e';
const BAND_LIGHT = '#f6e0c6';

function bodyOf(s: OctoPose, t: number): Body {
  return {
    x: s.x, y: s.y, angle: s.angle, scale: s.scale, lean: s.lean, breathe: 1 + 0.03 * Math.sin(cycles(8, t)), gaze: { x: s.gazeX, y: s.gazeY },
    lid: s.lid, brow: s.brow, flush: s.flush, lineK: 1,
  };
}

function armPaths(s: OctoPose, b: Body, t: number): Pt[][] {
  return ROOTS.map((r, i) => {
    const side = r.x >= 0 ? 1 : -1;
    const spread = (r.x / 46) * (0.28 + 0.5 * s.reach + 1.1 * s.coil);
    const heading = s.angle + Math.PI / 2 + spread;
    const length = ARM_LEN * s.scale * (0.7 + 0.4 * s.reach + 0.06 * Math.sin(i * 2.3)) * (1 + 0.25 * s.coil);
    const curl = side * (1 - s.reach) * (1.7 + 3.4 * s.coil + 0.3 * Math.sin(i * 1.7));
    const ripple = 0.1 + 0.25 * s.reach;
    return curlArm(rootOf(b, i), heading, length, curl, ripple, cycles(8, t) + i * 0.9);
  });
}

/** Draws the octopus whole (no grading); `boil` is the line-boil frame. */
export function drawOctopus(ctx: CanvasRenderingContext2D, s: OctoPose, t: number, boil: number): void {
  const b = bodyOf(s, t);
  const arms = armPaths(s, b, t);
  const b3 = boil % BOIL_FRAMES;
  const w0 = ARM_W * s.scale;
  const look = (i: number, far: boolean): Parameters<typeof drawArm>[2] => ({
    w0: w0 * (far ? 0.92 : 1), seed: 4001 + i * 131 + b3 * 977, side: i < 2 || (i >= 4 && i < 6) ? -1 : 1, far, flush: s.flush, wEnd: 0.06,
  });
  for (const i of FAR) drawArm(ctx, arms[i]!, look(i, true));
  for (const [a, c] of [[4, 5], [5, 6], [6, 7]] as const) drawWeb(ctx, arms[a]!, arms[c]!, 0.14, 51 + a + b3, w0, { far: true, flush: s.flush });
  drawBody(ctx, b, 7001 + b3 * 977);
  for (const i of NEAR) drawArm(ctx, arms[i]!, look(i, false));
  for (const [a, c] of [[7, 0], [0, 1], [1, 2], [2, 3]] as const) drawWeb(ctx, arms[a]!, arms[c]!, 0.07, 51 + a + b3, w0, { flush: s.flush });
}

// ---------------------------------------------------------------- the skin's pattern

/** A wobbling polyline across the frame: `angle` its direction, `off` its offset from the centre. */
function wobbly(ctx: CanvasRenderingContext2D, angle: number, off: number, wid: number, seed: number): void {
  const dir = { x: Math.cos(angle), y: Math.sin(angle) };
  const nrm = { x: -dir.y, y: dir.x };
  const c = { x: VIDEO.width / 2, y: VIDEO.height / 2 };
  const span = 1500;
  ctx.lineWidth = wid;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const s = -span + (i / 40) * span * 2;
    const w = 26 * Math.sin(i * 0.6 + seed) + 14 * Math.sin(i * 1.7 + seed * 2);
    const x = c.x + dir.x * s + nrm.x * (off + w);
    const y = c.y + dir.y * s + nrm.y * (off + w);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function paintPattern(ctx: CanvasRenderingContext2D, kind: PatternKind, drift: number, alt: number): void {
  const [dark, light] = alt ? [BAND_LIGHT, BAND_DARK] : [BAND_DARK, BAND_LIGHT];
  ctx.lineCap = 'round';
  if (kind === 'bands') {
    for (let i = -8; i <= 8; i++) {
      ctx.strokeStyle = i % 2 ? dark : light;
      wobbly(ctx, 0.75, i * 95 + drift, 78, i * 1.3);
    }
  } else if (kind === 'stripes') {
    for (let i = -22; i <= 22; i++) {
      ctx.strokeStyle = i % 2 ? dark : light;
      wobbly(ctx, -0.35, i * 48 + drift, 26, i * 0.7);
    }
  } else if (kind === 'spots') {
    const rng = createRng(31 + alt);
    for (let r = -1; r < 14; r++) {
      for (let c = -1; c < 9; c++) {
        const x = c * 150 + (r % 2) * 75 + drift * 0.3 + (rng() - 0.5) * 30;
        const y = r * 140 + (rng() - 0.5) * 30;
        ctx.fillStyle = (r + c) % 2 ? dark : light;
        ctx.beginPath();
        ctx.arc(((x % 1300) + 1300) % 1300 - 100, y, 28 + rng() * 26, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (kind === 'mottle') {
    const rng = createRng(77 + alt * 5);
    for (let i = 0; i < 70; i++) {
      const x = rng() * 1180 - 50;
      const y = rng() * 1980 - 30;
      const rx = 40 + rng() * 90;
      ctx.fillStyle = i % 3 ? dark : light;
      ctx.beginPath();
      ctx.ellipse(x + 0.2 * drift, y, rx, rx * (0.4 + rng() * 0.5), rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export interface OctoLayers {
  readonly body: HTMLCanvasElement;
  readonly pattern: HTMLCanvasElement;
}

export function makeOctoLayers(): OctoLayers {
  const make = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = VIDEO.width;
    c.height = VIDEO.height;
    return c;
  };
  return { body: make(), pattern: make() };
}

/** Draws the octopus onto `ctx` with its skin: graded pale or dark, a pattern over it. */
function drawSleeperSkin(ctx: CanvasRenderingContext2D, layers: OctoLayers, pose: OctoPose, skin: Skin, t: number, boil: number): void {
  const bctx = layers.body.getContext('2d')!;
  bctx.clearRect(0, 0, VIDEO.width, VIDEO.height);
  drawOctopus(bctx, pose, t, boil);
  ctx.drawImage(layers.body, 0, 0);
  if (skin.pale > 0.01) {
    ctx.save();
    ctx.filter = 'saturate(0.04) brightness(2.5) contrast(0.55)';
    ctx.globalAlpha = Math.min(1, skin.pale);
    ctx.drawImage(layers.body, 0, 0);
    ctx.restore();
  }
  if (skin.dark > 0.01) {
    ctx.save();
    ctx.filter = 'brightness(0.32) saturate(1.3) contrast(1.2)';
    ctx.globalAlpha = Math.min(1, skin.dark);
    ctx.drawImage(layers.body, 0, 0);
    ctx.restore();
  }
  if (skin.pattern === 'none' || skin.amount < 0.02) return;
  const pctx = layers.pattern.getContext('2d')!;
  pctx.save();
  pctx.globalCompositeOperation = 'source-over';
  pctx.clearRect(0, 0, VIDEO.width, VIDEO.height);
  paintPattern(pctx, skin.pattern, skin.drift, skin.alt);
  pctx.globalCompositeOperation = 'destination-in';
  pctx.drawImage(layers.body, 0, 0);
  pctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.78 * skin.amount;
  ctx.drawImage(layers.pattern, 0, 0);
  ctx.restore();
  // The eyes stay clear of the pattern.
  const body = bodyOf(pose, t);
  for (const k of [0, 1] as const) {
    const e = eyeOnScreen(body, k);
    ctx.save();
    ctx.beginPath();
    ctx.arc(e.x, e.y, 26 * pose.scale, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(layers.body, 0, 0);
    ctx.restore();
  }
  ctx.save();
  // The pen's outline over the pattern, so the skin stays drawn.
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.5;
  ctx.filter = 'grayscale(1) contrast(3) brightness(0.9)';
  ctx.drawImage(layers.body, 0, 0);
  ctx.restore();
}

/** Bold curved lid lines over both eyes, so the shut eyes read at a glance. */
export function drawShutEyes(ctx: CanvasRenderingContext2D, pose: OctoPose, t: number, boil: number): void {
  if (pose.lid < 0.9) return;
  const body = bodyOf(pose, t);
  const pen = new Pen(ctx, 6600 + (boil % BOIL_FRAMES) * 977, 0.8);
  for (const k of [0, 1] as const) {
    const e = eyeOnScreen(body, k);
    const r = 24 * pose.scale;
    const a = pose.angle;
    const at = (dx: number, dy: number): Pt => ({ x: e.x + (dx * Math.cos(a) - dy * Math.sin(a)) * r, y: e.y + (dx * Math.sin(a) + dy * Math.cos(a)) * r });
    pen.stroke([at(-1.1, -0.05), at(-0.6, 0.45), at(0, 0.6), at(0.6, 0.45), at(1.1, -0.05)], 6 * Math.max(1, pose.scale / 1.6), INK, 1, false);
    for (const d of [-0.7, 0, 0.7]) pen.stroke([at(d, 0.55), at(d * 1.15, 0.95)], 3.5, INK, 0.9, false);
  }
}

export { INK };

export function drawSleeper(ctx: CanvasRenderingContext2D, layers: OctoLayers, pose: OctoPose, skin: Skin, t: number, boil: number): void {
  drawSleeperSkin(ctx, layers, pose, skin, t, boil);
  drawShutEyes(ctx, pose, t, boil);
}
