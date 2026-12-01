import { INK, type Pt } from '../../../../src/art/pen';
import { resample } from '../../monkseal/art/eel';
import { dab, path, softLine } from '../../seal/art/paint';

/**
 * An electric eel (Electrophorus), painted along any spine (the first point
 * is the snout, the last the tail's tip): a long round body, dark olive-grey
 * on the back, the throat and the front of the belly orange-yellow, paler
 * grey-yellow further back; a flat broad head with a wide mouth and tiny eyes
 * high up near the snout; small pectoral fins; no dorsal fin, only the long
 * anal fin running under the body from behind the throat to the tail's tip.
 * Washes laid along the body (back to belly), a wet sheen, thin ink.
 */
export interface ElectricEelOpts {
  /** The body's full depth, in the spine's units. */
  readonly width: number;
  /** Which side of the spine (its left-hand normal +1, or -1) the belly is on. */
  readonly belly: 1 | -1;
  readonly ink: number;
  /** The far end is out of sight (under the water): no taper to a tail. */
  readonly cut?: boolean;
  /** Without the head (a back breaking the surface). */
  readonly headless?: boolean;
  /** 0 .. 1: a glow on the skin while it shocks. */
  readonly charge?: number;
  /** Dimmed for the dusk, 0 none .. 1 a silhouette. */
  readonly dusk?: number;
}

const BACK = '#262b20';
const FLANK = '#454a35';
const THROAT = '#f0862a';
const BELLY = '#d39a48';
const FIN = '#5a5a44';

/** Two #rrggbb colours mixed. */
function mixHex(a: string, b: string, u: number): string {
  const c = (h: string, k: number): number => parseInt(h.slice(1 + 2 * k, 3 + 2 * k), 16);
  return `#${[0, 1, 2].map((k) => Math.round(c(a, k) + (c(b, k) - c(a, k)) * u).toString(16).padStart(2, '0')).join('')}`;
}

interface Along { readonly p: Pt; readonly n: Pt; readonly s: number }
const off = (a: Along, d: number): Pt => ({ x: a.p.x + a.n.x * d, y: a.p.y + a.n.y * d });

/** Half the body's depth `s` from the snout of a body `total` long: a flat broad head, a round body, a long taper. */
export function eelHalf(s: number, total: number, w: number, cut: boolean, headless: boolean): number {
  const tail = cut ? 1 : Math.min(1, (total - s) / Math.min(total * 0.7, w * 7));
  const body = (w / 2) * (0.04 + 0.96 * Math.sin((Math.PI / 2) * Math.max(0, tail)) ** 0.9);
  if (headless) return body;
  const u = s / w;
  // A broad rounded snout: shallow at the tip, full by one depth back.
  const snout = u < 0.7 ? 0.5 + 0.5 * Math.sqrt(Math.max(0, 1 - ((0.7 - u) / 0.7) ** 2)) : 1;
  return body * snout * (u < 0.25 ? 0.6 + 1.6 * u : 1);
}

function arcPts(pts: readonly Along[], h: readonly number[], v: number, from = 0, to = pts.length - 1): Pt[] {
  return pts.slice(from, to + 1).map((a, i) => off(a, h[from + i]! * v));
}

