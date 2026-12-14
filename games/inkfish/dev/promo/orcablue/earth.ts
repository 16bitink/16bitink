import { INK } from '../../../src/art/pen';
import { cycles } from './story';

/**
 * A little painted Earth for "Biggest animal on Earth…": an ocean-blue disc
 * washed darker on its night side, two inked continents (the Americas'
 * outline is too fussy at this size, so Africa and Eurasia, roughly), soft
 * cloud streaks and a catchlight; it pops in with a small overshoot.
 */

type Pt = { readonly x: number; readonly y: number };

/** Africa and Europe, in units of the globe's radius, the globe's middle at 0. */
const AFRICA: readonly Pt[] = [
  { x: -0.18, y: -0.32 }, { x: 0.12, y: -0.36 }, { x: 0.3, y: -0.2 }, { x: 0.42, y: -0.06 }, { x: 0.36, y: 0.12 },
  { x: 0.24, y: 0.3 }, { x: 0.16, y: 0.56 }, { x: 0.04, y: 0.66 }, { x: -0.04, y: 0.5 }, { x: -0.08, y: 0.26 },
  { x: -0.2, y: 0.1 }, { x: -0.36, y: 0.02 }, { x: -0.42, y: -0.14 },
];
const EUROPE: readonly Pt[] = [
  { x: -0.3, y: -0.44 }, { x: -0.16, y: -0.62 }, { x: 0.06, y: -0.74 }, { x: 0.34, y: -0.7 }, { x: 0.56, y: -0.56 },
  { x: 0.62, y: -0.36 }, { x: 0.44, y: -0.34 }, { x: 0.2, y: -0.42 }, { x: -0.02, y: -0.4 },
];

function blob(ctx: CanvasRenderingContext2D, pts: readonly Pt[], r: number): void {
  ctx.beginPath();
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    const mid = { x: ((p.x + q.x) / 2) * r, y: ((p.y + q.y) / 2) * r };
    if (i === 0) ctx.moveTo(mid.x, mid.y);
    else ctx.quadraticCurveTo(p.x * r, p.y * r, mid.x, mid.y);
  });
  const p = pts[0]!;
  const q = pts[1]!;
  ctx.quadraticCurveTo(p.x * r, p.y * r, ((p.x + q.x) / 2) * r, ((p.y + q.y) / 2) * r);
  ctx.closePath();
}

export function drawEarth(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, show: number, t: number): void {
  const pop = show < 1 ? 0.6 + 0.4 * show + 0.15 * Math.sin(show * Math.PI) : 1;
  ctx.save();
  ctx.globalAlpha = Math.min(1, show * 1.4);
  ctx.translate(x, y + 6 * Math.sin(cycles(2, t)));
  ctx.scale(pop, pop);
  // A soft halo of air round it.
  const halo = ctx.createRadialGradient(0, 0, r * 0.9, 0, 0, r * 1.35);
  halo.addColorStop(0, 'rgba(170,215,255,0.45)');
  halo.addColorStop(1, 'rgba(170,215,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-r * 1.4, -r * 1.4, r * 2.8, r * 2.8);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  const sea = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  sea.addColorStop(0, '#5aa3d8');
  sea.addColorStop(0.7, '#2b6aa6');
  sea.addColorStop(1, '#173f6e');
  ctx.fillStyle = sea;
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (const land of [AFRICA, EUROPE]) {
    blob(ctx, land, r);
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, '#9bb86a');
    g.addColorStop(0.6, '#6f9a4c');
    g.addColorStop(1, '#b49a62');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(27,26,31,0.55)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  // Cloud streaks, drifting.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const yy = (-0.6 + i * 0.38) * r;
    const dx = (((cycles(1, t) / (2 * Math.PI) + i * 0.3) % 1) - 0.5) * r * 0.6;
    ctx.lineWidth = 5 - i * 0.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5 + dx, yy);
    ctx.quadraticCurveTo(dx, yy - 8, r * 0.4 + dx, yy + 4);
    ctx.stroke();
  }
  // The night side.
  const night = ctx.createLinearGradient(-r, 0, r, 0);
  night.addColorStop(0, 'rgba(5,10,30,0)');
  night.addColorStop(0.55, 'rgba(5,10,30,0.05)');
  night.addColorStop(1, 'rgba(5,10,30,0.55)');
  ctx.fillStyle = night;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.restore();
  // The catchlight and the inked rim.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.42, -r * 0.48, r * 0.16, r * 0.09, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}
