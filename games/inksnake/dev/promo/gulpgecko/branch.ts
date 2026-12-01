import { createRng } from '../../../src/logic/rng';
import { makeDraw, oval, pt } from '../../../src/art/kit';
import { makeCanvas } from '../../../src/art/pen';
import type { Pt } from '../sprites';
import { toScreen, type View } from './camera';
import { BRANCH_DIR, BRANCH_ORIGIN, BRANCH_UP, DRIFT } from './path';

/**
 * The mossy branch the whole short plays on, seen side on: a long straight
 * limb under the path (path.ts), its top surface catching the light, moss
 * cushions and grey-green lichen along it, the bark's long fissures down
 * its near face, which rounds away into shade underneath. Painted once as a
 * tile one DRIFT long (its features wrap round the ends) and laid end to
 * end, so one period on it is the same.
 */

/** The tile's length along the branch, and where its edges are below the path's line (world units, down +). */
export const BRANCH_LEN = Math.hypot(DRIFT.x, DRIFT.y);
export const BRANCH_TOP = -24;
export const BRANCH_BOTTOM = 300;
const MARGIN = 70;
/** Each tile runs on past its end, painted the same as the next one's start, so tiles overlap with no seam. */
const OVER = 60;
const RES = 1;

const BARK = { top: '#8a7a5a', lit: '#a8966c', face: '#5e4c36', deep: '#2e2218', under: '#1a120c', fissure: '#20170f', lichen: '#b5bfa0', moss: '#4f6a2a', mossLit: '#7d9a3c', mossDeep: '#2c3d18' } as const;

/** The top's silhouette, wavy, the same at both ends. */
const topEdge = (x: number): number => BRANCH_TOP + 3 * Math.sin((2 * Math.PI * 5 * x) / BRANCH_LEN) + 2 * Math.sin((2 * Math.PI * 13 * x) / BRANCH_LEN + 1);
const bottomEdge = (x: number): number => BRANCH_BOTTOM + 6 * Math.sin((2 * Math.PI * 4 * x) / BRANCH_LEN + 0.5) + 3 * Math.sin((2 * Math.PI * 11 * x) / BRANCH_LEN);

/** Draws `paint` at x and one tile either side, so what crosses an end wraps round. */
function wrapped(ctx: CanvasRenderingContext2D, paint: () => void): void {
  for (const dx of [-BRANCH_LEN, 0, BRANCH_LEN]) {
    ctx.save();
    ctx.translate(dx, 0);
    paint();
    ctx.restore();
  }
}

