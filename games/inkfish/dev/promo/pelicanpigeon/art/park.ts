import type { Pt } from '../../../../src/art/pen';
import { dab, smoothLoop, softLine } from '../../seal/art/paint';
import { fillShape, inkLine, seeded, within } from '../../pelican/art/ink';

/**
 * St James's Park, painted: a soft grey-blue London sky, the Palace of
 * Westminster's towers (Elizabeth Tower with its clock, Victoria Tower, the
 * long roof of pinnacles between) hazy beyond the trees, the lake with its
 * light and ripples, a grassy bank and the gravel path.
 *
 * Two layers: the far one (sky, towers, trees, lake) in its own units, laid
 * in with a slow parallax by the caller, and the near one (bank and path) in
 * the world's units, where the pelican and the pigeons stand.
 */

/** The far layer's horizon (where the tree line meets the lake), far units. */
export const HORIZON_Y = 930;
export const BANK_Y = 1330;
export const PATH_Y = 1400;
export const WORLD = { x0: -900, x1: 2000, y1: 2600 } as const;



function tower(ctx: CanvasRenderingContext2D, x: number, w: number, top: number, base: number, roof: number, tone: string, lit: string): void {
  const body = [{ x: x - w / 2, y: base }, { x: x - w / 2, y: top }, { x: x + w / 2, y: top }, { x: x + w / 2, y: base }];
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, lit);
  g.addColorStop(0.55, tone);
  g.addColorStop(1, tone);
  fillShape(ctx, body, g);
  // Pinnacles at the corners and the pyramid roof.
  const spire = [{ x: x - w / 2 - 2, y: top }, { x: x, y: top - roof }, { x: x + w / 2 + 2, y: top }];
  fillShape(ctx, spire, tone);
  for (const s of [-1, 1]) fillShape(ctx, [{ x: x + s * w / 2 - 5, y: top }, { x: x + s * w / 2, y: top - roof * 0.35 }, { x: x + s * w / 2 + 5, y: top }], tone);
  within(ctx, body, () => {
    for (let y = top + 18; y < base; y += 22) softLine(ctx, [{ x: x - w / 2, y }, { x: x + w / 2, y }], 1.6, '#7c879a', 0.35, 1);
    for (const dx of [-w * 0.22, w * 0.22]) softLine(ctx, [{ x: x + dx, y: top + 6 }, { x: x + dx, y: base }], 2, '#7c879a', 0.3, 1);
  });
}

