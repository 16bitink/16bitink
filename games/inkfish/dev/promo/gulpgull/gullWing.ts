import { INK, type Pt } from '../../../src/art/pen';
import { feather } from '../pigeons/art/feather';
import { path, softLine, type Stops } from '../seal/art/paint';

/**
 * A herring gull's wing (own units of ./gull.ts) built as the real thing:
 * the arm from the shoulder to the wrist, its base running along the back
 * (never a point), the hand bent back at the wrist with ten primaries fanning
 * from it, secondaries along the arm's trailing edge with a white trailing
 * edge and the tertials' white crescent. The covert area is one even pale
 * silver-grey wash laid over in rows of overlapping feathers (lesser, median,
 * greater, the primary coverts), each row casting a soft shadow on the next,
 * after ../pigeons/art/feather.ts. The outer primaries' tips are black with
 * small white tips and white "mirrors" in the outer two. `under` shows the
 * paler underwing (a raised near wing turns it to us).
 */

export interface GullWing {
  /** Shoulder: the leading edge's root. */
  readonly root: Pt;
  /** The wing's base at the back: the tertials' root. */
  readonly back: Pt;
  /** Direction of the arm from the shoulder, radians (y down: -π/2 is straight up). */
  readonly angle: number;
  /** The hand bent back at the wrist, radians towards the tail. */
  readonly sweep: number;
  /** 0 folded .. 1 spread. */
  readonly open: number;
  /** 0 upper side .. 1 underside. */
  readonly under: number;
  /** The arm's length as seen: below 1 when it reaches towards us. */
  readonly reach: number;
  /** In the shade beyond the body. */
  readonly far: boolean;
  readonly px: number;
}

const ARM = 34;
const HAND = 16;
const PRIMS = 10;
const SECS = 11;
/** Black from the tip, as a share of each primary's length, outermost (P10) first: P5 only a band. */
const BLACK_SHARE = [0.56, 0.5, 0.43, 0.35, 0.26, 0.13, 0, 0, 0, 0];

const UPPER = { lead: '#c7d2dc', covert: '#b0bfcc', flight: '#a1b1c1', deep: '#8d9eaf', black: '#16181c' };
const UNDER = { lead: '#f4f7f9', covert: '#e6ecf1', flight: '#d0d9e1', deep: '#bac6d1', black: '#2b2f36' };

/** Mixes two #rrggbb colours into another #rrggbb, so mixes can be mixed again. */
function mix(a: string, b: string, u: number): string {
  const ch = (c: string, i: number): number => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16);
  return `#${[0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * u).toString(16).padStart(2, '0')).join('')}`;
}

const at = (o: Pt, a: number, r: number): Pt => ({ x: o.x + Math.cos(a) * r, y: o.y + Math.sin(a) * r });
const lerpPt = (a: Pt, b: Pt, u: number): Pt => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
/** Angle a turned towards b by u, the short way round. */
const turnTo = (a: number, b: number, u: number): number => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;

interface Palette { readonly lead: string; readonly covert: string; readonly flight: string; readonly deep: string; readonly black: string }

function palette(w: GullWing): Palette {
  const shade = w.far ? 0.14 : 0;
  const c = (k: keyof Palette): string => mix(mix(UPPER[k], UNDER[k], w.under), '#6b7c8f', k === 'black' ? 0 : shade);
  return { lead: c('lead'), covert: c('covert'), flight: c('flight'), deep: c('deep'), black: c('black') };
}

interface Bones {
  readonly wrist: Pt;
  readonly hand: Pt;
  readonly handAngle: number;
  /** Each primary: root, direction, length (outermost first). */
  readonly prims: readonly { readonly from: Pt; readonly a: number; readonly len: number }[];
  /** Each secondary: root, direction, length (innermost first). */
  readonly secs: readonly { readonly from: Pt; readonly a: number; readonly len: number }[];
}

/** The wing's skeleton and where each flight feather lies. */
export function bonesOf(w: GullWing): Bones {
  const { root, back, angle, open } = w;
  const wrist = at(root, angle, ARM * (0.72 + 0.28 * open) * w.reach);
  const handAngle = angle - w.sweep * open;
  const hand = at(wrist, handAngle, HAND * (0.8 + 0.2 * open));
  // The trailing edge faces the tail: square to the arm when it's raised straight up, turned back along the body as the wrist bends.
  const trail = turnTo(angle - Math.PI / 2, Math.PI - 0.1, Math.min(1, 0.45 * w.sweep));
  // The inner primaries swing round to meet the secondaries' line; folded, all lie together along the hand.
  const spread = (Math.max(0.45, Math.PI / 2 - w.sweep * open) * 0.92 * open) + 0.08;
  const prims = Array.from({ length: PRIMS }, (_, i) => {
    const u = i / (PRIMS - 1);
    const len = (i === 0 ? 50 : 53 - 25 * ((i - 1) / (PRIMS - 2)) ** 1.1) * (0.86 + 0.14 * open);
    return { from: lerpPt(hand, wrist, 0.9 * u), a: handAngle + 0.06 - u * spread, len };
  });
  const fold = angle - 0.18;
  const secs = Array.from({ length: SECS }, (_, i) => {
    const u = i / (SECS - 1);
    const open1 = trail + 0.3 * (1 - u) - 0.1;
    return { from: lerpPt(back, lerpPt(root, wrist, 0.96), u), a: turnTo(fold, open1, open), len: (25 + 5 * (1 - u) ** 2) * (0.9 + 0.1 * open) };
  });
  return { wrist, hand, handAngle, prims, secs };
}