export function drawElectricEel(ctx: CanvasRenderingContext2D, spine: readonly Pt[], o: ElectricEelOpts): void {
  const rough = resample(spine, 60);
  const total = rough[rough.length - 1]!.s;
  const pts = resample(spine, Math.max(30, Math.min(160, Math.round(total / (o.width * 0.1)))));
  const n = pts.length - 1;
  const h = pts.map((a) => eelHalf(a.s, total, o.width, !!o.cut, !!o.headless));
  const b = o.belly;
  const backSide = pts.map((a, i) => off(a, -b * h[i]!));
  const bellySide = pts.map((a, i) => off(a, b * h[i]!));
  const shape = [...backSide, ...[...bellySide].reverse()];
  const finFrom = o.headless ? 0 : Math.round(n * Math.min(0.5, (o.width * 1.9) / total));
  ctx.save();
  ctx.lineJoin = 'round';
  // The anal fin: a long translucent frill under the belly, deepest mid-body, to the tail's tip.
  const finDepth = (i: number): number => o.width * 0.34 * Math.sin(Math.PI * Math.min(1, (i - finFrom) / Math.max(1, (o.cut ? n * 1.4 : n) - finFrom))) ** 0.6 * (0.9 + 0.1 * Math.sin(i * 0.9));
  if (finFrom < n - 2) {
    const edge = pts.slice(finFrom).map((a, k) => off(a, b * (h[finFrom + k]! + finDepth(finFrom + k))));
    const root = bellySide.slice(finFrom).map((p) => ({ x: p.x - pts[0]!.n.x * 0, y: p.y }));
    const fin = [...root, ...[...edge].reverse()];
    path(ctx, fin);
    ctx.fillStyle = FIN;
    ctx.globalAlpha = 0.82;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.clip();
    softLine(ctx, edge, o.width * 0.12, '#a9a585', 0.6, 4);
    ctx.strokeStyle = 'rgba(30,32,22,0.45)';
    ctx.lineWidth = o.ink * 0.5;
    for (let i = finFrom + 2; i < n; i += 2) {
      const a = off(pts[i]!, b * h[i]!);
      const e = off(pts[Math.max(0, i - 1)]!, b * (h[i]! + finDepth(i)));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    edge.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.strokeStyle = INK;
    ctx.lineWidth = o.ink * 0.6;
    ctx.stroke();
  }
  // The body: olive, the back dark, the belly orange at the throat and paler behind.
  path(ctx, shape);
  ctx.fillStyle = FLANK;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const front = Math.round(n * Math.min(0.55, (o.width * 3.2) / total));
  // Washed across the body, slice by slice: the back dark, the flank olive, the belly orange at the throat and paler behind.
  for (let i = 0; i < n; i++) {
    const u = o.headless ? 1 : Math.min(1, Math.max(0, (i - front * 0.6) / Math.max(1, front)));
    const belly = mixHex(THROAT, BELLY, u);
    const bellyDeep = mixHex(mixHex(THROAT, '#3a2410', 0.4), mixHex(BELLY, '#3a2410', 0.4), u);
    const [a0, a1] = [backSide[i]!, backSide[i + 1]!];
    const [b0, b1] = [bellySide[i]!, bellySide[i + 1]!];
    const g = ctx.createLinearGradient(a0.x, a0.y, b0.x, b0.y);
    g.addColorStop(0, '#15180f');
    g.addColorStop(0.18, BACK);
    g.addColorStop(0.5, FLANK);
    g.addColorStop(0.7, mixHex(FLANK, u < 0.5 ? THROAT : BELLY, 0.6));
    g.addColorStop(0.84, belly);
    g.addColorStop(1, bellyDeep);
    ctx.fillStyle = g;
    const ex = (p: Pt, q: Pt): Pt => ({ x: p.x + (p.x - q.x) * 0.6, y: p.y + (p.y - q.y) * 0.6 });
    path(ctx, [ex(a0, a1), ex(a1, a0), ex(b1, b0), ex(b0, b1)]);
    ctx.fill();
  }
  softLine(ctx, arcPts(pts, h, -b * 1.02), o.width * 0.25, '#1d2117', 0.7, 4);
  // The wet sheen along the upper flank, and a soft fold where the colours meet.
  softLine(ctx, arcPts(pts, h, -b * 0.5), o.width * 0.12, '#c8ccaa', 0.22, 5);
  softLine(ctx, arcPts(pts, h, b * 0.36), o.width * 0.12, '#2c2c1e', 0.22, 4);
  // Rows of pale pits along the flank, the eel's lateral line.
  for (let i = finFrom; i < n - 3; i += 3) {
    const q = off(pts[i]!, -b * h[i]! * 0.1);
    dab(ctx, q.x, q.y, o.width * 0.035, '214,210,170', 0.55);
  }
  if (o.charge) softLine(ctx, arcPts(pts, h, -b * 0.2, 0, Math.round(n * 0.4)), o.width * 0.6, '#ffe48a', 0.18 * o.charge, 6);
  if (o.dusk) {
    ctx.fillStyle = `rgba(22,18,30,${0.75 * o.dusk})`;
    ctx.fillRect(-1e4, -1e4, 2e4, 2e4);
  }
  ctx.restore();
  path(ctx, shape);
  ctx.strokeStyle = INK;
  ctx.lineWidth = o.ink;
  ctx.stroke();
  if (!o.headless) head(ctx, pts, h, o);
  ctx.restore();
}

function head(ctx: CanvasRenderingContext2D, pts: readonly Along[], h: readonly number[], o: ElectricEelOpts): void {
  const w = o.width;
  const b = o.belly;
  const near = (s: number): number => pts.reduce((best, a, i) => (Math.abs(a.s - s) < Math.abs(pts[best]!.s - s) ? i : best), 0);
  const line = (q: readonly Pt[], lw: number, colour: string = INK, alpha = 1): void => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = colour;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    ctx.restore();
  };
  // The wide mouth: from the snout's tip back along the lower side, turning up at the corner.
  const mouth = [0.02, 0.2, 0.45, 0.7, 0.86].map((u, k) => {
    const i = near(w * u);
    return off(pts[i]!, b * h[i]! * (0.38 - 0.06 * k + (k === 4 ? -0.1 : 0)));
  });
  line(mouth, o.ink * 1.05);
  line(mouth.map((p) => ({ x: p.x, y: p.y + o.ink * 1.2 })), o.ink * 1.4, '#e7b073', 0.5);
  // The chin's fold under the jaw.
  const ci = near(w * 0.62);
  line([off(pts[near(w * 0.3)]!, b * h[near(w * 0.3)]! * 0.78), off(pts[ci]!, b * h[ci]! * 0.66)], o.ink * 0.6, '#7a4a1c', 0.6);
  // The gill opening, small, behind the head; the pectoral fin just behind it.
  const gi = near(w * 1.25);
  line([off(pts[gi]!, -b * h[gi]! * 0.05), off(pts[gi + 1] ?? pts[gi]!, b * h[gi]! * 0.45)], o.ink * 0.8, INK, 0.8);
  const fi = near(w * 1.4);
  const fa = pts[fi]!;
  const base = off(fa, b * h[fi]! * 0.25);
  const dir = { x: fa.p.x - pts[Math.max(0, fi - 3)]!.p.x, y: fa.p.y - pts[Math.max(0, fi - 3)]!.p.y };
  const dl = Math.hypot(dir.x, dir.y) || 1;
  const tip = { x: base.x + (dir.x / dl) * w * 0.42 + fa.n.x * b * w * 0.16, y: base.y + (dir.y / dl) * w * 0.42 + fa.n.y * b * w * 0.16 };
  const side = { x: base.x + fa.n.x * b * w * 0.2, y: base.y + fa.n.y * b * w * 0.2 };
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.quadraticCurveTo(tip.x - fa.n.x * b * w * 0.12, tip.y - fa.n.y * b * w * 0.12, tip.x, tip.y);
  ctx.quadraticCurveTo(side.x + (dir.x / dl) * w * 0.3, side.y + (dir.y / dl) * w * 0.3, side.x, side.y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(122,112,74,0.85)';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = o.ink * 0.6;
  ctx.stroke();
  // Pale pits over the head.
  for (const [u, v] of [[0.35, -0.5], [0.55, -0.62], [0.75, -0.55], [0.5, -0.3], [0.9, -0.35], [0.25, -0.2]] as const) {
    const i = near(w * u);
    const q = off(pts[i]!, b * h[i]! * v);
    dab(ctx, q.x, q.y, w * 0.03, '220,214,170', 0.7);
  }
  // A tiny eye, high on the head near the snout: dark, a thin pale rim, a catchlight.
  const ei = near(w * 0.42);
  const e = off(pts[ei]!, -b * h[ei]! * 0.5);
  const r = w * 0.055;
  ctx.fillStyle = '#5e5a3a';
  ctx.beginPath();
  ctx.arc(e.x, e.y, r * 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b0a07';
  ctx.beginPath();
  ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = o.ink * 0.5;
  ctx.beginPath();
  ctx.arc(e.x, e.y, r * 1.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(e.x - r * 0.35, e.y - r * 0.35, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  // The nostril, a small tube at the snout.
  const ni = near(w * 0.12);
  const nq = off(pts[ni]!, -b * h[ni]! * 0.3);
  ctx.fillStyle = '#1a1a12';
  ctx.beginPath();
  ctx.arc(nq.x, nq.y, w * 0.022, 0, Math.PI * 2);
  ctx.fill();
}
