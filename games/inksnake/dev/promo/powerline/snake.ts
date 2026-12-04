import { SNAKE_W } from '../../../src/art/types';
import { rgba } from '../../../src/art/wash';
import { drawHeadOn, drawTongue, edges, type Lay, strokeLine, type Strips } from '../cobra/lay';
import { drawBody, type Pt, type Sprite } from '../sprites';
import { BODY, PATH, PATH_LEN, pathAt, POLE, poleR, SIDE_COS, widthAt } from './geometry';
import { ROCK } from './rockArt';
import { poleShape } from './pole';

/**
 * The rock python on the pole: its body is the path from the head back
 * (geometry.ts), cut into runs in front of the pole and behind it. The runs
 * behind are drawn before the pole, the runs in front after it, each with
 * the pattern carried on from the head (so it is one body), inked along
 * both sides only (the cut ends join without a seam). Under each front run
 * a soft contact shadow lies on the concrete; where a coil turns away round
 * the pole's side it darkens.
 */
const ALONG = BODY.full / SNAKE_W;

export type Side = 'front' | 'back' | 'side';

export interface Piece {
  readonly lay: Lay;
  readonly front: boolean;
  readonly side: Side;
}

const sideOf = (cos: number): Side => (cos > SIDE_COS ? 'front' : cos < -SIDE_COS ? 'back' : 'side');

/** The body from arc length `head` back, as pieces in front of the pole, behind it, and the elbows where it turns round its sides. */
export function piecesAt(head: number): Piece[] {
  const end = Math.min(PATH_LEN, head + BODY.length);
  const pts: { p: Pt; d: number; side: Side }[] = [{ p: pathAt(head), d: 0, side: 'front' }];
  for (const q of PATH) if (q.s > head && q.s < end) pts.push({ p: q, d: q.s - head, side: sideOf(q.cos) });
  const out: Piece[] = [];
  let run: typeof pts = [];
  const flush = (): void => {
    if (run.length < 2) return;
    const spine = run.map((r) => ({ x: r.p.x, y: r.p.y }));
    const widths = run.map((r) => widthAt(r.d));
    const dx = spine[spine.length - 1]!.x - spine[0]!.x;
    // A run is [the previous run's last point, its own points…, the next run's first point]: its own kind is its second point's.
    const side = run.length >= 3 ? run[1]!.side : run[run.length - 1]!.side;
    out.push({ lay: { spine, widths, base: BODY.full, headRight: dx < 0, offset: run[0]!.d / ALONG }, front: side === 'front', side });
  };
  for (const r of pts) {
    const last = run[run.length - 1];
    if (last && r.side !== last.side) {
      // Runs share their end points, so the strips meet the elbows without a gap.
      run.push(r);
      flush();
      run = [last, r];
      continue;
    }
    run.push(r);
  }
  flush();
  return out;
}

/**
 * An elbow: the body turning round the pole's side, where it points away from
 * us, so its outline is round (a union of discs along the turn). Inside, the
 * skin is laid across it (back on top, belly below, the pattern squeezed
 * toward the rim as the round turns away) and darkens to the far edge.
 */
function drawElbow(ctx: CanvasRenderingContext2D, strips: Strips, boil: number, l: Lay): void {
  const discs = l.spine.map((p, i) => ({ x: p.x, y: p.y, r: l.widths[i]! / 2 }));
  const path = (grow: number): void => {
    ctx.beginPath();
    for (const d of discs) {
      ctx.moveTo(d.x + d.r + grow, d.y);
      ctx.arc(d.x, d.y, d.r + grow, 0, Math.PI * 2);
    }
  };
  const mid = discs[Math.floor(discs.length / 2)]!;
  const out = Math.sign(mid.x - POLE.x) || 1;
  const ys = discs.map((d) => d.y);
  const [top, bottom] = [Math.min(...ys) - mid.r, Math.max(...ys) + mid.r];
  ctx.save();
  path(2.1);
  ctx.fillStyle = ROCK.line;
  ctx.fill('nonzero');
  path(0);
  ctx.clip('nonzero');
  // The skin across the turn: a straight run through it, outward, its width the elbow's height.
  const cy = (top + bottom) / 2;
  const span = bottom - top;
  const spine = Array.from({ length: 9 }, (_, i) => ({ x: mid.x - out * mid.r * 1.3 + out * mid.r * 2.6 * (i / 8), y: cy }));
  drawBody(ctx, out > 0 ? strips.left : strips.right, boil, { spine, widths: spine.map(() => span * 1.08), along: ALONG * 0.5, offset: l.offset });
  const g = ctx.createLinearGradient(mid.x - out * mid.r, 0, mid.x + out * mid.r, 0);
  g.addColorStop(0, 'rgba(20,14,8,0)');
  g.addColorStop(0.45, 'rgba(20,14,8,0.12)');
  g.addColorStop(0.85, 'rgba(20,14,8,0.5)');
  g.addColorStop(1, 'rgba(20,14,8,0.7)');
  ctx.fillStyle = g;
  ctx.fillRect(mid.x - mid.r * 1.5, top - 4, mid.r * 3, span + 8);
  ctx.restore();
}

