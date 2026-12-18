import { ellipse, INK, Pen, type Pt } from './pen';
import { ART_RES } from './propArt';

/**
 * Looks of the daily dive's seasons and events (levels/dailyLook.ts), in pen:
 * snowflakes and snow on the shore, strings of fairy lights, firework
 * bursts, and wrapped presents. All sit above the water (or on a falling
 * item), so the sea underneath is drawn as in the campaign.
 */

const S = ART_RES;
const PAPER_FILL = '#fffaf0';
const FROST = '#5d7ea6';
const pt = (x: number, y: number): Pt => ({ x, y });

function qb(p0: Pt, c: Pt, p1: Pt, n = 10): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return pt(u * u * p0.x + 2 * u * t * c.x + t * t * p1.x, u * u * p0.y + 2 * u * t * c.y + t * t * p1.y);
  });
}

// ---------------------------------------------------------------- snowflakes

export const FLAKE_SIZE = 28;
/** Four sizes of soft ink speck, then the one small crystal. */
export const FLAKE_KINDS = 5;
export const CRYSTAL_KIND = 4;
const SPECK_RADIUS: readonly number[] = [1, 1.5, 2.1, 2.8];

/**
 * One flake, centred in a FLAKE_SIZE square. Most snow is a soft ink speck
 * (kinds 0 to 3, small to large); kind 4 is a small six-armed crystal, rare.
 */
export function drawFlake(ctx: CanvasRenderingContext2D, kind: number, seed: number): void {
  const pen = new Pen(ctx, seed, 0.2);
  const c = (FLAKE_SIZE / 2) * S;
  const P = (x: number, y: number): Pt => pt(c + x * S, c + y * S);
  if (kind !== CRYSTAL_KIND) {
    const r = SPECK_RADIUS[kind % 4]!;
    // A faint wash round the speck, then the speck inked, with a paper glint on the bigger ones.
    pen.dot(c, c, r * 1.7 * S, FROST, 0.14);
    pen.dot(c, c, r * S, FROST, 0.78);
    pen.dot(c + 0.9 * S, c + 0.9 * S, r * 0.55 * S, '#2f4a73', 0.5);
    if (r > 1.8) pen.dot(c - r * 0.35 * S, c - r * 0.35 * S, r * 0.28 * S, PAPER_FILL, 0.85);
    return;
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    pen.stroke([P(0, 0), P(dx * 10, dy * 10)], 0.9 * S, FROST, 0.9, false);
    for (const side of [-1, 1]) {
      const b = a + side * 0.9;
      pen.hair([P(dx * 6, dy * 6), P(dx * 6 + Math.cos(b) * 3.2, dy * 6 + Math.sin(b) * 3.2)], 0.6 * S, FROST, 0.9);
    }
  }
  pen.dot(c, c, 1.3 * S, PAPER_FILL, 1);
}

// ---------------------------------------------------------------- snow on the shore

/**
 * Lays snow over a drawn shore: along every column, from the first inked
 * pixel down a few px, with a scalloped lower edge, a blue-grey line under
 * it and the land's outline kept on top. Works on any shore piece.
 */
