import { INK } from '../../../src/art/palette';
import { FLYING_ART } from '../../../src/art/chapters/rainforestSnake';
import { SNAKE_W } from '../../../src/art/types';
import { rgba } from '../../../src/art/wash';
import { drawHeadOn, drawTongue, edges, type Lay, type Strips, strokeLine } from '../cobra/lay';
import { bakeSprite, bakeStrip, drawBody, taper, type Pt, type Sprite } from '../sprites';
import { lerp, smooth } from '../short';

/**
 * The paradise flying snake as the game draws it (rainforestSnake.ts: the
 * lime net-and-flowers back, the head from above), laid along a spine that
 * is a travelling wave: head first, an S-curve whose crests slide back down
 * the body ("swimming through the air"). `flat` widens the body behind the
 * neck into a ribbon (ribs spread, belly drawn in); the pattern stretches
 * across with it. Everything is a pure function of a pose.
 */
export const LEN = 1000;
export const BASE = 100;
const STEP = 12;
const N = Math.round(LEN / STEP) + 1;
/** Where the ribbon starts widening (share of the length): just past the head art's neck. */
const RIBBON_FROM = 0.16;
/** The tail's width at its tip, a share of the body's: a point, not a stump. */
const TAIL_TIP = 0.02;
/**
 * The head art's neck contours sit at ±10.8 of its 24 units; the body's at
 * about ±11.8 (just inside the strip's edge). Scaled up this much, the head's
 * neck lands on the body's edges, so no stretch of body pokes out under it
 * with its own outline (the head read as stuck on).
 */
const HEAD_FIT = 11.8 / 10.8;
/** The tightest bend allowed, in widths of the body there (tighter and the inner edge folds, the outer fans). */
const MIN_BEND = 0.8;

/** The bend radius at b through a, b, c (Infinity when straight). */
function bendRadius(a: Pt, b: Pt, c: Pt): number {
  const ab = Math.hypot(b.x - a.x, b.y - a.y);
  const bc = Math.hypot(c.x - b.x, c.y - b.y);
  const ac = Math.hypot(c.x - a.x, c.y - a.y);
  const cross = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  return cross < 1e-9 ? Infinity : (ab * bc * ac) / (2 * cross);
}

/**
 * Eases every bend tighter than the body is wide there (the wave's crests on
 * a wide ribbon, the elbow where the tail is pulled to the limb): those points
 * slide toward their neighbours' midpoint, a little each pass, until the bend
 * is loose enough. The head and the tail's tip stay where they are.
 */
function relaxBends(spine: readonly Pt[], widths: readonly number[]): Pt[] {
  const pts = spine.map((q) => ({ x: q.x, y: q.y }));
  for (let pass = 0; pass < 1500; pass++) {
    let tight = false;
    for (let i = 4; i + 1 < pts.length; i++) {
      const [a, b, c] = [pts[i - 1]!, pts[i]!, pts[i + 1]!];
      if (bendRadius(a, b, c) >= MIN_BEND * widths[i]!) continue;
      tight = true;
      pts[i] = { x: lerp(b.x, (a.x + c.x) / 2, 0.5), y: lerp(b.y, (a.y + c.y) / 2, 0.5) };
    }
    if (!tight) break;
  }
  return pts;
}

/** A spine and its widths subdivided `k` times along Catmull-Rom curves, so the body's slices turn smoothly and never fan apart on a bend. */
function finer(l: Lay, k: number): Lay {
  const { spine, widths } = l;
  const n = spine.length;
  const out: Pt[] = [];
  const ws: number[] = [];
  for (let i = 0; i + 1 < n; i++) {
    const [p0, p1, p2, p3] = [spine[Math.max(0, i - 1)]!, spine[i]!, spine[i + 1]!, spine[Math.min(n - 1, i + 2)]!];
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const t2 = t * t;
      const t3 = t2 * t;
      const cr = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: cr(p0.x, p1.x, p2.x, p3.x), y: cr(p0.y, p1.y, p2.y, p3.y) });
      ws.push(lerp(widths[i]!, widths[i + 1]!, t));
    }
  }
  out.push(spine[n - 1]!);
  ws.push(widths[n - 1]!);
  return { ...l, spine: out, widths: ws };
}

export interface SnakePose {
  /** The head, screen px. */
  readonly head: Pt;
  /** Radians, the way the snake flies (0 = right, negative = up). */
  readonly heading: number;
  /** Screen px per px of the snake at full size. */
  readonly scale: number;
  /** How far the S-curve swings off the line, px at full size. */
  readonly amp: number;
  /** The wave's phase, radians (it runs head to tail as it grows). */
  readonly phase: number;
  /** Body width ÷ round width behind the neck: 1 round, ~2.2 a ribbon. */
  readonly flat: number;
  /** 0 free .. 1 tail held at `anchorAt` (the limb it leaps from). */
  readonly anchor: number;
  readonly anchorAt: Pt;
  /** The tongue out, 0..1. */
  readonly tongue: number;
}

