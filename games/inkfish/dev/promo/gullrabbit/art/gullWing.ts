import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, unitPx, within } from '../../pelican/art/ink';
import { dab, smoothLoop, softLine } from '../../seal/art/paint';
import { haze } from './gullPaint';
import type { Palette } from './gullRig';

/**
 * The folded wing of a standing gull, side on (body frame): the slate mantle
 * and coverts over the back, a narrow white scapular crescent, the broad
 * white tertial crescent at the back of the wing, the white trailing edge of
 * the secondaries along its lower edge, and the long black primaries stacked
 * past the tail, each with a white tip, the outermost with the big white
 * mirror. The far wing's primaries show just above the near ones.
 */

/** Mantle, coverts and tertials: the folded wing's body, from the shoulder round the tertials' tips. */
const MAIN = smoothLoop([
  { x: 92, y: -302 }, { x: 90, y: -318 }, { x: 60, y: -326 }, { x: 20, y: -329 }, { x: -40, y: -328 }, { x: -100, y: -317 }, { x: -150, y: -303 }, { x: -186, y: -288 },
  { x: -205, y: -270 }, { x: -198, y: -252 }, { x: -172, y: -240 }, { x: -120, y: -231 }, { x: -60, y: -227 }, { x: 0, y: -229 }, { x: 40, y: -238 },
  { x: 66, y: -254 }, { x: 80, y: -277 },
], 6);

/** The rear edge (the tertials' tips) and the lower edge (the secondaries' tips), for the white crescents. */
const TERTIAL_EDGE: readonly Pt[] = [{ x: -132, y: -309 }, { x: -168, y: -297 }, { x: -194, y: -282 }, { x: -206, y: -266 }, { x: -198, y: -250 }, { x: -176, y: -240 }];
const TRAILING_EDGE: readonly Pt[] = [{ x: -176, y: -240 }, { x: -120, y: -231 }, { x: -60, y: -227 }, { x: 0, y: -229 }, { x: 40, y: -238 }, { x: 60, y: -249 }];

const PRIMARY = ['#2c3036', '#16181c', '#0d0e11'] as const;

/** A long flight feather from `root` to a rounded `tip`, `w0` wide at the root and `w1` near the tip. */
function quill(root: Pt, tip: Pt, w0: number, w1: number): Pt[] {
  const dx = tip.x - root.x;
  const dy = tip.y - root.y;
  const len = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / len, dy / len];
  const [nx, ny] = [-uy, ux];
  const at = (u: number, v: number): Pt => ({ x: root.x + dx * u + nx * v, y: root.y + dy * u + ny * v });
  const capR = w1 / 2;
  const side = (s: number): Pt[] => [0, 0.3, 0.6, 0.85].map((u) => at(u, (s * (w0 + (w1 - w0) * u)) / 2));
  const capC = at(1, 0);
  const cap = Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI / 2 - (Math.PI * i) / 6;
    return { x: capC.x - ux * capR * 0.6 + (ux * Math.cos(a) * capR * 1.6) + nx * Math.sin(a) * capR, y: capC.y - uy * capR * 0.6 + (uy * Math.cos(a) * capR * 1.6) + ny * Math.sin(a) * capR };
  });
  return [...side(1), ...cap, ...side(-1).reverse()];
}

interface Primary {
  readonly root: Pt;
  readonly tip: Pt;
  /** How long the white tip is (the outermost: the big mirror). */
  readonly white: number;
}

const NEAR_PRIMARIES: readonly Primary[] = [
  { root: { x: -140, y: -250 }, tip: { x: -358, y: -246 }, white: 9 },
  { root: { x: -140, y: -255 }, tip: { x: -336, y: -249.5 }, white: 3.6 },
  { root: { x: -140, y: -259 }, tip: { x: -312, y: -252.5 }, white: 3.4 },
  { root: { x: -140, y: -263 }, tip: { x: -288, y: -255.5 }, white: 3.2 },
];

function paintPrimary(ctx: CanvasRenderingContext2D, f: Primary, w0: number, w1: number, far: boolean, boil: number): void {
  const px = unitPx(ctx);
  const shape = quill(f.root, f.tip, w0, w1);
  const g = ctx.createLinearGradient(f.root.x, f.root.y, f.tip.x, f.tip.y);
  g.addColorStop(0, far ? '#1b1d22' : PRIMARY[0]);
  g.addColorStop(0.6, PRIMARY[1]);
  g.addColorStop(1, PRIMARY[2]);
  fillShape(ctx, shape, g);
  const len = Math.hypot(f.tip.x - f.root.x, f.tip.y - f.root.y);
  const ux = (f.tip.x - f.root.x) / len;
  const uy = (f.tip.y - f.root.y) / len;
  const angle = Math.atan2(uy, ux);
  const oval = (along: number, rx: number, ry: number, fill: string): void => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(f.tip.x - ux * along, f.tip.y - uy * along, rx, ry, angle, 0, Math.PI * 2);
    ctx.fill();
  };
  within(ctx, shape, () => {
    // A soft sheen along the upper vane, the shaft, and the white tip (a rounded spot, not a cut).
    softLine(ctx, [{ x: f.root.x + ux * 40, y: f.root.y + uy * 40 - w0 * 0.22 }, { x: f.tip.x - ux * 30, y: f.tip.y - uy * 30 - w1 * 0.2 }], 2.6, '#5a606c', far ? 0.16 : 0.32, 3);
    softLine(ctx, [f.root, { x: f.tip.x - ux * (f.white + 3), y: f.tip.y - uy * (f.white + 3) }], 0.9 * px, '#6a707c', 0.4, 1);
    oval(f.white * 0.15, f.white * 1.05, w1 * 0.75, far ? '#cfd2da' : '#f6f6f9');
    dab(ctx, f.tip.x - ux * f.white * 0.9, f.tip.y - uy * f.white * 0.9 + w1 * 0.2, 3, '140,146,170', 0.3);
  });
  inkLine(ctx, shape, 0.9, far ? 0.4 : 0.6, boil, true);
}

