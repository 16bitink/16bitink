import { PAPER_FILL } from '../../../../src/art/fish/kit';
import { INK, makeCanvas, Pen, type Pt } from '../../../../src/art/pen';
import { BOIL_FPS, BOIL_FRAMES } from '../../../../src/art/textures';
import { createRng, type Rng } from '../../../../src/logic/rng';
import { spline } from '../../kraken/whale';
import {
  blit, type Box, type Brush, type Bucket, bucketFor, columnWash, contour, dab, edgeAt, fadeRoot, frames, lazily, path, px, screenScale, shade, softLine,
  type Stops, taper, turn,
} from '../../seal/art/paint';
import type { EyeSpec } from '../../sharksize/art/painted';
import { drawEye } from '../../sharksize/art/paintedHead';
import type { Build, RawWhale } from './contract';
import type { WhaleId } from './ids';

/**
 * The shared brushwork for the small toothed whales this video paints new
 * (vaquita, bottlenose, beluga, narwhal, long-finned pilot whale), in the
 * manner of ../../foodchain/art/orca.ts and ../../sharksize/art/painted.ts: a
 * species gives its outline, fins, countershading and markings, and this
 * paints and bakes it. Paper under a wash laid a little off the outline, the
 * colour laid column by column so it follows the body round, the light from
 * above caught on the back in broken dry-brush strokes, the lower flank
 * hatched into shadow, skin texture (scars, mottling), thin interior ink and
 * a firm outline. The body (with the dorsal fin and the flukes) is baked once
 * per line-boil frame and drawn in columns so the flukes beat up and down;
 * the near flipper is baked apart and paddles at its root; the lower jaw is
 * the body's own paint cut along the mouth and swung open about the corner of
 * the mouth over a live mouth (gums, tongue, small teeth). The eye is live, a
 * real eye with a lid and a catchlight.
 *
 * Units: snout to the right (+x) at about x = 160, belly down (+y), about 310
 * long. fitWhale (contract.ts) measures the drawing, so the exact length
 * doesn't matter.
 */

export interface Flipper {
  /** Its outline in its own frame: the root at the origin, the tip out along +x. */
  readonly shape: readonly Pt[];
  /** Where the root sits on the body, and the flipper's angle there (radians, 0 = pointing forward). */
  readonly root: Pt;
  readonly angle: number;
}

export interface Dorsal {
  /** The fin's edge from its front foot over the tip to its back foot (both on the back). */
  readonly fin: readonly Pt[];
  readonly foot0: number;
  readonly foot1: number;
}

export interface Body {
  readonly topAt: (x: number) => number;
  readonly bottomAt: (x: number) => number;
  /** A line along the body at `v` of the way down (0 the back, 1 the belly). */
  readonly along: (v: number, x0: number, x1: number, step?: number) => Pt[];
  readonly outline: readonly Pt[];
  readonly topline: readonly Pt[];
}

export interface Ink {
  /** Light caught on the back. */
  readonly sheen: string;
  /** Shadow hatching. */
  readonly dark: string;
  /** The cool reflected light under the belly. */
  readonly cool: string;
  /** Fins and flukes: lit edge, base, shadow. */
  readonly fin: readonly [string, string, string];
  /** Scars and rake marks, and how many. */
  readonly scar: string;
  readonly scars: number;
  /** How strongly the lower flank is hatched (0..1). */
  readonly hatch: number;
  /** How many soft mottling dabs where the dark meets the pale (default 40). */
  readonly mottle?: number;
}

