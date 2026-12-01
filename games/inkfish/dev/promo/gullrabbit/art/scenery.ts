import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, seeded, unitPx, within } from '../../pelican/art/ink';
import { dab, smoothLoop, softLine, taper } from '../../seal/art/paint';
import { VIDEO } from '../../short';

/**
 * The places: a clifftop on Skomer Island (short sea-cliff turf, tufts, a few
 * grey rocks, rabbit burrows) above a bright summer sea, and the island seen
 * from the water, a flat green top on dark cliffs with surf at their foot.
 * The sky and sea are drawn on the screen; the turf in world units (the
 * gull's own units, ground at y = 0).
 */

/** Sky and sea behind everything, the horizon at `horizon` (screen y). */
export function drawSkySea(ctx: CanvasRenderingContext2D, horizon: number, drift: number): void {
  const W = VIDEO.width;
  const H = VIDEO.height;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#7fb9e0');
  sky.addColorStop(0.6, '#b4d8ec');
  sky.addColorStop(1, '#e6f2f2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, Math.max(0, horizon));
  for (const [x, y, r] of [[200, 0.35, 180], [760, 0.22, 220], [980, 0.5, 140], [420, 0.6, 160]] as const) {
    const cx = ((x + drift * 30) % (W + 400)) - 200;
    dab(ctx, cx, horizon * y, r, '255,255,255', 0.55);
    dab(ctx, cx + r * 0.6, horizon * y + 20, r * 0.7, '255,255,255', 0.45);
  }
  const sea = ctx.createLinearGradient(0, horizon, 0, H);
  sea.addColorStop(0, '#9cc9d6');
  sea.addColorStop(0.08, '#5e9fb6');
  sea.addColorStop(0.5, '#3d7f9c');
  sea.addColorStop(1, '#2a6584');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, W, H - horizon);
  // Swell lines and glints, tighter near the horizon.
  const rng = seeded(5);
  for (let i = 0; i < 70; i++) {
    const d = rng();
    const y = horizon + 6 + d * d * (H - horizon);
    const x = ((rng() * W + drift * (20 + 40 * d)) % (W + 80)) - 40;
    const len = 20 + 90 * d;
    softLine(ctx, [{ x, y }, { x: x + len, y: y - 1 }], 2 + 3 * d, rng() < 0.6 ? '#e8f6f8' : '#2b5f7a', 0.35, 2);
  }
}

/** A grassy headland across the bay (screen space): a green top on a dark cliff standing in the sea, surf at its foot. */
export function drawHeadland(ctx: CanvasRenderingContext2D, horizon: number, boil: number): void {
  const W = VIDEO.width;
  const topAt = (x: number): number => {
    const u = Math.max(0, Math.min(1, (x - 520) / 520));
    return horizon + 26 - 96 * u * u * (3 - 2 * u) - 4 * Math.sin(x * 0.04);
  };
  const waterAt = (x: number): number => horizon + 34 + 0.05 * (x - 520);
  const top: Pt[] = [];
  for (let x = 500; x <= W + 20; x += 16) top.push({ x, y: topAt(x) });
  const water: Pt[] = top.map((p) => ({ x: p.x, y: waterAt(p.x) })).reverse();
  const land = [...top, ...water];
  within(ctx, land, () => {
    const g = ctx.createLinearGradient(0, horizon - 80, 0, horizon + 70);
    g.addColorStop(0, '#5c564f');
    g.addColorStop(1, '#2f2b28');
    ctx.fillStyle = g;
    ctx.fillRect(480, horizon - 120, W, 260);
    // The green top, thick on the gentle slope and thin at the cliff.
    ctx.beginPath();
    top.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    [...top].reverse().forEach((p) => ctx.lineTo(p.x, p.y + 8 + 0.12 * (p.x - 500)));
    ctx.closePath();
    const gg = ctx.createLinearGradient(0, horizon - 80, 0, horizon + 40);
    gg.addColorStop(0, '#a6cf70');
    gg.addColorStop(1, '#6f9e48');
    ctx.fillStyle = gg;
    ctx.fill();
    dab(ctx, 900, horizon - 40, 160, '230,240,190', 0.25);
  });
  inkLine(ctx, top, 1.3, 0.4, boil);
  softLine(ctx, water.slice().reverse(), 5, '#ffffff', 0.6, 3);
}

/** The turf's top edge (world y) at x: a gentle swell. */
/** The turf runs back behind the birds to the cliff edge, so its far edge is higher on the screen than their feet. */
export const turfTop = (x: number): number => -150 - 8 * Math.sin(x * 0.006) - 5 * Math.sin(x * 0.017 + 1);

