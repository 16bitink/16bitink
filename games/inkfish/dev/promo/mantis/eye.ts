import { INK, ellipse, type Pt } from '../../../src/art/pen';
import { clamp01 } from '../short';
import { closed, OLIVE, penOf } from './ink';
import { rgb } from '../inky/colour';

/**
 * A mantis shrimp's eye: a big oval on a stalk, cut in two by its dark
 * mid-band (six rows of special facets), with three dark "pupils" lined up
 * across it, one over the band, one in it, one under.
 */
export interface Eye {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
  /** Radians the eye is rolled on its stalk (0: the band lies level). */
  readonly roll: number;
  /** Where it looks, -1..1. */
  readonly gaze: Pt;
  /** The lid coming down over it, 0..1, and which way it slants (+1: lower on the right). */
  readonly lid: number;
  readonly slant: number;
}

const BAND = 0.17;

export function drawEye(ctx: CanvasRenderingContext2D, e: Eye, boil: number, seed: number): void {
  const { rx, ry } = e;
  const line = Math.max(1.8, rx * 0.055);
  const pen = penOf(ctx, seed, boil, Math.min(1.2, rx * 0.012));
  const round = ellipse(0, 0, rx, ry, 44);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.roll);
  const g = ctx.createRadialGradient(-rx * 0.3, -ry * 0.42, rx * 0.06, 0, 0, Math.max(rx, ry) * 1.05);
  for (const [u, c] of [[0, '#fbf6b8'], [0.3, '#dbdc74'], [0.62, '#9cab42'], [0.86, '#5a6c22'], [1, '#2c3a12']] as const) g.addColorStop(u, c);
  pen.fill(round, '#000', 1);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  // The facets: a fine dotted honeycomb.
  ctx.fillStyle = 'rgba(40,52,12,0.34)';
  const gap = Math.max(4, rx * 0.105);
  for (let j = -12; j <= 12; j++) {
    for (let i = -11; i <= 11; i++) {
      ctx.beginPath();
      ctx.arc((i + (j % 2 ? 0.5 : 0)) * gap, j * gap * 0.87, gap * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Three pupils in a line, sliding with the gaze.
  const px = e.gaze.x * rx * 0.46;
  const py = e.gaze.y * ry * 0.1;
  ctx.fillStyle = '#12100e';
  for (const [y, w, h] of [[-0.5, 0.23, 0.2], [0.5, 0.23, 0.2]] as const) {
    ctx.beginPath();
    ctx.ellipse(px, y * ry + py, w * rx, h * ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The mid-band, bulging round the eye with the gaze.
  const bow = e.gaze.y * ry * 0.16;
  const edge = (side: number): Pt[] => Array.from({ length: 15 }, (_, i) => {
    const x = -rx * 1.05 + (i / 14) * rx * 2.1;
    return { x, y: side * ry * BAND + bow * (1 - (x / rx) ** 2) };
  });
  const band = [...edge(-1), ...edge(1).reverse()];
  pen.fill(band, '#2a1a16', 1);
  for (const [k, c] of [[-0.66, '#e08a5a'], [-0.22, '#f2c878'], [0.22, '#7fc4b4'], [0.66, '#e08a5a']] as const) {
    pen.hair(edge(k), Math.max(1, ry * 0.028), c, 0.75);
  }
  pen.stroke(edge(-1), line * 0.7, INK, 1, false);
  pen.stroke(edge(1), line * 0.7, INK, 1, false);
  ctx.fillStyle = '#0c0a0a';
  ctx.beginPath();
  ctx.ellipse(px, bow, rx * 0.25, ry * BAND * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  // The shine.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.4, -ry * 0.52, rx * 0.17, ry * 0.12, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(rx * 0.42, ry * 0.6, rx * 0.1, ry * 0.05, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  pen.stroke(closed(round), line, INK, 1, false);
  ctx.restore();
  // The lid stays level with the face, whatever the eye does.
  const lid = clamp01(e.lid);
  if (lid <= 0.01) return;
  const drop = -ry * 1.08 + ry * 0.98 * lid;
  const lean = e.slant * rx * 0.62 * lid;
  const rim = [{ x: -rx * 1.2, y: drop - lean }, { x: 0, y: drop - ry * 0.06 }, { x: rx * 1.2, y: drop + lean }];
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 1.05, ry * 1.05, e.roll, 0, Math.PI * 2);
  ctx.clip();
  const cap = [{ x: -rx * 1.3, y: -ry * 1.4 }, ...rim, { x: rx * 1.3, y: -ry * 1.4 }];
  const lg = ctx.createLinearGradient(0, -ry * 1.1, 0, drop + Math.abs(lean));
  lg.addColorStop(0, rgb(OLIVE[4]!));
  lg.addColorStop(0.6, rgb(OLIVE[2]!));
  lg.addColorStop(1, rgb(OLIVE[1]!));
  ctx.fillStyle = lg;
  ctx.beginPath();
  cap.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  pen.hatch(cap, Math.max(5, ry * 0.075), 0.3 * e.slant, 1.2, { alpha: 0.35 });
  pen.stroke(rim, line * 1.5, INK, 1, false);
  ctx.restore();
  pen.stroke(ellipse(e.x, e.y, rx * 1.03, ry * 1.03, 44).map((p) => rotate(p, e, e.roll)).slice(22, 45), line, INK, 1, false);
}

const rotate = (p: Pt, c: Pt, a: number): Pt => {
  const [x, y] = [p.x - c.x, p.y - c.y];
  return { x: c.x + x * Math.cos(a) - y * Math.sin(a), y: c.y + x * Math.sin(a) + y * Math.cos(a) };
};
