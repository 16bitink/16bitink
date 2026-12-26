import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, inkLine, seeded, within } from '../../pelican/art/ink';
import { dab, smoothLoop, softLine, taper } from '../../seal/art/paint';
import { bake, BIG_FONT, fillFrame, hatch, vertical } from './brushes';
import { cloud, paintHill, reeds, ridge, ripples } from './land';

/** Scene 9's places: under the pond, the wooden sign, the hatching dish, the hill pond no river touches, the tall view up to the sun. */

/** Under the surface: green-gold water, light shafts, a stony bed. The surface is at the picture's top. */
export function underPond(): HTMLCanvasElement {
  return bake('under', 1920, 1080, (ctx) => {
    fillFrame(ctx, vertical(ctx, 0, 1080, [[0, '#a9dcb0'], [0.4, '#4fa594'], [1, '#174c56']]));
    for (let i = 0; i < 9; i++) {
      const x = 80 + i * 230;
      const g = ctx.createLinearGradient(0, 0, 0, 900);
      g.addColorStop(0, 'rgba(255,252,200,0.36)');
      g.addColorStop(1, 'rgba(255,252,200,0)');
      fillShape(ctx, [{ x, y: 0 }, { x: x + 90, y: 0 }, { x: x - 160, y: 900 }, { x: x - 330, y: 900 }], g);
    }
    const rng = seeded(88);
    for (let i = 0; i < 120; i++) {
      const y = 960 + rng() * 130;
      const [x, r] = [rng() * 1920, 18 + rng() * 34];
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 2, x, y, r);
      g.addColorStop(0, i % 3 ? '#a79a72' : '#7f9a86');
      g.addColorStop(1, '#2c3f3c');
      const s = Array.from({ length: 16 }, (_, j) => ({ x: x + Math.cos((j / 16) * Math.PI * 2) * r * 1.3, y: y + Math.sin((j / 16) * Math.PI * 2) * r * 0.7 }));
      fillShape(ctx, s, g);
      inkLine(ctx, s, 1.6, 0.6, 0, true);
    }
    for (let i = 0; i < 90; i++) dab(ctx, rng() * 1920, rng() * 900, 4 + rng() * 9, '244,255,214', 0.4);
  });
}

