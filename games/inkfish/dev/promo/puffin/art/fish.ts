import type { Pt } from '../../../../src/art/pen';
import { inkLine, unitPx } from '../../pelican/art/ink';
import { dab, path, softLine } from '../../seal/art/paint';

/**
 * The puffin's catch, painted to the series' bar: the game's sandlance
 * (../../../../src/art/fish/species/shallows.ts, `sandlance`: a slim silver
 * fish with a blue-green back, a pointed snout with the lower jaw jutting past
 * it, and a small forked tail) and one rockling (fatter, brown and mottled,
 * with three barbels: two on the snout, one on the chin).
 *
 * A puffin holds its fish crosswise, so seen side-on each fish hangs out of
 * the bill from its middle: only the half on our side shows, ending in the
 * head or the tail. A spine runs from the bill (u = 0) to that end (u = 1).
 */

export type FishEnd = 'head' | 'tail';

/** Points along a hanging fish: from `anchor`, starting at `angle` (0 = straight down, + = forward), bending by `curl` along `len`. */
export function spineOf(anchor: Pt, angle: number, curl: number, len: number, n = 14): Pt[] {
  const pts: Pt[] = [anchor];
  let { x, y } = anchor;
  for (let i = 1; i <= n; i++) {
    const u = (i - 0.5) / n;
    const a = angle + curl * u;
    x += (Math.sin(-a) * len) / n * -1;
    y += (Math.cos(a) * len) / n;
    pts.push({ x, y });
  }
  return pts;
}

interface Edges {
  readonly left: Pt[];
  readonly right: Pt[];
  readonly normals: Pt[];
}

function edges(spine: readonly Pt[], width: (u: number) => number): Edges {
  const left: Pt[] = [];
  const right: Pt[] = [];
  const normals: Pt[] = [];
  spine.forEach((p, i) => {
    const a = spine[Math.max(0, i - 1)]!;
    const b = spine[Math.min(spine.length - 1, i + 1)]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nrm = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
    const w = width(i / (spine.length - 1)) / 2;
    normals.push(nrm);
    left.push({ x: p.x + nrm.x * w, y: p.y + nrm.y * w });
    right.push({ x: p.x - nrm.x * w, y: p.y - nrm.y * w });
  });
  return { left, right, normals };
}

const along = (pts: readonly Pt[], u: number): Pt => {
  const f = u * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  const s = f - i;
  return { x: pts[i]!.x + (pts[i + 1]!.x - pts[i]!.x) * s, y: pts[i]!.y + (pts[i + 1]!.y - pts[i]!.y) * s };
};

