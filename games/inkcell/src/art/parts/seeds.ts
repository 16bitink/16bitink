import { PART_KINDS, type PartKind, type Tier } from '../../design/types';

/** Seed of one part frame: different per kind, tier and frame (the boil), stable across runs. */
export function partSeed(kind: PartKind, tier: Tier, frame: number): number {
  return 7919 * (PART_KINDS.indexOf(kind) + 1) + 131 * tier + 977 * frame;
}
