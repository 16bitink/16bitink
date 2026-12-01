import type { Pt } from '../../../../src/art/pen';
import { dab, flukeLoop, line, paintedWhale, px, softLine, whaleEye } from './toothed';
import type { RawWhale } from './contract';

/**
 * The beluga, Delphinapterus leucas, a grown adult: all white (a faint
 * cream wash on the back, cool grey in the shadows underneath), a big round
 * bulging melon over a short beak, a flexible neck that shows as a crease
 * behind the head, no dorsal fin but a low ridge along the back, broad
 * paddle flippers with upturned tips, a stout body and a slight smile.
 * Snout (the beak's tip) at +x (x 160), about 312 units to the fluke tips.
 */

const BACK = line([
  { x: 160, y: 9 }, { x: 159.4, y: 5 }, { x: 157.6, y: 2.4 }, { x: 155.4, y: 1 }, { x: 155.2, y: -5 }, { x: 154.4, y: -12 },
  { x: 150.6, y: -21 }, { x: 143, y: -29.5 }, { x: 131, y: -35.5 }, { x: 117, y: -37.5 }, { x: 104, y: -35 }, { x: 94, y: -31.5 },
  { x: 84, y: -31 }, { x: 70, y: -33.5 }, { x: 50, y: -38.5 }, { x: 25, y: -42.5 }, { x: 0, y: -44 }, { x: -25, y: -43 },
  { x: -50, y: -38.5 }, { x: -75, y: -31 }, { x: -98, y: -22 }, { x: -116, y: -15 }, { x: -130, y: -10 }, { x: -142, y: -7.5 },
], 5);
const BELLY = line([
  { x: 160, y: 9 }, { x: 159, y: 13 }, { x: 155, y: 17 }, { x: 147, y: 21 }, { x: 136, y: 25 }, { x: 120, y: 30 }, { x: 100, y: 34.5 },
  { x: 75, y: 38 }, { x: 48, y: 40 }, { x: 20, y: 39.5 }, { x: -10, y: 36 }, { x: -40, y: 28.5 }, { x: -68, y: 19.5 }, { x: -92, y: 12.5 },
  { x: -114, y: 8.5 }, { x: -130, y: 6.5 }, { x: -142, y: 5 },
], 5);
const MOUTH = line([{ x: 159.4, y: 10.5 }, { x: 153, y: 11.6 }, { x: 146, y: 10.8 }, { x: 140, y: 8.2 }], 4);
const EYE: Pt = { x: 130.5, y: 1.5 };
/** The neck crease: from behind the melon's dip down round the throat. */
const NECK: readonly Pt[] = line([{ x: 95, y: -30 }, { x: 92, y: -20 }, { x: 90.5, y: -8 }, { x: 91, y: 2 }], 6);

export const BELUGA: RawWhale = paintedWhale({
  id: 'beluga', name: 'BELUGA', seed: 6203,
  build: { depth: 0.22, head: 'melon', dorsal: 'none', flipper: 0.12 },
  mouth: { along: 0.032, below: 0.014 },
  back: BACK, belly: BELLY, stock: -126,
  flukes: flukeLoop(-124, 8.5, 29, 30, 0.6),
  flipper: {
    root: { x: 113, y: 26 }, angle: 2.15,
    shape: line([
      { x: -6, y: -8 }, { x: 8, y: -10 }, { x: 22, y: -9.5 }, { x: 33, y: -6.5 }, { x: 41, y: -1.5 }, { x: 45, y: 5 }, { x: 42, y: 8.5 },
      { x: 35, y: 7 }, { x: 25, y: 8 }, { x: 11, y: 9 }, { x: -6, y: 8 }, { x: -6, y: -8 },
    ], 4),
  },
  mouthLine: MOUTH, jawMax: 0.34,
  teeth: { n: 9, size: 1.6 },
  eye: whaleEye(EYE, 2.9, '#dcd9cf', 'rgba(255,255,255,0.7)'),
  blowhole: 110,
  stops: () => [[0, '#f8f6ef'], [0.25, '#f1eee4'], [0.48, '#e8e4d9'], [0.64, '#dcdad1'], [0.8, '#c8ccce'], [0.93, '#b2bdc6'], [1, '#a2b0bc']],
  ink: {
    sheen: '#ffffff', dark: '#71808e', cool: '#7f9bb3', fin: ['#f6f4ec', '#e3dfd4', '#b2bac0'],
    scar: '#a3abb1', scars: 5, hatch: 0.6, mottle: 0,
  },
  decorate(k, b, rng) {
    const { ctx, pen } = k;
    // The melon catching the light, its underside turning into shade over the beak.
    dab(ctx, 132, -24, 16, '255,255,255', 0.6);
    softLine(ctx, line([{ x: 154, y: -2 }, { x: 148, y: 2 }, { x: 140, y: 3 }], 4), 5, '#9aa6b0', 0.35);
    // The neck crease, a soft fold with the light on its far side, and smaller wrinkles behind it.
    softLine(ctx, NECK, 6, '#a3aeb8', 0.22);
    softLine(ctx, NECK.map((p) => ({ x: p.x - 3.5, y: p.y })), 4, '#ffffff', 0.25);
    // Under the throat the fold fades out into the shade.
    softLine(ctx, line([{ x: 91, y: 2 }, { x: 93, y: 14 }, { x: 98, y: 26 }], 4), 6, '#b4bec6', 0.2);
    softLine(ctx, line([{ x: 80, y: -26 }, { x: 78, y: -14 }], 3), 3, '#aeb8c0', 0.18);
    // The low dorsal ridge: a slight raised band along the back with a few small nicks.
    softLine(ctx, b.along(0.025, 20, -70, 3), 3, '#c3c9cc', 0.3);
    for (let x = 14; x > -64; x -= 8 + rng() * 6) pen.hair([{ x, y: b.topAt(x) + 0.6 }, { x: x - 1, y: b.topAt(x) + 2.4 }], px(k, 0.7), '#98a3ac', 0.35);
    // The faint cream of a summer's moult on the back, and a little cool shade under the jaw.
    for (let i = 0; i < 10; i++) {
      const x = 90 - rng() * 200;
      dab(ctx, x, b.topAt(x) + 8 + rng() * 14, 10 + rng() * 14, '228,214,172', 0.14);
    }
    softLine(ctx, line([{ x: 156, y: 15 }, { x: 140, y: 22 }, { x: 120, y: 27 }], 4), 6, '#a9b6c0', 0.35);
    // Volume: the lower flank turning away into cool shade, lines following the body round.
    softLine(ctx, b.along(0.84, 128, -118, 4), 22, '#93a6b6', 0.32);
    softLine(ctx, b.along(0.7, 110, -100, 4), 14, '#b3c0ca', 0.2);
    for (let r = 0; r < 5; r++) pen.hair(b.along(0.62 + r * 0.07, 104 - r * 6, -96 + r * 8, 5), px(k, 0.7), '#8597a6', 0.16);
    // The cheek under the eye.
    dab(ctx, EYE.x - 2, EYE.y + 7, 9, '150,162,172', 0.22);
  },
  over(k) {
    const { pen } = k;
    // The crease where the beak meets the melon, and the neck fold.
    pen.hair(line([{ x: 155.8, y: -1 }, { x: 154.6, y: 1.4 }, { x: 151.5, y: 3.2 }], 3), px(k, 1), '#3a3f46', 0.6);
    pen.hair(NECK.slice(2, -1), px(k, 0.7), '#77808b', 0.25);
  },
});
