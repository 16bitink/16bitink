import { inkLine } from '../bearanim/brush';
import { pt, spline, type Pt } from '../bearanim/geom';

/**
 * The Christmas things, drawn in code in the channel's pen-and-ink manner (flat washes, an ink outline with a little
 * boil, hatching in the shadows), in the bearanim palette family: the Santa hat (drawn in his head's frame), the snow
 * that sits on him, the gift box and its lid, the striped socks, the little fir tree. The ornament is in ornament.ts.
 */

const RED = '#c4342b';
const RED_LO = '#86201c';
const FUR_W = '#fbf7ee';
const FUR_SHADE = '#cfd5de';
const GOLD = '#e7b443';
const SNOW = '#ffffff';
const SNOW_LO = '#c9d7e6';

function poly(ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/** Parallel hatching strokes clipped to a shape, along direction `a`, every `gap` px. */
function hatch(ctx: CanvasRenderingContext2D, shape: readonly Pt[], a: number, gap: number, colour: string, alpha: number, w = 2): void {
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const reach = Math.hypot(x1 - x0, y1 - y0);
  ctx.save();
  poly(ctx, shape);
  ctx.clip();
  ctx.strokeStyle = colour;
  ctx.globalAlpha *= alpha;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  const d = pt(Math.cos(a), Math.sin(a));
  const n = pt(-d.y, d.x);
  for (let s = -reach / 2; s <= reach / 2; s += gap) {
    ctx.beginPath();
    ctx.moveTo(cx + n.x * s - d.x * reach, cy + n.y * s - d.y * reach);
    ctx.lineTo(cx + n.x * s + d.x * reach, cy + n.y * s + d.y * reach);
    ctx.stroke();
  }
  ctx.restore();
}

function filled(ctx: CanvasRenderingContext2D, shape: readonly Pt[], style: string | CanvasGradient): void {
  ctx.save();
  poly(ctx, shape);
  ctx.fillStyle = style;
  ctx.fill();
  ctx.restore();
}

/** A puffy fur (or snow) roll along a line: a band with scalloped edges. */
function puffyBand(line: readonly Pt[], half: number, seed: number): Pt[] {
  const top: Pt[] = [];
  const bottom: Pt[] = [];
  line.forEach((p, i) => {
    const q = line[Math.min(line.length - 1, i + 1)]!;
    const o = line[Math.max(0, i - 1)]!;
    const dx = q.x - o.x;
    const dy = q.y - o.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const bumpA = half * (1 + 0.14 * Math.sin(i * 1.9 + seed));
    const bumpB = half * (1 + 0.14 * Math.sin(i * 2.3 + seed + 1));
    top.push(pt(p.x - nx * bumpA, p.y - ny * bumpA));
    bottom.push(pt(p.x + nx * bumpB, p.y + ny * bumpB));
  });
  return [...top, ...bottom.reverse()];
}

// ------------------------------------------------------------------ the Santa hat

/** The hat in the head's frame (origin at the head's centre, y down, screen px). `swing` flops its tip (-1..1). */
export function drawHat(ctx: CanvasRenderingContext2D, boil: number, swing: number): void {
  const tip = pt(238 + 26 * swing, -388 + 12 * Math.abs(swing));
  const cone = spline([pt(-150, -176), pt(-118, -300), pt(-20, -420), pt(120, -452), tip, pt(196, -378), pt(150, -300), pt(170, -192)], 8);
  const shape = [...cone, pt(10, -200)];
  const g = ctx.createLinearGradient(-150, -440, 170, -180);
  g.addColorStop(0, '#d94a3c');
  g.addColorStop(0.55, RED);
  g.addColorStop(1, RED_LO);
  filled(ctx, shape, g);
  // the fold's shadow and hatching on the far side
  hatch(ctx, shape, -0.9, 13, '#5a1210', 0.35, 2.2);
  inkLine(ctx, [...shape, shape[0]!], 4.5, 1, boil);
  inkLine(ctx, spline([pt(40, -420), pt(110, -360), pt(150, -300)], 6), 2.6, 0.6, boil);
  // the white fur brim across his brow
  const brim = puffyBand(spline([pt(-182, -150), pt(-60, -196), pt(70, -204), pt(190, -170)], 6), 34, 2);
  filled(ctx, brim, FUR_W);
  hatch(ctx, brim, 0.9, 11, FUR_SHADE, 0.9, 2.4);
  inkLine(ctx, [...brim, brim[0]!], 4, 1, boil);
  // the pompom
  const pom = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const r = 44 * (1 + 0.1 * Math.sin(i * 3.1));
    return pt(tip.x + Math.cos(a) * r, tip.y + 18 + Math.sin(a) * r);
  });
  filled(ctx, pom, FUR_W);
  hatch(ctx, pom.map((p) => pt(p.x + 14, p.y + 14)), 0.8, 9, FUR_SHADE, 0.9, 2.2);
  inkLine(ctx, [...pom, pom[0]!], 4, 1, boil);
}