/** The small dark eye with a lid line and a catchlight. */
function fishEye(ctx: CanvasRenderingContext2D, p: Pt, r: number, ring: string): void {
  ctx.save();
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 1.35, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(p.x - r * 0.2, p.y - r * 0.2, 0, p.x, p.y, r);
  g.addColorStop(0, '#2a3036');
  g.addColorStop(1, '#07090b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(p.x - r * 0.35, p.y - r * 0.35, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export interface FishLook {
  /** Which side the back is on: +1 the spine's left edge, -1 its right. */
  readonly back: 1 | -1;
  /** 0 lit, 1 in the bill's shadow (the far side of the head). */
  readonly shade: number;
  /** A glint running down the silver (0..1, 0 = none). */
  readonly shine?: number;
}

/** One sand eel's hanging half: slim, silver, a dark blue-green back, pointed at the head or forked at the tail. */
export function drawEel(ctx: CanvasRenderingContext2D, spine: readonly Pt[], width: number, end: FishEnd, look: FishLook, boil: number): void {
  const w = end === 'head'
    ? (u: number): number => width * (u < 0.62 ? 1 - 0.12 * u : (0.93 - 0.12 * 0.62) * Math.max(0.06, 1 - ((u - 0.62) / 0.38) ** 1.5))
    : (u: number): number => width * (1 - 0.72 * u ** 1.15);
  const { left, right, normals } = edges(spine, w);
  const back = look.back === 1 ? left : right;
  const belly = look.back === 1 ? right : left;
  const shape = [...left, ...[...right].reverse()];
  const px = unitPx(ctx);
  ctx.save();
  // The silver body, lit from above-front.
  const a = spine[0]!;
  const b = spine[spine.length - 1]!;
  const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, '#aebcc6');
  g.addColorStop(0.5, '#d6e0e6');
  g.addColorStop(1, '#b9c6cf');
  ctx.fillStyle = g;
  path(ctx, shape);
  ctx.fill();
  ctx.clip();
  // Countershading: the dark blue-green back, the bright belly, a glint along the middle.
  softLine(ctx, back, width * 0.9, '#2f5d6a', 0.95, 5);
  softLine(ctx, back, width * 0.38, '#21424c', 0.8, 3);
  softLine(ctx, belly, width * 0.5, '#f4f8fa', 0.7, 4);
  const mid = spine.map((p, i) => ({ x: p.x + normals[i]!.x * look.back * width * 0.06, y: p.y + normals[i]!.y * look.back * width * 0.06 }));
  softLine(ctx, mid, width * 0.16, '#ffffff', 0.55, 3);
  // A faint violet-green sheen, and the skin folds as hairlines.
  const sheen = along(spine, 0.35);
  dab(ctx, sheen.x, sheen.y, width * 1.4, '150,170,210', 0.25);
  if (look.shine && look.shine > 0 && look.shine < 1) {
    const s = along(spine, look.shine);
    dab(ctx, s.x, s.y, width * 2.2, '255,255,255', 0.85);
  }
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = '#33424c';
  ctx.lineWidth = 0.6 * px;
  for (let u = 0.1; u < (end === 'head' ? 0.7 : 0.9); u += 0.07) {
    const i = Math.round(u * (spine.length - 1));
    ctx.beginPath();
    ctx.moveTo(back[i]!.x, back[i]!.y);
    const j = Math.min(spine.length - 1, i + 1);
    ctx.lineTo(belly[j]!.x, belly[j]!.y);
    ctx.stroke();
  }
  ctx.restore();
  if (look.shade > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55 * look.shade;
    ctx.fillStyle = '#1f2a3a';
    path(ctx, shape);
    ctx.fill();
    ctx.restore();
  }
  // The firm outline in thin ink.
  inkLine(ctx, shape, 1.15, 0.75, boil, true);
  const tip = spine[spine.length - 1]!;
  const dir = { x: tip.x - spine[spine.length - 2]!.x, y: tip.y - spine[spine.length - 2]!.y };
  const dl = Math.hypot(dir.x, dir.y) || 1;
  const d = { x: dir.x / dl, y: dir.y / dl };
  const nb = { x: normals[normals.length - 1]!.x * look.back, y: normals[normals.length - 1]!.y * look.back };
  if (end === 'head') {
    // The eye near the snout, and the jutting lower jaw on the belly side.
    const eye = along(spine, 0.88);
    if (look.shade < 0.5) fishEye(ctx, { x: eye.x + nb.x * width * 0.12, y: eye.y + nb.y * width * 0.12 }, width * 0.17, '#c9d3d9');
    const jaw = [
      { x: tip.x - d.x * width * 0.9 - nb.x * width * 0.25, y: tip.y - d.y * width * 0.9 - nb.y * width * 0.25 },
      { x: tip.x + d.x * width * 0.35 - nb.x * width * 0.08, y: tip.y + d.y * width * 0.35 - nb.y * width * 0.08 },
    ];
    inkLine(ctx, jaw, 1, 0.7, boil);
    if (look.shade > 0.3) return;
  } else {
    // The small forked tail.
    const base = tip;
    const fork = (s: number): Pt => ({ x: base.x + d.x * width * 1.5 + nb.x * s * width * 1.1, y: base.y + d.y * width * 1.5 + nb.y * s * width * 1.1 });
    const notch = { x: base.x + d.x * width * 0.8, y: base.y + d.y * width * 0.8 };
    const tail = [base, fork(1), notch, fork(-1)];
    ctx.save();
    ctx.fillStyle = look.shade > 0.3 ? '#7d8a96' : '#a9b8c2';
    path(ctx, tail);
    ctx.fill();
    ctx.restore();
    inkLine(ctx, tail, 1, 0.7, boil, true);
  }
}

