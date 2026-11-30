import { baked } from './canvasCache';
import { CYTO, PART_WASH, SHINE, UNIT_PX } from './palette';
import { ellipse, INK, Pen, type Pt } from './pen';

/**
 * Food and treasure: green algae beads (plant food, a few shapes), amber
 * protein beads (what popped cells burst into: round and glossy, never
 * gore), the mutation (a short golden DNA double helix that must read as a
 * treasure) and pollen grains the rain washes in (Haeckel-style golden
 * treats: a spiky sunflower grain, a ridged one, a winged pine one). Sizes in body units; textures are UNIT_PX per unit.
 */

export const PLANT_SHAPES = ['single', 'pair', 'four', 'chain'] as const;
export type PlantShape = (typeof PLANT_SHAPES)[number];

/** Radius of one algae cell, a protein bead and the mutation helix (units). */
export const FOOD_SIZE = { plant: 0.2, protein: 0.2, ring: 0.4, pollen: 0.4 } as const;
export const POLLEN_KINDS = 3;
export const RING_FRAMES = 6;
export const RING_FPS = 8;

const TEX = { plant: 1.1, protein: 0.56, ring: 1.3, pollen: 1.6 } as const;

export const plantKey = (shape: PlantShape, frame: number): string => `cell-food-plant-${shape}-${frame}`;
export const proteinKey = (frame: number): string => `cell-food-protein-${frame}`;
export const ringKey = (frame: number): string => `cell-ring-${frame}`;
export const pollenKey = (variant: number, frame: number): string => `cell-food-pollen-${variant % POLLEN_KINDS}-${frame}`;
export const foodTexSize = (what: keyof typeof TEX): number => Math.ceil(TEX[what] * UNIT_PX);

/** Algae cells of each shape, as (x, y) centres in units of the cell radius. */
const LAYOUT: Readonly<Record<PlantShape, readonly (readonly [number, number])[]>> = {
  single: [[0, 0]],
  pair: [[-0.92, 0.1], [0.92, -0.1]],
  four: [[-0.82, -0.82], [0.82, -0.82], [-0.82, 0.82], [0.82, 0.82]],
  chain: [[-1.75, 0.25], [0, 0], [1.75, -0.25]],
};

function algaCell(pen: Pen, c: Pt, r: number): void {
  const shape = ellipse(c.x, c.y, r, r * 0.95, 26);
  pen.fill(shape, CYTO, 1);
  pen.fill(shape, PART_WASH.plant.wash, 0.55);
  // The cup-shaped chloroplast, deeper green, with its round pyrenoid.
  const cup = Array.from({ length: 18 }, (_, i) => {
    const a = 0.4 + (i / 17) * (Math.PI * 2 - 0.8);
    const k = i < 9 ? 0.88 : 0.88;
    return { x: c.x + Math.cos(a + Math.PI) * r * k * (i % 2 ? 1 : 0.97), y: c.y + Math.sin(a + Math.PI) * r * k };
  });
  pen.fill(cup, PART_WASH.plant.deep, 0.35);
  pen.stipple(shape, Math.round(r * r * 0.9), () => 0.55, 0.45, PART_WASH.plant.deep);
  pen.circle(c.x - r * 0.15, c.y + r * 0.1, r * 0.22, 0.6);
  pen.closed(shape, 1.3, INK);
  pen.hair(ellipse(c.x - r * 0.15, c.y - r * 0.2, r * 0.45, r * 0.4, 12).slice(6, 11), 1.2, SHINE, 0.9);
}

export function plantCanvas(shape: PlantShape, frame: number): HTMLCanvasElement {
  const size = foodTexSize('plant');
  return baked(plantKey(shape, frame), size, size, (ctx) => {
    const pen = new Pen(ctx, 3301 + PLANT_SHAPES.indexOf(shape) * 71 + frame * 977, 0.4);
    const n = LAYOUT[shape].length;
    const r = UNIT_PX * FOOD_SIZE.plant * (n === 1 ? 1.25 : n === 3 ? 0.8 : 0.95);
    // A clear jelly coat around colonies.
    if (n > 1) {
      const coat = ellipse(size / 2, size / 2, r * (n === 3 ? 2.9 : 2.05), r * (n === 3 ? 1.45 : 2.05) * (shape === 'pair' ? 0.62 : 1), 30);
      pen.fill(coat, PART_WASH.plant.wash, 0.12);
      pen.hair([...coat, coat[0]!], 0.55, INK, 0.45);
    }
    for (const [x, y] of LAYOUT[shape]) algaCell(pen, { x: size / 2 + x * r, y: size / 2 + y * r }, r);
  });
}

