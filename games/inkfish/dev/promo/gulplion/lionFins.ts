import { INK, type Pt } from '../../../src/art/pen';
import { curve, path, taper } from '../seal/art/paint';
import { bellyAt, DORSAL_FROM, DORSAL_TO, PEC_ROOT, PELVIC_ROOT, SPINES, TAIL_ROOT, topAt } from './lionShape';

/**
 * The lionfish's fins, drawn live in its local units (lionShape.ts) because
 * they fold: the tall separate venomous dorsal spines, each banded red and
 * cream with a narrow membrane flag; the huge feathery pectorals, free banded
 * rays webbed near the root, fanned like wings or closed like a fan; the
 * small pelvics; the clear soft dorsal, anal and tail fins ruled with rows of
 * dark spots. `lw` is one screen pixel in local units.
 */

export interface FinPose {
  /** The dorsal spines: 0 raised and splayed .. 1 laid flat back along the body. */
  readonly fold: number;
  /** The pectorals: 0 fanned wide .. 1 closed along the flank. */
  readonly pec: number;
  /** Their slow fanning, radians of phase. */
  readonly flutter: number;
  /** The tail fin's swing about its root, radians. */
  readonly tail: number;
  /** Where the viper's lips cross the lionfish (local x), while it's going in: spines rooted past them lie flat. */
  readonly lipsX?: number;
}

const RED = '#8f2618';
const RED_DEEP = '#5e1209';
const CREAM = '#f4e6cf';
const WEB = 'rgba(214,138,112,0.4)';
const CLEAR = 'rgba(222,160,128,0.32)';
const SPOT = '#4a1a10';

const deg = (d: number): number => (d * Math.PI) / 180;
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
const along = (pts: readonly Pt[], u: number): Pt => {
  const i = Math.min(pts.length - 2, Math.floor(u * (pts.length - 1)));
  const f = u * (pts.length - 1) - i;
  const a = pts[i]!;
  const b = pts[i + 1]!;
  return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) };
};
/** A tiny steady wobble per line-boil frame, so the live ink boils with the baked body. */
const wob = (i: number, boil: number): number => Math.sin(i * 12.9898 + boil * 78.233) * 0.7;

/** A ray or spine: an inked outline, cream, then red bands along it. */
function bandedRay(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w0: number, w1: number, bands: number, lw: number, red = RED): void {
  taper(ctx, pts, w0 + 2.2 * lw, w1 + 1.6 * lw, INK, 0.9);
  taper(ctx, pts, w0, w1, CREAM, 1);
  for (let b = 0; b < bands; b++) {
    const u0 = (2 * b + 0.45) / (2 * bands);
    const u1 = Math.min(1, (2 * b + 1.45) / (2 * bands));
    const seg = Array.from({ length: 5 }, (_, i) => along(pts, lerp(u0, u1, i / 4)));
    taper(ctx, seg, lerp(w0, w1, u0), lerp(w0, w1, u1), red, 0.95);
  }
}

const ray = (root: Pt, angle: number, len: number, bend: number, n = 14): Pt[] => {
  const tip = { x: root.x + Math.cos(angle) * len, y: root.y + Math.sin(angle) * len };
  const mid = { x: (root.x + tip.x) / 2 - Math.sin(angle) * bend, y: (root.y + tip.y) / 2 + Math.cos(angle) * bend };
  return curve(root, mid, tip, n);
};

function fillShape(ctx: CanvasRenderingContext2D, shape: readonly Pt[], colour: string): void {
  path(ctx, shape);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
}

// ---------------------------------------------------------------- dorsal spines

