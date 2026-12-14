import { INK } from '../../../src/art/pen';
import { VIDEO } from '../short';
import { flight, type Splinter } from './story';

/** The sky, the sea and what's thrown up, painted in code under and over the cut-outs. */

export interface Palette {
  readonly skyTop: string;
  readonly skyLow: string;
  readonly sea: string;
  readonly seaDeep: string;
  /** The underwater tint's colour, 'r,g,b'. */
  readonly under: string;
}

export const EPIC: Palette = { skyTop: '#2b3a46', skyLow: '#b9b29a', sea: '#3d5a63', seaDeep: '#14262e', under: '24,58,72' };
export const TENSE: Palette = { skyTop: '#3a4440', skyLow: '#a8a68c', sea: '#46574f', seaDeep: '#1c2824', under: '30,52,46' };
export const SHOCK: Palette = { skyTop: '#1d2a3c', skyLow: '#7f93a4', sea: '#2c4459', seaDeep: '#0e1a28', under: '18,40,62' };
export const SAD: Palette = { skyTop: '#55606a', skyLow: '#a9adb0', sea: '#5b6870', seaDeep: '#2a3238', under: '50,62,70' };

/** Paper grain over everything painted, so the code-drawn sky and sea read as wash on paper. */
export function drawGrain(ctx: CanvasRenderingContext2D, paper: HTMLCanvasElement, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(paper, 0, 0);
  ctx.restore();
}

