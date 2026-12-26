import { bezier } from '../../../src/art/fish/kit';
import { ellipse, makeCanvas, Pen, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';

/**
 * The clownfish's home, big and lush: a violet column and a crown of some
 * ninety plump mint tentacles with magenta tips, in ink and wash, swaying in
 * the current. Units: screen px, origin at the middle of the disc, y down.
 * It is drawn in two halves, `back` and `front`, so a fish can sit between.
 */

export const DISC = { rx: 235, ry: 44 } as const;
const COLUMN_H = 190;
/** Painted larger than life: the camera comes close. */
const COLUMN_RES = 1.5;
const LINE = '#16283a';
const TAU = Math.PI * 2;
/** How far below the disc's middle a nestled fish may show. */
export const NEST_FLOOR = 20;

interface Tentacle {
  /** Across the disc, -1 .. 1. */
  readonly u: number;
  readonly baseY: number;
  readonly len: number;
  readonly half: number;
  readonly phase: number;
  readonly curl: number;
  readonly tone: 0 | 1 | 2;
}

function row(seed: number, n: number, depth: number, len: number, tone: 0 | 1 | 2): Tentacle[] {
  const rng = createRng(seed);
  const made = Array.from({ length: n }, (_, i): Tentacle => {
    const u = Math.max(-1, Math.min(1, ((i + 0.5) / n) * 2 - 1 + (rng() - 0.5) * 0.08));
    return {
      u, baseY: depth * DISC.ry * Math.sqrt(1 - u * u), len: len * (0.82 + 0.32 * rng()), half: 14 + 4 * rng(),
      phase: rng() * TAU, curl: (rng() - 0.5) * 0.9, tone,
    };
  });
  // Drawn in a shuffled order, so they overlap both ways.
  return made.map((tn, i) => ({ tn, k: Math.sin(i * 12.9898 + seed) })).sort((a, b) => a.k - b.k).map((x) => x.tn);
}

const BACK: readonly Tentacle[] = [...row(11, 26, -0.9, 385, 0), ...row(12, 24, -0.35, 330, 1)];
const FRONT: readonly Tentacle[] = [...row(13, 24, 0.35, 255, 1), ...row(14, 22, 0.95, 190, 2)];

/** Washes from the shaded back row to the lit front: base, middle, tip. */
const TONES = [
  { base: '#2f7f86', mid: '#5fb5a4', tip: '#b83a86' },
  { base: '#3f9a94', mid: '#8bdcbc', tip: '#e2489a' },
  { base: '#55b3a2', mid: '#b4f0cd', tip: '#ff62ac' },
] as const;

export interface AnemoneMood {
  readonly t: number;
  /** Whole sways a loop, over its length. */
  readonly loopS: number;
  /** Something shoving in: the tentacles near `x` lean away and bristle, 0 .. 1. */
  readonly shove: { readonly x: number; readonly amount: number };
  /** A fish lying on them at `x`: they bow under it, 0 .. 1. */
  readonly press: { readonly x: number; readonly amount: number };
  /** Giggling (tickled) near the press, 0 .. 1. */
  readonly giggle: number;
}

const near = (x: number, at: number, w: number): number => Math.exp(-(((x - at) / w) ** 2));

interface Joint extends Pt {
  readonly a: number;
  readonly w: number;
}

function spineOf(tn: Tentacle, m: AnemoneMood): Joint[] {
  const bx = tn.u * DISC.rx;
  const wave = Math.sin((TAU * 6 * m.t) / m.loopS - tn.u * 2.2 + tn.phase * 0.35);
  const tickle = m.giggle * near(bx, m.press.x, 170) * Math.sin(TAU * 6 * m.t + tn.phase);
  const shoved = m.shove.amount * near(bx, m.shove.x, 190);
  const side = bx < m.shove.x ? -1 : 1;
  const len = tn.len * (1 - 0.3 * m.press.amount * near(bx, m.press.x, 150)) * (1 + 0.1 * shoved);
  const lean = tn.u * 0.72;
  const n = 11;
  const joints: Joint[] = [];
  let [x, y] = [bx, tn.baseY];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = -Math.PI / 2 + lean * (0.4 + 0.85 * u) + 0.24 * wave * u * u + tn.curl * u * u * 0.8 + side * shoved * 0.55 * u + 0.3 * tickle * u
      + 0.1 * m.shove.amount * Math.sin(TAU * 12 * m.t + tn.phase) * u;
    if (i > 0) {
      x += (Math.cos(a) * len) / n;
      y += (Math.sin(a) * len) / n;
    }
    joints.push({ x, y, a, w: tn.half * (1 - 0.42 * u) * (i === 0 ? 0.45 : i === 1 ? 0.88 : 1) });
  }
  return joints;
}

