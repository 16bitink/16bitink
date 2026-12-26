import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, seeded, within } from '../../pelican/art/ink';
import { dab, smoothLoop, softLine, taper } from '../../seal/art/paint';
import { bake, fillFrame, hatch, vertical } from './brushes';
import { cloud, paintHill, ridge } from './land';

/** Scene 8's places: the map of Japan, the island from the air, and the island as a treasure map. */

const ISLES: readonly (readonly Pt[])[] = [
  // Hokkaido, Honshu, Shikoku, Kyushu
  [{ x: 1330, y: 130 }, { x: 1395, y: 90 }, { x: 1440, y: 150 }, { x: 1530, y: 190 }, { x: 1590, y: 200 }, { x: 1545, y: 262 }, { x: 1470, y: 300 }, { x: 1405, y: 285 }, { x: 1365, y: 320 }, { x: 1320, y: 335 }, { x: 1338, y: 270 }, { x: 1318, y: 215 }],
  [{ x: 1330, y: 370 }, { x: 1385, y: 365 }, { x: 1410, y: 440 }, { x: 1428, y: 520 }, { x: 1395, y: 590 }, { x: 1385, y: 660 }, { x: 1360, y: 705 }, { x: 1300, y: 735 }, { x: 1235, y: 742 }, { x: 1185, y: 770 }, { x: 1165, y: 830 }, { x: 1125, y: 800 }, { x: 1085, y: 778 }, { x: 1005, y: 792 }, { x: 930, y: 812 }, { x: 895, y: 795 }, { x: 960, y: 745 }, { x: 1050, y: 715 }, { x: 1130, y: 700 }, { x: 1165, y: 640 }, { x: 1205, y: 615 }, { x: 1215, y: 655 }, { x: 1290, y: 600 }, { x: 1318, y: 520 }, { x: 1322, y: 440 }],
  [{ x: 985, y: 822 }, { x: 1040, y: 808 }, { x: 1090, y: 818 }, { x: 1070, y: 858 }, { x: 1020, y: 872 }, { x: 985, y: 880 }, { x: 965, y: 850 }],
  [{ x: 850, y: 832 }, { x: 905, y: 828 }, { x: 938, y: 862 }, { x: 930, y: 925 }, { x: 905, y: 975 }, { x: 870, y: 985 }, { x: 858, y: 930 }, { x: 826, y: 890 }],
];

/** The country in the sea, hand-painted; land in warm green with inky shores. */
export function japanMap(): HTMLCanvasElement {
  return bake('japan', 1920, 1080, (ctx) => {
    fillFrame(ctx, vertical(ctx, 0, 1080, [[0, '#7cc3d6'], [0.55, '#4ea2c4'], [1, '#2f7fa8']]));
    const rng = seeded(64);
    for (let i = 0; i < 150; i++) {
      const [x, y] = [rng() * 1920, rng() * 1080];
      softLine(ctx, [{ x: x - 24, y }, { x: x - 8, y: y - 7 }, { x: x + 8, y }, { x: x + 24, y: y - 6 }], 2.4, i % 2 ? '#d6f2f2' : '#1f6388', 0.55, 1);
    }
    for (const isle of ISLES) {
      const s = smoothLoop(isle, 5);
      for (const w of [54, 34, 16]) softLine(ctx, [...s, s[0]!], w, '#d8f6ee', 0.32, 1);
      const g = ctx.createLinearGradient(850, 100, 1600, 980);
      g.addColorStop(0, '#d9dc7e');
      g.addColorStop(1, '#7fae52');
      fillShape(ctx, s.map((p) => ({ x: p.x + 5, y: p.y + 9 })), '#2c5a4a');
      fillShape(ctx, s, g);
      hatch(ctx, s, 0.9, 12, 1.4, 0.35, '#3d6b34', 9);
      inkLine(ctx, s, 3.2, 0.92, 0, true);
    }
    // Mountains down the spine.
    for (const [x, y, h] of [[1440, 210, 40], [1370, 440, 36], [1372, 520, 40], [1330, 600, 44], [1262, 680, 54], [1200, 712, 36], [1080, 750, 28], [890, 890, 34], [1030, 842, 22]] as const) {
      const m = [{ x: x - h, y: y + h * 0.5 }, { x: x - h * 0.2, y: y - h * 0.5 }, { x: x + h * 0.15, y: y - h * 0.45 }, { x: x + h, y: y + h * 0.5 }];
      fillShape(ctx, m, '#5d8a48');
      fillShape(ctx, [m[1]!, m[2]!, { x: x + h * 0.36, y: y - h * 0.2 }, { x, y: y - h * 0.26 }, { x: x - h * 0.42, y: y - h * 0.2 }], '#fbf8ee');
      inkLine(ctx, m, 2.2, 0.85, 0);
    }
    cloud(ctx, 560, 220, 420, '255,255,255', 0.5, 6);
    cloud(ctx, 1730, 640, 380, '255,255,255', 0.5, 7);
  });
}

