import { type Pt } from '../../../../src/art/pen';
import { rngOf } from '../../otterpocket/brush';
import { spline, unitPx } from '../../crows/art/ink';
import { drawTube, drawVeins, MOULD } from './tube';

/**
 * The slime mould's advancing front: a fan. A thick tube comes in from the
 * root and splits, again and again, into finer and finer veins that run out
 * to the front, where they melt into a bright, lobed sheet of living film
 * with a fine net of channels in it. Built once per seed in unit space (root
 * at 0,0, pointing along +x, the front at radius ≈ 1), drawn at any size.
 */

interface Node { readonly p: Pt; readonly leaves: number; readonly kids: readonly Node[] }

export interface FanShape {
  /** The lobed front, from one side of the fan to the other. */
  readonly rim: readonly Pt[];
  /** Every vein as a line from parent to child, with its relative width (trunk = 1) and depth along the fan. */
  readonly veins: readonly { readonly line: readonly Pt[]; readonly w: number; readonly d: number }[];
  /** The fine net of channels in the sheet near the front. */
  readonly net: readonly (readonly Pt[])[];
}

const lobed = (a: number, seed: number): number => 1 + 0.03 * Math.sin(a * 17 + seed) + 0.012 * Math.sin(a * 37 + seed * 2.1);

const polar = (r: number, a: number): Pt => ({ x: r * Math.cos(a), y: r * Math.sin(a) });

export function buildFan(seed: number, spread: number, leaves = 32, levels = 5): FanShape {
  const rng = rngOf(seed);
  const rim = Array.from({ length: 121 }, (_, i) => {
    const a = -spread / 2 + (spread * i) / 120;
    return polar(lobed(a, seed), a);
  });
  // Leaves just inside the front, then each level merges neighbours, lower down the fan.
  let level: Node[] = Array.from({ length: leaves }, (_, i) => {
    const a = -spread / 2 + spread * ((i + 0.5) / leaves) + (rng() - 0.5) * (spread / leaves) * 0.5;
    return { p: polar(lobed(a, seed) * (0.9 + rng() * 0.05), a), leaves: 1, kids: [] };
  });
  const all: Node[] = [...level];
  for (let l = 1; l <= levels && level.length > 1; l++) {
    const r = 0.9 - (0.78 * l) / levels + (rng() - 0.5) * 0.04;
    const next: Node[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const kids = level.slice(i, i + 2);
      const a = kids.reduce((s, k) => s + Math.atan2(k.p.y, k.p.x), 0) / kids.length + (rng() - 0.5) * 0.05;
      const node = { p: polar(r * (0.97 + rng() * 0.06), a), leaves: kids.reduce((s, k) => s + k.leaves, 0), kids };
      next.push(node);
      all.push(node);
    }
    level = next;
  }
  const root: Node = { p: { x: -0.2, y: 0 }, leaves: leaves, kids: level };
  const veins: { line: Pt[]; w: number; d: number }[] = [];
  const walk = (n: Node): void => {
    for (const k of n.kids) {
      const mx = (n.p.x + k.p.x) / 2;
      const my = (n.p.y + k.p.y) / 2;
      const len = Math.hypot(k.p.x - n.p.x, k.p.y - n.p.y);
      const bend = (rng() - 0.5) * 0.22 * len;
      const mid = { x: mx - ((k.p.y - n.p.y) / len) * bend, y: my + ((k.p.x - n.p.x) / len) * bend };
      veins.push({ line: spline([n.p, mid, k.p], 6), w: Math.sqrt(k.leaves / leaves), d: Math.hypot(n.p.x, n.p.y) });
      walk(k);
    }
  };
  walk(root);
  // Cross links between neighbouring veins, as the real network has.
  for (let i = 0; i + 1 < all.length; i++) {
    const [a, b] = [all[i]!, all[i + 1]!];
    if (a.leaves !== b.leaves || a.leaves > 4 || rng() < 0.5) continue;
    veins.push({ line: spline([a.p, { x: (a.p.x + b.p.x) / 2 - 0.02, y: (a.p.y + b.p.y) / 2 }, b.p], 5), w: Math.sqrt(1 / leaves) * 0.7, d: Math.hypot(a.p.x, a.p.y) });
  }
  // The net in the sheet: points in the band behind the front, joined to their nearest two.
  const pts: Pt[] = [];
  for (let n = 0; n < leaves * 9; n++) {
    const a = -spread / 2 + rng() * spread;
    pts.push(polar(lobed(a, seed) * (0.7 + rng() * 0.27), a));
  }
  const net: Pt[][] = [];
  pts.forEach((p, i) => {
    pts.map((q, j) => ({ q, j, d: Math.hypot(q.x - p.x, q.y - p.y) })).filter((o) => o.j > i).sort((x, y) => x.d - y.d).slice(0, 2)
      .forEach(({ q }) => net.push([p, { x: (p.x + q.x) / 2 + (rng() - 0.5) * 0.012, y: (p.y + q.y) / 2 + (rng() - 0.5) * 0.012 }, q]));
  });
  return { rim, veins, net };
}

