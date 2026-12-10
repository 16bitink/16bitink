import { BOIL_FPS, BOIL_FRAMES } from '../../../../src/art/textures';
import { drawBlueWhale, prepare as prepareBlue } from '../../foodchain/art/blueWhale';
import { drawGreatWhite, prepare as prepareWhite } from '../../foodchain/art/greatWhite';
import { drawHumpback, prepare as prepareHumpback } from '../../foodchain/art/humpback';
import { drawOrca, prepare as prepareOrca } from '../../foodchain/art/orca';
import { drawWhaleShark, prepare as prepareWhaleShark } from '../../foodchain/art/whaleShark';
import { drawMouthInside, drawWhaleBody, drawWhaleJawAt, makeWhaleSprite, type WhaleSprite } from '../../kraken/whaleArt';
import type { RawWhale } from '../../whalesize/art/contract';
import { GRAY_WHALE } from '../../whalesize/art/gray';
import { PILOT } from '../../whalesize/art/pilot';
import { fromRaw, type AnimalArt, type AnimalId } from './animal';
import { loadSprite } from './sprites';
import { SPRITE_IDS, SPRITE_NAMES, type SpriteId } from './spriteIds';

/**
 * Every animal of the video behind the one contract (animal.ts): the code
 * paintings we already have (the orca, the whales from whalesize, the great
 * white and whale shark from foodchain, a bull shark standing in for the
 * bronze whalers) and the new painted PNGs (sprites.ts), each with a
 * labelled placeholder until its PNG lands.
 */

const boilOf = (t: number): number => ((Math.floor(t * BOIL_FPS) % BOIL_FRAMES) + BOIL_FRAMES) % BOIL_FRAMES;
let sperm: WhaleSprite | null = null;

type Raw = Omit<RawWhale, 'id'>;

const REUSED: Readonly<Record<Exclude<AnimalId, SpriteId>, Raw>> = {
  orca: {
    name: 'ORCA', painted: true, mouth: { along: 0.06, below: 0.05 }, prepare: prepareOrca,
    build: { depth: 0.22, head: 'round', dorsal: 'tall', flipper: 0.14 },
    draw: (c, len, gulp, t, beat) => drawOrca(c, 0, 0, len, 0, t, { jaw: gulp, tail: beat }),
  },
  gray: GRAY_WHALE,
  pilot: PILOT,
  humpback: {
    name: 'HUMPBACK', painted: true, mouth: { along: 0.05, below: 0.06 }, prepare: prepareHumpback,
    build: { depth: 0.21, head: 'rorqual', dorsal: 'hump', flipper: 0.3 },
    draw: (c, len, gulp, t, beat) => drawHumpback(c, 0, 0, len, 0, t, { gape: gulp, throat: gulp * 0.85, tail: beat }),
  },
  sperm: {
    name: 'SPERM WHALE', painted: true, mouth: { along: 0.12, below: 0.09 },
    build: { depth: 0.22, head: 'square', dorsal: 'hump', flipper: 0.06 },
    prepare: () => {
      sperm ??= makeWhaleSprite();
    },
    draw: (c, len, gulp, t, beat) => {
      const k = len / 3000;
      const open = gulp * 0.42;
      c.save();
      c.translate(len * 0.5, 0);
      c.scale(k, k);
      drawMouthInside(c, open);
      drawWhaleJawAt(c, sperm!, boilOf(t), open);
      drawWhaleBody(c, sperm!, boilOf(t), beat, 40);
      c.restore();
    },
  },
  blue: {
    name: 'BLUE WHALE', painted: true, mouth: { along: 0.04, below: 0.05 }, prepare: prepareBlue,
    build: { depth: 0.12, head: 'rorqual', dorsal: 'small', flipper: 0.1 },
    draw: (c, len, gulp, t, beat) => drawBlueWhale(c, 0, 0, len, 0, t, { gape: gulp, throat: gulp * 0.9, tail: beat }),
  },
  greatWhite: {
    name: 'GREAT WHITE', painted: true, mouth: { along: 0.08, below: 0.05 }, prepare: prepareWhite,
    build: { depth: 0.22, head: 'beak', dorsal: 'falcate', flipper: 0.14 },
    draw: (c, len, gulp, t, beat) => drawGreatWhite(c, 0, 0, len, 0, t, { jaw: gulp, tail: beat }),
  },
  whaleShark: {
    name: 'WHALE SHARK', painted: true, mouth: { along: 0.015, below: 0.02 }, prepare: prepareWhaleShark,
    build: { depth: 0.2, head: 'rorqual', dorsal: 'low', flipper: 0.12 },
    draw: (c, len, gulp, t, beat) => drawWhaleShark(c, 0, 0, len, 0, t, { gape: gulp, tail: beat }),
  },
};

export const ANIMAL_IDS: readonly AnimalId[] = [...SPRITE_IDS, ...(Object.keys(REUSED) as AnimalId[])];

let ready: Readonly<Record<AnimalId, AnimalArt>> | null = null;

/** Bakes, loads and measures every animal once; the same record after that. */
export async function prepareAnimals(): Promise<Readonly<Record<AnimalId, AnimalArt>>> {
  if (ready) return ready;
  const out: Partial<Record<AnimalId, AnimalArt>> = {};
  for (const [id, raw] of Object.entries(REUSED) as [Exclude<AnimalId, SpriteId>, Raw][]) {
    await raw.prepare?.();
    out[id] = fromRaw(id, raw);
  }
  const sprites = await Promise.all(SPRITE_IDS.map((id) => loadSprite(id, SPRITE_NAMES[id])));
  sprites.forEach((s) => (out[s.id] = s));
  ready = out as Record<AnimalId, AnimalArt>;
  return ready;
}

/** The animals, once prepareAnimals() has run. */
export function animals(): Readonly<Record<AnimalId, AnimalArt>> {
  if (!ready) throw new Error('prepareAnimals() first');
  return ready;
}

/** The ids still drawn by a placeholder. */
export const missingAnimals = (): readonly AnimalId[] => ANIMAL_IDS.filter((id) => !animals()[id].painted);