/** A green island from bird height: sky and sea far off, ranges sliding past at different speeds. */
export function drawIslandFlight(ctx: CanvasRenderingContext2D, travel: number, t: number): void {
  const far = bake('fly-far', 1920, 1080, (c) => {
    fillFrame(c, vertical(c, 0, 640, [[0, '#3f9be0'], [0.6, '#a6dcf4'], [1, '#e9f8f4']]));
    dab(c, 1500, 160, 420, '255,250,214', 0.75);
    c.fillStyle = vertical(c, 560, 1080, [[0, '#4db6c8'], [0.4, '#2a8fb8'], [1, '#1b6a94']]);
    c.fillRect(0, 560, 1920, 520);
    for (let i = 0; i < 90; i++) softLine(c, [{ x: (i * 217) % 1920, y: 566 + ((i * 53) % 150) }, { x: ((i * 217) % 1920) + 60, y: 566 + ((i * 53) % 150) }], 2, '#e4fbf6', 0.5, 1);
  });
  ctx.drawImage(far, 0, 0);
  for (const [x, y, w] of [[300, 210, 520], [1100, 300, 620], [1900, 180, 560]] as const) cloud(ctx, ((((x - travel * 0.18) % 2500) + 2500) % 2500) - 300, y, w, '255,255,255', 0.6, w);
  const layer = (key: string, seed: number, y: number, amp: number, look: Omit<Parameters<typeof paintHill>[2], 'seed'>, speed: number): void => {
    const wide = 3400;
    const pic = bake(key, wide, 1080, (c) => paintHill(c, ridge(seed, y, amp, -40, wide + 40), { ...look, seed }));
    ctx.drawImage(pic, -Math.min(wide - 1920, travel * speed), 0);
  };
  layer('fly-1', 41, 620, 90, { top: '#6fae8c', foot: '#a8d2b0', depth: 330, trees: 420, size: 17, ink: 0.55 }, 0.35);
  layer('fly-2', 47, 780, 80, { top: '#3f8a4c', foot: '#5f9f58', depth: 420, trees: 520, size: 34, ink: 0.85 }, 0.7);
  layer('fly-3', 53, 960, 50, { top: '#24602f', foot: '#17401f', depth: 260, trees: 300, size: 62, ink: 1 }, 1.25);
  void t;
}

const ISLAND = smoothLoop([
  { x: 440, y: 560 }, { x: 520, y: 400 }, { x: 690, y: 350 }, { x: 830, y: 260 }, { x: 1010, y: 300 }, { x: 1160, y: 230 }, { x: 1370, y: 270 }, { x: 1560, y: 400 }, { x: 1690, y: 560 },
  { x: 1640, y: 740 }, { x: 1480, y: 800 }, { x: 1330, y: 900 }, { x: 1110, y: 860 }, { x: 930, y: 910 }, { x: 760, y: 830 }, { x: 560, y: 790 },
], 8);

/** Where the snail gets on and off. */
export const STOP_ON: Pt = { x: 640, y: 660 };
export const STOP_OFF: Pt = { x: 1480, y: 520 };

