import { partSpan } from '../../design/bodySize';
import { CATALOGUE, tierSpec } from '../../design/catalogue';
import type { BodySize, EyeLook, PartKind, Tier } from '../../design/types';
import { baked } from '../canvasCache';
import { Pen } from '../pen';
import { partSeed } from './seeds';
import { spikeArt, platesArt, shockArt, toxinArt } from './defence';
import { eyespotArt } from './eyes';
import { BOX_MARGIN, U, type PartArt, type PartBox, type PartKit } from './kit';
import { ciliaArt, feelersArt, jetArt, whipArt } from './motion';
import { filterArt, jawsArt, suckerArt } from './mouths';

export { EYE_FRAMES, EYE_INSET } from './eyes';
export type { PartArt, PartBox } from './kit';

/** Every part kind's drawing: frames, fps, layer, box and the draw function. */
export const PART_ART: Readonly<Record<PartKind, PartArt>> = {
  whip: whipArt,
  cilia: ciliaArt,
  jet: jetArt,
  filter: filterArt,
  jaws: jawsArt,
  sucker: suckerArt,
  spike: spikeArt,
  toxin: toxinArt,
  shock: shockArt,
  plates: platesArt,
  eyespot: eyespotArt,
  feelers: feelersArt,
};

export interface PartVariant {
  readonly kind: PartKind;
  readonly tier: Tier;
  readonly frame: number;
  /** Eyespots only. */
  readonly look?: EyeLook;
  readonly side?: 1 | -1;
  /** Body size of the cell it sits on: membrane and shell parts are drawn narrower on a bigger body (default 1). */
  readonly size?: BodySize;
}

/** The body size a part's drawing depends on: 1 for eyespots (inside), the cell's size for the rest. */
const artSize = (kind: PartKind, size: BodySize | undefined): BodySize => (CATALOGUE[kind].layer === 'inner' ? 1 : size ?? 1);

/** Texture/canvas key of one part frame. */
export function partKey(v: PartVariant): string {
  const extra = v.kind === 'eyespot' ? `-${v.look ?? 'bright'}-${v.side === -1 ? 'l' : 'r'}` : '';
  const size = artSize(v.kind, v.size);
  return `cell-part-${v.kind}-${v.tier}${extra}${size > 1 ? `-s${size}` : ''}-${v.frame}`;
}

/** The part's canvas box in pixels and the anchor's position in it (0..1, as a Phaser origin). */
export function partLayout(kind: PartKind, tier: Tier, size: BodySize = 1): { readonly w: number; readonly h: number; readonly ox: number; readonly oy: number; readonly box: PartBox } {
  const spec = tierSpec(kind, tier);
  const box = PART_ART[kind].box(tier, spec.size, partSpan(kind, tier, artSize(kind, size)));
  const back = box.back + BOX_MARGIN;
  const front = box.front + BOX_MARGIN;
  const half = box.half + BOX_MARGIN;
  return { w: Math.ceil((back + front) * U), h: Math.ceil(half * 2 * U), ox: back / (back + front), oy: 0.5, box };
}

/** One frame of a part, drawn facing +x with the anchor at (ox, oy) of the canvas. Baked once. */
export function partCanvas(v: PartVariant): HTMLCanvasElement {
  const art = PART_ART[v.kind];
  const spec = tierSpec(v.kind, v.tier);
  const size = artSize(v.kind, v.size);
  const { w, h, ox } = partLayout(v.kind, v.tier, size);
  return baked(partKey(v), w, h, (ctx) => {
    const ax = ox * w;
    const ay = h / 2;
    const kit: PartKit = {
      pen: new Pen(ctx, partSeed(v.kind, v.tier, v.frame), 0.45),
      ctx,
      tier: v.tier,
      frame: v.frame,
      frames: art.frames,
      look: v.look ?? 'bright',
      side: v.side ?? 1,
      size: spec.size,
      span: partSpan(v.kind, v.tier, size),
      p: (x, y) => ({ x: ax + x * U, y: ay + y * U }),
      u: (n) => n * U,
      phase: v.frame / art.frames,
    };
    art.draw(kit);
  });
}
