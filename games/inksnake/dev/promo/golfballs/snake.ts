import { SNAKE_W } from '../../../src/art/types';
import { rgba } from '../../../src/art/wash';
import { drawHeadOn, drawTongue, edges, type Lay, strokeLine, type Strips } from '../cobra/lay';
import { drawBody, drawBodyShadow, type Pt, type Sprite } from '../sprites';
import { CARPET } from './carpetArt';
import { BODY, STEP } from './geometry';

/**
 * The carpet python laid along a spine (head first, world px), its width at
 * each point. The body is cut into runs by which way it travels, so the
 * back stays on top where it turns back on itself (each run takes the strip
 * for its own direction); each run is inked along both sides only, so the
 * runs join without a seam. Over each lump a round light and a shade make
 * it read as a ball under stretched skin.
 */
export interface PythonPose {
  readonly spine: readonly Pt[];
  readonly widths: readonly number[];
  /** Lumps (distances from the join), each with its swell 0..1 for the light on it. */
  readonly lumps: readonly number[];
  readonly gape: boolean;
  readonly tongue: number;
  readonly lift: number;
  /** A bandage round the body this far behind the join (none if undefined). */
  readonly bandage?: number;
  readonly shadow?: number;
}

export interface PythonArt {
  readonly strips: Strips;
  readonly shut: Sprite;
  readonly gape: Sprite;
}

const ALONG = BODY.base / SNAKE_W;

interface Run {
  readonly from: number;
  readonly to: number;
  readonly headRight: boolean;
}

/** The runs: index ranges (sharing their end points) over which the body travels one way across the screen. */
function runsOf(spine: readonly Pt[]): Run[] {
  const dirAt = (i: number): boolean => spine[Math.min(spine.length - 1, i + 1)]!.x <= spine[Math.max(0, i - 1)]!.x;
  const out: Run[] = [];
  let from = 0;
  let dir = dirAt(0);
  for (let i = 1; i < spine.length; i++) {
    const d = dirAt(i);
    if (d !== dir) {
      out.push({ from, to: i, headRight: dir });
      from = i;
      dir = d;
    }
  }
  out.push({ from, to: spine.length - 1, headRight: dir });
  return out;
}

function drawRun(ctx: CanvasRenderingContext2D, art: PythonArt, boil: number, p: PythonPose, r: Run): void {
  const spine = p.spine.slice(r.from, r.to + 1);
  const widths = p.widths.slice(r.from, r.to + 1);
  if (spine.length < 2) return;
  const lay: Lay = { spine, widths, base: BODY.base, headRight: r.headRight, offset: (r.from * STEP) / ALONG };
  // A body-toned underlay: where a bend fans the strip's slices apart, skin shows, not the straw.
  const under = edges(lay, 0.97);
  ctx.save();
  ctx.fillStyle = CARPET.ground;
  ctx.beginPath();
  [...under.a, ...[...under.b].reverse()].forEach((q, i) => (i === 0 ? ctx.moveTo(q.x, q.y) : ctx.lineTo(q.x, q.y)));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  drawBody(ctx, r.headRight ? art.strips.right : art.strips.left, boil, { spine, widths, along: ALONG, offset: lay.offset });
  const { a, b } = edges(lay, 0.985);
  const w = Math.max(1.6, BODY.base * 0.05);
  strokeLine(ctx, a, w, CARPET.line);
  strokeLine(ctx, b, w, CARPET.line);
}