export function proteinCanvas(frame: number): HTMLCanvasElement {
  const size = foodTexSize('protein');
  return baked(proteinKey(frame), size, size, (ctx) => {
    const pen = new Pen(ctx, 4409 + frame * 977, 0.35);
    const c = size / 2;
    const r = FOOD_SIZE.protein * UNIT_PX;
    const shape = ellipse(c, c, r, r, 30);
    const g = ctx.createRadialGradient(c - r * 0.35, c - r * 0.4, r * 0.1, c, c, r);
    g.addColorStop(0, '#fbe2a6');
    g.addColorStop(0.55, PART_WASH.amber.wash);
    g.addColorStop(1, PART_WASH.amber.deep);
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    pen.clipped(shape, () => pen.hatch(shape, 2, -0.8, 0.45, { onlyBelow: c + r * 0.2, alpha: 0.4 }));
    pen.closed(shape, 1.4, INK);
    // Gloss: a big soft window shine and a rim light.
    pen.fill(ellipse(c - r * 0.32, c - r * 0.38, r * 0.3, r * 0.2, 16), SHINE, 0.9);
    pen.dot(c + r * 0.05, c - r * 0.55, r * 0.07, SHINE, 0.9);
    pen.hair(ellipse(c, c, r * 0.8, r * 0.8, 24).slice(2, 7), 1, SHINE, 0.6);
  });
}

/** Mutation (a short DNA double helix): base-pair bar colours, rungs per helix, turns, tilt (rad) and half length (fraction of R). */
const HELIX = {
  rungs: [PART_WASH.gold, { wash: '#7cc3c0', deep: '#2f7470' }, { wash: '#e98aa0', deep: '#9b4058' }, PART_WASH.gold, { wash: '#7cc3c0', deep: '#2f7470' }],
  turns: 1.25, tilt: -0.5, half: 1.3, amp: 0.5,
} as const;

export function ringCanvas(frame: number): HTMLCanvasElement {
  const size = foodTexSize('ring');
  return baked(ringKey(frame), size, size, (ctx) => {
    const pen = new Pen(ctx, 5507 + frame * 977, 0.3);
    const c = size / 2;
    const R = FOOD_SIZE.ring * UNIT_PX;
    const glow = ctx.createRadialGradient(c, c, R * 0.3, c, c, R * 1.55);
    glow.addColorStop(0, 'rgba(255,226,120,0.3)');
    glow.addColorStop(0.5, 'rgba(255,214,90,0.4)');
    glow.addColorStop(1, 'rgba(255,214,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
    // A slow twist: the phase advances one full period over the 6 frames, so the loop is seamless.
    const spin = (frame / RING_FRAMES) * Math.PI * 2;
    const cos = Math.cos(HELIX.tilt), sin = Math.sin(HELIX.tilt);
    const at = (t: number, side: number): { p: Pt; depth: number } => {
      const phase = t * HELIX.turns * Math.PI * 2 + spin + (side > 0 ? 0 : Math.PI);
      const x = Math.sin(phase) * R * HELIX.amp;
      const y = (t - 0.5) * 2 * R * HELIX.half;
      return { p: { x: c + x * cos - y * sin, y: c + x * sin + y * cos }, depth: Math.cos(phase) };
    };
    const STEPS = 48;
    const strand = (side: number, front: boolean): void => {
      let seg: Pt[] = [];
      const flush = (w: number, col: string): void => { if (seg.length > 1) pen.hair(seg, w, col, 1); seg = []; };
      for (let i = 0; i <= STEPS; i++) {
        const { p, depth } = at(i / STEPS, side);
        if ((depth >= 0) === front) seg.push(p); else flush(front ? 4.6 : 2.8, front ? INK : PART_WASH.gold.deep);
      }
      flush(front ? 4.6 : 2.8, front ? INK : PART_WASH.gold.deep);
    };
    // back halves, then the base-pair bars, then the front halves over them
    strand(1, false); strand(-1, false);
    HELIX.rungs.forEach((col, i) => {
      const t = (i + 0.5) / HELIX.rungs.length;
      const a = at(t, 1).p, b = at(t, -1).p;
      const bar = [a, b];
      pen.hair(bar, 7.4, INK, 1);
      pen.hair(bar, 4.4, col.wash, 1);
      pen.dot((a.x + b.x) / 2 - 1, (a.y + b.y) / 2 - 1, 1.1, SHINE, 0.9);
    });
    strand(1, true); strand(-1, true);
    // golden highlight along the front backbones, and a twinkle at the top end
    for (const side of [1, -1]) {
      let run: Pt[] = [];
      for (let i = 0; i <= STEPS; i++) {
        const { p, depth } = at(i / STEPS, side);
        if (depth > 0.2) { run.push({ x: p.x - 0.8, y: p.y - 0.8 }); continue; }
        if (run.length > 1) pen.hair(run, 1.6, '#fff0b8', 0.9);
        run = [];
      }
      if (run.length > 1) pen.hair(run, 1.6, '#fff0b8', 0.9);
    }
    const tip = at(0.04 + 0.92 * ((frame % RING_FRAMES) / RING_FRAMES), 1).p;
    sparkle(pen, tip.x + 4, tip.y - 4, R * 0.2);
  });
}

function sparkle(pen: Pen, x: number, y: number, r: number): void {
  for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
    pen.hair([{ x: x - dx * r, y: y - dy * r }, { x: x + dx * r, y: y + dy * r }], 1.4, SHINE, 1);
    pen.hair([{ x: x - dx * r * 0.7, y: y - dy * r * 0.7 }, { x: x + dx * r * 0.7, y: y + dy * r * 0.7 }], 0.5, PART_WASH.gold.deep, 0.9);
  }
  pen.dot(x, y, r * 0.22, SHINE, 1);
}

