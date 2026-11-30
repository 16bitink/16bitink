import { baked } from '../canvasCache';
import { CYTO, PART_WASH, SHINE } from '../palette';
import { INK, Pen, type Pt } from '../pen';

/**
 * Weed art: one cell of a filamentous alga (Spirogyra-like), drawn in pen.
 * A weed strand is a row of these cells laid end to end along its polyline:
 * a pale glassy cylinder with a doubled cross wall at each end, a spiral
 * chloroplast ribbon winding through it, a small nucleus and a shine line.
 * The texture is WEED_CELL.len × WEED_CELL.dia px; the scene scales it so
 * its height is the strand's diameter.
 */
export const WEED_CELL = { len: 220, dia: 100, pad: 6 } as const;
export const WEED_FRAMES = 3;
export const weedKey = (frame: number): string => `cell-weed-${frame}`;

/** Outline of the cell: a cylinder with slightly bulged, rounded ends. */
function cellShape(x0: number, x1: number, cy: number, h: number): Pt[] {
  const pts: Pt[] = [];
  const end = h * 0.32;
  const n = 14;
  for (let i = 0; i <= n; i++) pts.push({ x: x0 + end + ((x1 - x0 - 2 * end) * i) / n, y: cy - h / 2 });
  for (let i = 1; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI;
    pts.push({ x: x1 - end + Math.cos(a) * end, y: cy + Math.sin(a) * (h / 2) });
  }
  for (let i = n; i >= 0; i--) pts.push({ x: x0 + end + ((x1 - x0 - 2 * end) * i) / n, y: cy + h / 2 });
  for (let i = 1; i < 10; i++) {
    const a = Math.PI / 2 + (i / 10) * Math.PI;
    pts.push({ x: x0 + end + Math.cos(a) * end, y: cy + Math.sin(a) * (h / 2) });
  }
  return pts;
}

/** The spiral chloroplast: a ribbon whose centre line is a sine across the tube. */
function ribbon(x0: number, x1: number, cy: number, amp: number, turns: number, phase: number, width: number): Pt[] {
  const top: Pt[] = [];
  const bottom: Pt[] = [];
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = x0 + (x1 - x0) * u;
    const y = cy + Math.sin(phase + u * turns * Math.PI * 2) * amp;
    // the ribbon looks thinner where it turns edge-on at the tube's walls
    const w = width * (0.45 + 0.55 * Math.abs(Math.cos(phase + u * turns * Math.PI * 2)));
    top.push({ x, y: y - w / 2 });
    bottom.push({ x, y: y + w / 2 });
  }
  return [...top, ...bottom.reverse()];
}

export function weedCanvas(frame: number): HTMLCanvasElement {
  const { len, dia, pad } = WEED_CELL;
  const W = len + pad * 2;
  const H = dia + pad * 2;
  return baked(weedKey(frame), W, H, (ctx) => {
    const pen = new Pen(ctx, 7717 + frame * 389, 0.5);
    const x0 = pad;
    const x1 = pad + len;
    const cy = H / 2;
    const shape = cellShape(x0, x1, cy, dia);
    pen.fill(shape, CYTO, 0.92);
    pen.fill(shape, PART_WASH.plant.wash, 0.42);
    pen.clipped(shape, () => {
      // the far half of the spiral, seen through the cell: paler, out of phase
      const back = ribbon(x0 - 6, x1 + 6, cy, dia * 0.3, 1.5, frame * 0.35 + Math.PI, dia * 0.2);
      pen.fill(back, PART_WASH.plant.deep, 0.2);
      // shading along the lower wall, so the tube reads round
      pen.hatch(shape, 4.5, 0.45, 0.8, { alpha: 0.3, color: PART_WASH.plant.deep, onlyBelow: cy + dia * 0.18 });
      const band = ribbon(x0 - 6, x1 + 6, cy, dia * 0.3, 1.5, frame * 0.35, dia * 0.26);
      pen.fill(band, PART_WASH.plant.deep, 0.72);
      pen.stipple(band, 140, () => 0.75, 0.8, INK);
      // pyrenoids: little starch beads strung along the ribbon
      for (let k = 0; k < 7; k++) {
        const u = (k + 0.5) / 7;
        const x = x0 + len * u;
        const y = cy + Math.sin(frame * 0.35 + u * 1.5 * Math.PI * 2) * dia * 0.3;
        pen.dot(x, y, dia * 0.05, SHINE, 0.9);
        pen.circle(x, y, dia * 0.05, 0.9, INK);
      }
    });
    // the nucleus hangs in the middle on fine strands
    pen.fill([...Array(14)].map((_, i) => ({ x: W / 2 + Math.cos((i / 14) * Math.PI * 2) * dia * 0.1, y: cy + Math.sin((i / 14) * Math.PI * 2) * dia * 0.085 })), '#cbb8de', 0.9);
    pen.circle(W / 2, cy, dia * 0.1, 1, INK);
    pen.hair([{ x: W / 2 - dia * 0.1, y: cy }, { x: W / 2 - dia * 0.42, y: cy - dia * 0.3 }], 0.6, INK, 0.5);
    pen.hair([{ x: W / 2 + dia * 0.1, y: cy }, { x: W / 2 + dia * 0.4, y: cy + dia * 0.32 }], 0.6, INK, 0.5);
    // the wall: a firm contour, with the doubled cross walls at both ends
    // a pale jelly sheath just outside the wall, then the wall itself, doubled inside
    pen.hair([...cellShape(x0 - pad * 0.6, x1 + pad * 0.6, cy, dia + pad * 1.2), cellShape(x0 - pad * 0.6, x1 + pad * 0.6, cy, dia + pad * 1.2)[0]!], 0.8, INK, 0.3);
    pen.closed(shape, 2.8, INK);
    const inner = cellShape(x0 + 3.5, x1 - 3.5, cy, dia - 7);
    pen.hair([...inner, inner[0]!], 0.8, INK, 0.35);
    for (const x of [x0 + dia * 0.1, x1 - dia * 0.1]) pen.hair([{ x, y: cy - dia * 0.42 }, { x, y: cy + dia * 0.42 }], 1.1, INK, 0.55);
    pen.hair([{ x: x0 + dia * 0.4, y: cy - dia * 0.36 }, { x: x1 - dia * 0.5, y: cy - dia * 0.37 }], 2.2, SHINE, 0.85);
  });
}
