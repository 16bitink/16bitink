import { INK, PAPER } from '../../../../src/art/pen';
import { drawText } from '../../swallowyou/text';
import { drawSurface, drawWater, TINTS } from '../sea';
import { drawFin } from '../shapes';
import { T } from '../timeline';
import { ease, INK_ON_PAPER, stamp, win, YELLOW, YELLOW_ON_INK } from '../ui';
import { along, animal, caption, H, noteCard, W, type Scene } from './kit';

/**
 * Step 12's hunt from the side: 12–14 orcas (true scale, a third of the
 * whale's length) swim in around a blue whale at several depths, far ones
 * faded behind it, the leads tagged F; no contact shown; on "We'll leave the rest off-screen" the fins close into a ring
 * and the camera rises to a calm sea, and we cut. Then the "70 orcas"
 * headline ghost shrinks to the real numbers, the first three records, and
 * the sixteen same orcas.
 */

const WHALE = 1300;
const ORCA = 0.35 * WHALE;
const MID_Y = 520;

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly far: boolean;
}

/** 13 orcas around the whale (snout tips, all heading left with it): the lead in front, the rest above, below and behind. */
const SPOTS: readonly Spot[] = [
  { x: 90, y: 450, far: false },
  { x: 430, y: 300, far: false },
  { x: 610, y: 380, far: true },
  { x: 860, y: 210, far: false },
  { x: 1060, y: 330, far: true },
  { x: 1330, y: 300, far: false },
  { x: 1480, y: 395, far: true },
  { x: 760, y: 690, far: true },
  { x: 470, y: 760, far: false },
  { x: 1160, y: 680, far: true },
  { x: 930, y: 850, far: false },
  { x: 1560, y: 660, far: true },
  { x: 1380, y: 780, far: false },
];

/** Where orca k swims: its spot, a slow bob, sliding onto a closing ring as `ring` goes 0 → 1. */
function spot(k: number, t: number, ring: number): { x: number; y: number } {
  const s = SPOTS[k]!;
  const ang = (k / SPOTS.length) * Math.PI * 2 + ring * 0.8;
  const rx = 960 - ORCA * 0.45 + Math.cos(ang) * 640;
  const ry = MID_Y + Math.sin(ang) * 330;
  const bob = Math.sin(t * 1.3 + k * 1.7) * 14;
  return { x: s.x + (rx - s.x) * ring, y: s.y + bob + (ry - s.y) * ring };
}

function pod(ctx: CanvasRenderingContext2D, t: number, ring: number, far: boolean): void {
  SPOTS.forEach((s, k) => {
    if (s.far !== far) return;
    const u = ease((t - T.twelveTo - k * 0.09) / 0.6);
    if (u <= 0) return;
    const p = spot(k, t, ring);
    animal(ctx, 'orca', { x: p.x + (1 - u) * 1200, y: p.y, length: ORCA * (far ? 0.82 : 1), t: t + k * 0.37, alpha: far ? 0.55 * u : u, beat: t * 2.2 + k });
    if (k === 0 || k === 3 || k === 8) drawText(ctx, 'F', { x: p.x + ORCA * 0.4, y: p.y - ORCA * 0.32, size: 48, maxWidth: 60 }, 700, u * win(t, T.females13, T.offScreen, 0.25), YELLOW_ON_INK);
  });
}

function hunt(ctx: CanvasRenderingContext2D, t: number): void {
  drawWater(ctx, TINTS.deep, t, 0);
  const ring = along(t, T.offScreen - 0.2, T.offScreen + 1);
  pod(ctx, t, ring, true);
  ctx.fillStyle = 'rgba(6,34,70,0.28)';
  ctx.fillRect(0, 0, W, H);
  animal(ctx, 'blue', { x: 330, y: MID_Y + 40, length: WHALE, t, beat: t * 1.1 });
  pod(ctx, t, ring, false);
  caption(ctx, '12–14 ATTACKERS', 960, 80, win(t, T.twelveTo, T.offScreen, 0.3), t, T.twelveTo, 'REPORTED', 52);
  caption(ctx, 'EACH ORCA = ~1/3 OF ITS LENGTH', 960, 975, win(t, T.third, T.offScreen, 0.3), t, 0, undefined, 46);
  caption(ctx, 'LED BY FEMALES', 960, 1040, win(t, T.females13, T.offScreen, 0.3), t, T.females13, 'REPORTED', 40);
  const rise = along(t, T.offScreen + 0.6, T.offScreen + 1.6);
  if (rise > 0) {
    ctx.save();
    ctx.globalAlpha = rise;
    drawWater(ctx, TINTS.deep, t, 0);
    drawSurface(ctx, 640, t, ['#a9d6f2', '#eef8fc'], 5);
    ctx.restore();
  }
}

