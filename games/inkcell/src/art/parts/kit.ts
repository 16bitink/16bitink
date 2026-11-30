import type { EyeLook, Tier } from '../../design/types';
import { CYTO, SHINE, UNIT_PX, type Wash } from '../palette';
import { INK, pathOf, type Pen, type Pt } from '../pen';

/**
 * Shared tools for part drawings. A part is drawn pointing along +x
 * (outward), with its anchor (the membrane point) at body units (0, 0).
 * Kit coordinates are body units; `p` turns them into canvas pixels.
 */

export interface PartBox {
  /** Units behind the anchor (into the body). */
  readonly back: number;
  /** Units in front of the anchor (out from the membrane). */
  readonly front: number;
  /** Half height in units. */
  readonly half: number;
}

export interface PartKit {
  readonly pen: Pen;
  readonly ctx: CanvasRenderingContext2D;
  readonly tier: Tier;
  readonly frame: number;
  readonly frames: number;
  readonly look: EyeLook;
  /** Which side of the body axis the part sits on (+1 = +y), for eyes' brows and lids. */
  readonly side: 1 | -1;
  /** Catalogue size (reach) and span of this tier, in units. */
  readonly size: number;
  readonly span: number;
  /** Unit point to canvas pixels. */
  p(x: number, y: number): Pt;
  /** Units to pixels. */
  u(v: number): number;
  /** Animation phase 0..1 of this frame. */
  readonly phase: number;
}

export interface PartArt {
  readonly frames: number;
  readonly fps: number;
  /** Under the body (bases tucked beneath the membrane) or over it. */
  readonly layer: 'under' | 'over';
  box(tier: Tier, size: number, span: number): PartBox;
  draw(k: PartKit): void;
}

export const U = UNIT_PX;
/** Extra canvas margin around every part box (units), for boil wobble. */
export const BOX_MARGIN = 0.06;

/** A watercolour fill: wash, then the same pigment pooled along the shape's edge. */
export function washFill(k: PartKit, pts: readonly Pt[], wash: Wash, alpha = 0.55): void {
  const { pen, ctx } = k;
  pen.fill(pts, CYTO, 1);
  pen.fill(pts, wash.wash, alpha);
  pen.clipped(pts, () => {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = wash.deep;
    ctx.lineWidth = k.u(0.05);
    ctx.lineJoin = 'round';
    pathOf(ctx, pts);
    ctx.stroke();
    ctx.restore();
  });
}

/** A tapering ribbon along a centre line: whips, hairs, feelers. Widths in px. */
export function ribbon(k: PartKit, line: readonly Pt[], w0: number, w1: number, color = INK, alpha = 0.92): void {
  const n = line.length;
  if (n < 2) return;
  const side = (sign: number): Pt[] =>
    line.map((c, i) => {
      const a = line[Math.max(0, i - 1)]!;
      const b = line[Math.min(n - 1, i + 1)]!;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const w = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
      return { x: c.x - ((b.y - a.y) / len) * w * sign, y: c.y + ((b.x - a.x) / len) * w * sign };
    });
  k.pen.fill([...side(1), ...side(-1).reverse()], color, alpha);
}

/** A point on a circle of radius `r` (units) that touches the anchor, at angle `t` from the outward axis. */
export function onArc(r: number, t: number): { x: number; y: number; nx: number; ny: number } {
  return { x: -r + r * Math.cos(t), y: r * Math.sin(t), nx: Math.cos(t), ny: Math.sin(t) };
}

/** A small gouache highlight dot. */
export function shine(k: PartKit, x: number, y: number, r: number, alpha = 0.9): void {
  const c = k.p(x, y);
  k.pen.dot(c.x, c.y, k.u(r), SHINE, alpha);
}

/** Polygon of an ellipse in units, as canvas points. */
export function ellipseU(k: PartKit, cx: number, cy: number, rx: number, ry: number, steps = 28): Pt[] {
  return Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return k.p(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  });
}

/** Unit points to canvas points. */
export const pts = (k: PartKit, list: readonly (readonly [number, number])[]): Pt[] => list.map(([x, y]) => k.p(x, y));

/** Line weights (px) so every part draws with the same pen as the body. */
export const LINE = { contour: 1.7, detail: 0.9, hair: 0.6 } as const;