/** Rows of covert feathers: soft dark scallops with pale fringes. */
function coverts(ctx: CanvasRenderingContext2D, pal: Palette, px: number): void {
  const [lit] = pal.back;
  const rows: readonly { readonly y: number; readonly x0: number; readonly x1: number; readonly w: number }[] = [
    { y: -308, x0: 50, x1: -60, w: 20 },
    { y: -290, x0: 56, x1: -96, w: 24 },
    { y: -270, x0: 54, x1: -132, w: 28 },
    { y: -250, x0: 40, x1: -160, w: 32 },
  ];
  rows.forEach((r, row) => {
    for (let x = r.x0; x > r.x1; x -= r.w) {
      const y = r.y + (r.x0 - x) * 0.08;
      const arc = [{ x: x + r.w * 0.5, y: y - 3 }, { x: x + r.w * 0.1, y: y + 4 }, { x: x - r.w * 0.45, y: y + 4.5 }];
      const j = Math.sin(x * 0.37 + row * 1.7);
      const a = arc.map((q, k) => ({ x: q.x, y: q.y + j * (k === 1 ? 1.5 : 0) }));
      softLine(ctx, a.map((q) => ({ x: q.x, y: q.y + 2.5 })), 5, '#08090c', 0.1, 3);
      softLine(ctx, a, 1.2 * px, lit, 0.16 + 0.05 * row + 0.06 * j, 1);
    }
  });
}

export function paintWing(ctx: CanvasRenderingContext2D, pal: Palette, boil: number): void {
  const px = unitPx(ctx);
  const [lit, mid, dark] = pal.back;
  // The far wing's primaries, just above the near ones, in shade.
  paintPrimary(ctx, { root: { x: -170, y: -266 }, tip: { x: -344, y: -257 }, white: 3 }, 14, 7, true, boil);
  for (const f of NEAR_PRIMARIES) paintPrimary(ctx, f, 16, 7.5, false, boil);
  const g = ctx.createLinearGradient(0, -330, 0, -226);
  g.addColorStop(0, lit);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, dark);
  fillShape(ctx, MAIN, g);
  within(ctx, MAIN, () => {
    dab(ctx, 20, -322, 90, '255,255,255', 0.16);
    dab(ctx, 70, -284, 34, '10,12,18', 0.3);
    dab(ctx, -150, -262, 50, '10,12,18', 0.25);
    coverts(ctx, pal, px);
    // The scapular crescent: a narrow white band between the scapulars and the tertials, shaded above.
    const scap = [{ x: -60, y: -322 }, { x: -100, y: -313 }, { x: -136, y: -301 }, { x: -160, y: -289 }, { x: -170, y: -280 }];
    softLine(ctx, scap.map((q) => ({ x: q.x + 1, y: q.y - 4 })), 6, '#07080b', 0.3, 3);
    softLine(ctx, scap, 4.6, '#f5f6f9', 1, 2);
    // The tertials: big rounded feathers at the back, each edged white; the last ones make the broad crescent.
    for (const k of [34, 20]) {
      const arc = TERTIAL_EDGE.map((q) => ({ x: q.x + k * 0.9, y: q.y + k * 0.1 }));
      softLine(ctx, arc.map((q) => ({ x: q.x + 2, y: q.y - 2 })), 6, '#07080b', 0.22, 3);
      softLine(ctx, arc, 3, '#e6e8ee', 0.55, 2);
    }
    ctx.save();
    ctx.strokeStyle = '#f7f7fa';
    ctx.lineWidth = 15;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    TERTIAL_EDGE.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.stroke();
    ctx.restore();
    haze(ctx, TERTIAL_EDGE.map((q) => ({ x: q.x + 8, y: q.y - 0.5 })), 9, '#f2f3f7', 0.7);
    softLine(ctx, TERTIAL_EDGE.map((q) => ({ x: q.x + 9, y: q.y - 1 })), 2.5, '#9aa0b6', 0.35, 2);
    // The white trailing edge of the secondaries, with the feather tips' little steps.
    softLine(ctx, TRAILING_EDGE, 15, '#f4f5f8', 0.96, 4);
    softLine(ctx, TRAILING_EDGE.map((q) => ({ x: q.x, y: q.y - 7.5 })), 3, '#06070a', 0.3, 3);
    for (let x = -160; x < 40; x += 17) {
      const y = -229 - 0.5 * Math.abs(x + 60) * 0.12;
      softLine(ctx, [{ x, y: y - 6 }, { x: x - 3, y: y + 1 }], 0.9 * px, '#6d7388', 0.5, 1);
    }
  });
  inkLine(ctx, MAIN, 1.2, 0.74, boil, true);
  inkLine(ctx, TERTIAL_EDGE.map((q) => ({ x: q.x + 34 * 0.9, y: q.y + 3.4 })), 0.8, 0.3, boil);
}