export interface Cast {
  readonly strips: Strips;
  readonly head: Sprite;
}

export function bakeCast(): Cast {
  const art = FLYING_ART!;
  const strip = bakeStrip(art, 6, 61);
  return { strips: { right: strip, left: strip }, head: bakeSprite(art.head, 'shut', 6, 640) };
}

/** The spine and widths of a pose, head first. */
export function layOf(p: SnakePose): Lay {
  const c = Math.cos(p.heading);
  const s = Math.sin(p.heading);
  const free: Pt[] = [];
  for (let i = 0; i < N; i++) {
    const d = i * STEP;
    const u = d / LEN;
    const env = smooth(u / 0.3) * (0.55 + 0.45 * u);
    const y = p.amp * env * Math.sin((2 * Math.PI * d) / (LEN * 0.85) - p.phase);
    const x = -d;
    free.push({ x: p.head.x + (x * c - y * s) * p.scale, y: p.head.y + (x * s + y * c) * p.scale });
  }
  const tail = free[N - 1]!;
  const pulled = free.map((q, i) => {
    const w = p.anchor * Math.pow(i / (N - 1), 2.2);
    return { x: q.x + (p.anchorAt.x - tail.x) * w, y: q.y + (p.anchorAt.y - tail.y) * w };
  });
  const widths = pulled.map((_, i) => {
    const u = i / (N - 1);
    // Round under the head art's neck (it fades out 35 of its 24 units behind the eyes), then the ribbon.
    const ribbon = 1 + (p.flat - 1) * smooth((u - RIBBON_FROM) / 0.24);
    return BASE * p.scale * ribbon * taper(u, 0.6, TAIL_TIP);
  });
  const spine = relaxBends(pulled, widths);
  const dir = spine[0]!.x - spine[3]!.x;
  return { spine, widths, base: BASE * p.scale, headRight: dir >= 0, offset: 0 };
}

/** The body's soft shadow on whatever is far below it (the canopy, the floor): offset by how high the snake is. */
function castShadow(ctx: CanvasRenderingContext2D, l: Lay, dx: number, dy: number, alpha: number): void {
  const { a, b } = edges(l, 0.9);
  const poly = [...a, ...[...b].reverse()];
  const cx = poly.reduce((s, q) => s + q.x, 0) / poly.length + dx;
  const cy = poly.reduce((s, q) => s + q.y, 0) / poly.length + dy;
  ctx.save();
  ctx.lineJoin = 'round';
  // Far below: smaller than the snake and soft, built from a few widening, fainter passes.
  for (const [grow, k] of [[46, 0.45], [26, 0.6], [10, 1]] as const) {
    ctx.fillStyle = rgba('#07130e', alpha * 0.4 * k);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = grow;
    ctx.beginPath();
    poly.forEach((q, i) => {
      const x = cx + (q.x + dx - cx) * 0.8;
      const y = cy + (q.y + dy - cy) * 0.8;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export interface Shadow {
  readonly dx: number;
  readonly dy: number;
  readonly alpha: number;
}

export function drawSnake(ctx: CanvasRenderingContext2D, cast: Cast, boil: number, p: SnakePose, shadow: Shadow): void {
  const l = layOf(p);
  castShadow(ctx, l, shadow.dx * p.scale, shadow.dy * p.scale, shadow.alpha);
  const fine = finer(l, 4);
  // Fine slices with a generous overlap: no seams, and no fanning on the outside of a bend.
  drawBody(ctx, cast.strips.right, boil, { spine: fine.spine, widths: fine.widths, along: l.base / SNAKE_W, offset: l.offset, overlapPx: 6 });
  const { a, b } = edges(fine, 0.985);
  strokeLine(ctx, [...a, ...[...b].reverse()], Math.max(2.2, l.base * 0.028), INK);
  drawTongue(ctx, l, FLYING_ART!.snout, 0, p.tongue);
  drawHeadOn(ctx, cast.head, boil, l, 0, HEAD_FIT);
}

/** Where the head's snout is (for aiming effects), screen px. */
export function snoutOf(p: SnakePose): Pt {
  const l = layOf(p);
  const a = l.spine[0]!;
  const b = l.spine[3]!;
  const len = Math.hypot(a.x - b.x, a.y - b.y) || 1;
  const k = (BASE * p.scale * 1.5) / len;
  return { x: a.x + (a.x - b.x) * k, y: a.y + (a.y - b.y) * k };
}

export const SNAKE_UNITS = SNAKE_W;
