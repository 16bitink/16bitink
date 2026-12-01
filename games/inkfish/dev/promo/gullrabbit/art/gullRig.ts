import type { Pt } from '../../../../src/art/pen';

/**
 * The gull's rig: its poses, palettes and the fixed points the painting
 * (./gull.ts and its parts) and the story share. Nothing here draws.
 *
 * Own units (about a millimetre): facing right (+x forward), y down, feet on
 * the ground at 0,0. The head has its own frame: origin at the middle of the
 * head, +x along the bill, +y under the chin; `a` turns it (positive dips
 * the bill, negative tips it back), `gape` opens the lower mandible.
 */

export interface GullHead {
  /** The middle of the head, in the bird's own units. */
  readonly x: number;
  readonly y: number;
  /** The bill's angle: 0 level, positive down, negative tipped back. */
  readonly a: number;
  /** The lower mandible's drop, radians. */
  readonly gape: number;
  /** 0 .. 1: the lower lid up (a smug or sly look). */
  readonly squint: number;
}

export interface GullPose {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly face: 1 | -1;
  /** The body tipped forward about the hips (radians, positive = breast down). */
  readonly lean: number;
  readonly head: GullHead;
  /** How far the rabbit is in, measured from the bill's tips (null: no rabbit). */
  readonly depth: number | null;
  /** 0 .. 1: the full crop after the meal, a rounder breast. */
  readonly crop: number;
  /** 0 .. 1: chest puffed (proud). */
  readonly puff: number;
}

export interface Palette {
  /** The mantle and folded wing: lit, mid and shadow. */
  readonly back: readonly [string, string, string];
  /** The bare ring round the eye. */
  readonly ring: string;
}

/** Great black-backed gull: a slate-black mantle and a red eye-ring. */
export const BLACK_BACK: Palette = { back: ['#555b66', '#30353d', '#1b1e24'], ring: '#d23a2c' };
/** Herring gull: a pale silver-grey mantle and an orange eye-ring. */
export const HERRING: Palette = { back: ['#d3dbe3', '#b4c0cc', '#95a3b2'], ring: '#e59a35' };

// ---------------------------------------------------------------- geometry

/** How far the whole bird above the legs sits lower than its drawing's numbers (shorter legs). */
export const DROP = 36;
export const HIP_PIVOT: Pt = { x: 0, y: -165 };
/** Where the neck's back and front edges run into the body (body frame, before the lean). */
export const NECK_BACK: Pt = { x: 80, y: -324 };
export const NECK_FRONT: Pt = { x: 119, y: -274 };
/**
 * The corner of the mouth and the lower mandible's hinge (head frame): as in
 * a real gull the gape runs back past the bill's feathered base to below the
 * front of the eye, so both mandibles open from one fleshy corner in the face.
 */
export const CORNER: Pt = { x: 22, y: 12 };
export const HINGE: Pt = { x: 22, y: 12 };
export const TIP_X = 96;
/** From the corner of the mouth to the bill's tips. */
export const LIP = 74;
/** Small, pale and set high, just behind the bill's base. */
export const EYE: Pt = { x: 11, y: -10 };

export const rot = (p: Pt, a: number): Pt => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) });

/** A head-frame point in the bird's own units. */
export function headToOwn(h: GullHead, p: Pt): Pt {
  const r = rot(p, h.a);
  return { x: h.x + r.x, y: h.y + r.y };
}

/** A head-frame direction in the bird's own units. */
export const headDir = (h: GullHead, d: Pt): Pt => rot(d, h.a);

/** A lower-mandible point (hinge frame) in the head's frame. */
export const jawToHead = (h: GullHead, p: Pt): Pt => {
  const r = rot(p, h.gape);
  return { x: HINGE.x + r.x, y: HINGE.y + r.y };
};

/** An own-units point in world units for a pose. */
export const ownToWorld = (p: GullPose, q: Pt): Pt => ({ x: p.x + p.face * p.k * q.x, y: p.y + p.k * q.y });

/** The tip of the upper bill, the eye and the head's middle, in world units. */
export const dropped = (q: Pt): Pt => ({ x: q.x, y: q.y + DROP });
export const billTipAt = (p: GullPose): Pt => ownToWorld(p, dropped(headToOwn(p.head, { x: TIP_X, y: 10 })));
export const eyeAt = (p: GullPose): Pt => ownToWorld(p, dropped(headToOwn(p.head, EYE)));

/** Where the rabbit sits: its nose's point and its axis's angle, in the head's frame (on the gape's bisector). */
export function rabbitFrame(h: GullHead, depth: number): { readonly at: Pt; readonly a: number } {
  const a = h.gape / 2;
  const d = LIP - depth;
  return { at: { x: CORNER.x + d * Math.cos(a), y: CORNER.y + d * Math.sin(a) }, a };
}

/** Where along the neck the swallowed rabbit's bulge is (0 at the head .. 1 at the breast), and how big. */
export function bulgeOf(depth: number | null): { readonly u: number; readonly amount: number } {
  if (depth === null) return { u: 0, amount: 0 };
  const u = Math.max(0, Math.min(1, (depth - 70) / 250));
  const grow = Math.max(0, Math.min(1, (depth - 40) / 70));
  const settle = Math.max(0, Math.min(1, (u - 0.82) / 0.18));
  return { u, amount: grow * (1 - 0.85 * settle) };
}

/** Paths the region a meal in the bill may show in (head frame): between the jaws, and past their tips. */
export function mealRegion(ctx: CanvasRenderingContext2D, h: GullHead): void {
  const far = 900;
  const lower = jawToHead(h, { x: far, y: 0 });
  ctx.beginPath();
  ctx.moveTo(CORNER.x, CORNER.y);
  ctx.lineTo(CORNER.x + far, CORNER.y);
  ctx.lineTo(lower.x, lower.y);
  ctx.closePath();
  ctx.moveTo(TIP_X - 4, -far);
  ctx.lineTo(TIP_X - 4 + far, -far);
  ctx.lineTo(TIP_X - 4 + far, far);
  ctx.lineTo(TIP_X - 4, far);
  ctx.closePath();
}