/** One run of body: the strip, then a firm ink line down each side. */
function drawRun(ctx: CanvasRenderingContext2D, strips: Strips, boil: number, l: Lay): void {
  const pose = { spine: l.spine, widths: l.widths, along: ALONG, offset: l.offset };
  // A body-toned underlay: where a bend fans the strip's slices apart, skin shows between them, not the sky.
  const under = edges(l, 0.97);
  ctx.save();
  ctx.fillStyle = ROCK.low;
  ctx.beginPath();
  [...under.a, ...[...under.b].reverse()].forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  drawBody(ctx, l.headRight ? strips.right : strips.left, boil, pose);
  const { a, b } = edges(l, 0.985);
  const w = 4.2;
  strokeLine(ctx, a, w, ROCK.line);
  strokeLine(ctx, b, w, ROCK.line);
}

/** Darkens a run where it turns away round the pole's sides (the far side of the round body). */
function turnShade(ctx: CanvasRenderingContext2D, l: Lay, front: boolean): void {
  ctx.save();
  ctx.lineCap = 'butt';
  for (let i = 1; i < l.spine.length; i++) {
    const p = l.spine[i]!;
    const off = Math.abs(p.x - POLE.x) / (poleR(p.y) + l.widths[i]! * 0.5 + 40);
    const k = front ? Math.max(0, off - 0.75) / 0.25 : 0.35 + 0.4 * Math.max(0, 1 - off);
    if (k <= 0.02) continue;
    const q = l.spine[i - 1]!;
    ctx.strokeStyle = rgba('#140e08', 0.42 * Math.min(1, k));
    ctx.lineWidth = l.widths[i]! * 0.96;
    ctx.beginPath();
    ctx.moveTo(q.x, q.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.restore();
}

/** The soft shadow a front run lays on the concrete under it. */
function contactShadow(ctx: CanvasRenderingContext2D, l: Lay): void {
  ctx.save();
  ctx.beginPath();
  poleShape().forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [dy, k, a] of [[0.34, 1.15, 0.16], [0.22, 1.0, 0.22]] as const) {
    ctx.strokeStyle = rgba('#1c1812', a);
    ctx.beginPath();
    l.spine.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y + l.widths[i]! * dy) : ctx.lineTo(p.x, p.y + l.widths[i]! * dy)));
    ctx.lineWidth = l.widths[Math.floor(l.widths.length / 2)]! * k;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBehind(ctx: CanvasRenderingContext2D, strips: Strips, boil: number, pieces: readonly Piece[]): void {
  for (const p of pieces) {
    if (p.side !== 'back') continue;
    drawRun(ctx, strips, boil, p.lay);
    turnShade(ctx, p.lay, false);
  }
}

/** The elbows at the pole's sides: over the pole's edge and the back runs, under the front runs. */
export function drawElbows(ctx: CanvasRenderingContext2D, strips: Strips, boil: number, pieces: readonly Piece[]): void {
  for (const p of pieces) if (p.side === 'side') drawElbow(ctx, strips, boil, p.lay);
}

export interface HeadDraw {
  readonly head: Sprite;
  readonly tongue: number;
  readonly lift?: number;
}

/** The runs in front of the pole (the coils from the bottom up, the neck last), then the head and its tongue. */
export function drawFront(ctx: CanvasRenderingContext2D, strips: Strips, boil: number, pieces: readonly Piece[], h: HeadDraw): void {
  const fronts = pieces.filter((p) => p.side === 'front').reverse();
  for (const p of fronts) contactShadow(ctx, p.lay);
  for (const p of fronts) {
    drawRun(ctx, strips, boil, p.lay);
    turnShade(ctx, p.lay, true);
  }
  const neck = pieces[0]!.lay;
  drawTongue(ctx, neck, 50, h.lift ?? 0, h.tongue);
  drawHeadOn(ctx, h.head, boil, neck, h.lift ?? 0);
}

/** The body's centre line from the head back over its first `len` px, for the replay's glow. */
export function spineFrom(head: number, len: number, step = 6): Pt[] {
  return Array.from({ length: Math.ceil(len / step) + 1 }, (_, i) => pathAt(head + Math.min(len, i * step)));
}