/** The tips of the two longest primaries, own units. */
export function primaryTips(w: GullWing): Pt[] {
  return bonesOf(w).prims.slice(0, 3).map((p) => at(p.from, p.a, p.len));
}

function primaryStops(i: number, p: Palette): Stops {
  const black = BLACK_SHARE[i]!;
  if (black <= 0) return [[0, p.covert], [0.85, p.flight], [0.93, mix(p.flight, '#ffffff', 0.6)], [1, '#ffffff']];
  const from = 1 - black;
  return [[0, p.covert], [Math.max(0.04, from - 0.08), p.flight], [from, p.black], [0.94, p.black], [0.955, '#f3f4f4'], [1, '#ffffff']];
}

/** A white mirror in a black wingtip, `u` of the way along the feather. */
function mirror(ctx: CanvasRenderingContext2D, from: Pt, a: number, len: number, u: number, r: number): void {
  const c = at(from, a, len * u);
  ctx.save();
  ctx.fillStyle = '#f6f7f7';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r * 1.7, r, a, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A covert: a soft-tipped feather, shaded darker at its root where the row in front overlaps it, its edge in faint ink. */
function covert(ctx: CanvasRenderingContext2D, root: Pt, a: number, len: number, w: number, fill: string, shadow: string, px: number, stops?: Stops): void {
  const tip = at(root, a, len);
  const side = (u: number, v: number): Pt => at(at(root, a, len * u), a + Math.PI / 2, v);
  const shape = (): void => {
    ctx.beginPath();
    ctx.moveTo(root.x, root.y);
    const [l1, l2, r1, r2] = [side(0.45, w * 0.5), side(0.92, w * 0.42), side(0.92, -w * 0.42), side(0.45, -w * 0.5)];
    ctx.quadraticCurveTo(side(0.1, w * 0.5).x, side(0.1, w * 0.5).y, l1.x, l1.y);
    ctx.bezierCurveTo(l2.x, l2.y, side(1.02, w * 0.18).x, side(1.02, w * 0.18).y, tip.x, tip.y);
    ctx.bezierCurveTo(side(1.02, -w * 0.18).x, side(1.02, -w * 0.18).y, r1.x, r1.y, r2.x, r2.y);
    ctx.quadraticCurveTo(side(0.1, -w * 0.5).x, side(0.1, -w * 0.5).y, root.x, root.y);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(root.x, root.y, tip.x, tip.y);
  for (const [u, c] of stops ?? [[0, shadow], [0.45, fill], [1, mix(fill, '#ffffff', 0.18)]] as const) g.addColorStop(u, c);
  ctx.save();
  ctx.fillStyle = g;
  shape();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.2;
  ctx.lineWidth = px * 0.75;
  shape();
  ctx.stroke();
  ctx.restore();
}

/**
 * The covert area in rows of overlapping feathers, each row reaching further
 * back over the flight feathers: greater coverts first, then median, then the
 * small lesser coverts by the leading edge (each row lies over the one behind);
 * the primary coverts over the hand.
 */
function coverts(ctx: CanvasRenderingContext2D, w: GullWing, b: Bones, p: Palette): void {
  const sec = (u: number): { from: Pt; a: number; len: number } => b.secs[Math.min(SECS - 1, Math.round(u * (SECS - 1)))]!;
  const shadow = mix(p.covert, p.deep, 0.55);
  // [start across the chord (0 leading edge .. 1 the secondaries' roots), length in secondaries, count, width]
  const rows = [[0.62, 0.62, 8, 7.5], [0.34, 0.6, 10, 6], [0.08, 0.5, 13, 4.6]] as const;
  for (const [from, reach, n, wide] of rows) {
    const fill = mix(p.covert, p.lead, from < 0.3 ? 0.55 : from < 0.5 ? 0.3 : 0);
    for (let i = n - 1; i >= 0; i--) {
      const u = (i + 0.5) / n;
      const s = sec(u);
      const lead = lerpPt(w.root, b.wrist, u);
      const root = lerpPt(lead, s.from, from);
      covert(ctx, root, s.a, s.len * reach * (1 - 0.3 * u) * (0.75 + 0.25 * w.open), wide * (1 - 0.25 * u), fill, shadow, w.px);
    }
  }
  // Primary coverts over the hand.
  for (let i = 0; i < 6; i++) {
    const u = (i + 0.5) / 6;
    const pr = b.prims[Math.min(PRIMS - 1, Math.round((1 - u) * (PRIMS - 1)))]!;
    covert(ctx, lerpPt(b.wrist, b.hand, u), pr.a, 13 + 4 * (1 - u), 6, mix(p.covert, p.lead, 0.3), shadow, w.px);
  }
}

/**
 * The secondaries as one feathered sheet hanging from the arm: a grey wash,
 * faint lines between the feathers, and a clean white trailing edge with a
 * small notch at each feather's tip (wider on the tertials, the crescent).
 */
function paintSecondaries(ctx: CanvasRenderingContext2D, w: GullWing, b: Bones, p: Palette): void {
  const roots = b.secs.map((s) => s.from);
  const raw = b.secs.map((s) => at(s.from, s.a, s.len));
  const tips = raw.map((q, i) => {
    const [a, c] = [raw[Math.max(0, i - 1)]!, raw[Math.min(raw.length - 1, i + 1)]!];
    return { x: (a.x + 2 * q.x + c.x) / 4, y: (a.y + 2 * q.y + c.y) / 4 };
  });
  // The trailing edge: through the tips, a shallow notch between each pair.
  const edge: Pt[] = [];
  tips.forEach((q, i) => {
    edge.push(q);
    const n = tips[i + 1];
    if (!n) return;
    const s = b.secs[i]!;
    edge.push(at({ x: (q.x + n.x) / 2, y: (q.y + n.y) / 2 }, s.a, -0.9));
  });
  const sheet = [...roots, ...[...edge].reverse()];
  const mid = Math.floor(SECS / 2);
  const g = ctx.createLinearGradient(roots[mid]!.x, roots[mid]!.y, tips[mid]!.x, tips[mid]!.y);
  g.addColorStop(0, p.covert);
  g.addColorStop(0.55, p.flight);
  g.addColorStop(0.9, p.deep);
  g.addColorStop(1, p.deep);
  ctx.save();
  ctx.fillStyle = g;
  path(ctx, sheet);
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = w.px * 0.7;
  b.secs.forEach((s, i) => {
    const t = tips[i]!;
    ctx.beginPath();
    ctx.moveTo(s.from.x, s.from.y);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  // The white trailing edge, broader on the inner (tertial) end.
  edge.forEach((q, i) => {
    if (i === 0) return;
    const u = i / (edge.length - 1);
    softLine(ctx, [edge[i - 1]!, q], 2.4 + 2.6 * (1 - u) ** 2, '#ffffff', 0.95, 3);
  });
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = w.px * 0.9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  edge.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.stroke();
  ctx.restore();
}

export function paintGullWing(ctx: CanvasRenderingContext2D, w: GullWing): void {
  const b = bonesOf(w);
  const p = palette(w);
  ctx.save();
  paintSecondaries(ctx, w, b, p);
  // Primaries from the hand, the inner ones first so the long outer ones lie on top.
  for (let i = PRIMS - 1; i >= 0; i--) {
    const pr = b.prims[i]!;
    feather(ctx, pr.from, at(pr.from, pr.a, pr.len), 8.6, primaryStops(i, p), w.px);
    if (i === 0) mirror(ctx, pr.from, pr.a, pr.len, 0.84, 2);
    if (i === 1) mirror(ctx, pr.from, pr.a, pr.len, 0.87, 1.3);
  }
  // The covert area, one even wash, so the wing is whole from the body out to the wrist.
  const sec = b.secs;
  const base = [
    w.root, at(lerpPt(w.root, b.wrist, 0.5), w.angle + Math.PI / 2, 1.6), b.wrist, b.hand,
    ...[0, 3, 6, 9].map((i) => at(b.prims[i]!.from, b.prims[i]!.a, 11)),
    ...[...sec].reverse().filter((_, i) => i % 2 === 0).map((s) => at(s.from, s.a, s.len * 0.5)), w.back,
  ];
  const g = ctx.createLinearGradient(w.root.x, w.root.y, sec[0]!.from.x, sec[0]!.from.y + 10);
  g.addColorStop(0, p.lead);
  g.addColorStop(1, p.covert);
  ctx.fillStyle = g;
  path(ctx, base);
  ctx.fill();
  ctx.save();
  path(ctx, base);
  ctx.clip();
  coverts(ctx, w, b, p);
  ctx.restore();
  // The leading edge: a pale rounded rim and firm ink, shoulder, wrist, hand.
  const edge = [w.root, at(lerpPt(w.root, b.wrist, 0.5), w.angle + Math.PI / 2, 1.6), b.wrist, b.hand, at(b.prims[0]!.from, b.prims[0]!.a, 12)];
  softLine(ctx, edge.map((q) => at(q, w.angle - Math.PI / 2, 1.1)), 2.2, '#ffffff', 0.55, 3);
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = w.px * 1.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  edge.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.stroke();
  ctx.restore();
}
