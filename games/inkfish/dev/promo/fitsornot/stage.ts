import { BOIL_FPS } from '../../../src/art/textures';
import type { Pose } from '../chain';
import { drawFloatText, GROWTH_INK } from '../gameplay/hud';
import { CHALK } from '../gape/effects';
import { createRng } from '../../../src/logic/rng';
import { VIDEO } from '../short';
import { eyeOf, lipTips, type FangLook, type Pt } from './fang';

/**
 * The series' stage, shared by every episode: the midnight zone's water and
 * marine snow on a still camera, and Fang's cartoon reactions (tears, pain
 * lines, a sulky brow, burp bubbles). Never blood: an "ouch" is a jolt,
 * squeezed eyes and tears.
 */

/** Marine snow over the whole frame, pale on the dark water as the game's deep snow: specks swaying and sinking a little, twice round a loop. */
const FLAKES = (() => {
  const rng = createRng(1931);
  return Array.from({ length: 90 }, () => ({ x: rng(), y: rng(), r: 1.4 + rng() * 2.6, a: 0.12 + rng() * 0.28, phase: rng() * Math.PI * 2, wave: rng() < 0.12 }));
})();

export function drawStillSnow(ctx: CanvasRenderingContext2D, t: number, loopS: number): void {
  const turn = (2 * Math.PI * t) / loopS;
  ctx.save();
  ctx.fillStyle = PALE;
  ctx.strokeStyle = PALE;
  ctx.lineCap = 'round';
  for (const m of FLAKES) {
    const x = m.x * VIDEO.width + 14 * Math.sin(2 * turn + m.phase);
    const y = m.y * VIDEO.height + 10 * Math.sin(turn + m.phase);
    if (m.wave) {
      ctx.globalAlpha = 0.1;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) {
        const px = x - 40 + (k / 6) * 80;
        const py = y + Math.sin(k * 1.4 + m.phase) * 5;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      continue;
    }
    ctx.globalAlpha = m.a;
    ctx.beginPath();
    ctx.arc(x, y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-6);

const PALE = '#dfe8ff';
const TEAR = '#cfe9ff';
const TEAR_INK = '#1f3f8a';
const BROW_INK = '#0a1233';

function teardrop(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 2.1);
  ctx.bezierCurveTo(x + r * 0.5, y - r * 1.1, x + r, y - r * 0.4, x + r, y + r * 0.1);
  ctx.arc(x, y + r * 0.1, r, 0, Math.PI);
  ctx.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.5, y - r * 1.1, x, y - r * 2.1);
  ctx.closePath();
  ctx.fillStyle = TEAR;
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.strokeStyle = TEAR_INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.15, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

/** His eyes watering: a tear welling on the lower lid, and drops streaming down his cheek. `amount` 0 .. 1. */
export function drawTears(ctx: CanvasRenderingContext2D, f: FangLook, amount: number, t: number): void {
  if (amount <= 0.01) return;
  const { at, r } = eyeOf(f);
  // The welling tear on the lid, at the eye's lower front.
  teardrop(ctx, at.x + r * 0.35, at.y + r * 1.05, r * 0.42 * amount, amount);
  // Drops running down and back along the cheek, a new one every 0.3 s.
  for (let i = 0; i < 4; i++) {
    const age = (((t * 3.3 + i / 4) % 1) + 1) % 1;
    const x = at.x + r * 0.2 - age * r * 0.9;
    const y = at.y + r * 1.4 + age * r * 3.2;
    teardrop(ctx, x, y, r * 0.3, amount * (1 - age) * 0.95);
  }
}

/** Pain lines bursting round a point (the lip that got pinched or pricked). `u` 0 .. 1 over the burst. */
export function drawPainLines(ctx: CanvasRenderingContext2D, at: Pt, size: number, u: number, from = -2.6, spread = 2.6): void {
  if (u < 0 || u > 1) return;
  ctx.save();
  ctx.strokeStyle = CHALK;
  ctx.globalAlpha = u < 0.6 ? 1 : (1 - u) / 0.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = from + (i / 6) * spread;
    const r0 = size * (0.45 + 0.3 * u);
    const r1 = r0 + size * (i % 2 ? 0.28 : 0.5) * (1 - 0.3 * u);
    ctx.lineWidth = Math.max(4, size * 0.07) * (1 - 0.5 * u);
    ctx.beginPath();
    ctx.moveTo(at.x + r0 * Math.cos(a), at.y + r0 * Math.sin(a));
    ctx.lineTo(at.x + r1 * Math.cos(a), at.y + r1 * Math.sin(a));
    ctx.stroke();
  }
  ctx.restore();
}

/** A sulky brow over his eye: low at the front, `amount` 0 .. 1. */
export function drawBrow(ctx: CanvasRenderingContext2D, f: FangLook, amount: number): void {
  if (amount <= 0.01) return;
  const { at, r } = eyeOf(f);
  ctx.save();
  ctx.globalAlpha = amount;
  ctx.strokeStyle = BROW_INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.55;
  ctx.beginPath();
  ctx.moveTo(at.x - r * 1.05, at.y - r * 1.45);
  ctx.quadraticCurveTo(at.x - r * 0.05, at.y - r * 1.4, at.x + r * 0.95, at.y - r * 0.8);
  ctx.stroke();
  ctx.restore();
}

/** Bubbles out of his lips (a burp, a huff): `since` s after they start, over `life` s. */
export function drawBubbles(ctx: CanvasRenderingContext2D, f: FangLook, since: number, life = 1.1, count = 5): void {
  if (since < 0 || since > life) return;
  const { upper, lower } = lipTips(f);
  const mouth = { x: (upper.x + lower.x) / 2 + 10, y: (upper.y + lower.y) / 2 };
  ctx.save();
  ctx.strokeStyle = CHALK;
  for (let i = 0; i < count; i++) {
    const s = since - i * 0.08;
    if (s < 0) continue;
    const u = s / life;
    const r = (10 + 9 * ((i * 7) % 5)) * (0.6 + 0.6 * u);
    const x = mouth.x + 30 + i * 14 + 26 * Math.sin(s * 6 + i);
    const y = mouth.y - 20 - s * 260 - i * 18;
    ctx.globalAlpha = 0.9 * (1 - u);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = CHALK;
    ctx.fill();
  }
  ctx.restore();
}

/** A game text ("Pinched!", "Spiked!") over his head, as the game shows a death title, but just an "ouch". */
export function drawOuch(ctx: CanvasRenderingContext2D, text: string, pose: Pose, at: Pt, life: { readonly rise: number; readonly alpha: number } | null): void {
  if (!life) return;
  drawFloatText(ctx, text, at.x, Math.max(600, at.y - pose.length * 0.12 - 70 * life.rise), 96, life.alpha, GROWTH_INK);
}
