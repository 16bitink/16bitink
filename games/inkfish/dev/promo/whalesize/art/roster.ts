import { BOIL_FPS, BOIL_FRAMES } from '../../../../src/art/textures';
import { drawBlueWhale, prepare as prepareBlue } from '../../foodchain/art/blueWhale';
import { drawHumpback, prepare as prepareHumpback } from '../../foodchain/art/humpback';
import { drawOrca, prepare as prepareOrca } from '../../foodchain/art/orca';
import { drawMouthInside, drawWhaleBody, drawWhaleJawAt, makeWhaleSprite, type WhaleSprite } from '../../kraken/whaleArt';
import { drawPorpoise } from '../../orcastomach/art/porpoise';
import { fitWhale, type RawWhale, type WhaleArt } from './contract';
import { BOWHEAD } from './bowhead';
import { FIN_WHALE } from './fin';
import { GRAY_WHALE } from './gray';
import { WHALE_IDS, type WhaleId } from './ids';
import { PLACEHOLDERS } from './placeholders';
import { BELUGA } from './beluga';
import { BOTTLENOSE } from './bottlenose';
import { NARWHAL } from './narwhal';
import { PILOT } from './pilot';
import { VAQUITA } from './vaquita';

/**
 * Every cetacean of the video behind the one contract (contract.ts): the
 * paintings we already have, wrapped, and a labelled placeholder for each
 * species still to paint (placeholders.ts, MISSING.md). To land a painting,
 * export a RawWhale from its own file in this folder and swap it in below.
 *
 * Reused: blue whale and humpback (foodchain/art, the lunge with the throat
 * ballooning), orca (foodchain/art), sperm whale (kraken/whaleArt, the jaw
 * on its hinge), harbour porpoise (orcastomach/art). Painted new for this video:
 * vaquita, bottlenose, beluga, narwhal and pilot whale (toothed.ts and one
 * file each), gray and fin whale.
 */

const boilOf = (t: number): number => ((Math.floor(t * BOIL_FPS) % BOIL_FRAMES) + BOIL_FRAMES) % BOIL_FRAMES;

let sperm: WhaleSprite | null = null;

const REUSED: Partial<Record<WhaleId, RawWhale>> = {
  vaquita: VAQUITA,
  porpoise: {
    id: 'porpoise', name: 'HARBOUR PORPOISE', painted: true, mouth: { along: 0.04, below: 0.05 },
    build: { depth: 0.24, head: 'round', dorsal: 'low', flipper: 0.12 },
    draw: (c, len, _gulp, t, beat) => drawPorpoise(c, { x: 0, y: 0, len, rot: 0, face: 1, beat }, {}, boilOf(t)),
  },
  bottlenose: BOTTLENOSE,
  beluga: BELUGA,
  narwhal: NARWHAL,
  pilot: PILOT,
  orca: {
    id: 'orca', name: 'ORCA', painted: true, mouth: { along: 0.06, below: 0.05 }, prepare: prepareOrca,
    build: { depth: 0.22, head: 'round', dorsal: 'tall', flipper: 0.14 },
    draw: (c, len, gulp, t, beat) => drawOrca(c, 0, 0, len, 0, t, { jaw: gulp, tail: beat }),
  },
  humpback: {
    id: 'humpback', name: 'HUMPBACK', painted: true, mouth: { along: 0.05, below: 0.06 }, prepare: prepareHumpback,
    build: { depth: 0.21, head: 'rorqual', dorsal: 'hump', flipper: 0.3 },
    draw: (c, len, gulp, t, beat) => drawHumpback(c, 0, 0, len, 0, t, { gape: gulp, throat: gulp * 0.85, tail: beat }),
  },
  sperm: {
    id: 'sperm', name: 'SPERM WHALE', painted: true, mouth: { along: 0.12, below: 0.09 },
    build: { depth: 0.22, head: 'square', dorsal: 'hump', flipper: 0.06 },
    prepare: () => {
      sperm ??= makeWhaleSprite();
    },
    draw: (c, len, gulp, t, beat) => {
      const k = len / 3000;
      const open = gulp * 0.42;
      const boil = boilOf(t);
      c.save();
      c.translate(len * 0.5, 0);
      c.scale(k, k);
      drawMouthInside(c, open);
      drawWhaleJawAt(c, sperm!, boil, open);
      drawWhaleBody(c, sperm!, boil, beat, 40);
      c.restore();
    },
  },
  blue: {
    id: 'blue', name: 'BLUE WHALE', painted: true, mouth: { along: 0.04, below: 0.05 }, prepare: prepareBlue,
    build: { depth: 0.12, head: 'rorqual', dorsal: 'small', flipper: 0.1 },
    draw: (c, len, gulp, t, beat) => drawBlueWhale(c, 0, 0, len, 0, t, { gape: gulp, throat: gulp * 0.9, tail: beat }),
  },
  // Painter B: art/gray.ts, bowhead.ts, fin.ts.
  gray: GRAY_WHALE,
  bowhead: BOWHEAD,
  fin: FIN_WHALE,
};

const RAW: Readonly<Record<WhaleId, RawWhale>> = Object.fromEntries(WHALE_IDS.map((id) => [id, REUSED[id] ?? PLACEHOLDERS[id]!])) as Record<WhaleId, RawWhale>;

let ready: Readonly<Record<WhaleId, WhaleArt>> | null = null;

/** Bakes and measures every whale once; the same record after that. */
export async function prepareWhales(): Promise<Readonly<Record<WhaleId, WhaleArt>>> {
  if (ready) return ready;
  for (const id of WHALE_IDS) await RAW[id].prepare?.();
  ready = Object.fromEntries(WHALE_IDS.map((id) => [id, fitWhale(RAW[id])])) as Record<WhaleId, WhaleArt>;
  return ready;
}

/** The whales, once prepareWhales() has run. */
export function whales(): Readonly<Record<WhaleId, WhaleArt>> {
  if (!ready) throw new Error('prepareWhales() first');
  return ready;
}

/** The ids still drawn by a placeholder. */
export const MISSING_WHALES: readonly WhaleId[] = WHALE_IDS.filter((id) => !RAW[id].painted);