export interface FanPlace {
  readonly at: Pt;
  /** Which way it advances (radians). */
  readonly dir: number;
  /** Root-to-front radius, in the caller's units. */
  readonly r: number;
  /** The trunk's width, in the caller's units. */
  readonly trunk: number;
}

/** Draws a fan; `grow` (0..1) runs the front out from the root, `alpha` fades it. */
export function drawFan(ctx: CanvasRenderingContext2D, fan: FanShape, place: FanPlace, t: number, grow = 1, alpha = 1): void {
  if (alpha <= 0.002 || grow <= 0.001) return;
  const r = place.r * grow;
  ctx.save();
  ctx.translate(place.at.x, place.at.y);
  ctx.rotate(place.dir);
  ctx.scale(r, r);
  ctx.globalAlpha *= alpha;
  const px = unitPx(ctx);
  // The sheet: almost clear by the root, thick and bright at the front.
  const sheet = (): void => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (const p of fan.rim) ctx.lineTo(p.x, p.y);
    ctx.closePath();
  };
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.06);
  g.addColorStop(0, `rgba(${MOULD.sheet},0)`);
  g.addColorStop(0.45, `rgba(${MOULD.sheet},0.08)`);
  g.addColorStop(0.72, `rgba(${MOULD.sheet},0.34)`);
  g.addColorStop(0.87, `rgba(250,204,44,0.66)`);
  g.addColorStop(0.95, `rgba(255,226,104,0.92)`);
  g.addColorStop(1, `rgba(255,236,150,0.95)`);
  ctx.save();
  ctx.shadowColor = `rgba(${MOULD.glow},0.5)`;
  ctx.shadowBlur = 26;
  sheet();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  ctx.save();
  sheet();
  ctx.clip();
  drawVeins(ctx, fan.net, 1.3 * px * Math.max(1, place.r / 220), 0.75);
  ctx.restore();
  // Veins, finest first, the trunk on top.
  const trunk = place.trunk / r;
  for (const v of [...fan.veins].sort((a, b) => a.w - b.w)) {
    const w = Math.max(1.1 * px, trunk * v.w);
    drawTube(ctx, v.line, w, t, { dist0: v.d, wave: 0.09, glow: 0.6, detail: w > 3 * px });
  }
  // The front's own edge: a bright lip and a thin ochre line.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  fan.rim.forEach((p, i) => (i ? ctx.lineTo(p.x * 0.992, p.y * 0.992) : ctx.moveTo(p.x * 0.992, p.y * 0.992)));
  ctx.strokeStyle = 'rgba(255,246,200,0.8)';
  ctx.lineWidth = 2.2 * px * Math.max(1, place.r / 300);
  ctx.stroke();
  ctx.beginPath();
  fan.rim.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.strokeStyle = MOULD.rim;
  ctx.globalAlpha *= 0.7;
  ctx.lineWidth = 1.3 * px * Math.max(1, place.r / 400);
  ctx.stroke();
  ctx.restore();
}