function traceTentacle(ctx: CanvasRenderingContext2D, js: readonly Joint[]): void {
  const tip = js[js.length - 1]!;
  ctx.beginPath();
  js.forEach((p, i) => {
    const q = { x: p.x + Math.sin(p.a) * p.w, y: p.y - Math.cos(p.a) * p.w };
    if (i === 0) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
  });
  // The plump bulb at the tip.
  ctx.arc(tip.x + Math.cos(tip.a) * 7, tip.y + Math.sin(tip.a) * 7, tip.w * 1.5, tip.a - 2.1, tip.a + 2.1);
  [...js].reverse().forEach((p) => ctx.lineTo(p.x - Math.sin(p.a) * p.w, p.y + Math.cos(p.a) * p.w));
  ctx.closePath();
}

function drawTentacle(ctx: CanvasRenderingContext2D, tn: Tentacle, m: AnemoneMood): void {
  const js = spineOf(tn, m);
  const root = js[0]!;
  const tip = js[js.length - 1]!;
  const tone = TONES[tn.tone];
  const g = ctx.createLinearGradient(root.x, root.y, tip.x, tip.y);
  g.addColorStop(0, tone.base);
  g.addColorStop(0.5, tone.mid);
  g.addColorStop(0.84, tone.mid);
  g.addColorStop(0.95, tone.tip);
  traceTentacle(ctx, js);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = LINE;
  ctx.stroke();
  // Hatching on the shaded side, following the round of it.
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  for (let i = 1; i < js.length - 1; i++) {
    const p = js[i]!;
    const [nx, ny] = [-Math.sin(p.a), Math.cos(p.a)];
    ctx.moveTo(p.x + nx * p.w * 0.95, p.y + ny * p.w * 0.95);
    ctx.quadraticCurveTo(p.x + nx * p.w * 0.6 + Math.cos(p.a) * 5, p.y + ny * p.w * 0.6 + Math.sin(p.a) * 5, p.x + nx * p.w * 0.2, p.y + ny * p.w * 0.2);
  }
  ctx.stroke();
  // The light down the other side, and a gleam on the tip.
  ctx.strokeStyle = '#f2fff6';
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.16 + 0.17 * tn.tone;
  ctx.beginPath();
  js.slice(2, 9).forEach((p, i) => {
    const q = { x: p.x + Math.sin(p.a) * p.w * 0.45, y: p.y - Math.cos(p.a) * p.w * 0.45 };
    if (i === 0) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
  });
  ctx.stroke();
  ctx.globalAlpha = 0.45 + 0.2 * tn.tone;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(tip.x - 4, tip.y - 6, 3.6, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The column and disc, painted once: violet, ribbed, hatched on its shady side. */
export function makeColumn(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(700 * COLUMN_RES, 320 * COLUMN_RES);
  ctx.scale(COLUMN_RES, COLUMN_RES);
  ctx.translate(350, 60);
  const pen = new Pen(ctx, 71, 1);
  const side = (s: number): Pt[] => bezier({ x: s * DISC.rx, y: 0 }, { x: s * 165, y: 70 }, { x: s * 215, y: COLUMN_H }, 14);
  // Its foot spreads round on the rock.
  const foot = bezier({ x: -215, y: COLUMN_H }, { x: 0, y: COLUMN_H + 44 }, { x: 215, y: COLUMN_H }, 14);
  const shape = [...side(-1), ...foot, ...side(1).reverse()];
  pen.fill(shape, '#8a4bb0', 1);
  pen.clipped(shape, () => {
    const g = ctx.createLinearGradient(-DISC.rx, 0, DISC.rx, 0);
    g.addColorStop(0, 'rgba(230,150,235,0.65)');
    g.addColorStop(0.45, 'rgba(200,110,220,0.15)');
    g.addColorStop(1, 'rgba(45,16,80,0.75)');
    ctx.fillStyle = g;
    ctx.fillRect(-350, -60, 700, 320);
    for (let k = -7; k <= 7; k++) pen.hair(bezier({ x: k * 32, y: 10 }, { x: k * 22, y: 80 }, { x: k * 30, y: COLUMN_H }, 10), 2.4, '#2c0f4a', 0.6);
    pen.hatch(shape.map((p) => ({ x: p.x * 0.5 + 130, y: p.y })), 8, 0.9, 1.8, { alpha: 0.45, color: '#2c0f4a' });
  });
  pen.stroke(foot, 4, LINE);
  pen.stroke(side(-1), 4, LINE);
  pen.stroke(side(1), 4, LINE);
  const disc = ellipse(0, 0, DISC.rx, DISC.ry, 48);
  pen.fill(disc, '#2c6f7c', 1);
  pen.stroke([...disc, disc[0]!], 3.5, LINE);
  return canvas;
}

export function drawAnemoneBack(ctx: CanvasRenderingContext2D, column: HTMLCanvasElement, m: AnemoneMood): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.drawImage(column, -350, -60, 700, 320);
  for (const tn of BACK) drawTentacle(ctx, tn, m);
  ctx.restore();
}

export function drawAnemoneFront(ctx: CanvasRenderingContext2D, m: AnemoneMood): void {
  ctx.save();
  ctx.lineJoin = 'round';
  for (const tn of FRONT) drawTentacle(ctx, tn, m);
  ctx.restore();
}