export interface Spec {
  readonly id: WhaleId;
  readonly name: string;
  readonly seed: number;
  readonly build: Build;
  readonly mouth: RawWhale['mouth'];
  /** Nose to tail stock, the top and the bottom edge (no fins), splined. */
  readonly back: readonly Pt[];
  readonly belly: readonly Pt[];
  /** The body's paint fades into the flukes behind here. */
  readonly stock: number;
  /** The flukes' outline (closed), seen a little from above: upper lobe raised, lower dropped. */
  readonly flukes: readonly Pt[];
  readonly dorsal?: Dorsal;
  readonly flipper: Flipper;
  /** The upper lip, front to the corner of the mouth; the jaw hangs under it. */
  readonly mouthLine: readonly Pt[];
  readonly jawMax: number;
  readonly teeth?: { readonly n: number; readonly size: number };
  readonly eye: EyeSpec;
  /** The blowhole's x (a crescent on top of the head). */
  readonly blowhole: number;
  /** The column wash, top (0) to belly (1), at x. */
  readonly stops: (x: number) => Stops;
  readonly ink: Ink;
  /** Markings over the wash, clipped to the body (placement from `rng`, the same every frame). */
  readonly decorate?: (k: Brush, b: Body, rng: Rng) => void;
  /** Ink over everything on the body sprite, unclipped (creases, the lip line's shading). */
  readonly over?: (k: Brush, b: Body) => void;
  /** Markings on the flipper, in its own frame, clipped to it. */
  readonly decorateFlipper?: (k: Brush) => void;
}

export const boilOf = (t: number): number => ((Math.floor(t * BOIL_FPS) % BOIL_FRAMES) + BOIL_FRAMES) % BOIL_FRAMES;

/** A smoothed open line through control points. */
export const line = (pts: readonly Pt[], steps = 6): Pt[] => spline([...pts], steps);

/**
 * Flukes seen a little from above, the insertion at x0 between y = -h and +h:
 * each lobe swept back to its tip `len` behind, `span` up (upper) or down
 * (lower, a touch smaller), a notch between. `convex` bulges the trailing
 * edge back (the narwhal's "backwards" flukes).
 */
export function flukeLoop(x0: number, h: number, len: number, span: number, convex = 0): Pt[] {
  // A swept wing of a lobe: the leading edge curving back from the stock, a short chord, the trailing edge running in to the notch.
  const lobe = (dir: number, sp: number): Pt[] => [
    { x: x0, y: dir * h },
    { x: x0 - len * 0.32, y: dir * (h + sp * 0.22) },
    { x: x0 - len * 0.62, y: dir * sp * 0.6 },
    { x: x0 - len * 0.86, y: dir * sp * 0.9 },
    { x: x0 - len, y: dir * sp },
    { x: x0 - len * (0.95 + convex * 0.06), y: dir * sp * 0.74 },
    { x: x0 - len * (0.84 + convex * 0.1), y: dir * sp * 0.42 },
    { x: x0 - len * 0.72, y: dir * sp * 0.14 },
    { x: x0 - len * 0.68, y: 0 },
  ];
  const up = line(lobe(-1, span), 4);
  const down = line(lobe(1, span * 0.9), 4).reverse();
  return [...up, ...down.slice(1)];
}

/** An ellipse as points (for marks). */
export function oval(cx: number, cy: number, rx: number, ry: number, a = 0, n = 20): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const u = (i / n) * Math.PI * 2;
    return turn({ x: cx + Math.cos(u) * rx, y: cy + Math.sin(u) * ry }, { x: cx, y: cy }, a);
  });
}

// ---------------------------------------------------------------- painting

function bodyOf(s: Spec): Body {
  const topAt = (x: number): number => edgeAt(s.back, x);
  const bottomAt = (x: number): number => edgeAt(s.belly, x);
  const d = s.dorsal;
  const topline = d ? [...s.back.filter((p) => p.x > d.foot0), ...d.fin, ...s.back.filter((p) => p.x < d.foot1)] : [...s.back];
  return {
    topAt, bottomAt,
    along: (v, x0, x1, step = 4) => contour(topAt, bottomAt, v, x0, x1, step),
    outline: [...topline, ...[...s.belly].reverse().slice(1, -1)],
    topline,
  };
}

function boundsOf(pts: readonly Pt[], m: number): Box {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return { x0: Math.min(...xs) - m, x1: Math.max(...xs) + m, y0: Math.min(...ys) - m, y1: Math.max(...ys) + m };
}

