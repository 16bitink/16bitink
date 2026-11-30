import { baked } from '../canvasCache';
import { PART_WASH, SHINE } from '../palette';
import { ellipse, INK, makeCanvas, Pen, type Pt } from '../pen';

/**
 * Chapter 2 (Tide Pool) things drawn with the Pen, on the specimens plate's
 * bar: sand grains as quartz boulders (facets, stipple, a soft shadow),
 * diatoms (glass boxes with dotted striae and golden chloroplasts; cracked,
 * the two halves of the frustule fall open), shell markers with a number,
 * the alert mark over a hunter a flash revealed, and charge speed lines.
 */
export const ROCK = { px: 256, r: 104, variants: 3, frames: 3 } as const;
export const DIATOM = { px: 192, r: 80, variants: 2, frames: 3 } as const;
export const MARKER = { px: 160, r: 64, count: 8 } as const;

export const rockKey = (kind: string, v: number, f: number): string => `ch2-rock-${kind === 'ice' ? 'ice' : 'sand'}-${v % ROCK.variants}-${f}`;
export const ROCK_SHADOW_KEY = 'ch2-rock-shadow';
export const diatomKey = (v: number, cracked: boolean, f: number): string => `ch2-diatom-${v % DIATOM.variants}-${cracked ? 'open' : 'shut'}-${f}`;
export const markerKey = (n: number): string => `ch2-marker-${Math.max(1, Math.min(MARKER.count, n))}`;
export const MARKER_TICK_KEY = 'ch2-marker-tick';
export const ALERT_KEY = 'ch2-alert';
export const SPEED_KEY = 'ch2-speed';

const QUARTZ = { wash: '#e4d2a2', deep: '#a3854a', facet: '#f6ecd0', cool: '#c3d8d4' };
const ICE = { wash: '#e3f0f6', deep: '#6f93ad', facet: '#ffffff', cool: '#bcd6e6' };
const GLASS = '#e4f1ee';
const GOLDEN = { wash: '#cfa64a', deep: '#86621c' };

function hash(n: number): () => number {
  let h = (n * 2654435761) >>> 0;
  return () => {
    h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    return (h % 10000) / 10000;
  };
}

/** Corner-cutting smoothing of a closed polygon. */
function smooth(pts: readonly Pt[], passes = 2): Pt[] {
  let p = [...pts];
  for (let k = 0; k < passes; k++) {
    const out: Pt[] = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length]!;
      out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    });
    p = out;
  }
  return p;
}

/** A sand grain: a subangular quartz boulder lit from the top left (a flat top face, bevelled sides, stipple shading). */
export function rockCanvas(kind: string, v: number, f: number): HTMLCanvasElement {
  return baked(rockKey(kind, v, f), ROCK.px, ROCK.px, (ctx) => {
    const col = kind === 'ice' ? ICE : QUARTZ;
    const rnd = hash(911 + v * 37);
    const c = ROCK.px / 2;
    const n = 7 + (v % 3);
    const corners: Pt[] = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.5;
      const k = ROCK.r * (0.78 + rnd() * 0.22);
      return { x: c + Math.cos(a) * k * (1.06 - (v % 3) * 0.05), y: c + Math.sin(a) * k * (0.86 + (v % 2) * 0.08) };
    });
    const shape = smooth(corners, 1);
    const pen = new Pen(ctx, 4100 + v * 131 + f * 977, 0.7);
    pen.fill(shape, col.wash, 1);
    // the top face: a smaller irregular polygon shifted towards the lamp
    const top: Pt[] = corners.map((p, i) => {
      const k = 0.5 + rnd() * 0.16 + (i % 2) * 0.05;
      return { x: c - ROCK.r * 0.14 + (p.x - c) * k, y: c - ROCK.r * 0.16 + (p.y - c) * k };
    });
    // bevels: quads between the top face and the rim, lit or shaded by where they face
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const quad = [top[i]!, corners[i]!, corners[j]!, top[j]!];
      const mid = Math.atan2((corners[i]!.y + corners[j]!.y) / 2 - c, (corners[i]!.x + corners[j]!.x) / 2 - c);
      const lit = Math.cos(mid + Math.PI * 0.75);
      if (lit > 0.3) pen.fill(quad, col.facet, 0.6 * lit);
      else if (lit < -0.2) pen.fill(quad, col.deep, 0.3 * -lit);
      else pen.fill(quad, col.cool, 0.28);
    }
    const topSmooth = smooth(top, 1);
    pen.fill(topSmooth, col.facet, 0.3);
    // stipple: dense on the shadow side, a little on the bevels' feet
    pen.stipple(shape, 1100, (x, y) => Math.max(0.02, Math.min(0.92, ((x - c) + (y - c)) / (ROCK.r * 1.5) + 0.28)), 0.85, col.deep);
    pen.stipple(shape, 220, (x, y) => (((x - c) + (y - c)) > ROCK.r * 0.55 ? 0.75 : 0), 1.0, INK);
    // the facet edges, as fine pen lines
    pen.clipped(shape, () => {
      pen.hair([...topSmooth, topSmooth[0]!], 1.2, col.deep, 0.7);
      for (let i = 0; i < n; i += 1) if (i % 2 === 0 || rnd() > 0.5) pen.hair([top[i]!, corners[i]!], 1, col.deep, 0.55);
      // a hairline fracture
      const a = rnd() * Math.PI * 2;
      pen.hair([{ x: c + Math.cos(a) * 12, y: c + Math.sin(a) * 10 }, { x: c + Math.cos(a + 0.2) * 44, y: c + Math.sin(a + 0.2) * 38 }, { x: c + Math.cos(a) * 70, y: c + Math.sin(a) * 62 }], 1, INK, 0.45);
    });
    // shine on the lit edge of the top face
    pen.hair(topSmooth.slice(Math.floor(topSmooth.length * 0.45), Math.floor(topSmooth.length * 0.7)), 3, SHINE, 0.9);
    pen.dot(c - ROCK.r * 0.42, c - ROCK.r * 0.38, 3.2, SHINE, 0.95);
    pen.closed(shape, 3.2, INK);
  });
}

