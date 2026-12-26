import { INK, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { poly } from '../inky/paint';
import { VIDEO } from '../short';
import { penOf, pt } from './ink';

/** The tank's broken front glass: the cracks, the hole, the water jetting out of it, and the bits flying off. */

/** The hole's middle in glass space (the view at zoom 1). */
export const HOLE: Pt = { x: 550, y: 840 };
const RAYS = 17;
const RINGS = [430, 640, 900, 1230] as const;

interface Ray {
  readonly angle: number;
  /** The hole's edge along it, px from the middle. */
  readonly rim: number;
  readonly pts: readonly Pt[];
  readonly forks: readonly (readonly Pt[])[];
}

const spoke = (a: number, d: number): Pt => pt(HOLE.x + Math.cos(a) * d, HOLE.y + Math.sin(a) * d);

const CRACKS: readonly Ray[] = (() => {
  const rng = createRng(1998);
  return Array.from({ length: RAYS }, (_, i) => {
    const angle = ((i + (rng() - 0.5) * 0.55) / RAYS) * Math.PI * 2;
    const rim = 262 + rng() * 60 + (i % 3 === 0 ? 34 : 0);
    const drift = (rng() - 0.5) * 0.16;
    const pts = [rim, ...RINGS, 1650].map((d, j) => spoke(angle + drift * (j / 5) + (rng() - 0.5) * 0.07 * (j ? 1 : 0), d));
    const forks = [1, 2].filter(() => rng() < 0.75).map((j) => {
      const turn = (rng() < 0.5 ? -1 : 1) * (0.3 + rng() * 0.35);
      const p = pts[j]!;
      const len = 170 + rng() * 260;
      return [p, pt(p.x + Math.cos(angle + turn) * len * 0.5, p.y + Math.sin(angle + turn) * len * 0.5), pt(p.x + Math.cos(angle + turn * 1.25) * len, p.y + Math.sin(angle + turn * 1.25) * len)];
    });
    return { angle, rim, pts, forks };
  });
})();

/** The hole's jagged edge: a point on each ray and a notch between. */
export const HOLE_EDGE: readonly Pt[] = CRACKS.flatMap((c, i) => {
  const next = CRACKS[(i + 1) % RAYS]!;
  const to = next.angle < c.angle ? next.angle + Math.PI * 2 : next.angle;
  return [c.pts[0]!, spoke((c.angle + to) / 2, Math.min(c.rim, next.rim) - 34)];
});

function crackLine(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: number, alpha: number): void {
  for (const [dx, dy, k, style, a] of [[3, 4, 1.25, '#06222e', 0.55], [0, 0, 1, '#f4ffff', 0.95]] as const) {
    ctx.strokeStyle = style;
    ctx.globalAlpha = a * alpha;
    for (let i = 1; i < pts.length; i++) {
      ctx.lineWidth = Math.max(1.4, w * k * (1 - (0.72 * (i - 1)) / pts.length));
      ctx.beginPath();
      ctx.moveTo(pts[i - 1]!.x + dx, pts[i - 1]!.y + dy);
      ctx.lineTo(pts[i]!.x + dx, pts[i]!.y + dy);
      ctx.stroke();
    }
  }
}

/** The cracks over the whole pane; `more` 0..1 lights up a last few facets as they spread. */
export function drawCracks(ctx: CanvasRenderingContext2D, more: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Facets catch the light, each at its own angle.
  const rng = createRng(77);
  CRACKS.forEach((c, i) => {
    const n = CRACKS[(i + 1) % RAYS]!;
    for (let j = 0; j < RINGS.length; j++) {
      const a = rng();
      const shown = a < 0.42 + 0.14 * more;
      if (!shown) continue;
      ctx.globalAlpha = 0.07 + 0.2 * rng();
      ctx.fillStyle = a < 0.12 ? '#04202c' : '#eaffff';
      ctx.beginPath();
      [c.pts[j]!, c.pts[j + 1]!, n.pts[j + 1]!, n.pts[j]!].forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
    }
  });
  for (const c of CRACKS) {
    crackLine(ctx, c.pts, 14, 1);
    for (const f of c.forks) crackLine(ctx, f, 6.5, 0.95);
  }
  // The rings of the web, a few spans missing.
  CRACKS.forEach((c, i) => {
    const n = CRACKS[(i + 1) % RAYS]!;
    for (let j = 1; j <= 3; j++) {
      if (rng() < 0.2 * j) continue;
      const [p, q] = [c.pts[j]!, n.pts[j]!];
      const k = 0.94 + 0.04 * rng();
      const mid = pt(HOLE.x + ((p.x + q.x) / 2 - HOLE.x) * k, HOLE.y + ((p.y + q.y) / 2 - HOLE.y) * k);
      crackLine(ctx, [p, mid, q], 8 - j, 0.9);
    }
  });
  ctx.restore();
}

/** The hole itself: no glass, darker water behind, the pane's thick broken edge catching the light. */
export function drawHole(ctx: CanvasRenderingContext2D, boil: number): void {
  const pen = penOf(ctx, 650, boil, 1);
  const path = (dx: number, dy: number, k: number): void => {
    ctx.beginPath();
    HOLE_EDGE.forEach((p, i) => {
      const [x, y] = [HOLE.x + (p.x - HOLE.x) * k + dx, HOLE.y + (p.y - HOLE.y) * k + dy];
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
  };
  ctx.save();
  ctx.fillStyle = '#d8fbf8';
  path(0, 0, 1.045);
  ctx.fill();
  ctx.fillStyle = '#6fc3c6';
  path(5, 8, 1.0);
  ctx.fill();
  const g = ctx.createRadialGradient(HOLE.x, HOLE.y, 40, HOLE.x, HOLE.y, 320);
  g.addColorStop(0, '#083a4c');
  g.addColorStop(1, '#0f5a6c');
  ctx.fillStyle = g;
  path(8, 12, 0.95);
  ctx.fill();
  ctx.restore();
  pen.stroke([...HOLE_EDGE.map((p) => pt(HOLE.x + (p.x - HOLE.x) * 1.045, HOLE.y + (p.y - HOLE.y) * 1.045)), pt(HOLE.x + (HOLE_EDGE[0]!.x - HOLE.x) * 1.045, HOLE.y + (HOLE_EDGE[0]!.y - HOLE.y) * 1.045)], 4.5, INK, 0.95, false);
  pen.stroke([...HOLE_EDGE.map((p) => pt(HOLE.x + (p.x - HOLE.x) * 0.95 + 8, HOLE.y + (p.y - HOLE.y) * 0.95 + 12))], 2.6, INK, 0.7, false);
}

const WATER = { light: '#eaffff', mid: '#9fe6ea', deep: '#4fb6c4' } as const;

/** Sprays round the hole: the way each fans out, how wide (radians) and how far. */
const SPRAYS = [
  { a: -2.62, open: 0.3, far: 430 }, { a: -2.02, open: 0.16, far: 130 }, { a: -1.08, open: 0.16, far: 130 }, { a: -0.5, open: 0.3, far: 430 },
  { a: 0.12, open: 0.28, far: 400 }, { a: 0.72, open: 0.3, far: 420 }, { a: 2.42, open: 0.3, far: 420 }, { a: 3.02, open: 0.28, far: 400 },
] as const;

/** Water bursting out all round the club and pouring down the outside; `age` seconds since the glass went. */
export function drawGush(ctx: CanvasRenderingContext2D, age: number, boil: number): void {
  const pen = penOf(ctx, 660, boil, 1.6);
  const force = 0.72 + 0.28 * Math.exp(-age * 1.6);
  // The sheet falling from the lower lip.
  const spread = (u: number): number => 175 + 150 * u + 10 * Math.sin(age * 9 + u * 8);
  const top = HOLE.y + 130;
  const bottom = VIDEO.height + 60;
  const side = (s: number): Pt[] => Array.from({ length: 16 }, (_, i) => {
    const u = i / 15;
    return pt(HOLE.x + s * (spread(u) + 14 * Math.sin(i * 1.7 - age * 14 + s)), top + (bottom - top) * u);
  });
  const sheet = [...side(-1), ...side(1).reverse()];
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, 'rgba(226,255,255,0.92)');
  g.addColorStop(0.25, 'rgba(150,226,232,0.8)');
  g.addColorStop(1, 'rgba(70,170,190,0.72)');
  poly(ctx, sheet, g);
  pen.clipped(sheet, () => {
    const rng = createRng(661);
    for (let i = 0; i < 34; i++) {
      const x = (rng() - 0.5) * 2;
      const len = 90 + rng() * 210;
      const y = top + ((rng() * (bottom - top) + age * (900 + rng() * 500)) % (bottom - top + len)) - len;
      const wide = spread((y - top) / (bottom - top));
      pen.hair([pt(HOLE.x + x * wide, y), pt(HOLE.x + x * (wide + 12), y + len)], 3 + rng() * 6, i % 3 ? WATER.light : '#1c7a8c', i % 3 ? 0.8 : 0.4);
    }
  });
  for (const s of [-1, 1]) pen.stroke(side(s), 4.5, INK, 0.85, false);
  // The sprays: ragged fans of streaks, torn at the ends, never a solid limb.
  const rng = createRng(662);
  for (const [i, j] of SPRAYS.entries()) {
    const flick = 1 + 0.08 * Math.sin(age * 23 + i * 2.1);
    const n = 9;
    const tip = (k: number): Pt => {
      const u = k / (n - 1) - 0.5;
      const long = j.far * force * flick * (k % 2 ? 0.62 : 1) * (1 - 0.7 * Math.abs(u)) * (0.9 + 0.2 * Math.sin(age * 17 + k * 2.6 + i));
      const q = spoke(j.a + u * j.open * 2, 236 + long);
      return pt(q.x, q.y + 0.0006 * long * long);
    };
    const fan = [spoke(j.a - j.open * 0.7, 214), ...Array.from({ length: n }, (_, k) => tip(k)), spoke(j.a + j.open * 0.7, 214)];
    const g = ctx.createRadialGradient(HOLE.x, HOLE.y, 210, HOLE.x, HOLE.y, 236 + j.far);
    g.addColorStop(0, 'rgba(240,255,255,0.95)');
    g.addColorStop(0.45, 'rgba(150,232,240,0.62)');
    g.addColorStop(1, 'rgba(90,200,220,0.2)');
    poly(ctx, fan, g);
    pen.stroke(fan, 3, '#0e5468', 0.7, false);
    for (let k = 0; k < 11; k++) {
      const a = j.a + (rng() - 0.5) * j.open * 1.7;
      const from = 226 + ((rng() * j.far + age * 1500) % (j.far * 0.7));
      const p = spoke(a, from);
      const q = spoke(a, from + 40 + rng() * 90);
      pen.hair([p, q], 3 + rng() * 6, k % 4 ? WATER.light : WATER.deep, 0.9);
    }
  }
}

/** Drops flying at us, bigger as they come. */
export function drawDrops(ctx: CanvasRenderingContext2D, age: number): void {
  const rng = createRng(670);
  ctx.save();
  ctx.lineWidth = 3;
  for (let i = 0; i < 46; i++) {
    const a = rng() * Math.PI * 2;
    const life = 0.55 + rng() * 0.6;
    const v = 520 + rng() * 620;
    const size = 6 + rng() * 15;
    const u = ((age + rng() * life) % life) / life;
    const s = u * life;
    const x = HOLE.x + Math.cos(a) * (210 + v * s);
    const y = HOLE.y + Math.sin(a) * (210 + v * s) + 700 * s * s;
    const r = size * (0.5 + 1.1 * u);
    const lean = Math.atan2(Math.sin(a) * v + 1400 * s, Math.cos(a) * v);
    ctx.globalAlpha = Math.min(1, (1 - u) * 4);
    ctx.fillStyle = i % 3 ? WATER.mid : WATER.light;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.45, r, lean, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Bits of glass thrown at us; already on their way at age 0. */
export function drawShards(ctx: CanvasRenderingContext2D, age: number, boil: number): void {
  if (age > 0.9) return;
  const rng = createRng(680);
  const pen = penOf(ctx, 681, boil, 0.8);
  for (let i = 0; i < 15; i++) {
    // Thrown wide of his eyes: nothing crosses his face in frame 1.
    const a = -0.95 + ((i + rng() * 0.7) / 15) * (Math.PI * 2 - 1.25);
    const s = age + 0.12 + rng() * 0.14;
    const v = 900 + rng() * 800;
    const c = pt(HOLE.x + Math.cos(a) * (200 + v * s), HOLE.y + Math.sin(a) * (200 + v * s) + 900 * s * s);
    const r = (26 + rng() * 40) * (0.8 + s * 1.6);
    const spin = rng() * 6 + age * (rng() - 0.5) * 22;
    const tri = [0, 2.1 + rng() * 0.5, 4 + rng() * 0.6].map((d, k) => pt(c.x + Math.cos(spin + d) * r * (k ? 0.75 : 1.25), c.y + Math.sin(spin + d) * r * (k ? 0.75 : 1.25)));
    pen.fill(tri, '#d6faf8', 0.86);
    pen.fill([tri[0]!, tri[1]!, pt((tri[0]!.x + tri[2]!.x) / 2, (tri[0]!.y + tri[2]!.y) / 2)], '#ffffff', 0.6);
    pen.stroke([...tri, tri[0]!], 4, INK, 1, false);
  }
}