/** A golden wash over a shape: lit from the top left, deeper below. */
function goldBody(pen: Pen, shape: readonly Pt[], cx: number, cy: number, r: number): void {
  const { ctx } = pen;
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.08, cx, cy, r * 1.05);
  g.addColorStop(0, '#fff0b8');
  g.addColorStop(0.5, PART_WASH.gold.wash);
  g.addColorStop(1, PART_WASH.amber.wash);
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  shape.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  pen.clipped(shape, () => pen.hatch(shape, 2.2, -0.8, 0.45, { onlyBelow: cy + r * 0.25, alpha: 0.35 }));
}

/** Sunflower-like echinate grain: a sphere bristling with conical spines, three pores. */
function echinate(pen: Pen, c: number, r: number, frame: number): void {
  const spines = 16;
  for (let i = 0; i < spines; i++) {
    const a = (i / spines) * Math.PI * 2 + frame * 0.02;
    const w = 0.13;
    const tip = { x: c + Math.cos(a) * r * 1.32, y: c + Math.sin(a) * r * 1.32 };
    const spine = [
      { x: c + Math.cos(a - w) * r * 0.96, y: c + Math.sin(a - w) * r * 0.96 },
      tip,
      { x: c + Math.cos(a + w) * r * 0.96, y: c + Math.sin(a + w) * r * 0.96 },
    ];
    pen.fill(spine, PART_WASH.gold.wash, 1);
    pen.stroke(spine, 1.1, INK, 1, false);
  }
  const shape = ellipse(c, c, r, r, 36);
  goldBody(pen, shape, c, c, r);
  // spines seen face-on: tiny rings with a dot
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996 + 0.4;
    const d = r * 0.72 * Math.sqrt((i + 0.5) / 9);
    pen.circle(c + Math.cos(a) * d, c + Math.sin(a) * d, r * 0.07, 0.7, PART_WASH.gold.deep);
    pen.dot(c + Math.cos(a) * d, c + Math.sin(a) * d, r * 0.025, INK, 0.8);
  }
  for (const a of [0.5, 2.6, 4.7]) pen.circle(c + Math.cos(a) * r * 0.55, c + Math.sin(a) * r * 0.55, r * 0.11, 0.9, INK);
  pen.closed(shape, 1.5, INK);
}

