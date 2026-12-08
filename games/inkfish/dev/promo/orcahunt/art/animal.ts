import type { Pt } from '../../../../src/art/pen';
import { fitWhale, type RawWhale } from '../../whalesize/art/contract';

/**
 * The one contract every animal in "Everything an Orca Hunts" is drawn
 * through (whalesize's contract, widened to seals, fish, sharks and a boat).
 * KEEP THIS STABLE: the painted PNGs land against it in parallel.
 *
 * A side view placed by its SNOUT TIP: (x, y) is the tip of the snout (the
 * sailboat: its bow), `length` the total length in px, snout to tail tip.
 * Facing LEFT by default (the body extends to the right of the tip);
 * `face: 1` mirrors it to face right about the same tip. `gulp` 0..1 opens
 * the mouth where the art has one. `alpha` below 1 fades the whole animal
 * at once (a scratch canvas or one drawImage), never strip by strip.
 */

export type AnimalId =
  | 'herring' | 'chinook' | 'otter' | 'otterBack' | 'harbourSeal' | 'dallsPorpoise' | 'stellerBull' | 'sealionPup'
  | 'elephantSeal' | 'weddell' | 'minke' | 'sunfish' | 'sailboat' | 'stellerFemale' | 'elephantSealFemale'
  | 'orca' | 'gray' | 'pilot' | 'humpback' | 'sperm' | 'blue' | 'greatWhite' | 'whaleShark' | 'bronzeWhaler';

export interface AnimalPose {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly t: number;
  readonly gulp?: number;
  /** Radians about the snout tip, positive = nose up (either facing). */
  readonly tilt?: number;
  readonly alpha?: number;
  /** -1 facing left (default), 1 facing right. */
  readonly face?: 1 | -1;
  /** Tail-beat phase; defaults to swimming with t. */
  readonly beat?: number;
}

export interface AnimalArt {
  readonly id: AnimalId;
  readonly name: string;
  /** False for the labelled placeholders still waiting for a painting. */
  readonly painted: boolean;
  /** Height over length (fins included). */
  readonly depth: number;
  /** How far the top sits above the snout tip, over length (the rest of `depth` is below it). */
  readonly top: number;
  readonly draw: (ctx: CanvasRenderingContext2D, pose: AnimalPose) => void;
  readonly mouthAt: (pose: AnimalPose) => Pt;
}

/** Runs `paint` (which draws facing left) mirrored about the snout when the pose faces right. */
export function withFace(ctx: CanvasRenderingContext2D, p: AnimalPose, paint: (c: CanvasRenderingContext2D) => void): void {
  if ((p.face ?? -1) === -1) return paint(ctx);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(-1, 1);
  ctx.translate(-p.x, -p.y);
  paint(ctx);
  ctx.restore();
}

/** The mouth point for a facing, from fractions of the length (back from the tip, down from it). */
export function mouthOf(p: AnimalPose, along: number, below: number): Pt {
  const a = p.tilt ?? 0;
  const f = -(p.face ?? -1);
  const dx = along * p.length;
  const dy = below * p.length;
  return { x: p.x + f * (dx * Math.cos(a) - dy * Math.sin(a)), y: p.y + dx * Math.sin(a) * 1 + dy * Math.cos(a) };
}

/** Wraps a whalesize-style painting (facing right around the origin, measured once) into the contract. */
export function fromRaw(id: AnimalId, raw: Omit<RawWhale, 'id'>): AnimalArt {
  const art = fitWhale({ ...raw, id } as unknown as RawWhale);
  return {
    id, name: raw.name, painted: raw.painted, depth: art.depth, top: art.top,
    draw: (ctx, p) =>
      withFace(ctx, p, (c) => art.draw(c, { x: p.x, y: p.y, length: p.length, gulp: p.gulp ?? 0, t: p.t, tilt: p.tilt, alpha: p.alpha, beat: p.beat })),
    mouthAt: (p) => mouthOf(p, raw.mouth.along, raw.mouth.below),
  };
}