function paintTile(): HTMLCanvasElement {
  const w = Math.ceil(BRANCH_LEN) + OVER;
  const h = BRANCH_BOTTOM - BRANCH_TOP + 2 * MARGIN;
  const { canvas, ctx } = makeCanvas(Math.ceil(w * RES), Math.ceil(h * RES));
  ctx.scale(RES, RES);
  ctx.translate(0, MARGIN - BRANCH_TOP);
  const d = makeDraw(ctx, 9301, 0, 0);
  const { pen } = d;
  const rng = createRng(9302);
  const outline: Pt[] = [];
  for (let x = 0; x <= w; x += 8) outline.push(pt(x, topEdge(x)));
  for (let x = w; x >= 0; x -= 8) outline.push(pt(x, bottomEdge(x)));
  // The cylinder's light: the top lit, the face warm, rounding into dark underneath.
  const g = ctx.createLinearGradient(0, BRANCH_TOP, 0, BRANCH_BOTTOM);
  g.addColorStop(0, BARK.top);
  g.addColorStop(0.08, BARK.lit);
  g.addColorStop(0.3, BARK.top);
  g.addColorStop(0.46, BARK.face);
  g.addColorStop(0.8, BARK.deep);
  g.addColorStop(1, BARK.under);
  pen.fill(outline, '#000', 1);
  pen.clipped(outline, () => {
    ctx.fillStyle = g;
    ctx.fillRect(-10, BRANCH_TOP - 10, w + 20, BRANCH_BOTTOM - BRANCH_TOP + 30);
    // The bark's long fissures and ridges.
    for (let i = 0; i < 70; i++) {
      const x0 = rng() * (w - OVER);
      const y = 70 + rng() * 210;
      const l = 120 + rng() * 260;
      const wob = rng() * 6;
      const line = Array.from({ length: 9 }, (_, k) => pt(x0 + (l * k) / 8, y + wob * Math.sin(k * 0.9 + i) + (k - 4) * 0.6));
      const dark = y > 170 ? 0.5 : 0.7;
      wrapped(ctx, () => {
        pen.hair(line, 2.2 + rng() * 2.2, BARK.fissure, dark);
        pen.hair(line.map((p) => pt(p.x, p.y - 3.4)), 1.2, BARK.lit, 0.22);
      });
    }
    // Lichen: pale grey-green rosettes on the face.
    for (let i = 0; i < 12; i++) {
      const c = pt(rng() * (w - OVER), 110 + rng() * 120);
      const r = 14 + rng() * 22;
      const lobes = Array.from({ length: 4 }, () => [c.x + (rng() - 0.5) * r * 1.6, c.y + (rng() - 0.5) * r * 0.5, r * (0.3 + rng() * 0.35)] as const);
      wrapped(ctx, () => {
        for (const [x, y, rr] of lobes) pen.fill(oval(x, y, rr, rr * 0.5, 12), BARK.lichen, 0.18);
      });
    }
    // Moss along the top and spilling down the face.
    for (let i = 0; i < 46; i++) {
      const c = pt(rng() * (w - OVER), BRANCH_TOP + 30 + rng() * 50);
      const r = 26 + rng() * 50;
      wrapped(ctx, () => {
        const patch = oval(c.x, c.y + 2, r, r * 0.36, 18).map((p, k) => pt(p.x + Math.sin(k * 2.3 + c.x) * r * 0.08, p.y + Math.cos(k * 1.7) * r * 0.06));
        pen.fill(patch, BARK.mossDeep, 0.55);
        pen.fill(oval(c.x, c.y, r * 0.86, r * 0.28, 16), BARK.moss, 0.6);
        pen.stipple(patch, 90, (_, y) => (y < c.y ? 0.9 : 0.5), 1.6, BARK.mossLit);
        pen.stipple(patch, 50, (_, y) => (y > c.y ? 0.9 : 0.3), 1.4, BARK.mossDeep);
      });
    }
  });
  // Moss cushions standing up past the top edge, stippled.
  for (let i = 0; i < 40; i++) {
    const x = rng() * (w - OVER);
    const r = 12 + rng() * 26;
    const y = topEdge(x) + 4;
    wrapped(ctx, () => {
      const cushion = oval(x, y, r, r * 0.42, 16).filter((p) => p.y <= y + 2);
      const shape = [...cushion, pt(x + r, y + 6), pt(x - r, y + 6)];
      pen.fill(shape, BARK.moss, 0.95);
      pen.stipple(shape, 70, (_, py) => (py < y - r * 0.1 ? 0.9 : 0.4), 1.5, BARK.mossLit);
      pen.stipple(shape, 30, (_, py) => (py > y - r * 0.1 ? 0.8 : 0.2), 1.3, BARK.mossDeep);
      for (let k = 0; k < 7; k++) pen.hair([pt(x - r * 0.8 + k * r * 0.26, y - r * 0.3 - 2), pt(x - r * 0.8 + k * r * 0.26 + 1.5, y - r * 0.42 - 4)], 1.2, BARK.mossDeep, 0.5);
    });
  }
  const top = outline.slice(0, outline.length / 2);
  const bottom = outline.slice(outline.length / 2);
  pen.stroke(top, 3.4, d.ink, 0.8, false);
  pen.stroke(bottom, 4.2, d.ink, 0.9, false);
  return canvas;
}

export interface Branch {
  readonly tile: HTMLCanvasElement;
}

export const bakeBranch = (): Branch => ({ tile: paintTile() });

/** Which tiles are on screen: the camera's place along the branch, a tile either side. */
function tilesFor(view: View): readonly number[] {
  const along = (view.x - BRANCH_ORIGIN.x) * BRANCH_DIR.x + (view.y - BRANCH_ORIGIN.y) * BRANCH_DIR.y;
  const k = Math.floor(along / BRANCH_LEN);
  return [k - 1, k, k + 1];
}

export function drawBranch(ctx: CanvasRenderingContext2D, b: Branch, view: View): void {
  const base = ctx.getTransform();
  for (const k of tilesFor(view)) {
    ctx.save();
    const m = base.multiply(frameMatrix(view, k));
    ctx.setTransform(m);
    ctx.drawImage(b.tile, 0, BRANCH_TOP - MARGIN, b.tile.width / RES, b.tile.height / RES);
    ctx.restore();
  }
}

/** The branch's frame on screen for tile k: x along it, y down off the path's line. */
function frameMatrix(view: View, k: number): DOMMatrix {
  const o = toScreen(view, { x: BRANCH_ORIGIN.x + DRIFT.x * k, y: BRANCH_ORIGIN.y + DRIFT.y * k });
  const z = view.zoom;
  return new DOMMatrix([z * BRANCH_DIR.x, z * BRANCH_DIR.y, -z * BRANCH_UP.x, -z * BRANCH_UP.y, o.x, o.y]);
}

/** Clips to the branch (for shadows cast on its bark). */
export function clipToBranch(ctx: CanvasRenderingContext2D, view: View): void {
  const along = (view.x - BRANCH_ORIGIN.x) * BRANCH_DIR.x + (view.y - BRANCH_ORIGIN.y) * BRANCH_DIR.y;
  const p = (u: number, down: number): Pt => toScreen(view, {
    x: BRANCH_ORIGIN.x + BRANCH_DIR.x * u - BRANCH_UP.x * down,
    y: BRANCH_ORIGIN.y + BRANCH_DIR.y * u - BRANCH_UP.y * down,
  });
  const [a, b] = [along - 4000, along + 4000];
  const corners = [p(a, BRANCH_TOP + 2), p(b, BRANCH_TOP + 2), p(b, BRANCH_BOTTOM), p(a, BRANCH_BOTTOM)];
  ctx.beginPath();
  corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
  ctx.closePath();
  ctx.clip();
}