function paintFlukes(k: Brush, s: Spec): void {
  const { pen, ctx } = k;
  const [lit, base, dark] = s.ink.fin;
  const f = s.flukes;
  const b = boundsOf(f, 0);
  pen.fill(f, PAPER_FILL, 1);
  pen.clipped(f, () => {
    ctx.save();
    ctx.translate(px(k, 0.8), px(k, 0.8));
    shade(ctx, f, b.y0, b.y1, [[0, lit], [0.45, base], [1, dark]]);
    ctx.restore();
    // Rays fanning from the insertion to each lobe's trailing edge, light on the upper lobe, shade on the lower.
    const root = { x: b.x1 - 4, y: 0 };
    for (let i = 0; i < 10; i++) {
      const u = i / 9;
      for (const dir of [-1, 1]) {
        const to = { x: b.x0 + (b.x1 - b.x0) * (0.05 + 0.3 * u), y: dir * (b.y1 - b.y0) * 0.5 * (0.15 + 0.8 * u) };
        pen.hair([root, { x: (root.x + to.x) / 2, y: (root.y + to.y) / 2 + dir * 2 }, to], px(k, 0.7), dir < 0 ? s.ink.sheen : s.ink.dark, dir < 0 ? 0.22 : 0.3);
      }
    }
    softLine(ctx, f.slice(0, Math.floor(f.length * 0.2)), 3, s.ink.sheen, 0.3);
  });
  pen.stroke(f, px(k, 1.6), INK, 1, true);
}

/** Scars and rake marks: twos and threes of thin parallel lines, never the same place twice. */
function paintScars(k: Brush, s: Spec, b: Body, rng: Rng): void {
  const { pen } = k;
  const head = s.back[0]!.x - 24;
  for (let i = 0; i < s.ink.scars; i++) {
    const x = s.stock + 26 + rng() * (head - s.stock - 30);
    const v = 0.12 + rng() * 0.62;
    const y = b.topAt(x) + (b.bottomAt(x) - b.topAt(x)) * v;
    const a = (rng() - 0.5) * 0.9 + (rng() < 0.3 ? 1.2 : 0);
    const n = 1 + Math.floor(rng() * 3);
    const len = 5 + rng() * 14;
    const gap = 1.3 + rng() * 1.2;
    // Small sprites thicken every line: keep the scars from turning into blotches there.
    const alpha = (0.25 + rng() * 0.35) * Math.min(1, k.res / 2.4);
    for (let j = 0; j < n; j++) {
      const o = { x: x - Math.sin(a) * gap * j, y: y + Math.cos(a) * gap * j };
      const bend = (rng() - 0.5) * 2;
      const pts = [
        { x: o.x - Math.cos(a) * len * 0.5, y: o.y - Math.sin(a) * len * 0.5 },
        { x: o.x - Math.sin(a) * bend, y: o.y + Math.cos(a) * bend },
        { x: o.x + Math.cos(a) * len * 0.5, y: o.y + Math.sin(a) * len * 0.5 },
      ];
      pen.hair(pts, px(k, 0.6 + rng() * 0.4), s.ink.scar, alpha);
    }
  }
}