// ------------------------------------------------------------------ snow on him

/** The heap's mound on his head, in the head's frame: covers his crown and the hat's brim; the hat's tip pokes out. */
export function drawHeadSnow(ctx: CanvasRenderingContext2D, boil: number, k: number): void {
  if (k <= 0.01) return;
  ctx.save();
  // as it goes (the shake) it shrinks towards his crown rather than fading, so the hat never shows through it
  ctx.globalAlpha *= Math.min(1, k * 4);
  ctx.translate(0, -210);
  ctx.scale(Math.sqrt(k), k);
  ctx.translate(0, 210);
  const dome = spline([pt(-226, -112), pt(-236, -190), pt(-170, -290), pt(-60, -330), pt(60, -318), pt(150, -268), pt(214, -186), pt(226, -110),
    pt(170, -98), pt(150, -70), pt(118, -100), pt(40, -110), pt(-10, -86), pt(-40, -112), pt(-130, -104), pt(-160, -76), pt(-190, -108)], 6);
  const g = ctx.createLinearGradient(0, -330, 0, -80);
  g.addColorStop(0, SNOW);
  g.addColorStop(0.7, '#eef3f8');
  g.addColorStop(1, SNOW_LO);
  filled(ctx, dome, g);
  hatch(ctx, dome.map((p) => pt(p.x, p.y + 60)), 0.7, 14, '#9fb2c7', 0.5, 2);
  inkLine(ctx, [...dome, dome[0]!], 4, 1, boil);
  ctx.restore();
}

/** A lump of snow sitting on a joint (screen space), `w` wide. */
export function drawLump(ctx: CanvasRenderingContext2D, c: Pt, w: number, tilt: number, boil: number, k: number, seed: number): void {
  if (k <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, k * 4);
  ctx.translate(c.x, c.y);
  ctx.rotate(tilt);
  ctx.scale(Math.sqrt(k), k);
  const h = w * 0.5;
  const pts = Array.from({ length: 20 }, (_, i) => {
    const a = Math.PI + (i / 19) * Math.PI;
    const lump = 1 + 0.12 * Math.sin(i * 1.7 + seed);
    return pt(Math.cos(a) * (w / 2) * lump, Math.sin(a) * h * lump);
  });
  const drip = [pt(w / 2, 0), pt(w * 0.3, h * 0.22), pt(w * 0.12, h * 0.08), pt(-w * 0.1, h * 0.3), pt(-w * 0.3, h * 0.1), pt(-w / 2, 0)];
  const shape = [...pts, ...drip];
  const g = ctx.createLinearGradient(0, -h, 0, h * 0.3);
  g.addColorStop(0, SNOW);
  g.addColorStop(1, SNOW_LO);
  filled(ctx, shape, g);
  inkLine(ctx, [...shape, shape[0]!], 3.6, 1, boil);
  ctx.restore();
}

// ------------------------------------------------------------------ the gift and the socks

export interface Lid {
  readonly dx: number;
  readonly dy: number;
  readonly rot: number;
}

/** The lid with its bow, its bottom edge centred at (0, 0). */
function lidShape(ctx: CanvasRenderingContext2D, s: number, boil: number): void {
  const lh = s * 0.24;
  const top = [pt(-s * 0.56, -lh), pt(s * 0.56, -lh), pt(s * 0.56, 2), pt(-s * 0.56, 2)];
  filled(ctx, top, '#d4443a');
  filled(ctx, [pt(-s * 0.09, -lh), pt(s * 0.09, -lh), pt(s * 0.09, 2), pt(-s * 0.09, 2)], GOLD);
  inkLine(ctx, [...top, top[0]!], 3.6, 1, boil);
  for (const side of [-1, 1] as const) {
    const loop = spline([pt(0, -lh), pt(side * s * 0.26, -lh - s * 0.3), pt(side * s * 0.36, -lh - s * 0.08), pt(0, -lh)], 6);
    filled(ctx, loop, GOLD);
    inkLine(ctx, [...loop, loop[0]!], 3, 1, boil);
  }
  const knot = Array.from({ length: 10 }, (_, i) => pt(Math.cos((i / 10) * Math.PI * 2) * s * 0.07, -lh + Math.sin((i / 10) * Math.PI * 2) * s * 0.06));
  filled(ctx, knot, '#f2c65a');
  inkLine(ctx, [...knot, knot[0]!], 2.6, 1, boil);
}

