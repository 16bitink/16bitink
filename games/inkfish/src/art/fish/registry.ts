import type { PlayerFishId, SpeciesId } from '../../levels/types';
import { isCritter } from '../critterArt';
import { isSquid } from '../squidArt';
import type { Anatomy } from './kit';
import type { EventFishId } from '../../levels/dailyRules';
import { DEEP } from './species/deep';
import { EVENT_ANATOMY } from './species/events';
import { GIANTS } from './species/giants';
import { PLAYERS } from './species/players';
import { REEF } from './species/reef';
import { SHALLOWS } from './species/shallows';

/** Every drawable fish, merged from the habitat files. */
export const ANATOMY = { ...PLAYERS, ...SHALLOWS, ...REEF, ...DEEP, ...GIANTS, ...EVENT_ANATOMY } as Record<SpeciesId | PlayerFishId | EventFishId, Anatomy>;

/** Shapes that still have no anatomy: must be empty before shipping (a test checks it). */
export function missingAnatomy(shapes: readonly (SpeciesId | PlayerFishId)[]): (SpeciesId | PlayerFishId)[] {
  // Seabed crawlers aren't fish: they have their own drawings in art/critterArt.ts.
  // Nor is the giant squid: art/squidArt.ts.
  return shapes.filter((s) => !(s in ANATOMY) && !isCritter(s) && !isSquid(s));
}