/** The clifftop turf from x0 to x1 (world units), with tufts and rocks; `burrows` are holes in it. */
export function drawTurf(ctx: CanvasRenderingContext2D, x0: number, x1: number, boil: number, burrows: readonly Pt[] = []): void {
  const px = unitPx(ctx);
  const top: Pt[] = [];
  for (let x = x0 - 40; x <= x1 + 40; x += 20) top.push({ x, y: turfTop(x) });
  const shape = [...top, { x: x1 + 40, y: 3000 }, { x: x0 - 40, y: 3000 }];
  within(ctx, shape, () => {
    const g = ctx.createLinearGradient(0, -170, 0, 900);
    g.addColorStop(0, '#a3cb70');
    g.addColorStop(0.2, '#7fb04e');
    g.addColorStop(1, '#5d8f3a');
    ctx.fillStyle = g;
    ctx.fillRect(x0 - 60, -400, x1 - x0 + 120, 3500);
    const rng = seeded(17);
    for (let i = 0; i < 60; i++) {
      const x = x0 + rng() * (x1 - x0);
      const y = -150 + rng() * 650;
      dab(ctx, x, y, 40 + rng() * 80, rng() < 0.5 ? '190,220,120' : '70,110,40', 0.18);
    }
  });
  for (const b of burrows) {
    fillShape(ctx, smoothLoop([{ x: b.x - 46, y: b.y + 6 }, { x: b.x - 30, y: b.y - 14 }, { x: b.x + 30, y: b.y - 14 }, { x: b.x + 46, y: b.y + 6 }, { x: b.x, y: b.y + 14 }], 5), '#8a7350');
    fillShape(ctx, smoothLoop([{ x: b.x - 32, y: b.y + 2 }, { x: b.x - 20, y: b.y - 10 }, { x: b.x + 20, y: b.y - 10 }, { x: b.x + 32, y: b.y + 2 }, { x: b.x, y: b.y + 8 }], 5), '#2a2016');
    inkLine(ctx, [{ x: b.x - 32, y: b.y + 2 }, { x: b.x - 20, y: b.y - 10 }, { x: b.x + 20, y: b.y - 10 }, { x: b.x + 32, y: b.y + 2 }], 1.2, 0.6, boil);
  }
  // Rocks and tufts of sea-cliff grass.
  const rng = seeded(29);
  for (let i = 0; i < 4; i++) {
    const x = x0 + (i + 0.3 + rng() * 0.4) * ((x1 - x0) / 4);
    const y = -60 + rng() * 200;
    const r = 26 + rng() * 22;
    const rock = smoothLoop([{ x: x - r, y }, { x: x - r * 0.6, y: y - r * 0.7 }, { x: x + r * 0.4, y: y - r * 0.8 }, { x: x + r, y: y - r * 0.1 }, { x: x + r * 0.7, y: y + r * 0.3 }, { x: x - r * 0.7, y: y + r * 0.3 }], 4);
    within(ctx, rock, () => {
      const g = ctx.createLinearGradient(0, y - r, 0, y + r * 0.3);
      g.addColorStop(0, '#c9c6bc');
      g.addColorStop(1, '#7e7a70');
      ctx.fillStyle = g;
      ctx.fillRect(x - r - 2, y - r - 2, 2 * r + 4, 1.4 * r + 4);
      dab(ctx, x + r * 0.3, y - r * 0.5, r * 0.4, '120,140,90', 0.4);
    });
    inkLine(ctx, rock, 1.2, 0.6, boil, true);
  }
  for (let i = 0; i < 46; i++) {
    const x = x0 + rng() * (x1 - x0);
    const y = turfTop(x) + 30 + rng() * 380;
    const h = 18 + rng() * 26;
    for (let j = 0; j < 5; j++) {
      const lean = (j - 2) * 0.22 + (rng() - 0.5) * 0.2;
      taper(ctx, [{ x: x + (j - 2) * 3, y }, { x: x + Math.sin(lean) * h * 0.6, y: y - h * 0.6 }, { x: x + Math.sin(lean) * h, y: y - h }], 3.4 * Math.max(1, px * 0.6), 0.6, j % 2 ? '#6f9e40' : '#a9cf6e', 0.9);
    }
  }
}

