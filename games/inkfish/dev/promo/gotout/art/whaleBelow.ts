import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, seeded, within } from '../../pelican/art/ink';
import { dab, softLine, taper } from '../../seal/art/paint';
import { H, W } from '../contract';
import { baked, boilOf, hatch, oval, rod, washed } from './wash';

/**
 * Straight up from the deep: a humpback's head filling the picture, chin and
 * pale throat pleats towards us, its long white flippers spread, light from
 * the surface along its edges, and a very small kayak right above it.
 */

const CX = 1110;

export interface Rise {
  /** The chin's tip, screen y. */
  readonly y: number;
  readonly k: number;
  /** 0 shut .. 1 the jaws parting. */
  readonly gape: number;
  readonly hullY: number;
  readonly t: number;
}

/** Half the jaw's width `d` below its tip. */
const half = (d: number, w: number, reach: number): number => {
  const u = Math.max(0, Math.min(1, d / reach));
  return w * (1 - (1 - u) ** 2.3) ** 0.62 + Math.max(0, d - reach) * 0.09;
};
const arch = (w: number, reach: number, top: number, bottom = 1500): Pt[] => {
  const ds = Array.from({ length: 46 }, (_, i) => (bottom - top) * (i / 45) ** 2);
  const right = ds.map((d) => ({ x: half(d, w, reach), y: top + d }));
  return [...right.slice().reverse().map((p) => ({ x: -p.x, y: p.y })), ...right.slice(1)];
};

const water = (): HTMLCanvasElement => baked('fromBelow', W, H, (ctx) => {
  const g = ctx.createRadialGradient(CX, -60, 40, CX, 0, 1250);
  for (const [at, c] of [[0, '#fbfff0'], [0.16, '#c9f5e6'], [0.38, '#63c3cb'], [0.68, '#1d7393'], [1, '#07304f']] as const) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // The surface from underneath: bright broken ripples.
  const rng = seeded(31);
  for (let i = 0; i < 80; i++) {
    const [x, y] = [rng() * W, rng() ** 1.6 * 190];
    const w = 40 + rng() * 130;
    softLine(ctx, [{ x, y }, { x: x + w / 2, y: y - 7 }, { x: x + w, y }], 5, rng() < 0.7 ? '#ffffff' : '#2f8ea4', 0.5, 2);
  }
});

export function drawFromBelow(ctx: CanvasRenderingContext2D, r: Rise): void {
  const boil = boilOf(r.t);
  ctx.drawImage(water(), 0, 0);
  for (let i = 0; i < 9; i++) {
    const a = -0.85 + i * 0.21 + 0.03 * Math.sin(r.t * 0.8 + i);
    const w = 0.035 + (i % 3) * 0.014;
    const at = (q: number, d: number): Pt => ({ x: CX + Math.sin(q) * d, y: -120 + Math.cos(q) * d });
    fillShape(ctx, [at(a - w * 0.5, 0), at(a + w * 0.5, 0), at(a + w, 1500), at(a - w, 1500)], '#f4ffe6', 0.1);
  }
  if (r.gape < 0.35) drawHull(ctx, r.hullY, r.t, boil);
  bubbles(ctx, r, 0, 26);
  ctx.save();
  ctx.translate(CX, r.y);
  ctx.scale(r.k, r.k);
  ctx.rotate(0.02 * Math.sin(r.t * 1.4));
  for (const side of [-1, 1]) flipper(ctx, side, r.t, boil);
  upperJaw(ctx, r.gape, boil);
  if (r.gape >= 0.35) {
    // Between its jaws now.
    ctx.restore();
    drawHull(ctx, r.hullY, r.t, boil);
    ctx.save();
    ctx.translate(CX, r.y);
    ctx.scale(r.k, r.k);
    ctx.rotate(0.02 * Math.sin(r.t * 1.4));
  }
  lowerJaw(ctx, boil);
  ctx.restore();
  bubbles(ctx, r, 26, 48);
  // The deep swallows the rest of it.
  const deep = ctx.createLinearGradient(0, H - 330, 0, H);
  deep.addColorStop(0, 'rgba(3,18,36,0)');
  deep.addColorStop(1, 'rgba(3,18,36,0.72)');
  ctx.fillStyle = deep;
  ctx.fillRect(0, H - 330, W, 330);
}