/** The grain's soft shadow on the glass (a blurred ellipse, drawn under it). */
export function rockShadowCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(ROCK.px, ROCK.px);
  const h = ROCK.px / 2;
  const g = ctx.createRadialGradient(h, h, ROCK.r * 0.5, h, h, h);
  g.addColorStop(0, 'rgba(30, 40, 46, 0.34)');
  g.addColorStop(0.7, 'rgba(30, 40, 46, 0.12)');
  g.addColorStop(1, 'rgba(30, 40, 46, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ROCK.px, ROCK.px);
  return canvas;
}

/** Rows of fine dots (a diatom's striae) between two points. */
function dotRow(pen: Pen, a: Pt, b: Pt, n: number, r: number): void {
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    pen.dot(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, r, INK, 0.55);
  }
}

function pennate(pen: Pen, c: number): Pt[] {
  const L = DIATOM.r;
  const W = DIATOM.r * 0.42;
  const outline: Pt[] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    // a box with rounded ends (superellipse)
    const cx = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.45;
    const cy = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.45;
    outline.push({ x: c + cx * L, y: c + cy * W });
  }
  pen.fill(outline, GLASS, 0.85);
  // golden chloroplast plates
  pen.fill(ellipse(c - L * 0.36, c, L * 0.4, W * 0.62, 20), GOLDEN.wash, 0.6);
  pen.fill(ellipse(c + L * 0.36, c, L * 0.4, W * 0.62, 20), GOLDEN.wash, 0.6);
  pen.stipple(ellipse(c, c, L * 0.8, W * 0.6, 24), 140, () => 0.6, 0.7, GOLDEN.deep);
  // girdle bands
  pen.hair([{ x: c - L * 0.86, y: c - W * 0.78 }, { x: c + L * 0.86, y: c - W * 0.78 }], 1.2, INK, 0.7);
  pen.hair([{ x: c - L * 0.86, y: c + W * 0.78 }, { x: c + L * 0.86, y: c + W * 0.78 }], 1.2, INK, 0.7);
  // striae: transverse rows of dots
  for (let i = -7; i <= 7; i++) {
    const x = c + (i / 7.6) * L * 0.92;
    dotRow(pen, { x, y: c - W * 0.92 }, { x, y: c - W * 0.62 }, 3, 0.9);
    dotRow(pen, { x, y: c + W * 0.62 }, { x, y: c + W * 0.92 }, 3, 0.9);
  }
  // central nodule and raphe
  pen.hair([{ x: c - L * 0.8, y: c }, { x: c - 5, y: c }], 1, INK, 0.6);
  pen.hair([{ x: c + 5, y: c }, { x: c + L * 0.8, y: c }], 1, INK, 0.6);
  pen.circle(c, c, 4, 1.2);
  pen.hair(ellipse(c - L * 0.3, c - W * 0.35, L * 0.45, W * 0.2, 12).slice(7, 11), 2.4, SHINE, 0.95);
  pen.closed(outline, 2.6, INK);
  pen.closed(outline.map((p) => ({ x: c + (p.x - c) * 0.93, y: c + (p.y - c) * 0.86 })), 1, INK);
  return outline;
}

