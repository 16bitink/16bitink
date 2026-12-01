import type { Pt } from '../../../../src/art/pen';
import { dab, flukeLoop, line, paintedWhale, px, softLine, whaleEye } from './toothed';
import type { RawWhale } from './contract';

/**
 * The long-finned pilot whale, Globicephala melas: long and robust, almost
 * all black, a big round bulbous melon overhanging the mouth with no beak, a
 * low, broad-based, swept-back dorsal fin set well forward (about a third of
 * the way back), very long sickle-shaped flippers (about a fifth of the
 * body) with an elbow on the leading edge, a deep keeled tail stock. Grey
 * marks: the pale anchor patch on the throat and chest, a faint saddle
 * behind the fin, a faint blaze up behind the eye. Plenty of pale rake-mark
 * scars on the black. Snout (the melon's front) at +x (x 160), about 312
 * units to the fluke tips.
 */

const BACK = line([
  { x: 160, y: 3 }, { x: 159.6, y: -4 }, { x: 157.5, y: -11 }, { x: 152.5, y: -18 }, { x: 145, y: -24 }, { x: 134, y: -28.5 }, { x: 120, y: -31 },
  { x: 104, y: -32 }, { x: 86, y: -32.5 }, { x: 66, y: -33.5 }, { x: 44, y: -34.5 }, { x: 20, y: -35 }, { x: -5, y: -34.5 }, { x: -30, y: -32.5 },
  { x: -55, y: -29 }, { x: -80, y: -24 }, { x: -102, y: -19 }, { x: -120, y: -14 }, { x: -133, y: -10.5 }, { x: -142, y: -8.5 },
], 5);
const BELLY = line([
  { x: 160, y: 3 }, { x: 159.4, y: 8 }, { x: 157, y: 12.5 }, { x: 153, y: 15.5 }, { x: 146, y: 18.5 }, { x: 134, y: 22 }, { x: 118, y: 26 },
  { x: 98, y: 29.5 }, { x: 75, y: 31.5 }, { x: 50, y: 32 }, { x: 25, y: 31 }, { x: 0, y: 29 }, { x: -25, y: 25.5 }, { x: -50, y: 21 },
  { x: -75, y: 16.5 }, { x: -98, y: 13 }, { x: -118, y: 10 }, { x: -133, y: 8 }, { x: -142, y: 6.5 },
], 5);
const FIN = line([
  { x: 80, y: -32.5 }, { x: 72, y: -36 }, { x: 63, y: -41 }, { x: 54, y: -46.5 }, { x: 45, y: -51.5 }, { x: 37, y: -55 }, { x: 30, y: -56.5 },
  { x: 25.5, y: -55 }, { x: 25, y: -50.5 }, { x: 23.5, y: -45 }, { x: 20.5, y: -40 }, { x: 16.5, y: -36.5 }, { x: 11, y: -35 },
], 5);
const MOUTH = line([{ x: 156.5, y: 13.2 }, { x: 150, y: 13.8 }, { x: 143, y: 12.8 }, { x: 137, y: 10 }], 4);
const EYE: Pt = { x: 128, y: 3 };

export const PILOT: RawWhale = paintedWhale({
  id: 'pilot', name: 'LONG-FINNED PILOT WHALE', seed: 8419,
  build: { depth: 0.18, head: 'round', dorsal: 'falcate', flipper: 0.2 },
  mouth: { along: 0.04, below: 0.03 },
  back: BACK, belly: BELLY, stock: -126,
  flukes: flukeLoop(-124, 10.5, 30, 32),
  dorsal: { fin: FIN, foot0: 80, foot1: 11 },
  flipper: {
    root: { x: 117, y: 21 }, angle: 2.45,
    shape: line([
      { x: -5, y: -6.5 }, { x: 6, y: -8.5 }, { x: 13, y: -9.4 }, { x: 25, y: -8.6 }, { x: 38, y: -6.8 }, { x: 50, y: -3.6 }, { x: 59, y: 0.6 },
      { x: 64.5, y: 4.8 }, { x: 58, y: 4.6 }, { x: 48, y: 3.2 }, { x: 36, y: 3.4 }, { x: 24, y: 4.8 }, { x: 10, y: 6.6 }, { x: -5, y: 6.5 }, { x: -5, y: -6.5 },
    ], 4),
  },
  mouthLine: MOUTH, jawMax: 0.32,
  teeth: { n: 10, size: 1.8 },
  eye: whaleEye(EYE, 2.9, '#1a1e23', 'rgba(170,185,200,0.6)'),
  blowhole: 112,
  stops: () => [[0, '#111418'], [0.35, '#1a1e23'], [0.65, '#22272d'], [0.85, '#2a2f36'], [1, '#383e46']],
  ink: {
    sheen: '#c9d6e4', dark: '#040507', cool: '#62778f', fin: ['#3c444e', '#1c2026', '#08090b'],
    scar: '#b4bec8', scars: 11, hatch: 1, mottle: 12,
  },
  decorate(k, b, rng) {
    const { ctx, pen } = k;
    // The faint grey saddle behind the fin.
    for (let i = 0; i < 8; i++) {
      const x = 6 - i * 7 - rng() * 4;
      dab(ctx, x, b.topAt(x) + 8 + rng() * 4, 13 + rng() * 6, '160,168,178', 0.17);
    }
    // The pale anchor patch on the throat and chest, tapering back into a narrow grey stripe along the belly, all soft-edged.
    const anchor = line([
      { x: 153, y: 15.5 }, { x: 146, y: 15.5 }, { x: 136, y: 18 }, { x: 124, y: 21.5 }, { x: 110, y: 25 }, { x: 96, y: 27.5 }, { x: 80, y: 30 },
      { x: 60, y: 31.6 }, { x: 60, y: 40 }, { x: 153, y: 40 },
    ], 4);
    for (let i = 0; i < 5; i++) pen.fill(anchor.map((p) => ({ x: p.x, y: p.y + i * 0.9 })), '#8a929b', 0.2);
    softLine(ctx, b.along(0.93, 146, 100), 5, '#aab2ba', 0.35);
    softLine(ctx, b.along(0.965, 90, -40), 4, '#737c86', 0.35);
    // A faint pale blaze up and back from the eye.
    softLine(ctx, line([{ x: 123, y: -1 }, { x: 115, y: -7 }, { x: 105, y: -12 }], 4), 6, '#6c7681', 0.16);
    // The bulbous melon catching the light in round strokes.
    dab(ctx, 142, -18, 15, '190,205,222', 0.22);
    for (let i = 0; i < 5; i++) pen.hair(line([{ x: 157 - i, y: -2 - i * 2 }, { x: 150 - i * 1.5, y: -17 - i * 1.5 }, { x: 132 - i * 2, y: -27 - i * 0.6 }], 4), px(k, 1), '#c9d6e4', 0.3 - i * 0.05);
  },
  over(k) {
    // The melon overhangs the mouth: a fold at the front of the upper jaw.
    k.pen.hair(line([{ x: 158.8, y: 9.5 }, { x: 156, y: 12.4 }], 2), px(k, 1), '#000000', 0.6);
  },
});