/** The packraft from underneath: a small yellow leaf on the light, its paddle dipping. */
function drawHull(ctx: CanvasRenderingContext2D, y: number, t: number, boil: number): void {
  const x = CX + 5 * Math.sin(t * 1.7);
  dab(ctx, x, y, 260, '255,255,240', 0.75);
  for (let i = 0; i < 3; i++) inkLine(ctx, oval(x, y, 190 + ((t * 60 + i * 50) % 150), 44 + ((t * 60 + i * 50) % 150) * 0.22, 0, 40), 2.4, 0.22, 0, true, '#1d7393');
  const dip = 26 * Math.sin(t * 4);
  rod(ctx, [{ x: x - 170, y: y + dip }, { x: x + 170, y: y - dip }], 8, '#d8d2c4', 2.4);
  for (const s of [-1, 1]) washed(ctx, oval(x + s * 182, y - s * -1 * -dip, 34, 13, s * -0.15), [[0, '#46545e'], [1, '#1f2a32']], 3, boil);
  const hull = [{ x: x - 150, y }, { x: x - 95, y: y - 27 }, { x, y: y - 35 }, { x: x + 95, y: y - 27 }, { x: x + 150, y }, { x: x + 95, y: y + 27 }, { x, y: y + 35 }, { x: x - 95, y: y + 27 }];
  washed(ctx, hull, [[0, '#ffe272'], [0.5, '#f2b820'], [1, '#96620e']], 5, boil, () => {
    hatch(ctx, hull, 0.5, 10, 0.4, 3);
    softLine(ctx, [{ x: x - 120, y }, { x: x + 120, y }], 8, '#7a4c08', 0.6, 2);
  });
}

function flipper(ctx: CanvasRenderingContext2D, side: number, t: number, boil: number): void {
  const flap = 40 * Math.sin(t * 1.9);
  const p = (x: number, y: number): Pt => ({ x: side * x, y: y + (flap * (x - 470)) / 600 });
  const lead = [p(440, 640), p(560, 470), p(690, 390), p(820, 300), p(930, 262), p(1050, 190), p(1130, 178)];
  const bumpy = lead.flatMap((q, i) => (i === 0 ? [q] : [{ x: (lead[i - 1]!.x + q.x) / 2, y: (lead[i - 1]!.y + q.y) / 2 - 5 }, { x: q.x, y: q.y - 20 }]));
  const shape = [...bumpy, p(1150, 215), p(1060, 320), p(900, 450), p(720, 600), p(520, 830)];
  washed(ctx, shape, [[0, '#ffffff'], [0.45, '#d4e6e2'], [1, '#4f8296']], 6, boil, () => {
    hatch(ctx, shape, side * -0.7, 15, 0.4, 8, '#123a50');
    for (let i = 0; i < 9; i++) dab(ctx, side * (560 + i * 62), 560 - i * 36, 26, '20,50,70', 0.35);
  });
}

const knob = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, boil: number): void => {
  washed(ctx, oval(x, y, r, r * 0.86, 0, 18), [[0, '#8fc4cc'], [0.4, '#2c4a5e'], [1, '#0a1724']], 3, boil);
  fillShape(ctx, oval(x - r * 0.25, y - r * 0.35, r * 0.28, r * 0.18, 0, 10), '#f2fffa', 0.9);
};

function upperJaw(ctx: CanvasRenderingContext2D, gape: number, boil: number): void {
  const top = -46 - 210 * gape;
  const jaw = arch(400, 520, top);
  washed(ctx, jaw, [[0, '#24465c'], [0.12, '#122a3c'], [0.5, '#091825'], [1, '#050d16']], 8, boil, () => hatch(ctx, jaw, 0.9, 13, 0.35, 5, '#8fc4cc'));
  // Inside: baleen hanging down either side of a dark red mouth.
  const inside = arch(330, 460, top + 58);
  washed(ctx, inside, [[0, '#7c2a34'], [0.3, '#3a0d18'], [1, '#1a060c']], 5, boil, () => {
    for (let i = 0; i < 54; i++) {
      const u = (i / 53) * 2 - 1;
      const x = u * 322;
      const y = top + 58 + (1 - (1 - Math.abs(u) ** 1.61) ** 0.43) * 460;
      taper(ctx, [{ x, y: y - 6 }, { x: x * 0.93, y: y + 78 }], 9, 3, i % 2 ? '#e6d9a8' : '#b7a672', 0.95);
    }
  });
  softLine(ctx, jaw.slice(12, 79), 11, '#d6fff6', 0.75, 3);
  for (const [x, y, r] of [[0, 26, 17], [-74, 46, 14], [78, 44, 15], [-150, 92, 14], [154, 96, 13], [-222, 156, 13], [226, 160, 14]] as const) if (gape > 0.1) knob(ctx, x, top + y, r, boil);
}