export function snowCap(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number): void {
  const pen = new Pen(ctx, seed, 0.5);
  const data = ctx.getImageData(0, 0, w, h).data;
  const top: Pt[] = [];
  const edge: Pt[] = [];
  const phase = pen.rng() * 10;
  for (let x = 0; x < w; x += 2) {
    let y = 0;
    while (y < h && data[(y * w + x) * 4 + 3]! < 60) y++;
    if (y >= h - 2) continue;
    // Deeper on level ground, thinner and more broken on steep slopes.
    const depth = (6 + 4 * Math.abs(Math.sin(x / (9 * S) + phase))) * S;
    top.push(pt(x, y));
    edge.push(pt(x, y + depth * (0.65 + 0.35 * Math.sin(x / (3.2 * S) + phase * 2) ** 2)));
  }
  if (top.length < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const cap = [...top, ...edge.slice().reverse()];
  pen.fill(cap, '#fbfdff', 0.97);
  ctx.restore();
  // A cool shadow under the lip, hatched, and the outline over the top.
  pen.hair(edge, 0.9 * S, FROST, 0.55);
  for (let i = 2; i < edge.length; i += 5) pen.hair([edge[i]!, pt(edge[i]!.x - 1.5 * S, edge[i]!.y + 2.4 * S)], 0.6 * S, FROST, 0.4);
  pen.stroke(top, 1.2 * S, INK, 0.8, false);
}

// ---------------------------------------------------------------- fairy lights

/** A string of lights between two posts: `w` is the spacing of posts, the canvas is a post's width wider on the right. */
export const GARLAND = { w: 480, h: 110, post: 12 } as const;
const BULBS = ['#d8423a', '#f0b83a', '#4a9a5a', '#4a78c8'] as const;
const BULB_COUNT = 9;
const SWAG_Y = 56;
const SAG = 30;

/** Where bulb `i` hangs on the wire, in unscaled units. */
function bulbAt(i: number): Pt {
  const t = (i + 0.5) / BULB_COUNT;
  const [a, b] = [pt(GARLAND.post, SWAG_Y), pt(GARLAND.post + GARLAND.w, SWAG_Y)];
  const c = pt((a.x + b.x) / 2, SWAG_Y + SAG * 2);
  const u = 1 - t;
  return pt(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y);
}

/** One span of the string: a post on the left (the next span's post stands where this one ends), the wire, and its bulbs. */
export function drawGarland(ctx: CanvasRenderingContext2D, seed: number): void {
  const pen = new Pen(ctx, seed, 0.5);
  const P = (x: number, y: number): Pt => pt(x * S, y * S);
  const base = GARLAND.h - 4;
  // The post: a stout wooden pole with a cap of snow.
  const px = GARLAND.post;
  const pole = [P(px - 3.4, base), P(px - 3, SWAG_Y - 6), P(px + 3, SWAG_Y - 6), P(px + 3.4, base)];
  pen.fill(pole, PAPER_FILL, 1);
  pen.fill(pole, '#8a6a4a', 0.55);
  pen.hatch(pole, 2.6 * S, 1.2, 0.4 * S, { alpha: 0.4 });
  pen.stroke([...pole, pole[0]!], 1.1 * S, INK, 0.9, false);
  const snow = [P(px - 4.6, SWAG_Y - 5), P(px - 3.4, SWAG_Y - 9.5), P(px, SWAG_Y - 11), P(px + 3.4, SWAG_Y - 9.5), P(px + 4.6, SWAG_Y - 5), P(px + 1.6, SWAG_Y - 3.6), P(px - 1.8, SWAG_Y - 4.8)];
  pen.fill(snow, '#fbfdff', 0.98);
  pen.stroke([...snow, snow[0]!], 0.8 * S, INK, 0.8, false);
  // The wire, sagging, with the bulbs hanging from it.
  const wire = qb(P(px, SWAG_Y - 1), P(px + GARLAND.w / 2, SWAG_Y + SAG * 2), P(px + GARLAND.w, SWAG_Y - 1), 40);
  pen.stroke(wire, 0.9 * S, INK, 0.85, false);
  for (let i = 0; i < BULB_COUNT; i++) {
    const at = bulbAt(i);
    const socket = [P(at.x - 1.5, at.y), P(at.x + 1.5, at.y), P(at.x + 1.3, at.y + 3.2), P(at.x - 1.3, at.y + 3.2)];
    pen.fill(socket, '#3a3a40', 0.9);
    pen.stroke([...socket, socket[0]!], 0.5 * S, INK, 0.9, false);
    const bulb = qb(P(at.x - 1.3, at.y + 3.2), P(at.x - 6.5, at.y + 9), P(at.x, at.y + 12.5), 8).concat(qb(P(at.x, at.y + 12.5), P(at.x + 6.5, at.y + 9), P(at.x + 1.3, at.y + 3.2), 8).slice(1));
    pen.fill(bulb, PAPER_FILL, 1);
    pen.fill(bulb, BULBS[i % BULBS.length]!, 0.78);
    pen.stroke([...bulb, bulb[0]!], 0.8 * S, INK, 0.9, false);
    pen.fill(ellipse((at.x - 1.4) * S, (at.y + 7.2) * S, 0.9 * S, 1.6 * S, 8), PAPER_FILL, 0.85);
  }
}

/** The glow of every second bulb (`parity` 0 or 1), as soft coloured halos: the string twinkles by swapping the two. */
export function drawGarlandGlow(ctx: CanvasRenderingContext2D, parity: number): void {
  for (let i = parity; i < BULB_COUNT; i += 2) {
    const at = bulbAt(i);
    const x = at.x * S;
    const y = (at.y + 8) * S;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 20 * S);
    const color = BULBS[i % BULBS.length]!;
    g.addColorStop(0, `${color}cc`);
    g.addColorStop(0.35, `${color}66`);
    g.addColorStop(1, `${color}00`);
    ctx.fillStyle = g;
    ctx.fillRect(x - 20 * S, y - 20 * S, 40 * S, 40 * S);
  }
}