function centric(pen: Pen, c: number): Pt[] {
  const R = DIATOM.r * 0.78;
  const outline = ellipse(c, c, R, R, 48);
  pen.fill(outline, GLASS, 0.85);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26 + 0.3;
    pen.fill(ellipse(c + Math.cos(a) * R * 0.45, c + Math.sin(a) * R * 0.45, R * 0.24, R * 0.18, 14), GOLDEN.wash, 0.55);
  }
  // radial striae
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    dotRow(pen, { x: c + Math.cos(a) * R * 0.3, y: c + Math.sin(a) * R * 0.3 }, { x: c + Math.cos(a) * R * 0.9, y: c + Math.sin(a) * R * 0.9 }, 5, 0.85);
  }
  pen.circle(c, c, R * 0.26, 1.2);
  pen.circle(c, c, R * 0.92, 1);
  pen.fill(ellipse(c, c, R * 0.12, R * 0.12, 12), GOLDEN.deep, 0.5);
  pen.hair(ellipse(c - R * 0.2, c - R * 0.25, R * 0.55, R * 0.45, 16).slice(9, 14), 2.4, SHINE, 0.95);
  pen.closed(outline, 2.6, INK);
  return outline;
}

/** A diatom, whole or cracked open by jaws (the two valves fall apart, golden cytoplasm between). */
export function diatomCanvas(v: number, cracked: boolean, f: number): HTMLCanvasElement {
  return baked(diatomKey(v, cracked, f), DIATOM.px, DIATOM.px, (ctx) => {
    const c = DIATOM.px / 2;
    const seed = 5200 + (v % DIATOM.variants) * 71 + f * 977;
    if (!cracked) {
      const pen = new Pen(ctx, seed, 0.45);
      if (v % DIATOM.variants === 0) pennate(pen, c);
      else centric(pen, c);
      return;
    }
    const { canvas: whole, ctx: wctx } = makeCanvas(DIATOM.px, DIATOM.px);
    const wpen = new Pen(wctx, seed, 0.45);
    if (v % DIATOM.variants === 0) pennate(wpen, c);
    else centric(wpen, c);
    const pen = new Pen(ctx, seed + 3, 0.6);
    // spilled cytoplasm in the gap
    pen.fill(ellipse(c + 4, c + 2, DIATOM.r * 0.45, DIATOM.r * 0.2, 18), GOLDEN.wash, 0.7);
    pen.stipple(ellipse(c + 4, c + 2, DIATOM.r * 0.45, DIATOM.r * 0.2, 18), 60, () => 0.7, 0.8, GOLDEN.deep);
    for (const [sign, rot] of [[-1, -0.16], [1, 0.12]] as const) {
      ctx.save();
      ctx.translate(c, c + sign * DIATOM.r * 0.2);
      ctx.rotate(rot);
      ctx.beginPath();
      // jagged break line along the middle
      ctx.moveTo(-c, 0);
      for (let x = -c; x <= c; x += 12) ctx.lineTo(x, ((x / 12) % 2 ? 3 : -3) * sign);
      ctx.lineTo(c, sign * c);
      ctx.lineTo(-c, sign * c);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(whole, -c, -c);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-DIATOM.r, 0);
      for (let x = -DIATOM.r; x <= DIATOM.r; x += 12) ctx.lineTo(x, ((x / 12) % 2 ? 3 : -3) * sign);
      ctx.stroke();
      ctx.restore();
    }
    pen.dot(c - 20, c - 2, 2.5, PART_WASH.gold.wash);
    pen.dot(c + 26, c + 5, 2, PART_WASH.gold.wash);
  });
}