/** Elizabeth Tower (Big Ben): the clock stage with its pale faces, the belfry, the tall spire. No numerals: too far to read. */
function bigBen(ctx: CanvasRenderingContext2D, x: number, base: number, tone: string, lit: string): void {
  const w = 44;
  const clockY = base - 270;
  tower(ctx, x, w, clockY + 30, base, 0, tone, lit);
  // The clock stage, a little wider.
  const stage = [{ x: x - w / 2 - 5, y: clockY + 32 }, { x: x - w / 2 - 5, y: clockY - 30 }, { x: x + w / 2 + 5, y: clockY - 30 }, { x: x + w / 2 + 5, y: clockY + 32 }];
  fillShape(ctx, stage, tone);
  dab(ctx, x, clockY, 22, '255,246,214', 0.55);
  ctx.fillStyle = '#e8e2cc';
  ctx.beginPath();
  ctx.arc(x, clockY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6a7080';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, clockY);
  ctx.lineTo(x + 2, clockY - 11);
  ctx.moveTo(x, clockY);
  ctx.lineTo(x + 7, clockY + 3);
  ctx.stroke();
  // The belfry and the spire.
  const belfry = [{ x: x - w / 2, y: clockY - 30 }, { x: x - w / 2 + 4, y: clockY - 70 }, { x: x + w / 2 - 4, y: clockY - 70 }, { x: x + w / 2, y: clockY - 30 }];
  fillShape(ctx, belfry, tone);
  fillShape(ctx, [{ x: x - w / 2 + 2, y: clockY - 70 }, { x: x, y: clockY - 160 }, { x: x + w / 2 - 2, y: clockY - 70 }], tone);
  softLine(ctx, [{ x: x - 4, y: clockY - 72 }, { x: x - 1, y: clockY - 150 }], 3, lit, 0.6, 1);
  fillShape(ctx, [{ x: x - 1.5, y: clockY - 160 }, { x: x, y: clockY - 182 }, { x: x + 1.5, y: clockY - 160 }], tone);
}

/** The Palace of Westminster hazy beyond the trees, its base at `base`. */
function palace(ctx: CanvasRenderingContext2D, base: number): void {
  const tone = '#8c97ab';
  const lit = '#b9c2d1';
  // The long roof with its row of pinnacles.
  const roof = [{ x: 60, y: base }, { x: 60, y: base - 110 }, { x: 670, y: base - 110 }, { x: 670, y: base }];
  fillShape(ctx, roof, tone);
  for (let x = 70; x < 670; x += 26) fillShape(ctx, [{ x: x - 4, y: base - 110 }, { x, y: base - 140 - (x % 52 ? 0 : 12) }, { x: x + 4, y: base - 110 }], tone);
  within(ctx, roof, () => {
    for (let x = 80; x < 670; x += 18) softLine(ctx, [{ x, y: base - 100 }, { x, y: base }], 2, lit, 0.35, 1);
  });
  // The central spire.
  fillShape(ctx, [{ x: 420, y: base - 110 }, { x: 434, y: base - 230 }, { x: 448, y: base - 110 }], tone);
  tower(ctx, 160, 96, base - 300, base, 40, tone, lit);
  bigBen(ctx, 690, base, tone, lit);
}

/** The far layer: sky, the palace, the trees and the lake, far units (about one screen wide, 1080). Its drift repeats every 21 s, the loop. */
export function paintFar(ctx: CanvasRenderingContext2D, t: number): void {
  const sky = ctx.createLinearGradient(0, -400, 0, HORIZON_Y);
  sky.addColorStop(0, '#7fa4c8');
  sky.addColorStop(0.55, '#b9cde0');
  sky.addColorStop(1, '#e8e4dc');
  ctx.fillStyle = sky;
  ctx.fillRect(-1200, -1200, 3600, HORIZON_Y + 1260);
  const rng = seeded(11);
  for (let i = 0; i < 26; i++) {
    const x = -600 + rng() * 2300 + 14 * Math.sin((t * 2 * Math.PI) / 21);
    const y = 120 + rng() * 520;
    dab(ctx, x, y, 90 + rng() * 120, '250,250,252', 0.35);
    dab(ctx, x + 30, y + 40, 70 + rng() * 60, '196,206,222', 0.25);
  }
  palace(ctx, HORIZON_Y - 40);
  // A cool haze over the far towers so they read soft, then the tree line in front of their base.
  ctx.fillStyle = 'rgba(214,222,232,0.35)';
  ctx.fillRect(-1200, 200, 3600, HORIZON_Y - 200);
  const trees = seeded(23);
  const greens = ['70,104,74', '88,124,80', '58,88,66', '104,138,92'];
  for (let x = -700; x < 1900; x += 38) {
    const y = HORIZON_Y - 40 + Math.sin(x * 0.006) * 18 + (trees() - 0.5) * 20;
    dab(ctx, x, y, 70 + trees() * 60, greens[Math.floor(trees() * greens.length)]!, 0.95);
  }
  for (let i = 0; i < 60; i++) dab(ctx, -700 + trees() * 2600, HORIZON_Y - 80 + trees() * 60, 20 + trees() * 30, '150,182,128', 0.35);
  // The lake.
  const lake = ctx.createLinearGradient(0, HORIZON_Y - 10, 0, HORIZON_Y + 900);
  lake.addColorStop(0, '#5f7f78');
  lake.addColorStop(0.15, '#8aa6b0');
  lake.addColorStop(0.6, '#6f93a6');
  lake.addColorStop(1, '#4f7488');
  ctx.fillStyle = lake;
  ctx.fillRect(-1200, HORIZON_Y - 10, 3600, 1600);
  // Tree reflections, then light on the water in moving strokes.
  for (let x = -700; x < 1900; x += 60) dab(ctx, x, HORIZON_Y + 30, 70, '52,80,64', 0.35);
  const ripples = seeded(31);
  for (let i = 0; i < 70; i++) {
    const y = HORIZON_Y + 20 + ripples() * 700;
    const x = -600 + ripples() * 2400 + Math.sin((t * 8 * Math.PI) / 21 + i) * 12;
    const len = 30 + ((y - HORIZON_Y) / 700) * 90;
    softLine(ctx, [{ x, y }, { x: x + len, y: y + 1 }], 2 + (y - HORIZON_Y) / 200, i % 3 ? '#e4eef0' : '#3f6272', 0.45, 2);
  }
}

/** The near bank and the gravel path, world units. */
export function paintNear(ctx: CanvasRenderingContext2D, boil: number): void {
  const edge: Pt[] = [];
  for (let x = WORLD.x0; x <= WORLD.x1; x += 40) edge.push({ x, y: BANK_Y - 34 + Math.sin(x * 0.013) * 8 + Math.sin(x * 0.041) * 4 });
  const bank = [...edge, { x: WORLD.x1, y: WORLD.y1 }, { x: WORLD.x0, y: WORLD.y1 }];
  const grass = ctx.createLinearGradient(0, BANK_Y - 40, 0, PATH_Y + 40);
  grass.addColorStop(0, '#6f9a52');
  grass.addColorStop(1, '#8cae5e');
  fillShape(ctx, bank, grass);
  within(ctx, bank, () => {
    dab(ctx, 600, BANK_Y - 30, 300, '60,90,50', 0.25);
    const rng = seeded(7);
    for (let i = 0; i < 160; i++) {
      const x = WORLD.x0 + rng() * (WORLD.x1 - WORLD.x0);
      const y = BANK_Y - 30 + rng() * 80;
      softLine(ctx, [{ x, y }, { x: x + (rng() - 0.5) * 8, y: y - 10 - rng() * 12 }], 2.2, i % 3 ? '#4f7a3c' : '#a6c77a', 0.7, 1);
    }
    // The path: warm gravel with a soft edge into the grass.
    const path = ctx.createLinearGradient(0, PATH_Y, 0, WORLD.y1);
    path.addColorStop(0, '#cdbb98');
    path.addColorStop(0.4, '#d8c8a6');
    path.addColorStop(1, '#bca883');
    ctx.fillStyle = path;
    ctx.fillRect(WORLD.x0, PATH_Y + 20, WORLD.x1 - WORLD.x0, WORLD.y1);
    softLine(ctx, [{ x: WORLD.x0, y: PATH_Y + 20 }, { x: WORLD.x1, y: PATH_Y + 20 }], 26, '#9c9670', 0.5, 4);
    const grit = seeded(9);
    for (let i = 0; i < 700; i++) {
      const x = WORLD.x0 + grit() * (WORLD.x1 - WORLD.x0);
      const y = PATH_Y + 30 + grit() * (WORLD.y1 - PATH_Y);
      dab(ctx, x, y, 2 + grit() * 4, grit() > 0.5 ? '150,132,104' : '240,230,210', 0.6);
    }
  });
  inkLine(ctx, edge, 1.4, 0.45, boil);
}

/** A soft dark shape on the ground: the pelican's shadow falling over the pigeons (head and bill, from above). */
export function paintShadow(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, alpha: number): void {
  if (alpha <= 0.005) return;
  const shape = smoothLoop([
    { x: x + 200 * k, y: y - 40 * k }, { x: x + 120 * k, y: y - 70 * k }, { x: x + 40 * k, y: y - 60 * k }, { x: x - 260 * k, y: y - 26 * k }, { x: x - 300 * k, y: y - 6 * k },
    { x: x - 250 * k, y: y + 30 * k }, { x: x + 40 * k, y: y + 80 * k }, { x: x + 140 * k, y: y + 90 * k }, { x: x + 230 * k, y: y + 40 * k },
  ], 6);
  ctx.save();
  ctx.globalAlpha = alpha;
  fillShape(ctx, shape, 'rgba(20,24,40,0.55)');
  within(ctx, shape, () => dab(ctx, x, y, 240 * k, '10,12,24', 0.35));
  ctx.restore();
}

/**
 * A clock face (no numerals, only the hour ticks), cream with a dark rim:
 * the minute hand at `minutes` past, the hour hand with it, and the swept
 * part of the face shaded from `from` minutes on.
 */
export function paintClock(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, from: number, minutes: number, boil: number): void {
  const ang = (m: number): number => -Math.PI / 2 + (m / 60) * Math.PI * 2;
  dab(ctx, x, y, r * 1.35, '255,248,220', 0.35);
  const face = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  face.addColorStop(0, '#fffbea');
  face.addColorStop(0.8, '#f1e6c6');
  face.addColorStop(1, '#d8c79c');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (minutes > from) {
    ctx.fillStyle = 'rgba(208,42,31,0.22)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r * 0.86, ang(from), ang(minutes));
    ctx.closePath();
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 60; i++) {
    const a = ang(i);
    const long = i % 5 === 0;
    ctx.strokeStyle = '#2b2622';
    ctx.lineWidth = long ? r * 0.035 : r * 0.012;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * (long ? 0.8 : 0.88), y + Math.sin(a) * r * (long ? 0.8 : 0.88));
    ctx.lineTo(x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93);
    ctx.stroke();
  }
  const hand = (a: number, len: number, w: number): void => {
    ctx.strokeStyle = '#1d1a18';
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * len * 0.15, y - Math.sin(a) * len * 0.15);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  };
  hand(ang(minutes / 12 + 10), r * 0.5, r * 0.06);
  hand(ang(minutes), r * 0.8, r * 0.035);
  ctx.fillStyle = '#1d1a18';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.05, 0, Math.PI * 2);
  ctx.fill();
  const rim = Array.from({ length: 48 }, (_, i) => ({ x: x + Math.cos((i / 48) * Math.PI * 2) * r, y: y + Math.sin((i / 48) * Math.PI * 2) * r }));
  ctx.strokeStyle = '#3a3026';
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.0, 0, Math.PI * 2);
  ctx.stroke();
  inkLine(ctx, rim, 1.6, 0.8, boil, true);
}

