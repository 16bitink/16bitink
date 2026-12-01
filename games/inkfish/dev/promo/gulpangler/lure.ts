import { halo } from '../../../src/art/glowArt';
import type { Pt } from '../gulplobster/shell';
import { PAL } from './angler';

/**
 * The seadevil's lure, drawn on screen: the rod (a fin ray grown long, dark,
 * with a pale hairline), and the esca, a pale bulb with a dark pigment cap and
 * trailing filaments, glowing the game's cold white-blue (scenes/game/bosses/
 * seadevil.ts LURE_COLOR 0xd8f4ff). And the swallowed light, shining out
 * through the viper's stretched belly.
 */

const GLOW = '#d8f4ff';
const HALO = '#8fd2ff';

/** The rod from `from` to `bulb`, bowed through `bend`; `k` screen px per body unit, `alpha` how much of it shows in the dark. */
export function drawRod(ctx: CanvasRenderingContext2D, from: Pt, bend: Pt, bulb: Pt, k: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = Math.max(2, 4.2 * k);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(bend.x, bend.y, bulb.x, bulb.y);
  ctx.stroke();
  // Its lit upper edge, and a fine pale hairline along it.
  ctx.strokeStyle = '#7f8fae';
  ctx.globalAlpha = 0.75 * alpha;
  ctx.lineWidth = Math.max(1, 1.3 * k);
  ctx.beginPath();
  ctx.moveTo(from.x - 0.8 * k, from.y - 1.2 * k);
  ctx.quadraticCurveTo(bend.x - 0.8 * k, bend.y - 1.2 * k, bulb.x - 0.6 * k, bulb.y - 1 * k);
  ctx.stroke();
  ctx.restore();
}

/** The bulb at `at`, lit by `glow` (0 dark .. 1 bright, more for a flash); `heading` turns its cap and filaments with the rod's end. */
export function drawBulb(ctx: CanvasRenderingContext2D, at: Pt, k: number, glow: number, heading: number, clock: number): void {
  const r = 16 * k;
  if (glow > 0.01) {
    halo(ctx, at.x, at.y, 120 * k * (0.8 + 0.4 * Math.min(glow, 2)), HALO, 0.65 * Math.min(1, glow));
    halo(ctx, at.x, at.y, 44 * k, GLOW, 1 * Math.min(1, glow));
  }
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(heading + Math.PI / 2);
  // Filaments trailing below, swaying.
  ctx.strokeStyle = PAL.ink;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, 1.2 * k);
  for (const [dx, len, phase] of [[-5, 20, 0], [0, 26, 1.3], [5, 17, 2.4]] as const) {
    const sway = 4 * k * Math.sin(2 * Math.PI * 1.5 * clock + phase);
    ctx.beginPath();
    ctx.moveTo(dx * k, r * 0.8);
    ctx.quadraticCurveTo(dx * k + sway, r * 0.8 + len * 0.6 * k, dx * k + sway * 0.4, r * 0.8 + len * k);
    ctx.stroke();
  }
  // The bulb: pale and glassy, brightest at its heart.
  const g = ctx.createRadialGradient(0, r * 0.15, 0, 0, 0, r);
  const lit = Math.min(1, glow);
  g.addColorStop(0, lit > 0.05 ? '#ffffff' : '#b8c4cc');
  g.addColorStop(0.55, lit > 0.05 ? '#dff4ff' : '#8a96a2');
  g.addColorStop(1, lit > 0.05 ? '#9fd8f6' : '#5d6874');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.92, r, 0, 0, Math.PI * 2);
  ctx.fill();
  // The dark pigment cap that shades the light upwards, as the game draws it.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = PAL.black;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(-0.2 * r, -0.85 * r, 1.2 * r, 0.6 * r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = Math.max(1.2, 1.6 * k);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.92, r, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  if (glow > 0.01) halo(ctx, at.x, at.y, 16 * k, '#ffffff', 0.85 * Math.min(1, glow));
  if (glow > 1.02) drawFlare(ctx, at, k, glow - 1);
}

/** A flash: rays of light thrown out from the bulb. */
function drawFlare(ctx: CanvasRenderingContext2D, at: Pt, k: number, power: number): void {
  halo(ctx, at.x, at.y, 200 * k * power, GLOW, 0.8 * power);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = GLOW;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.85 * Math.min(1, power);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const r0 = 26 * k;
    const r1 = r0 + (i % 2 ? 60 : 110) * k * power;
    ctx.lineWidth = (i % 2 ? 4 : 7) * k;
    ctx.beginPath();
    ctx.moveTo(at.x + r0 * Math.cos(a), at.y + r0 * Math.sin(a));
    ctx.lineTo(at.x + r1 * Math.cos(a), at.y + r1 * Math.sin(a));
    ctx.stroke();
  }
  ctx.restore();
}

/** The swallowed light seen through the belly: a cold wash over the skin and a soft bright heart. */
export function drawBellyLight(ctx: CanvasRenderingContext2D, at: Pt, reach: number, glow: number): void {
  if (glow <= 0.01) return;
  const g = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, reach);
  g.addColorStop(0, `rgba(225,245,255,${(0.75 * glow).toFixed(3)})`);
  g.addColorStop(0.4, `rgba(150,215,255,${(0.32 * glow).toFixed(3)})`);
  g.addColorStop(1, 'rgba(150,215,255,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(at.x - reach, at.y - reach, 2 * reach, 2 * reach);
  ctx.restore();
  halo(ctx, at.x, at.y, reach * 0.35, '#ffffff', 0.6 * glow);
}
