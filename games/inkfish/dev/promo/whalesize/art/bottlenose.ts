import type { Pt } from '../../../../src/art/pen';
import { dab, flukeLoop, line, paintedWhale, px, softLine, whaleEye } from './toothed';
import type { RawWhale } from './contract';

/**
 * The common bottlenose dolphin, Tursiops truncatus: sturdy and robust, a
 * short thick beak with a clear crease where it meets the rounded melon, a
 * tall falcate dorsal fin mid-back, pointed flippers. Plain grey: a dark
 * grey cape over the back (dipping a little under the fin), paler grey
 * flanks, a pale belly and lower jaw, no hourglass and no tan patch, a faint
 * dusky line from the eye forward to the melon's crease and another back to
 * the flipper. Snout (the beak's tip) at +x (x 160), about 312 units to the
 * fluke tips.
 */

const BACK = line([
  { x: 160, y: 9.4 }, { x: 159.4, y: 7.2 }, { x: 157.6, y: 5.8 }, { x: 152, y: 4.8 }, { x: 146, y: 4.2 }, { x: 142.5, y: 2.4 }, { x: 140.5, y: -2 }, { x: 137, y: -10 },
  { x: 131, y: -17.5 }, { x: 121, y: -24.5 }, { x: 108, y: -29.5 }, { x: 90, y: -34 }, { x: 68, y: -37.5 }, { x: 45, y: -39.5 }, { x: 20, y: -40 },
  { x: -5, y: -38.5 }, { x: -35, y: -33.5 }, { x: -62, y: -26.5 }, { x: -87, y: -18.5 }, { x: -108, y: -12 }, { x: -124, y: -8.5 },
  { x: -135, y: -6.5 }, { x: -142, y: -5.5 },
], 5);
const BELLY = line([
  { x: 160, y: 9.4 }, { x: 159.4, y: 11.8 }, { x: 157.6, y: 13.6 }, { x: 153, y: 14.8 }, { x: 145, y: 16.5 }, { x: 136, y: 19.5 }, { x: 124, y: 23.5 }, { x: 108, y: 28 },
  { x: 88, y: 30.5 }, { x: 65, y: 33 }, { x: 40, y: 33.8 }, { x: 15, y: 32.8 }, { x: -10, y: 29.5 }, { x: -38, y: 23.5 }, { x: -65, y: 16.5 },
  { x: -90, y: 11 }, { x: -112, y: 7.5 }, { x: -128, y: 5.5 }, { x: -142, y: 4.5 },
], 5);
const FIN = line([
  { x: 25, y: -40 }, { x: 17, y: -43 }, { x: 8, y: -48.5 }, { x: -2, y: -55 }, { x: -12, y: -61.5 }, { x: -22, y: -67 }, { x: -31, y: -71 },
  { x: -34, y: -70 }, { x: -31.5, y: -64 }, { x: -30.5, y: -56 }, { x: -32.5, y: -47 }, { x: -37, y: -39.5 }, { x: -43, y: -33.5 },
], 5);
const MOUTH = line([{ x: 159.6, y: 10.6 }, { x: 153, y: 11.8 }, { x: 145, y: 12.3 }, { x: 137, y: 11.5 }, { x: 131, y: 8.8 }], 4);
const EYE: Pt = { x: 123, y: 2.5 };

export const BOTTLENOSE: RawWhale = paintedWhale({
  id: 'bottlenose', name: 'BOTTLENOSE DOLPHIN', seed: 9533,
  build: { depth: 0.2, head: 'beak', dorsal: 'falcate', flipper: 0.12 },
  mouth: { along: 0.05, below: 0.01 },
  back: BACK, belly: BELLY, stock: -126,
  flukes: flukeLoop(-124, 7.5, 30, 31),
  dorsal: { fin: FIN, foot0: 25, foot1: -43 },
  flipper: {
    root: { x: 106, y: 25 }, angle: 2.35,
    shape: line([
      { x: -5, y: -7 }, { x: 8, y: -9 }, { x: 20, y: -8.5 }, { x: 31, y: -6 }, { x: 40, y: -2.5 }, { x: 46, y: 1.5 }, { x: 40, y: 3 },
      { x: 30, y: 4 }, { x: 18, y: 5.5 }, { x: 5, y: 7 }, { x: -5, y: 7 }, { x: -5, y: -7 },
    ], 4),
  },
  mouthLine: MOUTH, jawMax: 0.3,
  teeth: { n: 15, size: 1.2 },
  eye: whaleEye(EYE, 3.1, '#5a626b', 'rgba(220,226,232,0.55)'),
  blowhole: 104,
  stops: () => [[0, '#4a5159'], [0.22, '#59616a'], [0.42, '#7e868d'], [0.6, '#a9afb2'], [0.76, '#d6d7d2'], [0.9, '#eceae2'], [1, '#c7ccd0']],
  ink: {
    sheen: '#dfe8ee', dark: '#1e2329', cool: '#7a92a7', fin: ['#6c757e', '#4a5159', '#2b3036'],
    scar: '#e4e8ea', scars: 8, hatch: 0.75,
  },
  decorate(k, b, rng) {
    const { ctx, pen } = k;
    // The dark cape over the back, its lower edge soft, dipping a little under the fin.
    const edge = line([{ x: 141, y: -4 }, { x: 120, y: -12 }, { x: 90, y: -17 }, { x: 50, y: -19 }, { x: 10, y: -15 }, { x: -20, y: -14 }, { x: -50, y: -17 }, { x: -80, y: -14 }, { x: -110, y: -9 }], 5);
    for (let i = 0; i < 5; i++) {
      const cape = [...b.along(0, 142, -112, 3).map((p) => ({ x: p.x, y: p.y - 6 })), ...[...edge].reverse().map((p) => ({ x: p.x, y: p.y - 1.5 + i * 1.5 }))];
      pen.fill(cape, '#3c434b', 0.12);
    }
    // The faint lines from the eye forward to the crease and back to the flipper.
    softLine(ctx, line([{ x: 127, y: 1 }, { x: 134, y: 0 }, { x: 141, y: 0.5 }], 4), 2.6, '#454c54', 0.4);
    softLine(ctx, line([{ x: 120, y: 7 }, { x: 114, y: 15 }, { x: 107, y: 23 }], 4), 4, '#5a626a', 0.3);
    // The pale lower jaw and throat.
    softLine(ctx, line([{ x: 158, y: 13 }, { x: 146, y: 15 }, { x: 132, y: 18 }], 4), 4, '#f4f2ea', 0.6);
    // The rounded melon catching the light.
    dab(ctx, 128, -16, 11, '225,233,240', 0.3);
    for (let i = 0; i < 12; i++) dab(ctx, 100 - rng() * 220, b.topAt(0) + 12 + rng() * 20, 2 + rng() * 3, '45,50,56', 0.07);
  },
  over(k) {
    // The crease where the beak meets the melon.
    k.pen.hair(line([{ x: 143.5, y: 1.6 }, { x: 141, y: 4.4 }, { x: 137.5, y: 6.6 }], 3), px(k, 1.1), '#22262b', 0.7);
  },
});
