import { parseChunk } from '../parse';
import type { Chunk, ParsedChunk, RoomKind } from '../types';
import { AERIE } from './aerie';
import { BAT_LOFT } from './bat-loft';
import { BLACK_HALL } from './black-hall';
import { BOSS } from './boss';
import { BRIDGE_WAY } from './bridge-way';
import { CELL_DESK } from './cell-desk';
import { COLLAPSE } from './collapse';
import { CRATE_FALL } from './crate-fall';
import { CRATE_LINE } from './crate-line';
import { CRATE_VAULT } from './crate-vault';
import { DOOR } from './door';
import { GLOW_NOOK } from './glow-nook';
import { HIDDEN_VAULT } from './hidden-vault';
import { INSCRIPTION } from './inscription';
import { LADDER_WAY } from './ladder-way';
import { MASON_SHAFT } from './mason-shaft';
import { NEWT_GALLERY } from './newt-gallery';
import { PILLAR_HALL } from './pillar-hall';
import { POOL } from './pool';
import { RING_HALL } from './ring-hall';
import { SHAFT } from './shaft';
import { SPIKE_LEDGES } from './spike-ledges';
import { SPIKE_RUN } from './spike-run';
import { STAGGER } from './stagger';
import { STORE_HALL } from './store-hall';
import { TEA } from './tea';
import { TOAD_PIT } from './toad-pit';
import { TOAD_POND } from './toad-pond';
import { WARDEN_HALL } from './warden-hall';
import { WELL } from './well';
import { ZIGZAG } from './zigzag';

/** The 25 real Cellars chunks: corridors, climbs, drops, arenas, elite halls, treasure and desk rooms. */
export const REAL_CHUNKS: readonly Chunk[] = [
  SPIKE_RUN, CRATE_LINE, BAT_LOFT, TOAD_PIT, NEWT_GALLERY, GLOW_NOOK, BRIDGE_WAY, LADDER_WAY,
  SHAFT, ZIGZAG, MASON_SHAFT,
  WELL, STAGGER, CRATE_FALL,
  PILLAR_HALL, TOAD_POND, AERIE, BLACK_HALL, WARDEN_HALL, RING_HALL,
  CRATE_VAULT, SPIKE_LEDGES, HIDDEN_VAULT,
  STORE_HALL, CELL_DESK,
];

/** The fixed anchors: the door, Moss's tea room, the inscription, the boss hall, the Turning Pool, loop 1's collapse. */
export const ANCHOR_CHUNKS: readonly Chunk[] = [DOOR, TEA, INSCRIPTION, BOSS, POOL, COLLAPSE];

/** Every Cellars chunk, parsed once. */
export const CELLARS: readonly ParsedChunk[] = [...REAL_CHUNKS, ...ANCHOR_CHUNKS].map(parseChunk);

export function chunksOf(kind: RoomKind): ParsedChunk[] {
  return CELLARS.filter((c) => !c.scripted && c.kinds.includes(kind));
}

export function chunkById(id: string): ParsedChunk {
  const c = CELLARS.find((x) => x.id === id);
  if (!c) throw new Error(`no chunk ${id}`);
  return c;
}
