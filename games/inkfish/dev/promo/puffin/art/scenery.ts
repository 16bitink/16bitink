import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, seeded, within } from '../../pelican/art/ink';
import { dab, smoothLoop, softLine } from '../../seal/art/paint';

/**
 * The places, in washes: a sea-cliff top in the wind (sky, a far sea, the
 * cliff's edge with turf and pink thrift), the sea under water (light from
 * the surface, rays, bubbles), and a warm café wall for the drinks gag.
 */

export const GROUND_Y = 1110;
/** Where the cliff top ends and drops to the sea (world x). */
export const EDGE_X = 1000;
const HORIZON_Y = 990;

/** Sky and far sea, in screen space under the camera (horizon at world HORIZON_Y). */
export function paintSky(ctx: CanvasRenderingContext2D, horizon: number, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, '#6fa9d6');
  g.addColorStop(0.55, '#a9cfe8');
  g.addColorStop(1, '#e8eef0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, horizon);
  // Soft clouds.
  for (const [x, y, r, a] of [[180, 0.28, 160, 0.5], [330, 0.33, 120, 0.4], [860, 0.18, 190, 0.45], [980, 0.24, 130, 0.35], [620, 0.5, 200, 0.25]] as const) {
    ctx.save();
    ctx.translate(x, horizon * y);
    ctx.scale(1, 0.38);
    dab(ctx, 0, 0, r, '255,255,255', a);
    dab(ctx, r * 0.5, r * 0.2, r * 0.7, '255,255,255', a * 0.8);
    ctx.restore();
  }
  const s = ctx.createLinearGradient(0, horizon, 0, h);
  s.addColorStop(0, '#5f97b8');
  s.addColorStop(0.3, '#3b7299');
  s.addColorStop(1, '#244f72');
  ctx.fillStyle = s;
  ctx.fillRect(0, horizon, w, h - horizon);
  softLine(ctx, [{ x: 0, y: horizon + 2 }, { x: w, y: horizon + 2 }], 4, '#d9e8ee', 0.7, 3);
}

/** The far sea's glints, in world space (they drift with `t`). */
export function paintSeaGlints(ctx: CanvasRenderingContext2D, t: number): void {
  const r = seeded(11);
  for (let i = 0; i < 34; i++) {
    const y = HORIZON_Y + 14 + r() * 260;
    const x = ((r() * 1400 + t * (6 + y * 0.004)) % 1400) - 150;
    const len = 10 + (y - HORIZON_Y) * 0.12;
    softLine(ctx, [{ x, y }, { x: x + len, y: y - 1 }], 2 + (y - HORIZON_Y) * 0.008, '#e8f2f6', 0.5, 2);
  }
}

/** The cliff top, its edge and the drop to the sea (world space); grass sways with `t`. */
export function paintCliff(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const top: Pt[] = [
    { x: -400, y: GROUND_Y + 10 }, { x: 0, y: GROUND_Y }, { x: 300, y: GROUND_Y - 6 }, { x: 600, y: GROUND_Y + 2 }, { x: 850, y: GROUND_Y - 2 },
    { x: EDGE_X - 40, y: GROUND_Y + 6 }, { x: EDGE_X, y: GROUND_Y + 24 },
  ];
  const face: Pt[] = [{ x: EDGE_X, y: GROUND_Y + 24 }, { x: EDGE_X + 30, y: GROUND_Y + 160 }, { x: EDGE_X + 20, y: GROUND_Y + 420 }, { x: EDGE_X + 80, y: GROUND_Y + 900 }, { x: EDGE_X + 110, y: GROUND_Y + 2400 }];
  const shape = [...top, ...face, { x: -400, y: GROUND_Y + 2400 }];
  const g = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 600);
  g.addColorStop(0, '#6e7a4a');
  g.addColorStop(0.12, '#5c6748');
  g.addColorStop(0.3, '#6f675c');
  g.addColorStop(1, '#3f3a36');
  fillShape(ctx, shape, g);
  within(ctx, shape, () => {
    // The turf on top, rock strata below, the edge lit.
    softLine(ctx, top.map((p) => ({ x: p.x, y: p.y + 14 })), 30, '#86945a', 0.7, 5);
    const r = seeded(5);
    for (let i = 0; i < 9; i++) {
      const y = GROUND_Y + 80 + i * 60 + r() * 20;
      softLine(ctx, [{ x: -400, y }, { x: 300, y: y + 10 }, { x: EDGE_X + 60, y: y - 6 }], 6, '#2f2a28', 0.35, 3);
    }
    dab(ctx, EDGE_X - 30, GROUND_Y + 120, 120, '200,180,150', 0.25);
  });
  inkLine(ctx, top, 1.6, 0.8, boil);
  inkLine(ctx, face, 1.5, 0.75, boil);
  // Grass blades and pink thrift along the top.
  const r = seeded(23);
  for (let i = 0; i < 60; i++) {
    const x = -300 + r() * (EDGE_X + 250);
    if (x > EDGE_X - 10) continue;
    const h = 18 + r() * 30;
    const lean = 0.25 * Math.sin(t * 2.2 + x * 0.02) + 0.15;
    const base = { x, y: GROUND_Y + 4 + r() * 6 };
    const tip = { x: x + h * lean, y: base.y - h };
    softLine(ctx, [base, { x: x + h * lean * 0.4, y: base.y - h * 0.6 }, tip], 3, i % 3 ? '#7e8f4c' : '#a2ad62', 0.9, 2);
    if (i % 5 === 0) {
      inkLine(ctx, [base, tip], 0.8, 0.4, boil);
    }
    if (i % 7 === 3) {
      // Thrift: a pink pom-pom on a stalk.
      const head = { x: tip.x, y: tip.y - 6 };
      dab(ctx, head.x, head.y, 11, '232,132,170', 0.95);
      dab(ctx, head.x - 2, head.y - 3, 6, '255,190,214', 0.9);
    }
  }
}