/** A bank of clifftop turf close to the lens (screen space) along the bottom right, its tall grass soft with depth. */
export function drawNearGrass(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const W = VIDEO.width;
  const H = VIDEO.height;
  const bank: Pt[] = [];
  for (let x = 300; x <= W + 30; x += 30) {
    const u = Math.max(0, Math.min(1, (x - 300) / 500));
    bank.push({ x, y: H + 20 - 300 * u * u * (3 - 2 * u) - 10 * Math.sin(x * 0.02) });
  }
  const shape = [...bank, { x: W + 30, y: H + 30 }, { x: 300, y: H + 30 }];
  within(ctx, shape, () => {
    const g = ctx.createLinearGradient(0, H - 320, 0, H);
    g.addColorStop(0, '#93c05e');
    g.addColorStop(1, '#4f7f34');
    ctx.fillStyle = g;
    ctx.fillRect(280, H - 340, W, 360);
    dab(ctx, 860, H - 240, 200, '220,235,160', 0.3);
  });
  inkLine(ctx, bank, 1.4, 0.35, boil);
  const rng = seeded(61);
  for (let i = 0; i < 30; i++) {
    const x = 420 + rng() * 680;
    const u = Math.max(0, Math.min(1, (x - 300) / 500));
    const root = H + 20 - 300 * u * u * (3 - 2 * u) + 40 + rng() * 120;
    const h = 90 + rng() * 170;
    const lean = (rng() - 0.4) * 70 + 10 * Math.sin(t * 1.4 + i);
    const pts = [{ x, y: root }, { x: x + lean * 0.4, y: root - h * 0.55 }, { x: x + lean, y: root - h }];
    taper(ctx, pts, 16, 2, rng() < 0.5 ? '#5f8f3c' : '#8fbc5a', 0.9);
  }
}

/** Skomer from the water (screen space): a flat green top on dark cliffs, surf at their foot, gulls over it. */
export function drawIsland(ctx: CanvasRenderingContext2D, horizon: number, zoom: number, t: number, boil: number): void {
  ctx.save();
  ctx.translate(VIDEO.width / 2, horizon);
  ctx.scale(zoom, zoom);
  const top: Pt[] = [
    { x: -560, y: -40 }, { x: -470, y: -120 }, { x: -380, y: -142 }, { x: -240, y: -150 }, { x: -100, y: -170 }, { x: 40, y: -176 }, { x: 160, y: -160 },
    { x: 280, y: -166 }, { x: 400, y: -150 }, { x: 480, y: -118 }, { x: 560, y: -40 },
  ];
  const cliffTop = top.map((p, i) => ({ x: p.x, y: p.y + (i === 0 || i === top.length - 1 ? 0 : 26) }));
  const land = smoothLoop([...top, { x: 600, y: 4 }, { x: -600, y: 4 }], 5);
  within(ctx, land, () => {
    const g = ctx.createLinearGradient(0, -180, 0, 4);
    g.addColorStop(0, '#5f5850');
    g.addColorStop(1, '#2f2b28');
    ctx.fillStyle = g;
    ctx.fillRect(-620, -200, 1240, 210);
    const rng = seeded(3);
    for (let i = 0; i < 40; i++) {
      const x = -560 + rng() * 1120;
      softLine(ctx, [{ x, y: -120 + rng() * 40 }, { x: x + (rng() - 0.5) * 20, y: 0 }], 2.5, rng() < 0.5 ? '#1e1b19' : '#8a8076', 0.35, 2);
    }
    // The green top.
    const green = smoothLoop([...top, ...[...cliffTop].reverse()], 4);
    const gg = ctx.createLinearGradient(0, -180, 0, -120);
    gg.addColorStop(0, '#9ccc62');
    gg.addColorStop(1, '#5f9440');
    fillShape(ctx, green, gg);
    dab(ctx, -100, -160, 160, '230,240,160', 0.25);
    dab(ctx, 300, -150, 120, '120,90,140', 0.12);
  });
  inkLine(ctx, land.slice(0, land.length - 14), 1.6, 0.7, boil);
  // Surf at the foot.
  for (let i = 0; i < 14; i++) {
    const x = -560 + i * 80 + 20 * Math.sin(t * 1.3 + i);
    softLine(ctx, [{ x, y: 2 }, { x: x + 60, y: 0 }], 9, '#ffffff', 0.75, 3);
  }
  // Gulls wheeling over the cliffs: small pen ticks.
  for (let i = 0; i < 9; i++) {
    const x = -420 + i * 100 + 30 * Math.sin(t * 0.8 + i * 1.7);
    const y = -230 - 60 * ((i * 37) % 5) / 5 + 10 * Math.sin(t * 1.6 + i);
    const flap = 4 * Math.sin(t * 7 + i * 2);
    inkLine(ctx, [{ x: x - 12, y: y - flap }, { x: x - 4, y: y - 3 }, { x, y }, { x: x + 4, y: y - 3 }, { x: x + 12, y: y - flap }], 2, 0.75, boil);
  }
  ctx.restore();
}