/** The island as a drawn map on old paper. */
export function islandMap(): HTMLCanvasElement {
  return bake('island-map', 1920, 1080, (ctx) => {
    fillFrame(ctx, vertical(ctx, 0, 1080, [[0, '#8fd0d8'], [1, '#4fa3bd']]));
    for (let i = 0; i < 190; i++) {
      const [x, y] = [(i * 397) % 1920, (i * 211) % 1080];
      softLine(ctx, [{ x: x - 22, y }, { x: x - 7, y: y - 8 }, { x: x + 8, y }, { x: x + 22, y: y - 7 }], 2.6, i % 2 ? '#e2f8f4' : '#2b7592', 0.5, 1);
    }
    for (const w of [120, 80, 40]) softLine(ctx, [...ISLAND, ISLAND[0]!], w, '#e2f8e8', 0.34, 1);
    fillShape(ctx, ISLAND.map((p) => ({ x: p.x + 8, y: p.y + 22 })), '#8a6a3c');
    fillShape(ctx, ISLAND, vertical(ctx, 230, 910, [[0, '#a9cf6a'], [0.5, '#7fb552'], [1, '#e9dc96']]));
    inkLine(ctx, ISLAND, 4, 0.92, 0, true);
    within(ctx, ISLAND, () => {
      const rng = seeded(18);
      const trees = Array.from({ length: 230 }, () => ({ x: 430 + rng() * 1270, y: 260 + rng() * 600, s: 17 + rng() * 15 })).filter((q) => Math.hypot(q.x - STOP_ON.x, q.y - STOP_ON.y) > 92 && Math.hypot(q.x - STOP_OFF.x, q.y - STOP_OFF.y) > 92).sort((a, b) => a.y - b.y);
      for (const q of trees) {
        dab(ctx, q.x + 5, q.y + q.s * 0.8, q.s * 1.2, '30,60,26', 0.5);
        const g = ctx.createRadialGradient(q.x - q.s * 0.3, q.y - q.s * 0.4, 2, q.x, q.y, q.s);
        g.addColorStop(0, '#a7d65a');
        g.addColorStop(1, '#2f7a3c');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(16,40,20,0.75)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      for (const [x, y, h] of [[1010, 520, 120], [1130, 480, 150], [900, 580, 86]] as const) {
        const m = [{ x: x - h, y: y + h * 0.7 }, { x: x - h * 0.1, y: y - h * 0.6 }, { x: x + h * 0.14, y: y - h * 0.5 }, { x: x + h, y: y + h * 0.7 }];
        fillShape(ctx, m, vertical(ctx, y - h * 0.6, y + h * 0.7, [[0, '#8fbf68'], [1, '#3f8244']]));
        hatch(ctx, [m[1]!, m[2]!, m[3]!, { x, y: y + h * 0.7 }], 1.1, 9, 2, 0.6, '#1c4424', 4);
        inkLine(ctx, m, 3.2, 0.9, 0);
      }
    });
  });
}

/** A post with a little flag, planted at `at`; `up` 0 .. 1 as it pops up. */
export function drawFlag(ctx: CanvasRenderingContext2D, at: Pt, text: string, colour: string, up: number, boil: number): void {
  if (up <= 0.01) return;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(up, up);
  ctx.fillStyle = 'rgba(20,50,24,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 56, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  taper(ctx, [{ x: 0, y: 4 }, { x: 0, y: -190 }], 13, 10, '#6b4424', 1);
  const flag = [{ x: 2, y: -190 }, { x: 196, y: -182 }, { x: 164, y: -134 }, { x: 196, y: -84 }, { x: 2, y: -92 }];
  fillShape(ctx, flag, colour);
  inkLine(ctx, flag, 4, 0.95, boil, true);
  ctx.font = '400 66px "Luckiest Guy"';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1b1a1f';
  ctx.strokeText(text, 82, -134);
  ctx.fillStyle = '#fff';
  ctx.fillText(text, 82, -134);
  ctx.restore();
}