/** The lid alone, flying off: its bottom edge's centre at (x, y). */
export function drawLid(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  lidShape(ctx, s, boil);
  ctx.restore();
}

/** The little gift box, its base centred at (x, y), `s` wide; the lid on top, or off at `lid`. */
export function drawGift(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number, lid: Lid | null, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const h = s * 0.8;
  const body = [pt(-s / 2, -h), pt(s / 2, -h), pt(s / 2, 0), pt(-s / 2, 0)];
  filled(ctx, body, RED);
  hatch(ctx, [pt(s * 0.15, -h), pt(s / 2, -h), pt(s / 2, 0), pt(s * 0.15, 0)], -1, 8, RED_LO, 0.7, 2);
  filled(ctx, [pt(-s * 0.09, -h), pt(s * 0.09, -h), pt(s * 0.09, 0), pt(-s * 0.09, 0)], GOLD);
  if (!lid) {
    // open: the dark inside showing at the top
    filled(ctx, [pt(-s / 2 + 5, -h), pt(s / 2 - 5, -h), pt(s / 2 - 12, -h + 12), pt(-s / 2 + 12, -h + 12)], '#3a0e0c');
  }
  inkLine(ctx, [...body, body[0]!], 3.6, 1, boil);
  inkLine(ctx, [pt(-s * 0.09, -h), pt(-s * 0.09, 0)], 2, 0.7, boil);
  inkLine(ctx, [pt(s * 0.09, -h), pt(s * 0.09, 0)], 2, 0.7, boil);
  ctx.translate(0, -h);
  if (lid) {
    ctx.translate(lid.dx, lid.dy);
    ctx.rotate(lid.rot);
    lidShape(ctx, s, boil);
  }
  ctx.restore();
}

const SOCK_GREEN = '#3f7a4a';

/** Points round an arc about c, radius r, from angle a0 to a1. */
function arc(c: Pt, r: number, a0: number, a1: number, n = 8): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return pt(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r);
  });
}

/** A sock's measures from its leg length: leg width, foot height, how far the foot reaches past the leg. */
const sockSize = (len: number): { readonly w: number; readonly h: number; readonly reach: number } => ({ w: len * 0.4, h: len * 0.36, reach: len * 0.42 });

/**
 * One sock as a single outline, hanging from the middle of its cuff at (0,0) with the toe to the right:
 * cuff, a straight leg, a rounded heel, the sole, a rounded toe and the top of the foot back to the front of the leg.
 */
function sockOutline(len: number): Pt[] {
  const { w, h, reach } = sockSize(len);
  const heelR = h * 0.62;
  const toeX = w / 2 + reach;
  return [
    pt(-w / 2, 0), pt(w / 2, 0),
    pt(w / 2, len),
    pt(toeX - h / 2, len),
    ...arc(pt(toeX - h / 2, len + h / 2), h / 2, -Math.PI / 2, Math.PI / 2, 10),
    pt(-w / 2 + heelR, len + h),
    ...arc(pt(-w / 2 + heelR, len + h - heelR), heelR, Math.PI / 2, Math.PI, 8),
    pt(-w / 2, len * 0.5),
  ];
}

/** One striped sock: white with red stripes, a green cuff band, heel and toe, all inside the one ink outline. */
function sock(ctx: CanvasRenderingContext2D, len: number, boil: number): void {
  const { w, h, reach } = sockSize(len);
  const shape = sockOutline(len);
  const toeX = w / 2 + reach;
  filled(ctx, shape, '#fbf5ea');
  ctx.save();
  poly(ctx, shape);
  ctx.clip();
  // stripes round the leg, then round the foot (upright, as it bends)
  ctx.fillStyle = RED;
  for (let y = w * 0.46; y < len - w * 0.1; y += w * 0.42) ctx.fillRect(-w, y, w * 2, w * 0.2);
  for (let x = w * 0.62; x < toeX - h * 0.55; x += w * 0.42) ctx.fillRect(x, len - 4, w * 0.2, h + 8);
  // the green cuff, heel and toe
  ctx.fillStyle = SOCK_GREEN;
  ctx.fillRect(-w, -2, w * 2, w * 0.3);
  ctx.beginPath();
  ctx.arc(-w / 2, len + h, h * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(toeX, len + h / 2, h * 0.62, 0, Math.PI * 2);
  ctx.fill();
  // a soft shade down the back of the leg
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, 'rgba(60,40,40,0.18)');
  g.addColorStop(0.4, 'rgba(60,40,40,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-w, -2, w * 2, len + h + 4);
  ctx.restore();
  inkLine(ctx, [pt(-w / 2, w * 0.3), pt(w / 2, w * 0.3)], 1.8, 0.7, boil);
  inkLine(ctx, [...shape, shape[0]!], 3, 1, boil);
}

/**
 * The matching pair of striped socks hanging side by side from his paw, the cuffs' middle at (x, y), both toes the
 * same way; the back one a little lower. Rigid: `swing` turns the pair as one.
 */
export function drawSocks(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, swing: number, boil: number): void {
  const w = sockSize(size).w;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swing);
  ctx.save();
  ctx.translate(w * 0.42, size * 0.1);
  sock(ctx, size, boil + 3);
  ctx.restore();
  ctx.save();
  ctx.translate(-w * 0.42, 0);
  sock(ctx, size, boil);
  ctx.restore();
  ctx.restore();
}