/** The rockling's hanging half: fatter, brown and mottled, a long low back fin, a pale belly, and its barbels. */
export function drawRockling(ctx: CanvasRenderingContext2D, spine: readonly Pt[], width: number, back: 1 | -1, boil: number): void {
  const w = (u: number): number => width * Math.max(0.22, (1 - 0.18 * u * u) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.72) / 0.3) ** 2)));
  const { left, right, normals } = edges(spine, w);
  const top = back === 1 ? left : right;
  const under = back === 1 ? right : left;
  const shape = [...left, ...[...right].reverse()];
  const nb = (i: number): Pt => ({ x: normals[i]!.x * back, y: normals[i]!.y * back });
  // The long, low dorsal fin along the back.
  const fin = [
    ...top.slice(1, 11),
    ...top.slice(1, 11).reverse().map((p, k) => {
      const i = 10 - k;
      const h = width * 0.22 * (0.6 + 0.4 * Math.sin(i * 1.7));
      return { x: p.x + nb(i).x * h, y: p.y + nb(i).y * h };
    }),
  ];
  ctx.save();
  ctx.fillStyle = '#7a5236';
  path(ctx, fin);
  ctx.fill();
  ctx.restore();
  inkLine(ctx, fin, 0.9, 0.55, boil, true);
  ctx.save();
  const a = spine[0]!;
  const b = spine[spine.length - 1]!;
  const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, '#9a6a44');
  g.addColorStop(1, '#a87650');
  ctx.fillStyle = g;
  path(ctx, shape);
  ctx.fill();
  ctx.clip();
  softLine(ctx, top, width * 0.9, '#5a3a24', 0.85, 5);
  softLine(ctx, under, width * 0.55, '#e6c79c', 0.8, 4);
  // Darker mottles on the flank.
  for (let i = 0; i < 9; i++) {
    const p = along(spine, 0.08 + i * 0.09);
    const off = (i % 3 - 1) * width * 0.22;
    const n = normals[Math.round((0.08 + i * 0.09) * (spine.length - 1))]!;
    dab(ctx, p.x + n.x * off * back, p.y + n.y * off * back, width * 0.28, '74,46,28', 0.5);
  }
  softLine(ctx, spine, width * 0.12, '#d8b08a', 0.4, 3);
  ctx.restore();
  inkLine(ctx, shape, 1.2, 0.8, boil, true);
  // Head: the eye, and three barbels (two on the snout, one on the chin).
  const tip = spine[spine.length - 1]!;
  const prev = spine[spine.length - 2]!;
  const dl = Math.hypot(tip.x - prev.x, tip.y - prev.y) || 1;
  const d = { x: (tip.x - prev.x) / dl, y: (tip.y - prev.y) / dl };
  const n = nb(spine.length - 1);
  const eye = along(spine, 0.86);
  fishEye(ctx, { x: eye.x + n.x * width * 0.16, y: eye.y + n.y * width * 0.16 }, width * 0.12, '#c99a6a');
  const barbel = (from: Pt, dx: number, dn: number): Pt[] => [from, { x: from.x + d.x * dx * 0.6 + n.x * dn * 0.5, y: from.y + d.y * dx * 0.6 + n.y * dn * 0.5 }, { x: from.x + d.x * dx + n.x * dn, y: from.y + d.y * dx + n.y * dn }];
  const snout = { x: tip.x + n.x * width * 0.12, y: tip.y + n.y * width * 0.12 };
  const chin = { x: tip.x - d.x * width * 0.35 - n.x * width * 0.3, y: tip.y - d.y * width * 0.35 - n.y * width * 0.3 };
  inkLine(ctx, barbel(snout, width * 0.55, width * 0.35), 1.2, 0.85, boil);
  inkLine(ctx, barbel(snout, width * 0.6, -width * 0.05), 1.2, 0.85, boil);
  inkLine(ctx, barbel(chin, width * 0.35, -width * 0.6), 1.2, 0.85, boil);
}
