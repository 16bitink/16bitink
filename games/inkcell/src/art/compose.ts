import { CATALOGUE, tierSpec } from '../design/catalogue';
import { partInstances, pointAt } from '../design/geometry';
import type { CellDesign, PartInstance, PartKind, Tier } from '../design/types';
import { bodyCanvas, BODY_TEX } from './bodyArt';
import { BOIL_FPS, BOIL_FRAMES, UNIT_PX } from './palette';
import { EYE_FRAMES, EYE_INSET, PART_ART, partCanvas, partLayout, type PartVariant } from './parts';

/**
 * Where every part sprite goes on a design (body units, facing +x) and
 * which frame to show when: shared by the Phaser CellView and the static
 * canvas drawCell, so both agree with the sim's geometry.
 */

export interface Placement {
  readonly part: PartInstance;
  /** Variant without the frame (kind, tier, eye look and side). */
  readonly variant: Omit<PartVariant, 'frame'>;
  /** Anchor position in body units. */
  readonly x: number;
  readonly y: number;
  /** Rotation of the +x-facing drawing (rad). */
  readonly rotation: number;
  readonly flipY: boolean;
  /** Origin of the anchor in the texture (0..1). */
  readonly ox: number;
  readonly oy: number;
  /** Draw order: under the body < 0 < over it. */
  readonly depth: number;
}

/** Blinks: every BLINK.period s (staggered per cell by `seed`), lasting BLINK.length s. */
const BLINK = { period: 3.8, length: 0.2 } as const;
/** Draw depth of over-body parts by catalogue layer: shells over mouths, eyes on top. */
const OVER_DEPTH = { membrane: 1, shell: 2, inner: 3 } as const;

function placementOf(design: CellDesign, part: PartInstance): Placement {
  const art = PART_ART[part.kind];
  const p = pointAt(design, part.angle);
  const size = design.size ?? 1;
  const layout = partLayout(part.kind, part.tier, size);
  const depth = art.layer === 'under' ? -1 : OVER_DEPTH[CATALOGUE[part.kind].layer];
  if (part.kind === 'eyespot') {
    // Eyes sit inside the membrane and look forward (no rotation), lit from the same side.
    const inset = tierSpec('eyespot', part.tier).size * (1 + EYE_INSET);
    const side = part.angle >= 0 ? 1 : -1;
    return {
      part, variant: { kind: part.kind, tier: part.tier, look: design.eyes ?? 'bright', side },
      x: p.x - p.nx * inset, y: p.y - p.ny * inset, rotation: 0, flipY: false, ox: layout.ox, oy: layout.oy, depth,
    };
  }
  return {
    part, variant: { kind: part.kind, tier: part.tier, ...(size > 1 ? { size } : {}) },
    x: p.x, y: p.y, rotation: p.normal, flipY: part.flipped, ox: layout.ox, oy: layout.oy, depth,
  };
}

/**
 * Where a part is drawn, in body space (radius 1): the membrane point for most parts, set inside it for
 * eyespots. Editors use it so a selection ring circles the part the player sees.
 */
export function partCenter(design: CellDesign, kind: PartKind, tier: Tier, angle: number): { x: number; y: number } {
  const p = pointAt(design, angle);
  if (kind !== 'eyespot') return { x: p.x, y: p.y };
  const inset = tierSpec('eyespot', tier).size * (1 + EYE_INSET);
  return { x: p.x - p.nx * inset, y: p.y - p.ny * inset };
}

/** Every part sprite of the design, in draw order (under parts first). */
export function placements(design: CellDesign): Placement[] {
  return partInstances(design).map((part) => placementOf(design, part)).sort((a, b) => a.depth - b.depth);
}

/** Body boil frame at time `t` (s). */
export const bodyFrameAt = (t: number): number => Math.floor(t * BOIL_FPS) % BOIL_FRAMES;

/** A part's frame at time `t` (s); `seed` staggers cells so they do not move in step. */
export function partFrameAt(p: Placement, t: number, seed = 0): number {
  const art = PART_ART[p.part.kind];
  if (p.part.kind === 'eyespot') {
    const inBlink = (t + seed * BLINK.period) % BLINK.period;
    if (inBlink < BLINK.length) return inBlink < BLINK.length / 3 || inBlink > (BLINK.length * 2) / 3 ? EYE_FRAMES.half : EYE_FRAMES.shut;
    return Math.floor(t * BOIL_FPS) % EYE_FRAMES.open;
  }
  return Math.floor(t * art.fps + seed * art.frames) % art.frames;
}

export interface Pose {
  /** Centre on the canvas (px). */
  readonly x: number;
  readonly y: number;
  /** Cell radius on the canvas (px). */
  readonly radius: number;
  /** Facing (rad, 0 = right). */
  readonly facing: number;
  /** Seconds, drives the boil and part animation. */
  readonly time: number;
  readonly seed?: number;
}

/** Draws a whole cell on a 2D canvas: menus, editor thumbnails, the specimens plate. */
export function drawCell(ctx: CanvasRenderingContext2D, design: CellDesign, pose: Pose): void {
  const scale = pose.radius / UNIT_PX;
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.facing);
  ctx.scale(scale, scale);
  const list = placements(design);
  const drawPart = (p: Placement): void => {
    const canvas = partCanvas({ ...p.variant, frame: partFrameAt(p, pose.time, pose.seed) });
    ctx.save();
    ctx.translate(p.x * UNIT_PX, p.y * UNIT_PX);
    ctx.rotate(p.rotation);
    if (p.flipY) ctx.scale(1, -1);
    ctx.drawImage(canvas, -p.ox * canvas.width, -p.oy * canvas.height);
    ctx.restore();
  };
  list.filter((p) => p.depth < 0).forEach(drawPart);
  ctx.drawImage(bodyCanvas(design, bodyFrameAt(pose.time + (pose.seed ?? 0))), -BODY_TEX / 2, -BODY_TEX / 2);
  list.filter((p) => p.depth > 0).forEach(drawPart);
  ctx.restore();
}