/** The tail's tip: a round cap of ink. */
function drawTip(ctx: CanvasRenderingContext2D, p: PythonPose): void {
  const n = p.spine.length;
  const q = p.spine[n - 1]!;
  ctx.save();
  ctx.fillStyle = CARPET.line;
  ctx.beginPath();
  ctx.arc(q.x, q.y, Math.max(1.2, p.widths[n - 1]! / 2), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const normalAt = (spine: readonly Pt[], i: number): Pt => {
  const a = spine[Math.max(0, i - 1)]!;
  const b = spine[Math.min(spine.length - 1, i + 1)]!;
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  // Pointing to the body's upper side on screen.
  const nx = (b.y - a.y) / len;
  const ny = -(b.x - a.x) / len;
  return ny <= 0 ? { x: nx, y: ny } : { x: -nx, y: -ny };
};

/** A lump: paler stretched skin, a round light toward the back, a shade under the belly side. */
function drawLump(ctx: CanvasRenderingContext2D, p: PythonPose, d: number): void {
  const i = Math.round(d / STEP);
  if (i <= 0 || i >= p.spine.length - 1) return;
  const c = p.spine[i]!;
  const r = p.widths[i]! / 2;
  const n = normalAt(p.spine, i);
  ctx.save();
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 0.96, 0, Math.PI * 2);
  ctx.clip();
  const skin = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
  skin.addColorStop(0, rgba(CARPET.paleLit, 0.16));
  skin.addColorStop(1, rgba(CARPET.paleLit, 0));
  ctx.fillStyle = skin;
  ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
  const lx = c.x + n.x * r * 0.42 - r * 0.18;
  const ly = c.y + n.y * r * 0.42;
  const light = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 0.75);
  light.addColorStop(0, rgba('#fffaf0', 0.5));
  light.addColorStop(0.45, rgba('#fffaf0', 0.16));
  light.addColorStop(1, rgba('#fffaf0', 0));
  ctx.fillStyle = light;
  ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
  const sx = c.x - n.x * r * 0.7;
  const sy = c.y - n.y * r * 0.7;
  const shade = ctx.createRadialGradient(sx, sy, r * 0.1, sx, sy, r * 0.9);
  shade.addColorStop(0, rgba(CARPET.deep, 0.42));
  shade.addColorStop(1, rgba(CARPET.deep, 0));
  ctx.fillStyle = shade;
  ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
  drawDimples(ctx, c, r, lx, ly);
  ctx.restore();
  // A bright, round highlight, as on a glossy ball under tight skin.
  ctx.save();
  const hx = lx - r * 0.04;
  const hy = ly - r * 0.04;
  const halo = ctx.createRadialGradient(hx, hy, r * 0.08, hx, hy, r * 0.5);
  halo.addColorStop(0, rgba('#ffffff', 0.55));
  halo.addColorStop(0.5, rgba('#ffffff', 0.16));
  halo.addColorStop(1, rgba('#ffffff', 0));
  ctx.fillStyle = halo;
  ctx.fillRect(hx - r * 0.5, hy - r * 0.5, r, r);
  ctx.fillStyle = rgba('#ffffff', 0.85);
  ctx.beginPath();
  ctx.arc(hx, hy, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Dimple spacing and size, as fractions of the lump's radius. */
const DIMPLE = { gap: 0.2, size: 0.07, alpha: 0.34 } as const;

/**
 * The golf ball's dimples showing faintly through the stretched skin: a soft
 * hex grid of small round dents, strongest at the top of the lump (where the
 * skin is thinnest and the light falls) and fading to nothing at its rim.
 */
function drawDimples(ctx: CanvasRenderingContext2D, c: Pt, r: number, lx: number, ly: number): void {
  const gap = r * DIMPLE.gap;
  const dr = r * DIMPLE.size;
  const rows = Math.ceil(r / gap);
  for (let row = -rows; row <= rows; row++) {
    const y = c.y + row * gap * 0.866;
    const shift = row % 2 === 0 ? 0 : gap / 2;
    for (let col = -rows - 1; col <= rows; col++) {
      const x = c.x + col * gap + shift;
      const edge = Math.hypot(x - c.x, y - c.y) / (r * 0.86);
      if (edge >= 1) continue;
      const lit = Math.max(0, 1 - Math.hypot(x - lx, y - ly) / (r * 1.3));
      const a = DIMPLE.alpha * (1 - edge * edge) * (0.45 + 0.55 * lit);
      ctx.fillStyle = rgba(CARPET.edge, a * 0.55);
      ctx.beginPath();
      ctx.arc(x - dr * 0.22, y - dr * 0.22, dr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba('#f6f1e2', a);
      ctx.beginPath();
      ctx.arc(x + dr * 0.18, y + dr * 0.18, dr * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** A clean white bandage wound round the body at `d`, with a strip of tape. */
function drawBandage(ctx: CanvasRenderingContext2D, p: PythonPose, d: number): void {
  const i0 = Math.max(0, Math.round((d - 15) / STEP));
  const i1 = Math.min(p.spine.length - 1, Math.round((d + 15) / STEP));
  const lay: Lay = { spine: p.spine.slice(i0, i1 + 1), widths: p.widths.slice(i0, i1 + 1).map((w) => w * 1.08), base: BODY.base, headRight: true };
  const { a, b } = edges(lay);
  const shape = [...a, ...[...b].reverse()];
  ctx.save();
  ctx.beginPath();
  shape.forEach((q, k) => (k === 0 ? ctx.moveTo(q.x, q.y) : ctx.lineTo(q.x, q.y)));
  ctx.closePath();
  const mid = p.spine[Math.round((i0 + i1) / 2)]!;
  const r = p.widths[Math.round((i0 + i1) / 2)]! / 2;
  const g = ctx.createLinearGradient(mid.x, mid.y - r, mid.x, mid.y + r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.6, '#eef0ec');
  g.addColorStop(1, '#c4c9c4');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  // The wraps: slanted folds across the band.
  ctx.strokeStyle = rgba('#8a948e', 0.75);
  ctx.lineWidth = 1.2;
  for (let k = i0 + 2; k < i1; k += 3) {
    const q = p.spine[k]!;
    const n = normalAt(p.spine, k);
    const w = p.widths[k]! * 0.6;
    ctx.beginPath();
    ctx.moveTo(q.x + n.x * w - 3, q.y + n.y * w);
    ctx.lineTo(q.x - n.x * w + 3, q.y - n.y * w);
    ctx.stroke();
  }
  ctx.restore();
  strokeLine(ctx, [...shape, shape[0]!], 1.8, '#4d5550');
}

/** The whole python: its shadow, the runs from the tail up, the lumps, a bandage, the tongue and the head. */
export function drawPython(ctx: CanvasRenderingContext2D, art: PythonArt, boil: number, p: PythonPose): void {
  if (p.spine.length < 2) return;
  if ((p.shadow ?? 1) > 0) drawBodyShadow(ctx, { spine: p.spine, widths: p.widths, along: ALONG }, BODY.base, p.shadow ?? 1);
  const runs = runsOf(p.spine);
  for (let k = runs.length - 1; k >= 0; k--) drawRun(ctx, art, boil, p, runs[k]!);
  drawTip(ctx, p);
  for (const d of p.lumps) drawLump(ctx, p, d);
  if (p.bandage !== undefined) drawBandage(ctx, p, p.bandage);
  const neck: Lay = { spine: p.spine, widths: p.widths, base: BODY.base, headRight: true };
  drawTongue(ctx, neck, 50, p.lift, p.tongue);
  drawHeadOn(ctx, p.gape ? art.gape : art.shut, boil, neck, p.lift);
}