// ------------------------------------------------------------------ the little tree

const TIERS = 5;
/** A tier's half width at height v (0 top .. 1 bottom). */
const tierHalf = (v: number, w: number): number => (w / 2) * (0.22 + 0.78 * v);

/** The little fir: five drooping tiers with snow on their edges, red and blue baubles, a gold star; base at (x, base). */
export function drawTree(ctx: CanvasRenderingContext2D, x: number, base: number, h: number, scale: number, boil: number, wide = 0.62): void {
  if (scale <= 0.01) return;
  const w = h * wide;
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(scale, scale);
  // the trunk and the snow round its foot
  const trunk = [pt(-16, -h * 0.14), pt(16, -h * 0.14), pt(18, 0), pt(-18, 0)];
  filled(ctx, trunk, '#6b4224');
  inkLine(ctx, [...trunk, trunk[0]!], 3.4, 1, boil);
  const top = -h;
  const body = h * 0.86;
  for (let i = 0; i < TIERS; i++) {
    const v0 = i / TIERS;
    const v1 = (i + 1) / TIERS;
    const y0 = top + body * v0 * 0.92;
    const y1 = top + body * v1;
    const hw = tierHalf(v1, w);
    const tier = [pt(0, y0 - 6), ...spline([pt(hw * 0.4, y0 + (y1 - y0) * 0.4), pt(hw, y1)], 4), ...spline([pt(hw * 0.55, y1 + 10), pt(0, y1 + 4), pt(-hw * 0.55, y1 + 10)], 5), ...spline([pt(-hw, y1), pt(-hw * 0.4, y0 + (y1 - y0) * 0.4)], 4)];
    const g = ctx.createLinearGradient(-hw, y0, hw, y1);
    g.addColorStop(0, '#3f7451');
    g.addColorStop(1, '#1f4430');
    filled(ctx, tier, g);
    hatch(ctx, tier.map((p) => pt(p.x + hw * 0.45, p.y)), -1.1, 10, '#0e2416', 0.45, 2);
    inkLine(ctx, [...tier, tier[0]!], 3.4, 1, boil + i);
    // snow along the tier's edge
    const snow = puffyBand(spline([pt(-hw * 0.95, y1 - 2), pt(-hw * 0.4, y1 + 9), pt(hw * 0.4, y1 + 9), pt(hw * 0.95, y1 - 2)], 5), 7, i);
    filled(ctx, snow, SNOW);
    inkLine(ctx, [...snow, snow[0]!], 2.2, 0.8, boil + i);
    // two baubles on this tier
    for (const [u, colour] of [[-0.55, i % 2 ? '#3c6fb4' : RED], [0.3, i % 2 ? RED : '#3c6fb4']] as const) {
      if (i === 0) continue;
      const bx = hw * u;
      const by = y1 - 6;
      ctx.save();
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(bx, by, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(bx - 3.5, by - 3.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      inkLine(ctx, Array.from({ length: 13 }, (_, k) => pt(bx + Math.cos((k / 12) * Math.PI * 2) * 11, by + Math.sin((k / 12) * Math.PI * 2) * 11)), 2.4, 1, boil);
    }
  }
  // the star
  const starPts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 30 : 13;
    return pt(Math.cos(a) * r, top - 14 + Math.sin(a) * r);
  });
  filled(ctx, starPts, '#f5cc52');
  inkLine(ctx, [...starPts, starPts[0]!], 3.2, 1, boil);
  ctx.restore();
}

/** Where on the tree (screen) a tier's edge is at height `y`: used to hang the ornament from a branch. */
export const treeHalfAt = (h: number, base: number, y: number): number => {
  const top = base - h;
  const v = Math.max(0, Math.min(1, (y - top) / (h * 0.86)));
  return tierHalf(v, h * 0.62);
};
