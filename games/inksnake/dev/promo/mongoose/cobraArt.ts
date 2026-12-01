import { type Draw, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { drawBackCoils, drawFrontCoils } from './cobraCoils';
import { drawLoneHead, FANG_TIP, headShapes, paintHead } from './cobraHead';
import { frontOf, paintFront } from './cobraHood';
import { C } from './cobraTone';
import { place, underline } from './paint';

/**
 * The spectacled cobra (Naja naja), painted, reared and facing right,
 * turned three-quarters to us: glossy brown coils wound on the ground, the
 * neck rising out of them and spreading into a broad rounded hood whose pale
 * front faces us, and the small rounded head on top of it, joined to it as
 * one form (one outline round neck, hood and head). Its own units, the
 * ground at y 0, the coils centred on x 0.
 *
 * Parts: cobraCoils.ts (the body), cobraHood.ts (neck and hood),
 * cobraHead.ts (the head), cobraTone.ts (the colours).
 */
export { C, FANG_TIP };

export interface CobraPose {
  /** The back of the head, on the hood's top; the hood's lean (radians, + towards the right). */
  readonly hood: Pt;
  readonly lean: number;
  /** How far the hood is spread, 0 folded .. 1 wide. */
  readonly spread: number;
  /** The head's turn about its back (0 level, facing right; + nose down). */
  readonly nod: number;
  /** The mouth, 0 shut .. 1 wide; the tongue, 0 in .. 1 out. */
  readonly mouth: number;
  readonly tongue: number;
}

export const REARED: CobraPose = { hood: pt(28, -446), lean: 0.04, spread: 1, nod: 0.08, mouth: 0, tongue: 0 };
export const STRIKE: CobraPose = { hood: pt(196, -262), lean: 0.55, spread: 0.55, nod: 0.6, mouth: 1, tongue: 0 };
/** After a miss: low and forward, the hood half closed. */
export const LOW: CobraPose = { hood: pt(159, -285), lean: 0.4, spread: 0.6, nod: 0.35, mouth: 0, tongue: 0 };

export function mixCobra(a: CobraPose, b: CobraPose, u: number): CobraPose {
  const n = (x: number, y: number): number => x + (y - x) * u;
  return { hood: pt(n(a.hood.x, b.hood.x), n(a.hood.y, b.hood.y)), lean: n(a.lean, b.lean), spread: n(a.spread, b.spread), nod: n(a.nod, b.nod), mouth: n(a.mouth, b.mouth), tongue: n(a.tongue, b.tongue) };
}

/** The head is drawn this much bigger than its own frame. */
const HEAD_K = 1.35;
const inHead = (p: CobraPose, q: Pt): Pt => place(p.hood, p.nod, pt(q.x * HEAD_K, q.y * HEAD_K));

/** Where the middle of the head is, in the cobra's units. */
export function headBaseOf(p: CobraPose): Pt {
  return inHead(p, pt(44, 0));
}

/** The back of the head (behind the eyes, on the crown), for a bite to land on. */
export function headBackOf(p: CobraPose): Pt {
  return inHead(p, pt(30, -20));
}

/** The head's shapes in the cobra's units (for the one outline round hood and head). */
function headInBody(p: CobraPose): Pt[][] {
  const h = headShapes(p.mouth);
  return [h.skull, h.jaw].map((s) => s.map((q) => inHead(p, q)));
}

/** The head alone, its middle at 0 (the lock scene). */
export function drawCobraHead(d: Draw, mouth: number, tongue: number): void {
  drawLoneHead(d, mouth, tongue);
}

/** The whole cobra; `beforeHead` draws between the hood and the head (a biter's lower jaw). The head is always in front of the hood. */
export function drawCobra(d: Draw, p: CobraPose, beforeHead?: () => void): void {
  const { ctx } = d.pen;
  drawBackCoils(d);
  const f = frontOf({ at: p.hood, lean: p.lean, spread: p.spread });
  const head = headInBody(p);
  underline(d, [f.shape, ...head], 1.8, C.line);
  paintFront(d, f, p.spread);
  beforeHead?.();
  ctx.save();
  ctx.translate(p.hood.x, p.hood.y);
  ctx.rotate(p.nod);
  ctx.scale(HEAD_K, HEAD_K);
  if (beforeHead) {
    const h = headShapes(p.mouth);
    underline(d, [h.skull, h.jaw], 1.6, C.line);
  }
  paintHead(d, p.mouth, p.tongue, false);
  ctx.restore();
  drawFrontCoils(d);
}