/** The spines' bases and tips at this fold (the tips, for the swallowed spines' tents and the "!"'s room). */
export function spineLines(foldAll: number, flutter: number, lipsX = Infinity): Pt[][] {
  return Array.from({ length: SPINES }, (_, i) => {
    const u = i / (SPINES - 1);
    const x = lerp(DORSAL_FROM, DORSAL_TO, u);
    // Past the lips (or about to be), a spine is pressed flat along the back, so none rises over the viper's head.
    const past = Math.max(0, Math.min(1, (x - lipsX + 45) / 60));
    const fold = Math.max(foldAll, 0.97 * past * past * (3 - 2 * past));
    const base = { x, y: topAt(x) + 5 };
    const len = 118 + 54 * Math.sin(Math.PI * (0.18 + 0.7 * u)) - 26 * u;
    const up = lerp(lerp(100, 62, u), lerp(13, 7, u), fold) + 3 * Math.sin(flutter + i * 0.5) * (1 - fold);
    // `up` is degrees up from the tail's direction: 90 straight up, over 90 leaning forward.
    return ray(base, Math.PI + deg(up), len, -6 - 6 * u);
  });
}

export function drawSpines(ctx: CanvasRenderingContext2D, f: FinPose, lw: number, boil: number): void {
  const lines = spineLines(f.fold, f.flutter, f.lipsX).map((l, i) => l.map((p, k) => (k > 6 ? { x: p.x + wob(i * 7 + k, boil), y: p.y } : p)));
  // The membrane between neighbours, deeply cut, and each spine's narrow flag.
  for (let i = 0; i < lines.length - 1; i++) {
    const a = lines[i]!;
    const b = lines[i + 1]!;
    fillShape(ctx, [a[0]!, along(a, 0.42), along(b, 0.14), b[0]!], WEB);
  }
  for (const l of lines) {
    const p = along(l, 0.5);
    const q = along(l, 0.78);
    const back = { x: p.x - 6, y: p.y + 3 };
    fillShape(ctx, [along(l, 0.35), q, back], 'rgba(236,176,150,0.55)');
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 0.9 * lw;
    path(ctx, [q, back, along(l, 0.35)]);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  lines.forEach((l) => bandedRay(ctx, l, 5.2, 1.1, 5, lw));
}

// ---------------------------------------------------------------- pectorals

const PEC_RAYS = 15;

/** One pectoral's rays: fanned from straight down round to up and back, or closed back along the flank. */
export function pectoralRays(f: FinPose, far: boolean): Pt[][] {
  const root = far ? { x: PEC_ROOT.x + 6, y: PEC_ROOT.y + 6 } : PEC_ROOT;
  return Array.from({ length: PEC_RAYS }, (_, i) => {
    const u = i / (PEC_RAYS - 1);
    const fan = lerp(78, 204, u) + (far ? 9 : 0) + 4 * Math.sin(f.flutter + u * 2.2) * (1 - f.pec);
    const shut = lerp(168, 189, u) + (far ? 3 : 0);
    const len = (136 + 84 * Math.sin(Math.PI * (u * 0.9 + 0.08))) * (far ? 0.92 : 1);
    return ray(root, deg(lerp(fan, shut, f.pec)), len, 5);
  });
}

export function drawPectoral(ctx: CanvasRenderingContext2D, f: FinPose, far: boolean, lw: number, boil: number): void {
  const rays = pectoralRays(f, far).map((l, i) => l.map((p, k) => (k > 8 ? { x: p.x, y: p.y + wob(i * 5 + k, boil) } : p)));
  ctx.save();
  if (far) ctx.globalAlpha = 0.78;
  fillShape(ctx, [rays[0]![0]!, ...rays.map((r, i) => along(r, i % 2 ? 0.6 : 0.72))], WEB);
  // Dark spots on the web.
  ctx.fillStyle = SPOT;
  rays.forEach((r, i) => {
    if (i === 0) return;
    for (const v of [0.24, 0.38]) {
      const p = along(r, v);
      const q = along(rays[i - 1]!, v);
      ctx.globalAlpha = (far ? 0.78 : 1) * 0.45;
      ctx.beginPath();
      ctx.arc((p.x + q.x) / 2, (p.y + q.y) / 2, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.globalAlpha = far ? 0.78 : 1;
  rays.forEach((r) => bandedRay(ctx, r, 4.4, 1, 6, lw, far ? RED_DEEP : RED));
  ctx.restore();
}

// ---------------------------------------------------------------- the small fins

/** A clear fin: rays from a row of roots, webbed to their tips, ruled with dark spots. */
function clearFin(ctx: CanvasRenderingContext2D, rays: readonly Pt[][], lw: number): void {
  fillShape(ctx, [...rays.map((r) => r[0]!), ...[...rays].reverse().map((r) => r[r.length - 1]!)], CLEAR);
  ctx.strokeStyle = '#7a3322';
  ctx.lineWidth = 1.1 * lw;
  ctx.globalAlpha = 0.7;
  for (const r of rays) {
    path(ctx, r);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = SPOT;
  for (const r of rays) {
    for (const v of [0.3, 0.52, 0.74, 0.92]) {
      const p = along(r, v);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1 * lw;
  path(ctx, rays.map((r) => r[r.length - 1]!));
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawSoftFins(ctx: CanvasRenderingContext2D, f: FinPose, lw: number): void {
  // The soft dorsal behind the spines, the anal fin under the tail stalk.
  const dorsal = Array.from({ length: 9 }, (_, i) => {
    const u = i / 8;
    const x = lerp(-30, -112, u);
    return ray({ x, y: topAt(x) + 4 }, Math.PI + deg(lerp(lerp(72, 38, u), 18, f.fold * 0.7)), lerp(54, 34, u), 2, 6);
  });
  const anal = Array.from({ length: 8 }, (_, i) => {
    const u = i / 7;
    const x = lerp(-52, -108, u);
    return ray({ x, y: bellyAt(x) - 4 }, Math.PI - deg(lerp(62, 30, u)), lerp(46, 30, u), -2, 6);
  });
  clearFin(ctx, dorsal, lw);
  clearFin(ctx, anal, lw);
}

export function drawTail(ctx: CanvasRenderingContext2D, f: FinPose, lw: number): void {
  ctx.save();
  ctx.translate(TAIL_ROOT.x, TAIL_ROOT.y);
  ctx.rotate(f.tail);
  const rays = Array.from({ length: 11 }, (_, i) => ray({ x: 0, y: lerp(-18, 18, i / 10) }, Math.PI + deg(lerp(-40, 40, i / 10)), 74 - 8 * Math.abs(i / 10 - 0.5), 0, 6));
  clearFin(ctx, rays, lw);
  ctx.restore();
}

export function drawPelvics(ctx: CanvasRenderingContext2D, f: FinPose, lw: number): void {
  const rays = Array.from({ length: 5 }, (_, i) => ray(PELVIC_ROOT, Math.PI - deg(lerp(70, 40, i / 4) - 20 * f.pec), lerp(84, 64, i / 4), 3, 10));
  fillShape(ctx, [PELVIC_ROOT, ...rays.map((r) => along(r, 0.8))], WEB);
  rays.forEach((r) => bandedRay(ctx, r, 3.6, 1.2, 4, lw, RED_DEEP));
}

/** The banded, leafy tentacles over the eye. */
export function drawTentacles(ctx: CanvasRenderingContext2D, lw: number, boil: number): void {
  for (const [x, lean, len] of [[155, 0.32, 40], [142, 0.5, 32]] as const) {
    const base = { x, y: topAt(x) + 3 };
    const tip = { x: base.x - len * lean + wob(x, boil), y: base.y - len };
    const pts = curve(base, { x: base.x + 6, y: base.y - len * 0.6 }, tip, 10);
    for (const v of [0.35, 0.6, 0.85]) {
      const p = along(pts, v);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-0.6);
      ctx.fillStyle = CREAM;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.9 * lw;
      ctx.beginPath();
      ctx.ellipse(-4, 0, 5.5, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    bandedRay(ctx, pts, 4.4, 1.6, 3, lw);
  }
}