/** A scallop shell seen from above, its number in a cream medallion. */
export function markerCanvas(n: number): HTMLCanvasElement {
  return baked(markerKey(n), MARKER.px, MARKER.px, (ctx) => {
    const pen = new Pen(ctx, 6100 + n * 13, 0.5);
    const c = MARKER.px / 2;
    const R = MARKER.r;
    const hinge = { x: c, y: c + R * 0.8 };
    // fan: scalloped rim from left to right
    const rim: Pt[] = [];
    const ribs = 11;
    for (let i = 0; i <= ribs * 6; i++) {
      const u = i / (ribs * 6);
      const a = Math.PI * (1.08 + u * 0.84);
      const k = R * (1.02 + 0.05 * Math.cos(u * ribs * Math.PI * 2));
      rim.push({ x: hinge.x + Math.cos(a) * k * 1.05, y: hinge.y + Math.sin(a) * k * 1.42 });
    }
    const ears: Pt[] = [{ x: c - R * 0.42, y: c + R * 0.62 }, { x: c - R * 0.42, y: c + R * 0.94 }, { x: c + R * 0.42, y: c + R * 0.94 }, { x: c + R * 0.42, y: c + R * 0.62 }];
    const shell = [...rim, ...ears.slice(2), hinge, ...ears.slice(0, 2)];
    pen.fill(shell, '#efd2bf', 1);
    pen.fill(shell, PART_WASH.flesh.wash, 0.45);
    for (let i = 0; i < ribs; i++) {
      const u = (i + 0.5) / ribs;
      const a = Math.PI * (1.08 + u * 0.84);
      pen.hair([hinge, { x: hinge.x + Math.cos(a) * R * 1.0, y: hinge.y + Math.sin(a) * R * 1.38 }], 1.3, PART_WASH.flesh.deep, 0.7);
    }
    pen.hatch(shell, 5, 0.7, 0.7, { alpha: 0.25, color: PART_WASH.flesh.deep, onlyBelow: c + R * 0.2 });
    pen.closed(shell, 2.6, INK);
    // the medallion and its number
    const m = ellipse(c, c + R * 0.05, R * 0.42, R * 0.42, 28);
    pen.fill(m, '#fbf4e2', 1);
    pen.closed(m, 2, INK);
    ctx.fillStyle = INK;
    ctx.font = `italic 700 ${Math.round(R * 0.6)}px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n), c, c + R * 0.08);
  });
}

/** An ink tick with a green wash: a marker reached. */
export function tickCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(96, 96);
  const pen = new Pen(ctx, 77, 0.4);
  const pts = [{ x: 18, y: 52 }, { x: 40, y: 74 }, { x: 80, y: 22 }];
  pen.stroke(pts, 14, PART_WASH.plant.wash, 0.95, false);
  pen.stroke(pts, 4.5, INK, 1);
  return canvas;
}

/** A small red-washed "!" (a hunter a flash has shown you). */
export function alertCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(64, 96);
  const pen = new Pen(ctx, 79, 0.4);
  const drop: Pt[] = [{ x: 24, y: 10 }, { x: 42, y: 10 }, { x: 36, y: 62 }, { x: 30, y: 62 }];
  pen.fill(drop, PART_WASH.pigment.wash, 0.95);
  pen.closed(drop, 2.6);
  const dot = ellipse(33, 80, 7, 7, 14);
  pen.fill(dot, PART_WASH.pigment.wash, 0.95);
  pen.closed(dot, 2.4);
  return canvas;
}

/** Three ink dashes trailing a charging cell (drawn pointing -x from the origin at the right). */
export function speedCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(160, 80);
  const pen = new Pen(ctx, 81, 0.5);
  for (const [y, len, w] of [[18, 110, 2.6], [40, 150, 3.2], [62, 96, 2.4]] as const) {
    pen.stroke([{ x: 156, y }, { x: 156 - len, y: y + 1 }], w, INK, 0.8, false);
  }
  return canvas;
}

export const MOTE_KEY = 'ch2-mote';
export const MOTE_PX = 64;

/** A drift line in the current: a short tapering pen stroke with a bead at its head (drawn pointing +x). */
export function moteCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(MOTE_PX, 20);
  const pen = new Pen(ctx, 83, 0.25);
  const pts = Array.from({ length: 9 }, (_, i) => ({ x: 4 + i * 6.5, y: 10 + Math.sin(i * 0.8) * 2 }));
  pen.stroke(pts, 1.6, '#2f5d68', 0.75, false);
  pen.dot(58, 10 + Math.sin(7 * 0.8) * 2, 2.4, '#2f5d68', 0.85);
  return canvas;
}
