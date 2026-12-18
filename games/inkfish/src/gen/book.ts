/**
 * What the generator knows of each zone, read from its chapter's campaign
 * levels (the paid ones are passed in from content/, so src/ never imports
 * them): the levels themselves (sizes come from levels 5–9), the full cast
 * with every debut in (level 9's), the giant, and what rules it can host.
 */
import type { Chapter, LevelDef, PlayerFishId, SpawnEntry, SpeciesId, ZoneId } from '../levels/types';
import { ZONE_SKY } from '../levels/zones';
import { prowlerSpecies } from '../logic/seaEvents';
import type { ZoneTraits } from './dials';

export interface ZoneBook {
  readonly zone: ZoneId;
  readonly chapter: number;
  readonly home: PlayerFishId;
  /** The chapter's ten campaign levels. */
  readonly levels: readonly LevelDef[];
  /** Every open-water species of the zone, staple first (its level 9's table: all debuts in, no twist on it). */
  readonly roster: readonly SpawnEntry[];
  readonly boss: SpeciesId;
  readonly traits: ZoneTraits;
}

export type Book = Readonly<Record<ZoneId, ZoneBook>>;

/** Level 9 is the dark level: its spawn table is the chapter's plain one with every debut in. */
const ROSTER_LEVEL = 8;
const GIANT_LEVEL = 9;

export function buildBook(chapters: readonly Chapter[]): Book {
  const out: Partial<Record<ZoneId, ZoneBook>> = {};
  for (const c of chapters) {
    const plain = c.levels[ROSTER_LEVEL];
    const finale = c.levels[GIANT_LEVEL];
    if (!plain || !finale || finale.objective.kind !== 'boss') throw new Error(`chapter ${c.id} has no level 9 and giant`);
    out[c.zone] = {
      zone: c.zone, chapter: c.id, home: c.player, levels: c.levels, roster: plain.spawns, boss: finale.objective.species,
      traits: { sky: ZONE_SKY[c.zone], hooks: plain.hazards.hookEverySec > 0, hunter: prowlerSpecies(plain) !== null },
    };
  }
  const missing = Object.keys(ZONE_SKY).filter((z) => !out[z as ZoneId]);
  if (missing.length) throw new Error(`no chapter for ${missing.join(', ')}`);
  return out as Book;
}
