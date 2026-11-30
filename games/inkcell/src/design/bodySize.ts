import { CATALOGUE, tierSpec } from './catalogue';
import type { BodySize, CellDesign, PartKind, Tier } from './types';

/**
 * Body size I-III (owner, 2026-11-30: "once you get more mutations there is no space to add them"). Each size
 * step multiplies every membrane and shell part's footprint (TierSpec.span) by `span` (II = ×0.8, III = ×0.64:
 * room +25%, +56%), adds `hearts`, and multiplies turn rate by `turn` and top speed by `speed` (the heavier cell).
 * Lengths, reach and effects of parts stay as they are. Tune here.
 */
export const BODY_SIZE = { span: 0.8, hearts: 1, turn: 0.9, speed: 0.95 } as const;

/** Who drops each size (the editor's locked steps say so). */
export const BODY_SIZE_FROM: Readonly<Record<BodySize, string>> = { 1: '', 2: 'Captain Zoe', 3: 'Mossy' };

export const sizeOf = (d: Pick<CellDesign, 'size'>): BodySize => d.size ?? 1;

/** The factor a footprint is multiplied by at this size. */
export const spanScale = (size: BodySize): number => BODY_SIZE.span ** (size - 1);

/** A part's half-footprint (rad) on a body of this size: membrane and shell parts shrink, eyespots (inside) do not. */
export function partSpan(kind: PartKind, tier: Tier, size: BodySize = 1): number {
  const span = tierSpec(kind, tier).span;
  return CATALOGUE[kind].layer === 'inner' ? span : span * spanScale(size);
}
