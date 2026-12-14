import { C, heightAt, outline, xAt } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import { FISH_TEX } from '../../../src/art/fishArt';
import { INK } from '../../../src/art/pen';
import type { Sprite } from '../sprites';

/**
 * The queen parrotfish look, for this short only: the game's parrotfish
 * drawing (art/fish/species/reef.ts) repainted on a copy of the baked sprite.
 * Layered washes over its own ink: a blue back over bright blue-green flanks
 * to a pale belly (countershaded), each big plate scale edged in hot pink
 * (the net pattern), salmon stripes round the snout, pink fins, a realistic
 * gold eye with a catchlight, and the fused-teeth beak drawn big and white,
 * shut. The game's art is untouched.
 */

interface Pt {
  readonly x: number;
  readonly y: number;
}

const A = ANATOMY.parrotfish;
const BACK = '#0e5a8c';
const FLANK = '#1fb3a4';
const LOW = '#47d2b2';
const BELLY = '#c4f1df';
const NET = '#ff7aa8';
const STRIPE = '#ff8fb3';
const FIN = '#f39ac0';
const BEAK = '#f6f1df';
const BEAK_BASE = '#8fd6c6';

const EYE_T = A.eye.t;
export const EYE = { x: xAt(A, EYE_T), y: C - heightAt(A, EYE_T) * 0.3 } as const;
const EYE_R = A.eye.r;
const NOSE_X = xAt(A, 0);

function trace(g: CanvasRenderingContext2D, pts: readonly Pt[], close = true): void {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
  if (close) g.closePath();
}

/** Multiplies a wash over what's drawn, only where the fish is (keeps its alpha). */
function wash(g: CanvasRenderingContext2D, src: HTMLCanvasElement, side: number, clip: (l: CanvasRenderingContext2D) => void, fill: string | CanvasGradient): void {
  const layer = document.createElement('canvas');
  layer.width = side;
  layer.height = side;
  const l = layer.getContext('2d')!;
  l.drawImage(g.canvas, 0, 0);
  l.save();
  clip(l);
  l.globalCompositeOperation = 'multiply';
  l.fillStyle = fill;
  l.fillRect(0, 0, side, side);
  l.restore();
  l.globalCompositeOperation = 'destination-in';
  l.drawImage(src, 0, 0);
  g.clearRect(0, 0, side, side);
  g.drawImage(layer, 0, 0);
}

/** The big plate scales, each edged in pink with a lighter wash in its middle: the net. */
function drawNet(g: CanvasRenderingContext2D): void {
  const s = 6.5;
  let row = 0;
  for (let v = -0.85; v <= 0.85; v += (s * 1.5) / A.hh, row++) {
    for (let t = 0.3 + (row % 2) * (s / (2 * A.hl)); t < 0.97; t += (s * 1.7) / (2 * A.hl)) {
      const x = xAt(A, t);
      const y = C + heightAt(A, t) * v;
      const arc: Pt[] = [];
      for (let i = 0; i <= 8; i++) {
        const ang = -Math.PI / 2 + (i / 8) * Math.PI;
        arc.push({ x: x - Math.cos(ang) * s * 0.75, y: y + Math.sin(ang) * s });
      }
      // A soft lighter middle to each plate, then its pink rim, then a hair of ink.
      const mid = g.createRadialGradient(x - s * 0.9, y - s * 0.2, 0, x - s * 0.9, y, s * 0.9);
      mid.addColorStop(0, 'rgba(210,255,240,0.28)');
      mid.addColorStop(1, 'rgba(210,255,240,0)');
      g.fillStyle = mid;
      g.fillRect(x - 2 * s, y - s, 2 * s, 2 * s);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      trace(g, arc, false);
      g.strokeStyle = NET;
      g.globalAlpha = 0.95;
      g.lineWidth = 1.7;
      g.stroke();
      g.strokeStyle = INK;
      g.globalAlpha = 0.45;
      g.lineWidth = 0.45;
      g.stroke();
      g.globalAlpha = 1;
    }
  }
}

/** The salmon stripes round the snout and under the eye (as the game draws them, brighter). */
function drawStripes(g: CanvasRenderingContext2D): void {
  g.lineCap = 'round';
  g.strokeStyle = STRIPE;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(xAt(A, 0.02), C + 4);
  g.quadraticCurveTo(EYE.x - 2, EYE.y + 11, xAt(A, 0.27), EYE.y + 7);
  g.stroke();
  g.beginPath();
  g.moveTo(xAt(A, 0.025), C - 5);
  g.quadraticCurveTo(EYE.x + 8, EYE.y - 4, EYE.x + 3, EYE.y - 8.5);
  g.stroke();
  g.beginPath();
  g.moveTo(EYE.x - 7, EYE.y - 3);
  g.lineTo(xAt(A, 0.24), EYE.y - 5);
  g.stroke();
}