function lowerJaw(ctx: CanvasRenderingContext2D, boil: number): void {
  const jaw = arch(520, 560, 0);
  washed(ctx, jaw, [[0, '#2f5870'], [0.1, '#13293a'], [0.5, '#0a1a28'], [1, '#050d16']], 10, boil, () => hatch(ctx, jaw, -0.9, 13, 0.4, 6, '#8fc4cc'));
  const throat = arch(418, 520, 92);
  washed(ctx, throat, [[0, '#fff9e2'], [0.2, '#f0ead2'], [0.45, '#b9cdc6'], [0.75, '#5f8b9c'], [1, '#1d4258']], 6, boil, () => {
    // The pleats fan out from the chin and run down the throat.
    const n = 24;
    for (let i = 0; i < n; i++) {
      const f = ((i + 0.5) / n) * 2 - 1;
      const line = Array.from({ length: 34 }, (_, j) => {
        const d = 26 + 1330 * (j / 33) ** 2;
        return { x: f * half(d, 418, 520), y: 92 + d + 26 * (1 - f * f) };
      });
      softLine(ctx, line.map((p) => ({ x: p.x + 9, y: p.y })), 15, '#4f7f92', 0.35, 3);
      taper(ctx, line, 3, 10, '#15303f', 0.95);
      softLine(ctx, line.map((p) => ({ x: p.x - 8, y: p.y })), 5, '#ffffff', 0.6, 2);
    }
    hatch(ctx, throat, 0.05, 21, 0.24, 9, '#123a50');
    for (const s of [-1, 1]) dab(ctx, s * 420, 560, 240, '8,28,44', 0.6);
  });
  softLine(ctx, jaw.slice(8, 83), 15, '#e4fff6', 0.9, 3);
  const rng = seeded(17);
  for (let i = 0; i < 22; i++) {
    const s = i % 2 ? 1 : -1;
    const d = 22 + (i / 22) ** 1.5 * 520;
    knob(ctx, s * (half(d, 520, 560) - 36 - rng() * 14), d + 26, 11 + rng() * 11, boil);
  }
  for (const s of [-1, 1]) {
    const [x, y] = [s * 492, 610];
    washed(ctx, oval(x, y, 34, 26, s * 0.4), [[0, '#5a7c8c'], [1, '#0d1f2d']], 4, boil);
    fillShape(ctx, oval(x, y, 19, 17), '#f4efdc');
    fillShape(ctx, oval(x, y - 4, 11, 12), '#060a0e');
    fillShape(ctx, oval(x - 4, y - 9, 4, 4, 0, 10), '#ffffff');
  }
}

/** Bubbles streaming up off its head. */
function bubbles(ctx: CanvasRenderingContext2D, r: Rise, from: number, to: number): void {
  const rng = seeded(from + 5);
  for (let i = from; i < to; i++) {
    const side = i % 2 ? 1 : -1;
    const life = (r.t * (0.55 + rng() * 0.6) + rng()) % 1;
    const spread = 90 + rng() * 560;
    const x = CX + side * spread * r.k * (0.7 + 0.5 * life) + 14 * Math.sin(r.t * 5 + i);
    const y = r.y + spread * 0.9 * r.k + 200 - life * 620;
    const s = (6 + rng() * 17) * (0.6 + 0.6 * life);
    if (y < 130) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, 4 * life, 4 * (1 - life));
    fillShape(ctx, oval(x, y, s, s, 0, 16), '#e6fff8', 0.42);
    inkLine(ctx, oval(x, y, s, s, 0, 16), 2.6, 0.85, 0, true, '#0d3a52');
    fillShape(ctx, oval(x - s * 0.3, y - s * 0.35, s * 0.26, s * 0.2, 0, 10), '#ffffff');
    ctx.restore();
  }
}
