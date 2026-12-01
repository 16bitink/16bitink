import type { Pt } from '../../../../src/art/pen';
import { dab, flukeLoop, line, oval, paintedWhale, px, softLine, whaleEye } from './toothed';
import type { RawWhale } from './contract';

/**
 * The vaquita, Phocoena sinus: the smallest porpoise, chunky, with a blunt
 * round head and no beak, a tall triangular dorsal fin (taller than other
 * porpoises'), largish dark flippers, a grey cape paling down the flanks to a
 * whitish belly. The marks that make it a vaquita: a dark ring round each
 * eye with a pale margin, dark "lipstick" patches on the lips and chin, and a
 * dusky line from the chin back to the flipper. A gentle face: the scene does
 * the mood. Snout at +x (x 160), about 312 units to the fluke tips.
 */

const BACK = line([
  { x: 160, y: 5 }, { x: 158.5, y: -4 }, { x: 154, y: -13 }, { x: 146, y: -21 }, { x: 134, y: -28 }, { x: 116, y: -34 }, { x: 92, y: -38 },
  { x: 62, y: -40 }, { x: 30, y: -41 }, { x: 0, y: -40 }, { x: -30, y: -36 }, { x: -60, y: -30 }, { x: -86, y: -22 }, { x: -108, y: -15 },
  { x: -124, y: -10 }, { x: -136, y: -7 }, { x: -142, y: -6 },
]);
const BELLY = line([
  { x: 160, y: 5 }, { x: 159, y: 11 }, { x: 154, y: 17 }, { x: 145, y: 22 }, { x: 130, y: 27 }, { x: 108, y: 31 }, { x: 80, y: 34 },
  { x: 50, y: 36 }, { x: 20, y: 35 }, { x: -10, y: 31 }, { x: -40, y: 25 }, { x: -70, y: 17 }, { x: -95, y: 11 }, { x: -115, y: 8 },
  { x: -130, y: 6 }, { x: -142, y: 4 },
]);
const FIN = line([
  { x: 28, y: -41 }, { x: 20, y: -43.5 }, { x: 13, y: -48 }, { x: 4, y: -56 }, { x: -6, y: -65 }, { x: -14, y: -72 }, { x: -19, y: -76 }, { x: -22, y: -74 },
  { x: -23, y: -67 }, { x: -25, y: -57 }, { x: -29, y: -46 }, { x: -34, y: -38.5 }, { x: -40, y: -34.5 },
], 5);
const MOUTH = line([{ x: 158.6, y: 9 }, { x: 152, y: 11 }, { x: 145, y: 12.4 }, { x: 139, y: 11.6 }], 4);
const EYE: Pt = { x: 127.5, y: 1 };
const RING = '#1c2025';

export const VAQUITA: RawWhale = paintedWhale({
  id: 'vaquita', name: 'VAQUITA', seed: 5101,
  build: { depth: 0.24, head: 'round', dorsal: 'low', flipper: 0.12 },
  mouth: { along: 0.035, below: 0.023 },
  back: BACK, belly: BELLY, stock: -126,
  flukes: flukeLoop(-124, 7.5, 27, 27),
  dorsal: { fin: FIN, foot0: 28, foot1: -40 },
  flipper: {
    root: { x: 108, y: 25 }, angle: 2.3,
    shape: line([
      { x: -6, y: -7 }, { x: 6, y: -9 }, { x: 18, y: -8.5 }, { x: 30, y: -5.5 }, { x: 39, y: -1.5 }, { x: 42, y: 2.5 }, { x: 37, y: 5.5 },
      { x: 25, y: 7 }, { x: 11, y: 8 }, { x: -6, y: 7 }, { x: -6, y: -7 },
    ], 4),
  },
  mouthLine: MOUTH, jawMax: 0.3,
  teeth: { n: 13, size: 1.3 },
  eye: whaleEye(EYE, 3.1, RING, 'rgba(200,206,210,0.55)'),
  blowhole: 110,
  stops: () => [[0, '#3f464d'], [0.2, '#555e66'], [0.4, '#7b848a'], [0.58, '#a7adae'], [0.72, '#d3d5cf'], [0.88, '#eeede6'], [1, '#c6cccd']],
  ink: {
    sheen: '#d8e2ea', dark: '#1d2228', cool: '#7d93a6', fin: ['#6d7780', '#454d55', '#262b31'],
    scar: '#dfe4e6', scars: 5, hatch: 0.8,
  },
  decorate(k, b, rng) {
    const { ctx, pen } = k;
    // The cape darkest under the fin, softly.
    for (let i = 0; i < 6; i++) dab(ctx, 40 - i * 22, b.topAt(40 - i * 22) + 10, 26, '40,46,52', 0.18);
    // A dusky line from the chin back to the flipper.
    softLine(ctx, line([{ x: 146, y: 20 }, { x: 128, y: 24 }, { x: 112, y: 25 }], 4), 4, '#2a3037', 0.45);
    // The dark lips: a patch on the upper lip's front, a bigger one on the lower lip and chin.
    const lip = (dir: number, thick: number, reach: number): Pt[] => {
      const pts = MOUTH.filter((p) => p.x > MOUTH[0]!.x - reach);
      const off = pts.map((p, i) => ({ x: p.x, y: p.y + dir * thick * (1 - (i / pts.length) ** 1.6) }));
      return [...pts, ...off.reverse()];
    };
    pen.fill(lip(-1, 3.4, 12), RING, 0.85);
    pen.fill(lip(1, 5.2, 18), RING, 0.88);
    dab(ctx, 153, 15, 6, '28,32,37', 0.6);
    // The eye ring: soft at its edge, dense round the eye, a pale margin outside it.
    dab(ctx, EYE.x - 0.5, EYE.y, 11, '24,27,31', 0.45);
    pen.fill(oval(EYE.x - 0.8, EYE.y + 0.2, 7.6, 5.6, -0.12), RING, 0.9);
    pen.hair(oval(EYE.x - 0.8, EYE.y + 0.2, 9.4, 7.2, -0.12, 28), px(k, 1.4), '#e7eae6', 0.3);
    // A little extra light on the round forehead.
    dab(ctx, 140, -17, 12, '220,228,234', 0.22);
    for (let i = 0; i < 18; i++) dab(ctx, 120 - rng() * 220, -10 + rng() * 26, 2 + rng() * 3, '30,34,40', 0.08);
  },
  over(k) {
    k.pen.hair(oval(EYE.x - 0.8, EYE.y + 0.2, 7.6, 5.6, -0.12, 28), px(k, 0.7), '#0d0f12', 0.5);
  },
});