// ---------------------------------------------------------------- fireworks

export const FIREWORK_SIZE = 240;
export const FIREWORK_KINDS = 4;
/** The colour of burst `kind`, as the water takes it (a hue the ink and the water light share). */
export const FIREWORK_COLORS: readonly string[] = ['#c9402e', '#2f5fa8', '#2f9a5a', '#a8429a'];
const SPARK_ALT = ['#e8a22a', '#7ab0d8', '#e8c23a', '#f0a0c8'] as const;

/** One burst, centred in a FIREWORK_SIZE square: a peony of rays, a drooping willow, or a ring of stars. */
export function drawFirework(ctx: CanvasRenderingContext2D, kind: number, seed: number): void {
  const pen = new Pen(ctx, seed, 0.6);
  const c = (FIREWORK_SIZE / 2) * S;
  const P = (x: number, y: number): Pt => pt(c + x * S, c + y * S);
  const main = FIREWORK_COLORS[kind % FIREWORK_KINDS]!;
  const alt = SPARK_ALT[kind % FIREWORK_KINDS]!;
  const shape = kind % 3;
  const n = shape === 1 ? 16 : 22;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (shape === 2 ? 0 : pen.rng() * 0.12);
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const reach = shape === 2 ? 70 : 62 + pen.rng() * 40;
    const color = i % 2 ? alt : main;
    if (shape === 1) {
      // Willow: each ray arcs over and trails down, ending in a fading dotted tail.
      const end = pt(dx * reach, dy * reach + reach * 0.55);
      pen.stroke(qb(P(dx * 12, dy * 12), P(dx * reach * 0.9, dy * reach * 0.9 - 8), P(end.x, end.y), 12), 1.3 * S, color, 0.9, false);
      for (let d = 1; d <= 3; d++) {
        const p = P(end.x + (pen.rng() - 0.5) * 2, end.y + d * 8);
        pen.dot(p.x, p.y, (1.5 - d * 0.3) * S, color, 0.8 - d * 0.18);
      }
    } else {
      const inner = shape === 2 ? 48 : 14;
      pen.stroke([P(dx * inner, dy * inner), P(dx * reach, dy * reach)], 1.5 * S, color, 0.92, false);
      const tip = P(dx * (reach + 5), dy * (reach + 5));
      pen.dot(tip.x, tip.y, (shape === 2 ? 3.2 : 2.2) * S, color, 0.95);
    }
  }
  if (shape === 2) pen.circle(c, c, 36 * S, 1.1 * S, alt);
  // The bright heart of the burst, and a few stray sparks.
  pen.dot(c, c, 4.5 * S, alt, 0.9);
  pen.dot(c, c, 2 * S, PAPER_FILL, 1);
  for (let i = 0; i < 9; i++) {
    const a = pen.rng() * Math.PI * 2;
    const r = 18 + pen.rng() * 80;
    const p = P(Math.cos(a) * r, Math.sin(a) * r);
    pen.dot(p.x, p.y, (0.7 + pen.rng() * 0.8) * S, pen.rng() < 0.5 ? main : alt, 0.8);
  }
}