/** A real fish eye: gold iris darkening to its rim, a round black pupil, a catchlight, a fine ink ring and a brow line. */
function drawEye(g: CanvasRenderingContext2D): void {
  const r = EYE_R * 1.12;
  const { x, y } = EYE;
  g.beginPath();
  g.arc(x, y, r * 1.08, 0, Math.PI * 2);
  g.fillStyle = '#1b4f5c';
  g.fill();
  const iris = g.createRadialGradient(x - r * 0.15, y - r * 0.2, r * 0.2, x, y, r);
  iris.addColorStop(0, '#ffd66a');
  iris.addColorStop(0.6, '#e9962c');
  iris.addColorStop(1, '#a3461c');
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = iris;
  g.fill();
  g.beginPath();
  g.arc(x + r * 0.08, y + r * 0.02, r * 0.52, 0, Math.PI * 2);
  g.fillStyle = '#0c0f14';
  g.fill();
  g.beginPath();
  g.arc(x + r * 0.28, y - r * 0.26, r * 0.17, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.fill();
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.strokeStyle = INK;
  g.lineWidth = 0.8;
  g.stroke();
  g.beginPath();
  g.arc(x, y + r * 0.2, r * 1.35, -Math.PI * 0.78, -Math.PI * 0.22);
  g.lineWidth = 0.7;
  g.globalAlpha = 0.7;
  g.stroke();
  g.globalAlpha = 1;
}

/** The beak: two fused tooth plates, white with a blue-green base, shut, with the scalloped cutting edge between them. */
export function drawBeak(g: CanvasRenderingContext2D): void {
  const nx = NOSE_X;
  const upper: Pt[] = [];
  const lower: Pt[] = [];
  const quad = (p0: Pt, c: Pt, p1: Pt, out: Pt[]): void => {
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      out.push({ x: (1 - u) ** 2 * p0.x + 2 * (1 - u) * u * c.x + u * u * p1.x, y: (1 - u) ** 2 * p0.y + 2 * (1 - u) * u * c.y + u * u * p1.y });
    }
  };
  quad({ x: nx - 12, y: C - 10.5 }, { x: nx + 3, y: C - 12 }, { x: nx + 7, y: C + 0.5 }, upper);
  quad({ x: nx - 12, y: C + 0.5 }, { x: nx - 15.5, y: C - 4.5 }, { x: nx - 12, y: C - 10.5 }, upper);
  quad({ x: nx - 11, y: C + 0.5 }, { x: nx + 6, y: C + 1.2 }, { x: nx + 1, y: C + 9.5 }, lower);
  quad({ x: nx - 11, y: C + 9.5 }, { x: nx - 14.5, y: C + 5 }, { x: nx - 11, y: C + 0.5 }, lower);
  for (const plate of [upper, lower]) {
    const grad = g.createLinearGradient(nx - 12, 0, nx + 7, 0);
    grad.addColorStop(0, BEAK_BASE);
    grad.addColorStop(0.35, BEAK);
    grad.addColorStop(1, '#ffffff');
    trace(g, plate);
    g.fillStyle = grad;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 0.9;
    g.lineJoin = 'round';
    g.stroke();
  }
  // The cutting edge: a row of tiny fused teeth along the seam.
  g.lineWidth = 0.45;
  for (let x = nx - 9; x <= nx + 5.5; x += 1.8) {
    g.beginPath();
    g.arc(x, C + 0.4, 0.8, 0, Math.PI);
    g.stroke();
  }
}

export function paintParrot(sprite: Sprite): Sprite {
  const R = sprite.res;
  const side = FISH_TEX * R;
  const body = outline(A);
  const frames = sprite.frames.map((src) => {
    const out = document.createElement('canvas');
    out.width = side;
    out.height = side;
    const g = out.getContext('2d')!;
    g.drawImage(src, 0, 0);
    const toTex = (l: CanvasRenderingContext2D): void => l.setTransform(R, 0, 0, R, 0, 0);
    // Fins: pink, everywhere but the body.
    wash(g, src, side, (l) => {
      toTex(l);
      l.beginPath();
      l.rect(0, 0, FISH_TEX, FISH_TEX);
      body.forEach((p, i) => (i ? l.lineTo(p.x, p.y) : l.moveTo(p.x, p.y)));
      l.closePath();
      l.clip('evenodd');
      l.setTransform(1, 0, 0, 1, 0, 0);
    }, FIN);
    // The body: blue back, blue-green flanks, a pale belly.
    const shade = g.createLinearGradient(0, (C - A.hh) * R, 0, (C + A.hh) * R);
    shade.addColorStop(0, BACK);
    shade.addColorStop(0.3, FLANK);
    shade.addColorStop(0.62, LOW);
    shade.addColorStop(1, BELLY);
    wash(g, src, side, (l) => {
      toTex(l);
      trace(l, body);
      l.clip();
      l.setTransform(1, 0, 0, 1, 0, 0);
    }, shade);
    g.save();
    g.setTransform(R, 0, 0, R, 0, 0);
    trace(g, body);
    g.clip();
    drawNet(g);
    drawStripes(g);
    g.restore();
    g.save();
    g.setTransform(R, 0, 0, R, 0, 0);
    drawEye(g);
    drawBeak(g);
    g.restore();
    return out;
  });
  return { ...sprite, frames };
}
