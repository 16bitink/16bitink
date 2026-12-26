import { clamp01, mixN, ramp } from './brushes';

/** The evidence stamp of the HUD (../hud.ts) for a scene that has no gauge: it lands big, then rests in the corner. */
export function stamp(ctx: CanvasRenderingContext2D, text: string, age: number): void {
  if (age < 0) return;
  const hit = clamp01(age / 0.13);
  const rest = ramp(age, 1.3, 1.75);
  const k = mixN(mixN(2.6, 1.25, hit), 0.72, rest);
  ctx.save();
  ctx.globalAlpha = Math.min(1, hit * 1.4);
  ctx.translate(mixN(1610, 1752, rest), mixN(170, 84, rest));
  ctx.rotate(mixN(-0.13, -0.06, rest));
  ctx.scale(k, k);
  ctx.font = '400 58px "Luckiest Guy"';
  const half = ctx.measureText(text).width / 2 + 28;
  ctx.strokeStyle = '#c62a22';
  ctx.beginPath();
  ctx.roundRect(-half, -44, half * 2, 88, 12);
  ctx.fillStyle = 'rgba(255,250,234,0.94)';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-half + 10, -34, half * 2 - 20, 68, 12);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#c62a22';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 5);
  ctx.restore();
}