/** Under water: the surface's light, rays, a dim depth (screen space); `drift` scrolls the rays and bubbles. */
export function paintWater(ctx: CanvasRenderingContext2D, w: number, h: number, drift: number, boil: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5fb3d6');
  g.addColorStop(0.2, '#2f88b4');
  g.addColorStop(0.6, '#145a86');
  g.addColorStop(1, '#0a2f4e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // The surface's wobbling light at the top.
  for (let i = 0; i < 14; i++) {
    const x = ((i * 97 - drift * 40) % 1300 + 1300) % 1300 - 110;
    ctx.save();
    ctx.translate(x, 120 + 20 * Math.sin(i * 1.7));
    ctx.scale(1, 0.25);
    dab(ctx, 0, 0, 90, '220,245,255', 0.35);
    ctx.restore();
  }
  // Rays slanting down.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x0 = ((i * 230 - drift * 22) % 1500 + 1500) % 1500 - 200;
    const ray = ctx.createLinearGradient(0, 0, 0, h * 0.9);
    ray.addColorStop(0, 'rgba(180,230,255,0.16)');
    ray.addColorStop(1, 'rgba(180,230,255,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + 70, 0);
    ctx.lineTo(x0 + 320, h * 0.9);
    ctx.lineTo(x0 + 160, h * 0.9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Drifting specks.
  const r = seeded(31);
  for (let i = 0; i < 50; i++) {
    const x = ((r() * 1300 - drift * (30 + r() * 40)) % 1300 + 1300) % 1300 - 110;
    const y = r() * h;
    dab(ctx, x, y, 2 + r() * 3, '220,240,250', 0.4);
  }
  void boil;
}

/** A bubble (screen space). */
export function paintBubble(ctx: CanvasRenderingContext2D, p: Pt, r: number, boil: number): void {
  const ring = Array.from({ length: 13 }, (_, i) => ({ x: p.x + Math.cos((i / 12) * Math.PI * 2) * r, y: p.y + Math.sin((i / 12) * Math.PI * 2) * r }));
  fillShape(ctx, ring, 'rgba(200,235,250,0.25)');
  dab(ctx, p.x - r * 0.35, p.y - r * 0.35, r * 0.5, '255,255,255', 0.8);
  inkLine(ctx, ring, 0.9, 0.45, boil, true, '#d9f2ff');
}

/** A warm café wall with soft lights, and the counter's edge (screen space). */
export function paintCafe(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5a3a2a');
  g.addColorStop(0.5, '#8a5a3c');
  g.addColorStop(1, '#3a2418');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (const [x, y, r, rgb] of [[160, 360, 80, '255,210,140'], [420, 300, 60, '255,190,120'], [900, 420, 90, '255,220,160'], [760, 260, 50, '255,200,140'], [120, 700, 70, '255,180,110'], [980, 780, 60, '255,210,150']] as const) {
    dab(ctx, x, y, r, rgb, 0.55);
    dab(ctx, x, y, r * 0.4, '255,245,220', 0.6);
  }
  const counter = smoothLoop([{ x: -50, y: 1380 }, { x: w + 50, y: 1360 }, { x: w + 50, y: h + 50 }, { x: -50, y: h + 50 }], 2);
  const c = ctx.createLinearGradient(0, 1360, 0, h);
  c.addColorStop(0, '#b27a4c');
  c.addColorStop(0.1, '#7a4a2c');
  c.addColorStop(1, '#3a2014');
  fillShape(ctx, counter, c);
  softLine(ctx, [{ x: 0, y: 1372 }, { x: w, y: 1362 }], 6, '#e0a870', 0.7, 3);
}