/** A ridged grain: an oval with three long furrows and a net of ridges between them. */
function ridged(pen: Pen, c: number, r: number): void {
  const rx = r * 1.08;
  const ry = r * 0.9;
  const shape = ellipse(c, c, rx, ry, 40);
  goldBody(pen, shape, c, c, r);
  pen.clipped(shape, () => {
    for (let k = -3; k <= 3; k++) {
      const x = c + (k / 3.4) * rx;
      const half = ry * Math.sqrt(Math.max(0, 1 - ((x - c) / rx) ** 2));
      const line = Array.from({ length: 9 }, (_, i) => ({ x: x + Math.sin(i * 1.3 + k) * r * 0.03, y: c - half + (i / 8) * half * 2 }));
      pen.hair(line, k % 2 ? 0.6 : 1.0, k % 2 ? PART_WASH.gold.deep : INK, k % 2 ? 0.7 : 0.75);
    }
    for (let j = -3; j <= 3; j++) {
      const y = c + (j / 3.6) * ry;
      pen.hair([{ x: c - rx, y }, { x: c + rx, y: y + r * 0.04 }], 0.5, PART_WASH.gold.deep, 0.55);
    }
  });
  // the three furrows (colpi): slim pale slits
  for (const dx of [-0.48, 0, 0.48]) {
    const slit = ellipse(c + dx * rx, c, r * 0.07, ry * 0.62, 14);
    pen.fill(slit, CYTO, 0.9);
    pen.closed(slit, 0.9, INK);
  }
  pen.closed(shape, 1.5, INK);
}

/** Pine pollen: a body with two netted air sacs, like Mickey's ears. */
function winged(pen: Pen, c: number, r: number): void {
  for (const s of [-1, 1]) {
    const sx = c + s * r * 0.78;
    const sy = c + r * 0.22;
    const sac = ellipse(sx, sy, r * 0.62, r * 0.55, 30);
    pen.fill(sac, CYTO, 1);
    pen.fill(sac, PART_WASH.gold.wash, 0.55);
    pen.clipped(sac, () => {
      for (let i = 0; i < 14; i++) {
        const a = i * 2.39996;
        const d = r * 0.5 * Math.sqrt((i + 0.5) / 14);
        pen.circle(sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.9, r * 0.1, 0.55, PART_WASH.gold.deep);
      }
    });
    pen.closed(sac, 1.3, INK);
  }
  const body = ellipse(c, c - r * 0.08, r * 0.78, r * 0.62, 34);
  goldBody(pen, body, c, c - r * 0.08, r * 0.8);
  pen.hair(ellipse(c, c - r * 0.16, r * 0.62, r * 0.42, 24).slice(13, 23), 1, INK, 0.6);
  pen.closed(body, 1.5, INK);
}

/** Pollen grain `variant` (0 spiky, 1 ridged, 2 winged), boil `frame`: golden, a halo and a travelling twinkle so it reads as treasure. */
export function pollenCanvas(variant: number, frame: number): HTMLCanvasElement {
  const size = foodTexSize('pollen');
  const v = variant % POLLEN_KINDS;
  return baked(pollenKey(v, frame), size, size, (ctx) => {
    const pen = new Pen(ctx, 6607 + v * 131 + frame * 977, 0.4);
    const c = size / 2;
    const r = FOOD_SIZE.pollen * UNIT_PX;
    const glow = ctx.createRadialGradient(c, c, r * 0.6, c, c, size / 2);
    glow.addColorStop(0, 'rgba(255, 224, 120, 0.5)');
    glow.addColorStop(0.5, 'rgba(255, 214, 90, 0.22)');
    glow.addColorStop(1, 'rgba(255, 214, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
    if (v === 0) echinate(pen, c, r * 0.86, frame);
    else if (v === 1) ridged(pen, c, r * 0.95);
    else winged(pen, c, r * 0.82);
    // window shine and a twinkle that moves between boil frames
    pen.fill(ellipse(c - r * 0.34, c - r * 0.4, r * 0.24, r * 0.14, 14), SHINE, 0.85);
    const ta = -2.2 + frame * 1.9;
    sparkle(pen, c + Math.cos(ta) * r * 0.7, c + Math.sin(ta) * r * 0.7, r * 0.26);
  });
}