function paintDorsal(k: Brush, s: Spec, b: Body): void {
  const d = s.dorsal;
  if (!d) return;
  const { pen, ctx } = k;
  const apex = d.fin.reduce((a, p) => (p.y < a.y ? p : a));
  // The fin down to the back (following it, so its shading leaves no seam across the body).
  const shape = [...d.fin, ...b.along(0.004, d.foot1, d.foot0, 2)];
  pen.clipped(shape, () => {
    // The fin turns from the light along its leading edge into shade at its trailing edge.
    const g = ctx.createLinearGradient(d.foot0, 0, d.foot1, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.12)');
    g.addColorStop(0.55, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(d.foot1 - 10, apex.y - 10, d.foot0 - d.foot1 + 20, b.topAt(apex.x) - apex.y + 20);
    for (let i = 0; i < 10; i++) {
      const u = i / 9;
      const x = d.foot0 + (d.foot1 - d.foot0) * u;
      pen.hair([{ x, y: b.topAt(x) }, { x: (x + apex.x) / 2 - 2, y: (b.topAt(x) + apex.y) / 2 }, { x: apex.x + u * 2, y: apex.y + 3 + u * 6 }], px(k, 0.7), u < 0.3 ? s.ink.sheen : s.ink.dark, u < 0.3 ? 0.28 : 0.1 + 0.2 * u);
    }
    softLine(ctx, d.fin.filter((p) => p.x > apex.x), 3, s.ink.sheen, 0.35);
    softLine(ctx, d.fin.filter((p) => p.x <= apex.x), 4, '#000000', 0.22);
  });
}

function paintWash(k: Brush, s: Spec, b: Body, rng: Rng): void {
  const { pen, ctx } = k;
  const x0 = s.back[s.back.length - 1]!.x - 2;
  const x1 = s.back[0]!.x + 2;
  const top = Math.min(...b.outline.map((p) => p.y));
  const bottom = Math.max(...s.belly.map((p) => p.y));
  // The wash, laid a little off the paper so a sliver of paper catches the light along the back.
  ctx.save();
  ctx.translate(px(k, 1.1), px(k, 1.4));
  columnWash(ctx, x0, x1, 1, b.topAt, b.bottomAt, s.stops, 80);
  ctx.restore();
  // The light from above over the whole animal.
  shade(ctx, b.outline, top, bottom, [[0, 'rgba(235,242,248,0.16)'], [0.3, 'rgba(235,242,248,0.04)'], [0.55, 'rgba(0,0,0,0)'], [0.85, 'rgba(0,0,0,0.1)'], [1, 'rgba(0,0,0,0.22)']]);
  paintDorsal(k, s, b);
  // The back catching the light in broken dry-brush strokes.
  softLine(ctx, b.along(0.07, x1 - 10, s.stock), 6, s.ink.sheen, 0.2);
  for (let r = 0; r < 11; r++) {
    const v = 0.03 + (0.3 * (r + pen.rng() * 0.7)) / 11;
    let x = x1 - 8 - pen.rng() * 20;
    while (x > s.stock) {
      const end = Math.max(s.stock, x - 8 - pen.rng() * 34);
      pen.hair(b.along(v, x, end, 3), px(k, 0.8 + pen.rng() * 0.6), s.ink.sheen, 0.26 * (1 - v / 0.34));
      x = end - 4 - pen.rng() * 16;
    }
  }
  pen.stipple(b.outline, 1200, (x, y) => 0.4 * Math.max(0, 1 - (y - b.topAt(x)) / 14), px(k, 0.6), 'rgba(255,255,255,0.4)');
  // The lower flank hatched into shadow, denser lower down.
  if (s.ink.hatch > 0) {
    for (const [v, alpha] of [[0.7, 0.07], [0.84, 0.1]] as const) {
      const band = [...b.along(v, x1 + 10, s.stock - 10, 6), { x: s.stock - 10, y: bottom + 20 }, { x: x1 + 10, y: bottom + 20 }];
      pen.clipped(band, () => pen.hatch(b.outline, 4, -1.05, px(k, 0.5), { color: s.ink.dark, alpha: alpha * s.ink.hatch }));
    }
  }
  // Mottling: soft dabs where the dark and the pale meet.
  for (let i = 0; i < (s.ink.mottle ?? 40); i++) {
    const x = s.stock + 10 + rng() * (x1 - s.stock - 26);
    const v = 0.15 + rng() * 0.6;
    const y = b.topAt(x) + (b.bottomAt(x) - b.topAt(x)) * v;
    dab(ctx, x, y, 1.2 + rng() * 3, rng() < 0.55 ? '30,34,40' : '238,236,228', 0.05 + rng() * 0.08);
  }
  // The belly: cool reflected light from below, and lines following it round.
  for (let r = 1; r <= 3; r++) pen.hair(b.along(1 - r * 0.06, x1 - 30, s.stock + 24, 5), px(k, 0.7), s.ink.cool, 0.2 - r * 0.04);
  softLine(ctx, b.along(0.975, x1 - 24, s.stock + 16), 4, s.ink.cool, 0.35);
  paintScars(k, s, b, rng);
}

/** Paints into a copy of the sheet and lays it in behind what's already there. */
function behind(k: Brush, seed: number, paint: (k2: Brush) => void): void {
  const c = k.ctx.canvas;
  const { canvas, ctx } = makeCanvas(c.width, c.height);
  ctx.setTransform(k.ctx.getTransform());
  paint({ ...k, ctx, pen: new Pen(ctx, seed, 0.55 / k.res) });
  k.ctx.save();
  k.ctx.setTransform(1, 0, 0, 1, 0, 0);
  k.ctx.globalCompositeOperation = 'destination-over';
  k.ctx.drawImage(canvas, 0, 0);
  k.ctx.restore();
}

function paintBody(k: Brush, s: Spec, b: Body): void {
  const { pen, ctx } = k;
  paintFlukes(k, s);
  pen.fill(b.outline, PAPER_FILL, 1);
  pen.clipped(b.outline, () => {
    const rng = createRng(s.seed * 7 + 3);
    paintWash(k, s, b, rng);
    s.decorate?.(k, b, rng);
  });
  // The stock runs on into the flukes: erase the body's back end, ramping in, so the flukes painted under it show through.
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  path(ctx, b.outline);
  ctx.clip();
  const end = s.back[s.back.length - 1]!.x - 2;
  for (let x = s.stock; x > end; x -= 0.6) {
    ctx.globalAlpha = Math.min(1, (s.stock - x) / 10);
    ctx.fillRect(x - 0.6, b.topAt(x) - 4, 0.7, b.bottomAt(x) - b.topAt(x) + 8);
  }
  ctx.restore();
  behind(k, s.seed + 29, (k2) => paintFlukes(k2, s));
  // The blowhole, a crescent on top of the head.
  const bh = s.blowhole;
  pen.stroke(line([{ x: bh + 3, y: b.topAt(bh + 3) + 1.2 }, { x: bh, y: b.topAt(bh) + 2.2 }, { x: bh - 3, y: b.topAt(bh - 3) + 1.2 }], 3), px(k, 1), INK, 0.8, false);
  pen.stroke(b.topline.filter((p) => p.x > s.stock - 2), px(k, 1.5), INK, 1, true);
  pen.stroke(s.belly.filter((p) => p.x > s.stock - 2), px(k, 1.8), INK, 1, true);
  s.over?.(k, b);
}

function paintFlipper(k: Brush, s: Spec): void {
  const { pen, ctx } = k;
  const f = s.flipper.shape;
  const bx = boundsOf(f, 0);
  const [lit, base, dark] = s.ink.fin;
  pen.fill(f, PAPER_FILL, 1);
  pen.clipped(f, () => {
    ctx.save();
    ctx.translate(px(k, 0.7), px(k, 0.7));
    shade(ctx, f, bx.y0, bx.y1, [[0, lit], [0.4, base], [1, dark]]);
    ctx.restore();
    const g = ctx.createLinearGradient(0, 0, bx.x1, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.18)');
    g.addColorStop(0.35, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = g;
    ctx.fillRect(bx.x0, bx.y0, bx.x1 - bx.x0, bx.y1 - bx.y0);
    // The light along its leading edge; the finger bones under the skin.
    softLine(ctx, f.filter((p) => p.y < 0 && p.x > 2), 3, s.ink.sheen, 0.4);
    for (let i = 0; i < 4; i++) {
      const y = bx.y0 + (bx.y1 - bx.y0) * (0.3 + i * 0.14);
      pen.hair([{ x: bx.x1 * 0.12, y: y * 0.6 }, { x: bx.x1 * 0.5, y }, { x: bx.x1 * 0.82, y: y * 0.7 }], px(k, 0.6), s.ink.dark, 0.25);
    }
    s.decorateFlipper?.(k);
  });
  pen.stroke(f.filter((p) => p.x > 3), px(k, 1.4), INK, 1, false);
  fadeRoot(ctx, -8, 3);
}

// ---------------------------------------------------------------- the head, live

function jawShape(s: Spec, b: Body): Pt[] {
  const front = s.mouthLine[0]!;
  const corner = s.mouthLine[s.mouthLine.length - 1]!;
  const under = s.belly.filter((p) => p.x < front.x - 1 && p.x > corner.x).map((p) => ({ x: p.x, y: p.y + 2.5 }));
  return [...s.mouthLine, { x: corner.x, y: b.bottomAt(corner.x) + 2.5 }, ...[...under].reverse(), { x: front.x + 1.5, y: front.y + 2 }];
}

function teethAlong(ctx: CanvasRenderingContext2D, from: readonly Pt[], to: readonly Pt[], n: number, size: number, shift: number): void {
  ctx.fillStyle = '#eee6d2';
  ctx.strokeStyle = 'rgba(27,26,31,0.6)';
  ctx.lineWidth = size * 0.12;
  for (let i = 1; i < n; i++) {
    const j = Math.round(((i + shift) / (n + 0.5)) * (from.length - 1) * 0.85);
    const p = from[j]!;
    const q = to[j]!;
    const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const u = { x: (q.x - p.x) / d, y: (q.y - p.y) / d };
    const h = Math.min(size, d * 0.4);
    const w = h * 0.42;
    ctx.beginPath();
    ctx.moveTo(p.x - u.y * w, p.y + u.x * w);
    ctx.quadraticCurveTo(p.x + u.x * h * 0.7 - u.y * w * 0.4, p.y + u.y * h * 0.7 + u.x * w * 0.4, p.x + u.x * h, p.y + u.y * h);
    ctx.quadraticCurveTo(p.x + u.x * h * 0.6 + u.y * w * 0.6, p.y + u.y * h * 0.6 - u.x * w * 0.6, p.x + u.y * w, p.y - u.x * w);
    ctx.fill();
    ctx.stroke();
  }
}

/** The open mouth under the dropped jaw: dark inside, pink gums along both lips, the tongue on the floor, small teeth. */
function drawGape(ctx: CanvasRenderingContext2D, s: Spec, open: number, lw: number): readonly Pt[] {
  const M = s.mouthLine;
  const corner = M[M.length - 1]!;
  const low = M.map((p) => turn(p, corner, open));
  const fan = [...M, ...[...low].reverse().slice(1)];
  ctx.save();
  path(ctx, fan);
  const g = ctx.createLinearGradient(M[0]!.x, 0, corner.x, 0);
  g.addColorStop(0, '#6a2c33');
  g.addColorStop(0.45, '#33121a');
  g.addColorStop(1, '#12060a');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  const mid = low[Math.floor(low.length * 0.45)]!;
  const tongue = ctx.createRadialGradient(mid.x, mid.y - 2, 0.5, mid.x, mid.y, Math.abs(M[0]!.x - corner.x) * 0.5);
  tongue.addColorStop(0, 'rgba(206,120,128,0.95)');
  tongue.addColorStop(1, 'rgba(120,50,60,0)');
  ctx.fillStyle = tongue;
  ctx.beginPath();
  ctx.ellipse(mid.x, mid.y - 1.5, Math.abs(M[0]!.x - corner.x) * 0.45, 4 + 6 * open, open * 0.7, 0, Math.PI * 2);
  ctx.fill();
  softLine(ctx, M, 3, '#c0707a', 0.6);
  softLine(ctx, low, 3, '#c0707a', 0.6);
  if (s.teeth) {
    teethAlong(ctx, M, low, s.teeth.n, s.teeth.size, 0);
    teethAlong(ctx, low, M, s.teeth.n, s.teeth.size, 0.5);
  }
  ctx.restore();
  taper(ctx, low, 1.4 * lw, 1 * lw, INK, 0.8);
  return low;
}

// ---------------------------------------------------------------- on screen

/** The flukes' beat: the tail heaves up and down from about the middle back, the flukes turning rigidly at the stock. */
function heave(x: number, from: number, tail: number, beat: number, rigid: number, amp: number): number {
  const at = (u: number): number => {
    const b = Math.max(0, Math.min(1, (from - u) / (from - tail)));
    return amp * b * b * Math.sin(beat - 2.4 * b);
  };
  if (x >= rigid) return at(x);
  return at(rigid) + (at(rigid) - at(rigid + 1)) * (rigid - x);
}

function drawBent(ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, box: Box, res: number, scale: number, beat: number, from: number, tail: number, rigid: number, amp: number): void {
  const k = 1 / res;
  const split = Math.max(0, Math.round((from - box.x0) * res));
  ctx.drawImage(c, split, 0, c.width - split, c.height, box.x0 + split * k, box.y0, (c.width - split) * k, c.height * k);
  const step = Math.max(2, Math.round((2.5 * res) / scale));
  const overlap = 0.7 / scale;
  for (let sx = 0; sx < split; sx += step) {
    const w = Math.min(step, split - sx);
    const x = box.x0 + (sx + w / 2) * k;
    const dy = heave(x, from, tail, beat, rigid, amp);
    const slope = heave(x + 0.5, from, tail, beat, rigid, amp) - heave(x - 0.5, from, tail, beat, rigid, amp);
    ctx.save();
    ctx.translate(x, dy);
    ctx.rotate(Math.atan(slope));
    ctx.drawImage(c, sx, 0, w, c.height, -(w * k) / 2 - overlap, box.y0, w * k + 2 * overlap, c.height * k);
    ctx.restore();
  }
}

interface Sprites {
  readonly res: number;
  readonly body: readonly HTMLCanvasElement[];
  readonly jaw: readonly HTMLCanvasElement[];
  readonly flipper: readonly HTMLCanvasElement[];
}

export interface Extras {
  /** Drawn past the snout, not measured (the narwhal's tusk). */
  readonly drawExtra?: RawWhale['drawExtra'];
  /** How far the flukes heave, units (default 6). */
  readonly heave?: number;
}

/** A RawWhale from a species spec. */
export function paintedWhale(s: Spec, extras: Extras = {}): RawWhale {
  const b = bodyOf(s);
  const jaw = jawShape(s, b);
  const jawBox = boundsOf(jaw, 3);
  const box = boundsOf([...b.outline, ...s.flukes], 8);
  const flipBox = boundsOf(s.flipper.shape, 4);
  const snout = s.back[0]!.x;
  const tail = Math.min(...s.flukes.map((p) => p.x));
  const units = snout - tail;
  const from = s.back[0]!.x - units * 0.55;
  const rigid = s.stock + 4;
  const amp = extras.heave ?? 6;
  const corner = s.mouthLine[s.mouthLine.length - 1]!;
  const spritesFor = lazily((bk: Bucket): Sprites => ({
    res: bk.res,
    body: frames(box, bk, s.seed, (k) => paintBody(k, s, b)),
    // The same paint (the same seed, so the same strokes), cut to the jaw.
    jaw: frames(jawBox, bk, s.seed, (k) => {
      k.ctx.save();
      path(k.ctx, jaw);
      k.ctx.clip();
      paintBody(k, s, b);
      k.ctx.restore();
    }),
    flipper: frames(flipBox, bk, s.seed + 13, (k) => paintFlipper(k, s)),
  }));
  return {
    id: s.id, name: s.name, painted: true, mouth: s.mouth, build: s.build, drawExtra: extras.drawExtra,
    prepare: () => {
      spritesFor(bucketFor(1000 / units));
    },
    draw(ctx, len, gulp, t, beat) {
      ctx.save();
      ctx.scale(len / units, len / units);
      const scale = screenScale(ctx);
      const lw = 1 / scale;
      const sp = spritesFor(bucketFor(scale));
      const f = boilOf(t);
      drawBent(ctx, sp.body[f]!, box, sp.res, scale, beat, from, tail, rigid, amp);
      const open = Math.max(0, Math.min(1, gulp)) * s.jawMax;
      if (open > 0.01) {
        const low = drawGape(ctx, s, open, lw);
        ctx.save();
        ctx.translate(corner.x, corner.y);
        ctx.rotate(open);
        ctx.translate(-corner.x, -corner.y);
        blit(ctx, sp.jaw[f]!, jawBox, sp.res);
        ctx.restore();
        taper(ctx, low, 1.2 * lw, 1.6 * lw, INK, 0.85);
      }
      drawEye(ctx, s.eye, lw);
      taper(ctx, s.mouthLine, 1.1 * lw, 1.8 * lw, INK, 0.9);
      ctx.save();
      ctx.translate(s.flipper.root.x, s.flipper.root.y);
      ctx.rotate(s.flipper.angle + 0.06 * Math.sin(beat * 0.5 + 0.8));
      blit(ctx, sp.flipper[f]!, flipBox, sp.res);
      ctx.restore();
      ctx.restore();
    },
  };
}

/** A whale's eye: dark brown, nearly black, under a lid painted in `lid`. */
export function whaleEye(at: Pt, r: number, lid: string, rim = 'rgba(235,238,240,0.5)'): EyeSpec {
  return { at, r, iris: ['#4a3426', '#22170f', '#0a0706'], pupil: [0.55, 0.42], lid, rim };
}

/** Points along the body for a mark following it round: `v` down, from x0 back to x1. */
export const band = (b: Body, v0: number, v1: number, x0: number, x1: number): Pt[] => [...b.along(v0, x0, x1, 3), ...b.along(v1, x1, x0, 3)];

export { softLine, dab, px, type Brush };