function ghost70(ctx: CanvasRenderingContext2D, t: number): void {
  drawWater(ctx, TINTS.deep, t, 0);
  const a = ease((t - T.seventy + 0.6) / 0.3);
  const real = ease((t - T.crowd) / 0.6);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(1180, 150);
  ctx.rotate(-0.03);
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(-520, -60, 1040, 120);
  ctx.restore();
  drawText(ctx, '"70 ORCAS KILL BLUE WHALE"', { x: 1180, y: 150, size: 60, maxWidth: 980 }, 700, a, INK_ON_PAPER);
  stamp(ctx, 'CLAIMED (HEADLINE)', 1560, 222, t, T.seventy + 0.2, a, 32, -0.12);
  for (let k = 0; k < 70; k++) {
    const x = 330 + (k % 14) * 90;
    const y = 360 + Math.floor(k / 14) * 90;
    const attacker = k < 13;
    const ink = attacker ? '#0d0f12' : `rgba(220,230,240,${1 - 0.55 * real})`;
    drawFin(ctx, x, y + 40, 56, -1, a * ease((t - T.seventy - k * 0.008) / 0.3), real > 0.5 && !attacker ? ink : attacker && real > 0.5 ? YELLOW : '#dfe8f0');
  }
  const lines: readonly [number, string][] = [[T.crowd, '12–14 ATTACKERS'], [T.fifty, '~50 FED AFTERWARDS'], [T.hundredFifty, '150+ ORCAS USE THE AREA']];
  lines.forEach(([at, text], k) => caption(ctx, text, 960, 860 + k * 64, ease((t - at) / 0.3), t, at, 'REPORTED', 46));
}

function records(ctx: CanvasRenderingContext2D, t: number): void {
  drawWater(ctx, TINTS.deep, t, 0);
  const cards: readonly [number, string, string][] = [
    [T.calf13 - 0.6, '21 MARCH 2019', 'FIRST RECORDED KILL'],
    [T.calf13, '~2 WEEKS LATER', 'A CALF'],
    [T.y2021, '2021', 'A JUVENILE'],
  ];
  cards.forEach(([at, head, sub], k) => noteCard(ctx, { x: 120 + k * 580, y: 200, w: 520, h: 170 }, ease((t - at) / 0.3), [head, sub], 52));
  caption(ctx, 'THE FIRST THREE RECORDS · TOTTERDELL ET AL. 2022', W / 2 - 60, 470, ease((t - T.threeBlue) / 0.3), t, T.threeBlue, 'REPORTED', 44, 1400);
  const ids = ease((t - T.sixteen13) / 0.4);
  if (ids <= 0) return;
  for (let c = 0; c < 3; c++) {
    for (let k = 0; k < 16; k++) {
      const x = 170 + c * 580 + (k % 8) * 60;
      const y = 600 + Math.floor(k / 8) * 110;
      drawFin(ctx, x, y + 40, 50, -1, ids);
      drawText(ctx, `${k + 1}`, { x, y: y + 66, size: 20, maxWidth: 50 }, 700, ids, { fill: PAPER, halo: INK });
    }
  }
  caption(ctx, '16+ SAME ORCAS ACROSS THE HUNTS', W / 2 - 60, 900, ids, t, T.sixteen13, 'REPORTED', 46);
}

export const BLUE: Scene = {
  from: T.howDo - 0.2,
  to: T.biggestDolphin - 0.3,
  draw: (ctx, t) => (t < T.seventy - 0.6 ? hunt(ctx, t) : t < T.calf13 - 0.8 ? ghost70(ctx, t) : records(ctx, t)),
};

