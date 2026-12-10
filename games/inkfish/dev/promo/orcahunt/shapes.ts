import { INK, PAPER } from '../../../src/art/pen';

/**
 * Small code-drawn shapes for the diagrams and the cut-aways (never the
 * animals of the ladder, which are paintings): an orca's dorsal fin at the
 * surface, top-down orca and whale silhouettes, foam, sound rings, a
 * stopwatch, a heart, a shield.
 */

const TAU = Math.PI * 2;

/** An orca's dorsal fin standing `h` px out of the water at (x, y) (its base), leaning back away from `face`. */
export function drawFin(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, face: 1 | -1, alpha = 1, colour = '#0d0f12'): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(face, 1);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-h * 0.45, 0);
  ctx.quadraticCurveTo(h * 0.05, -h * 0.35, h * 0.12, -h);
  ctx.quadraticCurveTo(h * 0.2, -h * 0.45, h * 0.55, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(-h * 0.6, -2, h * 1.3, 4);
  ctx.restore();
}

/** An orca seen from above, `len` px, heading along `angle`: black body, white eye patches, flukes. */
export function drawOrcaTop(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, angle: number, t: number, alpha = 1): void {
  if (alpha <= 0) return;
  const w = len * 0.24;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  const sway = Math.sin(t * 5 + x * 0.01) * 0.25;
  ctx.fillStyle = '#0d0f12';
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.45, -w * 0.6, len * 0.1, -w * 0.55, -len * 0.25, -w * 0.3);
  ctx.quadraticCurveTo(-len * 0.4, -w * 0.12, -len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.4, w * 0.12, -len * 0.25, w * 0.3);
  ctx.bezierCurveTo(len * 0.1, w * 0.55, len * 0.45, w * 0.6, len * 0.5, 0);
  ctx.fill();
  // Pectoral fins and flukes.
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(len * 0.18, s * w * 0.55, len * 0.09, w * 0.18, s * 0.6, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.translate(-len * 0.42, 0);
    ctx.rotate(sway);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-len * 0.06, s * w * 0.4, -len * 0.12, s * w * 0.75);
    ctx.quadraticCurveTo(-len * 0.05, s * w * 0.2, -len * 0.02, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#f4f6f6';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(len * 0.3, s * w * 0.3, len * 0.07, w * 0.12, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(200,205,210,0.5)';
  ctx.beginPath();
  ctx.ellipse(-len * 0.05, 0, len * 0.1, w * 0.18, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** A big whale from above (sperm whale: blunt and grey; blue whale: long, mottled blue-grey). */
export function drawWhaleTop(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, angle: number, kind: 'sperm' | 'blue', alpha = 1, t = 0): void {
  if (alpha <= 0) return;
  const sperm = kind === 'sperm';
  const w = len * (sperm ? 0.2 : 0.13);
  const [dark, mid, light] = sperm ? ['#3e3b39', '#6b6662', '#8f8984'] : ['#34536d', '#55799a', '#86a6c2'];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(10,14,20,0.75)';
  ctx.lineWidth = Math.max(2, len * 0.008);
  // Flukes first, so the body overlaps their root.
  const sway = Math.sin(t * 2 + x * 0.003) * 0.2;
  ctx.save();
  ctx.translate(-len * 0.38, 0);
  ctx.rotate(sway);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-len * 0.04, -w * 0.7, -len * 0.11, -w * 1.15);
  ctx.quadraticCurveTo(-len * 0.08, -w * 0.3, -len * 0.1, 0);
  ctx.quadraticCurveTo(-len * 0.08, w * 0.3, -len * 0.11, w * 1.15);
  ctx.quadraticCurveTo(-len * 0.04, w * 0.7, 0, 0);
  ctx.fillStyle = dark;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // Body: square head for the sperm whale, pointed rostrum for the blue.
  ctx.beginPath();
  if (sperm) {
    ctx.moveTo(len * 0.5, -w * 0.38);
    ctx.quadraticCurveTo(len * 0.53, 0, len * 0.5, w * 0.38);
  } else ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.3, w * 0.6, -len * 0.1, w * 0.5, -len * 0.4, w * 0.1);
  ctx.lineTo(-len * 0.4, -w * 0.1);
  ctx.bezierCurveTo(-len * 0.1, -w * 0.5, len * 0.3, -w * 0.6, len * 0.5, sperm ? -w * 0.38 : 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -w * 0.5, 0, w * 0.5);
  g.addColorStop(0, dark);
  g.addColorStop(0.5, light);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.stroke();
  // Back ridge, blowhole and flippers.
  ctx.strokeStyle = mid;
  ctx.lineWidth = Math.max(1.5, len * 0.006);
  ctx.beginPath();
  ctx.moveTo(len * 0.3, 0);
  ctx.lineTo(-len * 0.3, 0);
  ctx.stroke();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(sperm ? len * 0.46 : len * 0.3, sperm ? -w * 0.22 : 0, len * 0.012, len * 0.006, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(len * 0.22, side * w * 0.42);
    ctx.quadraticCurveTo(len * 0.12, side * w * (sperm ? 0.75 : 0.9), len * 0.08, side * w * 0.46);
    ctx.fill();
  }
  if (sperm) {
    ctx.strokeStyle = 'rgba(30,28,26,0.35)';
    ctx.lineWidth = Math.max(1, len * 0.003);
    for (let k = 0; k < 6; k++) {
      const u = -0.25 + k * 0.08;
      ctx.beginPath();
      ctx.moveTo(len * u, -w * 0.3);
      ctx.quadraticCurveTo(len * (u + 0.02), 0, len * u, w * 0.3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** White foam: a burst of `n` blobs around (x, y), `r` px wide, 0..1 `u` grows and fades it. */
export function drawFoam(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, u: number, seed = 1): void {
  if (u <= 0 || u >= 1) return;
  ctx.save();
  ctx.globalAlpha = 1 - u * u;
  ctx.fillStyle = '#f4fbff';
  for (let k = 0; k < 26; k++) {
    const a = (k * 2.399 + seed) % TAU;
    const d = r * (0.2 + 0.8 * u) * (0.4 + ((k * 37 + seed * 11) % 10) / 16);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6 - u * r * 0.3, r * 0.12 * (1 - u * 0.5), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Sound rings pulsing out of (x, y). */
export function drawRings(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, alpha: number, colour = '#ffe27a'): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 5;
  for (let k = 0; k < 3; k++) {
    const u = (t * 0.9 + k / 3) % 1;
    ctx.globalAlpha = alpha * (1 - u);
    ctx.beginPath();
    ctx.arc(x, y, 30 + u * 150, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 30 + u * 150, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

/** A stopwatch, its hand at `frac` of a turn. */
export function drawStopwatch(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, frac: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = r * 0.1;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillRect(x - r * 0.15, y - r * 1.32, r * 0.3, r * 0.25);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    ctx.fillRect(x + Math.cos(a) * r * 0.8 - 3, y + Math.sin(a) * r * 0.8 - 3, 6, 6);
  }
  ctx.strokeStyle = '#d8312b';
  ctx.lineWidth = r * 0.08;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  const a = frac * TAU - Math.PI / 2;
  ctx.lineTo(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75);
  ctx.stroke();
  ctx.restore();
}

/** A heart (the favourite, the gift). */
export function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, alpha: number, colour = '#ff4d6d'): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.9, y - s * 0.2, x - s * 0.4, y - s * 0.85, x, y - s * 0.3);
  ctx.bezierCurveTo(x + s * 0.4, y - s * 0.85, x + s * 0.9, y - s * 0.2, x, y + s * 0.35);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** A shield (size is armour). */
export function drawShield(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffcf33';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * 0.8, y - s * 0.7);
  ctx.quadraticCurveTo(x + s * 0.8, y + s * 0.5, x, y + s);
  ctx.quadraticCurveTo(x - s * 0.8, y + s * 0.5, x - s * 0.8, y - s * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** A long dark back breaking the surface line at y, `len` px, sliding by `u` (a teaser). */
export function drawBack(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#1a2430';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + len * 0.5, y - len * 0.08, x + len, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