/** A soft washed cloud: overlapping puffs that fade at their edges, a little lighter on top. */
function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, colour: string, alpha: number): void {
  const rgb = colour.startsWith('#') ? [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)).join(',') : colour.replace(/[^\d,]/g, '');
  ctx.save();
  for (const [dx, dy, r] of [[-0.35, 0.05, 0.22], [-0.1, -0.08, 0.28], [0.18, -0.02, 0.24], [0.4, 0.06, 0.17], [0, 0.1, 0.3]] as const) {
    const cx = x + dx * w;
    const cy = y + dy * w;
    const rr = r * w;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.42);
    const g = ctx.createRadialGradient(0, 0, rr * 0.1, 0, 0, rr);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(0.6, `rgba(${rgb},${alpha * 0.7})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The sky down to y, with a few washed clouds drifting by `drift` px. */
export function drawSky(ctx: CanvasRenderingContext2D, pal: Palette, toY: number, drift: number, clouds = true): void {
  const g = ctx.createLinearGradient(0, 0, 0, toY);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(-60, -60, VIDEO.width + 120, toY + 62);
  if (!clouds) return;
  cloud(ctx, 200 + drift, toY - 420, 520, pal.skyTop, 0.35);
  cloud(ctx, 820 + drift * 0.7, toY - 300, 640, pal.skyTop, 0.28);
  cloud(ctx, 520 + drift * 0.5, toY - 600, 700, pal.skyTop, 0.22);
  cloud(ctx, 900 + drift * 0.6, toY - 150, 380, '#f1eee2', 0.12);
}

/** The open sea from the horizon down, the swell drawn as inked wave marks that grow nearer the camera. */
export function drawSea(ctx: CanvasRenderingContext2D, pal: Palette, horizon: number, t: number): void {
  const g = ctx.createLinearGradient(0, horizon, 0, VIDEO.height);
  g.addColorStop(0, pal.sea);
  g.addColorStop(1, pal.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, horizon, VIDEO.width, VIDEO.height - horizon);
  // A pale glint along the horizon.
  ctx.fillStyle = 'rgba(240,236,220,0.35)';
  ctx.fillRect(0, horizon - 1, VIDEO.width, 3);
  ctx.save();
  ctx.lineCap = 'round';
  for (let row = 0; row < 26; row++) {
    const d = row / 25;
    const y = horizon + 8 + (VIDEO.height - horizon) * d * d;
    const size = 10 + 70 * d * d;
    ctx.lineWidth = 1 + 3 * d;
    for (let k = 0; k < 9; k++) {
      const x = ((k * 173 + row * 97 + t * (14 + 40 * d)) % (VIDEO.width + 200)) - 100;
      ctx.strokeStyle = (k + row) % 3 ? `rgba(16,24,30,${0.22 + 0.2 * d})` : `rgba(236,232,216,${0.18 + 0.2 * d})`;
      ctx.beginPath();
      ctx.moveTo(x - size, y);
      ctx.quadraticCurveTo(x - size / 2, y - size * 0.22, x, y);
      ctx.quadraticCurveTo(x + size / 2, y + size * 0.22, x + size, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The surface's wavy edge at y (screen), as a closed path down to the bottom of the frame. */
function surfacePath(ctx: CanvasRenderingContext2D, y: number, t: number, amp: number): void {
  ctx.beginPath();
  ctx.moveTo(0, VIDEO.height);
  for (let x = 0; x <= VIDEO.width; x += 20) ctx.lineTo(x, y + amp * Math.sin(x / 70 + t * 2.4) + amp * 0.5 * Math.sin(x / 31 - t * 3.1));
  ctx.lineTo(VIDEO.width, VIDEO.height);
  ctx.closePath();
}

/** Under the waterline: what's behind the water is seen through a blue-green tint, darker deeper; light ripples. */
export function drawUnderwater(ctx: CanvasRenderingContext2D, pal: Palette, waterY: number, t: number): void {
  ctx.save();
  surfacePath(ctx, waterY, t, 7);
  const g = ctx.createLinearGradient(0, waterY, 0, VIDEO.height);
  g.addColorStop(0, `rgba(${pal.under},0.42)`);
  g.addColorStop(0.35, `rgba(${pal.under},0.62)`);
  g.addColorStop(1, `rgba(${pal.under},0.9)`);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  // Light shafts from the surface.
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 120 + i * 170 + 30 * Math.sin(t * 0.8 + i);
    const sg = ctx.createLinearGradient(0, waterY, 0, waterY + 700);
    sg.addColorStop(0, 'rgba(160,200,200,0.10)');
    sg.addColorStop(1, 'rgba(160,200,200,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(x - 30, waterY);
    ctx.lineTo(x + 30, waterY);
    ctx.lineTo(x + 140, waterY + 700);
    ctx.lineTo(x + 20, waterY + 700);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // The surface line itself: a dark ink edge with a pale lip.
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(232,236,226,0.75)';
  ctx.beginPath();
  for (let x = 0; x <= VIDEO.width; x += 20) {
    const y = waterY + 7 * Math.sin(x / 70 + t * 2.4) + 3.5 * Math.sin(x / 31 - t * 3.1);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Foam where something breaks the surface: a white wash of lumps along the waterline, `w` wide. */
export function drawFoam(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, t: number, alpha = 1): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const n = Math.max(14, Math.round(w / 26));
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1);
    const px = x - w / 2 + w * s + 6 * Math.sin(t * 5 + i);
    const r = (10 + 16 * Math.sin(s * Math.PI)) * (0.8 + 0.3 * Math.sin(t * 7 + i * 2));
    ctx.fillStyle = i % 2 ? 'rgba(244,242,232,0.85)' : 'rgba(214,226,224,0.8)';
    ctx.beginPath();
    ctx.ellipse(px, y - r * 0.2, r * 1.4, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The sea thrown up by a hit: drops and spray flying from (x, y). */
export function drawSpray(ctx: CanvasRenderingContext2D, drops: readonly Splinter[], x: number, y: number, dt: number, power: number, floor = Infinity): void {
  if (dt < 0 || dt > 1.6) return;
  ctx.save();
  if (Number.isFinite(floor)) {
    ctx.beginPath();
    ctx.rect(-100, -100, VIDEO.width + 200, floor + 100);
    ctx.clip();
  }
  const fade = Math.max(0, 1 - dt / 1.6);
  // A burst of white water at the hit.
  const burst = Math.exp(-dt * 1.4) * power;
  const bg = ctx.createRadialGradient(x, y, 10, x, y, 260 * burst + 10);
  bg.addColorStop(0, `rgba(246,246,238,${Math.min(0.95, 0.95 * burst).toFixed(3)})`);
  bg.addColorStop(1, 'rgba(246,246,238,0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(x, y - 60 * burst, 300 * burst + 10, 190 * burst + 10, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const d of drops) {
    const f = flight(d, dt, power);
    if (y + f.y > floor) continue;
    ctx.fillStyle = d.shade > 0.5 ? `rgba(246,246,238,${(0.9 * fade).toFixed(3)})` : `rgba(206,222,224,${(0.85 * fade).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x + f.x, y + f.y, d.len * 0.7, d.len * 0.45, Math.atan2(d.vy + 2800 * dt, d.vx), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Planks broken off the hull: splintered strips of wood, spinning as they fly. */
export function drawSplinters(ctx: CanvasRenderingContext2D, bits: readonly Splinter[], x: number, y: number, dt: number, power: number, floor = Infinity): void {
  if (dt < 0 || dt > 1.9) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1.9 - dt) / 0.4);
  for (const b of bits) {
    const f = flight(b, dt, power);
    if (y + f.y > floor) continue;
    const L = b.len * (0.8 + 0.4 * power);
    const W = b.w;
    ctx.save();
    ctx.translate(x + f.x, y + f.y);
    ctx.rotate(Math.atan2(b.vy, b.vx) + f.rot);
    // A plank strip with jagged ends.
    ctx.beginPath();
    ctx.moveTo(-L / 2, -W / 2);
    ctx.lineTo(L / 2 - 6, -W / 2);
    ctx.lineTo(L / 2 + 4, -W / 6);
    ctx.lineTo(L / 2 - 3, W / 8);
    ctx.lineTo(L / 2 + 6, W / 2);
    ctx.lineTo(-L / 2 + 5, W / 2);
    ctx.lineTo(-L / 2 - 6, W / 5);
    ctx.lineTo(-L / 2 + 2, -W / 8);
    ctx.closePath();
    const light = 60 + 70 * b.shade;
    ctx.fillStyle = `rgb(${light + 46},${light + 18},${light - 18})`;
    ctx.fill();
    // The pale fresh wood at the broken end.
    ctx.fillStyle = 'rgba(232,206,160,0.9)';
    ctx.fillRect(L / 2 - 8, -W / 2 + 2, 7, W - 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    // The grain.
    ctx.strokeStyle = 'rgba(40,24,14,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-L / 2 + 4, 0);
    ctx.lineTo(L / 2 - 6, -1);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** A soft dark edge round the frame. */
export function drawVignette(ctx: CanvasRenderingContext2D, strength: number): void {
  const g = ctx.createRadialGradient(VIDEO.width / 2, 860, 380, VIDEO.width / 2, 900, 1300);
  g.addColorStop(0, 'rgba(4,6,10,0)');
  g.addColorStop(1, `rgba(4,6,10,${(0.7 * strength).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}