// ---------------------------------------------------------------- wrapped presents

export const PRESENT_SIZE = 64;
const WRAP = ['#c2332e', '#2f5fa8', '#2f8a4a', '#d9a02a', '#7a4a9a'] as const;
const RIBBON = ['#f0d878', '#e6d9b0', '#f4e8a0', '#c2332e', '#f0d878'] as const;

/** An item as a wrapped present: a box in `wrap` paper (picked by `which`), ribbon, bow, a little tilted. */
export function drawPresent(ctx: CanvasRenderingContext2D, which: number, seed: number): void {
  const pen = new Pen(ctx, seed, 0.45);
  const i = which % WRAP.length;
  const c = (PRESENT_SIZE / 2) * S;
  ctx.save();
  ctx.translate(c, c + 2 * S);
  ctx.rotate(((i % 3) - 1) * 0.12);
  ctx.translate(-c, -c);
  const P = (x: number, y: number): Pt => pt(c + x * S, c + y * S);
  const wrap = WRAP[i]!;
  const ribbon = RIBBON[i]!;
  // The box: a front face and the lid, which overhangs a little.
  const box = [P(-17, -6), P(17, -6), P(17, 19), P(-17, 19)];
  pen.fill(box, PAPER_FILL, 1);
  pen.fill(box, wrap, 0.78);
  pen.clipped(box, () => {
    pen.hatch(box, 3.2 * S, 0.7, 0.4 * S, { alpha: 0.28 });
    if (i % 2 === 0) for (const [x, y] of [[-11, 2], [-4, 11], [9, 3], [11, 14], [-12, 14], [3, 5]] as const) pen.dot(P(x, y).x, P(x, y).y, 0.9 * S, PAPER_FILL, 0.85);
    // The ribbon down the middle.
    pen.fill([P(-3.4, -8), P(3.4, -8), P(3.4, 21), P(-3.4, 21)], ribbon, 0.95);
    pen.hair([P(-3.4, -6), P(-3.4, 19)], 0.5 * S, INK, 0.6);
    pen.hair([P(3.4, -6), P(3.4, 19)], 0.5 * S, INK, 0.6);
  });
  pen.stroke([...box, box[0]!], 1.2 * S, INK, 1, false);
  const lid = [P(-19.5, -13), P(19.5, -13), P(19.5, -5), P(-19.5, -5)];
  pen.fill(lid, PAPER_FILL, 1);
  pen.fill(lid, wrap, 0.9);
  pen.fill([P(-3.4, -13), P(3.4, -13), P(3.4, -5), P(-3.4, -5)], ribbon, 0.95);
  pen.stroke([...lid, lid[0]!], 1.2 * S, INK, 1, false);
  // The bow: two loops and a knot.
  for (const side of [-1, 1]) {
    const loop = qb(P(0, -13), P(side * 16, -30), P(side * 10, -13), 10).concat(qb(P(side * 10, -13), P(side * 5, -16), P(0, -13), 4).slice(1));
    pen.fill(loop, ribbon, 0.95);
    pen.stroke([...loop, loop[0]!], 0.9 * S, INK, 0.95, false);
    pen.hair([P(side * 1.5, -14), P(side * 8, -22)], 0.45 * S, INK, 0.6);
  }
  const knot = P(0, -14.5);
  pen.fill(ellipse(knot.x, knot.y, 2.6 * S, 2.2 * S, 10), ribbon, 1);
  pen.stroke(ellipse(knot.x, knot.y, 2.6 * S, 2.2 * S, 10).concat([pt(knot.x + 2.6 * S, knot.y)]), 0.8 * S, INK, 1, false);
  ctx.restore();
}