/** A plank sign on a post. `turn` 0 .. 1 swings it over to its second face. */
export function drawSign(ctx: CanvasRenderingContext2D, x: number, y: number, first: string, second: string, turn: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  taper(ctx, [{ x: 0, y: 360 }, { x: 0, y: -30 }], 46, 40, '#7a5230', 1);
  taper(ctx, [{ x: 12, y: 360 }, { x: 12, y: -30 }], 12, 10, '#40260f', 0.6);
  for (const s of [-22, 21]) inkLine(ctx, [{ x: s, y: 360 }, { x: s * 0.9, y: -30 }], 3, 0.9, boil);
  const back = turn > 0.5;
  ctx.scale(Math.max(0.03, Math.abs(Math.cos(Math.PI * turn))), 1);
  const board = back
    ? [{ x: -290, y: -200 }, { x: 250, y: -208 }, { x: 370, y: -95 }, { x: 250, y: 20 }, { x: -290, y: 14 }]
    : [{ x: -300, y: -204 }, { x: 300, y: -196 }, { x: 292, y: 16 }, { x: -294, y: 20 }];
  fillShape(ctx, board, vertical(ctx, -205, 20, [[0, '#dcab6a'], [1, '#a06c36']]));
  within(ctx, board, () => {
    for (let i = 0; i < 13; i++) softLine(ctx, cubic({ x: -310, y: -200 + i * 18 }, { x: -100, y: -208 + i * 18 }, { x: 120, y: -188 + i * 18 }, { x: 380, y: -198 + i * 18 }), 2.4, i % 3 ? '#6b4018' : '#f7dba6', 0.6, 1);
  });
  inkLine(ctx, board, 5, 0.95, boil, true);
  ctx.font = `400 ${back ? 128 : 136}px ${BIG_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = back ? '#1f6b3c' : '#7a1f18';
  ctx.fillText(back ? second : first, back ? 10 : 0, -86);
  ctx.restore();
}

/** A round glass dish of water seen from a little above; `paint` draws what's in it, clipped to the water. */
export function drawDish(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, boil: number, paint: () => void): void {
  const oval = (k: number, dy = 0): Pt[] => Array.from({ length: 60 }, (_, i) => ({ x: x + Math.cos((i / 60) * Math.PI * 2) * r * k, y: y + dy + Math.sin((i / 60) * Math.PI * 2) * r * k * 0.52 }));
  dab(ctx, x + 30, y + r * 0.42, r * 1.25, '40,28,20', 0.55);
  fillShape(ctx, oval(1.05, 46), 'rgba(150,205,214,0.95)');
  inkLine(ctx, oval(1.05, 46), 4, 0.85, boil, true);
  fillShape(ctx, oval(1.05), '#e8fbfb');
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.2, r * 0.1, x, y, r);
  g.addColorStop(0, '#d8fbf4');
  g.addColorStop(1, '#69bcc6');
  fillShape(ctx, oval(0.98), g);
  within(ctx, oval(0.98), paint);
  softLine(ctx, oval(0.9).slice(32, 46), 16, '#ffffff', 0.8, 3);
  inkLine(ctx, oval(1.05), 5, 0.92, boil, true);
  inkLine(ctx, oval(0.98), 2.4, 0.6, boil, true);
}

/** The bench in the lab: warm wood, a window's light, a jar of weed far out of focus. */
export function labBench(): HTMLCanvasElement {
  return bake('bench', 1920, 1080, (ctx) => {
    fillFrame(ctx, vertical(ctx, 0, 1080, [[0, '#f7e2b8'], [0.3, '#f2cf98'], [0.31, '#c98f55'], [1, '#8a5528']]));
    dab(ctx, 340, 60, 640, '255,250,220', 0.9);
    for (let i = 0; i < 34; i++) softLine(ctx, cubic({ x: -40, y: 350 + i * 23 }, { x: 600, y: 340 + i * 23 }, { x: 1300, y: 366 + i * 23 }, { x: 1960, y: 348 + i * 23 }), 3, i % 3 ? '#5b3212' : '#f2c78c', 0.4, 1);
    for (const [x, c] of [[170, '90,160,90'], [1720, '110,170,190'], [1540, '210,120,80']] as const) {
      dab(ctx, x, 180, 170, c, 0.7);
      dab(ctx, x, 90, 120, c, 0.5);
    }
  });
}

const POND = smoothLoop([{ x: 560, y: 760 }, { x: 720, y: 650 }, { x: 980, y: 612 }, { x: 1260, y: 640 }, { x: 1440, y: 735 }, { x: 1400, y: 850 }, { x: 1160, y: 920 }, { x: 840, y: 910 }, { x: 620, y: 850 }], 8);

/** Hills to the horizon and one round blue pond in a meadow: no river in or out. */
export function hillPond(): HTMLCanvasElement {
  return bake('hill-pond', 1920, 1080, (ctx) => {
    fillFrame(ctx, vertical(ctx, 0, 520, [[0, '#3f93dc'], [0.7, '#b5e2f6'], [1, '#f6f3d8']]));
    dab(ctx, 1500, 110, 480, '255,250,210', 0.85);
    for (const [x, y, w] of [[400, 190, 620], [1120, 130, 480], [1760, 270, 460]] as const) cloud(ctx, x, y, w, '255,255,255', 0.6, w);
    paintHill(ctx, ridge(71, 380, 100), { top: '#7fa9c4', foot: '#c3dccb', depth: 260, trees: 0, size: 10, seed: 71, ink: 0.6 });
    paintHill(ctx, ridge(73, 460, 60), { top: '#5a9a7c', foot: '#9cc88a', depth: 220, trees: 260, size: 16, seed: 73, ink: 0.7 });
    paintHill(ctx, ridge(79, 560, 26), { top: '#86bf58', foot: '#3f8a3e', depth: 560, trees: 0, size: 20, seed: 79, ink: 0.8 });
    const rng = seeded(80);
    for (let i = 0; i < 700; i++) {
      const y = 580 + rng() ** 0.8 * 500;
      const [x, h] = [rng() * 1920, 6 + (y - 560) * 0.045];
      taper(ctx, [{ x, y }, { x: x + 3, y: y - h }], 3, 0.6, i % 3 ? '#2d6a30' : '#d3ec84', 0.75);
    }
    for (const w of [46, 26]) softLine(ctx, [...POND, POND[0]!], w, w === 46 ? '#3c6a34' : '#c9b074', 0.9, 2);
    fillShape(ctx, POND, vertical(ctx, 610, 920, [[0, '#d6f3f4'], [0.35, '#4fb4e0'], [1, '#1866ac']]));
    within(ctx, POND, () => {
      cloud(ctx, 1080, 730, 420, '255,255,255', 0.4, 5);
      ripples(ctx, 640, 910, 0, '#ffffff', 46, 6, 560, 1440);
    });
    inkLine(ctx, POND, 4, 0.92, 0, true);
    for (const [x, y, n] of [[560, 850, 12], [1430, 800, 12], [800, 655, 8]] as const) reeds(ctx, x - 70, x + 70, y, 130, n, x, 0.05);
    paintHill(ctx, ridge(83, 1045, 14), { top: '#2f6f34', foot: '#1b4722', depth: 120, trees: 90, size: 44, seed: 83, ink: 1 });
  });
}

/** Where the pond's surface lies in the tall view, and the sun. */
export const TALL_SURFACE = 470;
export const TALL_SUN: Pt = { x: 1000, y: -1130 };
const TALL_TOP = -1720;

/** The pond half under water and all the sky above it, in one picture 2800 px tall: y from -1720 to 1080. */
export function tallPond(): HTMLCanvasElement {
  return bake('tall', 1920, 2800, (ctx) => {
    ctx.translate(0, -TALL_TOP);
    ctx.fillStyle = vertical(ctx, TALL_TOP, TALL_SURFACE, [[0, '#2f7fd2'], [0.45, '#7cc4ee'], [0.8, '#ffe9b8'], [1, '#fff6da']]);
    ctx.fillRect(0, TALL_TOP, 1920, 2800);
    for (const [r, a] of [[1100, 0.55], [560, 0.7], [300, 0.95]] as const) dab(ctx, TALL_SUN.x, TALL_SUN.y, r, '255,240,170', a);
    ctx.fillStyle = '#fffbe2';
    ctx.beginPath();
    ctx.arc(TALL_SUN.x, TALL_SUN.y, 270, 0, Math.PI * 2);
    ctx.fill();
    for (const [x, y, w] of [[260, -560, 720], [1640, -420, 760], [900, -130, 620], [180, -1450, 560], [1760, -1500, 520], [320, 60, 500]] as const) cloud(ctx, x, y, w, '255,255,255', 0.6, w);
    paintHill(ctx, ridge(91, 300, 80), { top: '#7fb0b4', foot: '#d7e6c0', depth: 220, trees: 90, size: 14, seed: 91, ink: 0.6 });
    paintHill(ctx, ridge(93, 390, 30), { top: '#4f9a58', foot: '#7fb860', depth: 110, trees: 200, size: 24, seed: 93, ink: 0.85 });
    const under = underPond();
    ctx.drawImage(under, 0, 0, 1920, 1080, 0, TALL_SURFACE, 1920, 1080 - TALL_SURFACE);
    hatch(ctx, [{ x: 0, y: 760 }, { x: 1920, y: 760 }, { x: 1920, y: 1080 }, { x: 0, y: 1080 }], 0.05, 34, 2, 0.16, '#0c3038', 6);
    reeds(ctx, -20, 330, TALL_SURFACE + 40, 330, 26, 12, 0.12);
    reeds(ctx, 1650, 1940, TALL_SURFACE + 40, 290, 22, 17, -0.1);
  });
}
export const drawTall = (ctx: CanvasRenderingContext2D): void => ctx.drawImage(tallPond(), 0, TALL_TOP);

/** The water's bright skin where the view goes from air to under water. */
export function surface(ctx: CanvasRenderingContext2D, y: number, t: number): void {
  const line = Array.from({ length: 100 }, (_, i) => ({ x: -20 + i * 20, y: y + 5 * Math.sin(i * 0.35 + t * 1.8) + 3 * Math.sin(i * 0.83 - t * 1.2) }));
  softLine(ctx, line.map((p) => ({ x: p.x, y: p.y + 14 })), 34, '#f3fff0', 0.5, 4);
  softLine(ctx, line, 7, '#ffffff', 0.95, 2);
  inkLine(ctx, line.map((p) => ({ x: p.x, y: p.y - 4 })), 2.4, 0.6, 0);
}