/** One small grey pigeon feather: a soft curved vane round a pale shaft, `s` px long, turned by `a`. */
export function paintFeather(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, a: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(s / 100, s / 100);
  const vane = smoothLoop([
    { x: -50, y: 0 }, { x: -30, y: -14 }, { x: 10, y: -20 }, { x: 44, y: -12 }, { x: 52, y: 0 }, { x: 42, y: 10 }, { x: 6, y: 16 }, { x: -30, y: 12 },
  ], 5);
  const g = ctx.createLinearGradient(0, -20, 0, 16);
  g.addColorStop(0, '#c9d0dc');
  g.addColorStop(0.5, '#9aa4b6');
  g.addColorStop(1, '#6f7a8e');
  fillShape(ctx, vane, g);
  within(ctx, vane, () => {
    for (let i = -40; i < 46; i += 7) softLine(ctx, [{ x: i, y: 0 }, { x: i + 8, y: -16 }], 1.2, '#5d6678', 0.35, 1);
    for (let i = -40; i < 46; i += 7) softLine(ctx, [{ x: i, y: 0 }, { x: i + 6, y: 13 }], 1.2, '#5d6678', 0.3, 1);
    // Downy fluff at the base.
    dab(ctx, -44, 2, 12, '236,238,244', 0.7);
  });
  softLine(ctx, [{ x: -62, y: 2 }, { x: 0, y: 0 }, { x: 50, y: -1 }], 2.2, '#eef0f4', 0.9, 1);
  inkLine(ctx, vane, 1.1, 0.55, boil, true);
  ctx.restore();
}

/** Breadcrumbs: small warm crusts and pale crumbs, `n` of them scattered round x,y within `r`. */
export function paintCrumbs(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, n: number, s: number, seed: number): void {
  const rng = seeded(seed);
  for (let i = 0; i < n; i++) {
    const cx = x + (rng() - 0.5) * 2 * r;
    const cy = y + (rng() - 0.5) * r * 0.7;
    const size = s * (0.6 + rng() * 0.8);
    const crust = rng() > 0.6;
    const shape = smoothLoop([{ x: cx - size, y: cy }, { x: cx - size * 0.2, y: cy - size * 0.8 }, { x: cx + size, y: cy - size * 0.3 }, { x: cx + size * 0.6, y: cy + size * 0.7 }], 3);
    fillShape(ctx, shape, crust ? '#b8742e' : '#f2deb0');
    dab(ctx, cx - size * 0.3, cy - size * 0.3, size * 0.6, crust ? '226,160,90' : '255,248,226', 0.6);
    ctx.strokeStyle = 'rgba(90,60,30,0.6)';
    ctx.lineWidth = Math.max(1, size * 0.12);
    ctx.beginPath();
    shape.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();
  }
}


