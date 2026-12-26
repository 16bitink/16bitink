import { createRng } from '../../../src/logic/rng';
import { ellipseAt, glaze } from '../../../src/art/critters/preyKit';
import { closed, cub, type Draw, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { ARM_LEN, armTop, BAND_FROM, BAND_TO, BAND_W, bandEdge, BANDS, ridge } from './meal';

/**
 * The armour: the shoulder shield and the hip shield, each paved with small
 * rosettes, and between them the nine bands, every one overlapping the next
 * and marked with the species' long narrow triangles. Art units, 4 px to
 * one, nose at +x (see armadilloArt.ts).
 */
export const PER_ART = 4;
export const BODY_A = 330;
export const artX = (a: number): number => (BODY_A - a) / PER_ART;

export const HIDE = {
  light: '#d9d2c4', base: '#a9a297', mid: '#8a8480', deep: '#5d5a62', dark: '#38363f', line: '#25222c',
  warm: '#c9ab8c', pink: '#d8a593', pinkDeep: '#a56d64', claw: '#e6d8b8', belly: '#c4a58e',
} as const;

/** The shell's lower edge, a little scalloped, below the axis (px). */
export const hem = (a: number): number => {
  const s = Math.min(1, Math.max(0, (a - 205) / (ARM_LEN - 215)));
  return 34 + 34 * Math.sin(Math.PI * s ** 0.8) - 16 * s + 3 * ridge(a);
};

/** A place on the shell: `a` along the axis, `v` from the back (0) down to the hem (1). The arcs lean back as they come down. */
function on(a: number, v: number): Pt {
  const lean = 13 * Math.sin(Math.PI * Math.min(1, v * 0.9)) + 6 * v;
  const top = armTop(a) + 6 * ridge(a);
  const drop = (1 - Math.cos(Math.PI * v * 0.94)) / (1 - Math.cos(Math.PI * 0.94));
  return pt(artX(a + lean), (-top + (top + hem(a)) * drop) / PER_ART);
}
const arc = (a: number, n = 18, from = 0, to = 1): Pt[] => Array.from({ length: n + 1 }, (_, i) => on(a, from + ((to - from) * i) / n));

const FRONT = 206;
const BACK = ARM_LEN - 8;

export function shellShape(): Pt[] {
  const n = 110;
  const at = (i: number): number => FRONT + ((BACK - FRONT) * i) / n;
  const top = Array.from({ length: n + 1 }, (_, i) => on(at(i), 0));
  const bottom = Array.from({ length: 41 }, (_, i) => on(BACK - ((BACK - FRONT) * i) / 40, 1));
  // The front edge rolls forward over the neck.
  const f = on(FRONT, 1);
  const t = on(FRONT, 0);
  return [...top, ...bottom, ...cub(f, pt(f.x + 3.6, f.y - 8), pt(t.x + 4.4, t.y + 12), t, 14).slice(1, -1)];
}

/** One small bony rosette: a pale rounded plate with its shade below. */
function rosette(d: Draw, c: Pt, rx: number, ry: number, tone: number): void {
  const shape = ellipseAt(c.x, c.y, rx, ry, 0.2, 9);
  d.pen.fill(shape.map((p) => pt(p.x - 0.12, p.y + 0.24)), HIDE.dark, 0.42);
  d.pen.fill(shape, tone > 0.72 ? HIDE.light : tone > 0.3 ? '#c2bbae' : HIDE.warm, 0.62);
  d.pen.fill(ellipseAt(c.x + 0.1, c.y - ry * 0.3, rx * 0.5, ry * 0.36, 0.2, 7), PAPER_FILL, 0.42);
}

/** A shield paved in rows from the back down, the plates smaller towards the hem and the edges. */
function pave(d: Draw, a0: number, a1: number, rows: number, seed: number): void {
  const rng = createRng(seed);
  for (let r = 0; r < rows; r++) {
    const v = (r + 0.6) / rows;
    const cols = Math.round((a1 - a0) / 13);
    for (let c = 0; c < cols; c++) {
      const a = a0 + ((c + 0.5 + (r % 2) * 0.5) / cols) * (a1 - a0);
      if (a > a1 - 3 || a > BACK - 8) continue;
      const p = on(a, Math.min(0.97, v));
      rosette(d, pt(p.x + (rng() - 0.5) * 0.3, p.y + (rng() - 0.5) * 0.3), 1.32, 1.3 + 0.35 * Math.sin(Math.PI * v), rng());
    }
  }
}

/** Band k: its hard front edge, the long triangles, and the shadow it throws on the next. */
function band(d: Draw, k: number): void {
  const { pen } = d;
  const [a0, a1] = [bandEdge(k), bandEdge(k + 1)];
  const strip = [...arc(a0), ...arc(a1).reverse()];
  const lit = [...arc(a0 + 3), ...arc(a0 + BAND_W * 0.55).reverse()];
  pen.fill(strip, k % 2 ? HIDE.base : '#b1aa9e', 0.7);
  pen.fill(lit, HIDE.light, 0.55);
  // The soft skin tucked between this band and the next.
  pen.fill([...arc(a1 - 4.5), ...arc(a1).reverse()], HIDE.pinkDeep, 0.6);
  pen.fill([...arc(a1 - 2.4), ...arc(a1 + 0.6).reverse()], HIDE.dark, 0.72);
  const n = 21;
  for (let i = 0; i < n; i++) {
    const v = (i + 0.5) / n;
    const w = 0.42 / n;
    const [p, q, tip] = [on(a1 - 5, v - w), on(a1 - 5, v + w), on(a0 + 3.5, v)];
    pen.hair([p, tip, q], 0.2, HIDE.line, 0.72);
    pen.fill([p, on(a0 + 8, v), q], HIDE.deep, 0.32);
  }
  pen.stroke(arc(a1, 20), 0.5, HIDE.line, 0.9, false);
}

/** Light and shade over the dome: a cool sky light along the back, warm low light on the shoulder, deep shade into the hem. */
function model(d: Draw, shape: readonly Pt[]): void {
  const { ctx } = d.pen;
  const g = ctx.createLinearGradient(0, -54, 0, 20);
  g.addColorStop(0, 'rgba(255,250,236,0.34)');
  g.addColorStop(0.22, 'rgba(255,250,236,0.1)');
  g.addColorStop(0.5, 'rgba(56,54,63,0)');
  g.addColorStop(1, 'rgba(40,34,52,0.62)');
  ctx.fillStyle = g;
  ctx.fillRect(-100, -70, 200, 110);
  glaze(d, artX(300), -32, 24, 11, 0.5, PAPER_FILL, 0.26);
  glaze(d, artX(610), -4, 20, 30, 0.2, HIDE.dark, 0.42);
  d.pen.crescent(shape, pt(-3, -7), () => d.pen.hatch(shape, 2, 0.95, 0.24, { color: HIDE.line, alpha: 0.42 }));
}

export function drawShell(d: Draw): void {
  const { pen } = d;
  const shape = shellShape();
  pen.fill(shape, PAPER_FILL, 1);
  pen.clipped(shape, () => {
    pen.fill(shape, HIDE.mid, 0.94);
    pave(d, FRONT + 2, BAND_FROM - 2, 19, 5101);
    pave(d, BAND_TO + 4, BACK, 17, 5113);
    for (let k = 0; k < BANDS; k++) band(d, k);
    pen.stroke(arc(BAND_FROM, 20), 0.6, HIDE.line, 0.95, false);
    model(d, shape);
  });
  pen.stroke(closed(shape), 1.05, d.ink, 1);
}
