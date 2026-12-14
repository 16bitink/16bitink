import type { Pt } from './geometry';

/**
 * The lure on the tongue, drawn in world px (the face-on turtle's): a short pale stem from the tongue that forks
 * into two worm-like arms, each wriggling along its length. Painted as a rounded fleshy worm in muted flesh tones:
 * darker edges and a light core, soft ring creases, a wet gloss down each fork, rounded tapered tips, a base that
 * darkens into the tongue with no hard bottom edge, and a soft contact shadow on the tongue.
 */

export interface LureState {
  /** Wriggle phase, radians (whole cycles per loop, so it is where it was at the seam). */
  readonly phase: number;
  /** How hard it wriggles, 0 still .. 1 wild. */
  readonly wiggle: number;
  /** 0 hidden .. 1 shown (the jaws shut over it). */
  readonly alpha: number;
}

const STEM = 36;
const ARM = 64;
const STEM_W = 18;
const TIP_W = 8;
const STEPS = 14;
/** Each arm's lean from upright, radians: left then right. */
const SPREAD = [-0.62, 0.55] as const;

/** Points along a curve that starts at `from` heading `heading` (0 = up) and bends as it goes. */
function spine(from: Pt, heading: number, length: number, bend: (s: number) => number): Pt[] {
  const pts: Pt[] = [from];
  let x = from.x;
  let y = from.y;
  for (let i = 1; i <= STEPS; i++) {
    const s = i / STEPS;
    const a = heading + bend(s);
    x += Math.sin(a) * (length / STEPS);
    y -= Math.cos(a) * (length / STEPS);
    pts.push({ x, y });
  }
  return pts;
}

/** The outline of a tube along `pts`, `w(s)` wide, closed round both ends. */
function tube(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: (s: number) => number): void {
  const left: Pt[] = [];
  const right: Pt[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const half = w(i / (pts.length - 1)) / 2;
    left.push({ x: p.x + nx * half, y: p.y + ny * half });
    right.push({ x: p.x - nx * half, y: p.y - ny * half });
  });
  const tip = pts[pts.length - 1]!;
  const prev = pts[pts.length - 2]!;
  const tl = Math.hypot(tip.x - prev.x, tip.y - prev.y) || 1;
  const cap = w(1) / 2;
  ctx.beginPath();
  ctx.moveTo(left[0]!.x, left[0]!.y);
  for (const p of left) ctx.lineTo(p.x, p.y);
  // A rounded tip: a cubic close to a half circle.
  const dx = ((tip.x - prev.x) / tl) * cap * 1.33;
  const dy = ((tip.y - prev.y) / tl) * cap * 1.33;
  const l = left[left.length - 1]!;
  const r = right[right.length - 1]!;
  ctx.bezierCurveTo(l.x + dx, l.y + dy, r.x + dx, r.y + dy, r.x, r.y);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i]!.x, right[i]!.y);
  ctx.closePath();
}

/** Muted flesh tones, darkest at the edges and the base, lightest down the core; sit in the painting's warm light. */
const EDGE = 'rgb(118, 72, 66)';
const BANDS = [
  { f: 0.86, colour: 'rgba(150, 96, 88, 0.9)' },
  { f: 0.68, colour: 'rgba(176, 122, 110, 0.75)' },
  { f: 0.5, colour: 'rgba(196, 146, 132, 0.6)' },
  { f: 0.3, colour: 'rgba(212, 168, 152, 0.5)' },
] as const;
/** The tongue's own shade near the root, so the base melts into it. */
const TONGUE = 'rgba(104, 82, 72, ';

/** A round-capped stroke along `pts` whose width follows the tube, `f` of it, from s0 to s1 along the spine. */
function along(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: (s: number) => number, f: number, dx = 0, dy = 0, s0 = 0, s1 = 1): void {
  const n = pts.length - 1;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const s = i / n;
    if (s < s0 || s >= s1) continue;
    const a = pts[i]!;
    const b = pts[i + 1]!;
    ctx.lineWidth = Math.max(0.6, w(s + 0.5 / n) * f);
    ctx.beginPath();
    ctx.moveTo(a.x + dx * w(s), a.y + dy * w(s));
    ctx.lineTo(b.x + dx * w(s), b.y + dy * w(s));
    ctx.stroke();
  }
}

/**
 * One fleshy tube: a dark edge colour, lighter bands towards the core (a cylinder lit from the upper left), soft
 * ring creases, a wet gloss down its length, then its base darkened into the tongue's shade. `base` true for the
 * stem (it grows out of the tongue), false for an arm (it grows out of the stem, where the stem hides its root).
 */
function paintTube(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: (s: number) => number, base: boolean): void {
  ctx.save();
  tube(ctx, pts, w);
  ctx.fillStyle = EDGE;
  ctx.fill();
  ctx.clip();
  // Cylinder: each band a little narrower, lighter and nudged towards the light.
  BANDS.forEach((b, i) => {
    ctx.strokeStyle = b.colour;
    along(ctx, pts, w, b.f, -0.03 * i, -0.02 * i);
  });
  // Soft ring creases: faint dark arcs across the tube, each with a pale lip just above it.
  const n = pts.length - 1;
  for (let i = 2; i < n; i += 2) {
    const p = pts[i]!;
    const q = pts[i + 1]!;
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const tx = (q.x - p.x) / len;
    const ty = (q.y - p.y) / len;
    const half = w(i / n) / 2;
    for (const [shift, colour] of [[0, 'rgba(96, 52, 46, 0.22)'], [1.4, 'rgba(236, 200, 186, 0.16)']] as const) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(p.x - ty * half + tx * shift, p.y + tx * half + ty * shift);
      ctx.quadraticCurveTo(p.x + tx * (half * 0.45 + shift), p.y + ty * (half * 0.45 + shift), p.x + ty * half + tx * shift, p.y - tx * half + ty * shift);
      ctx.stroke();
    }
  }
  // The wet gloss: a soft broad sheen with a bright thin streak inside it, on the lit side.
  ctx.strokeStyle = 'rgba(250, 226, 214, 0.22)';
  along(ctx, pts, w, 0.26, -0.16, -0.06, 0.12, 0.92);
  ctx.strokeStyle = 'rgba(255, 248, 242, 0.62)';
  along(ctx, pts, w, 0.09, -0.17, -0.07, 0.2, 0.84);
  // A dot of shine near the tip.
  const tip = pts[Math.max(1, n - 2)]!;
  ctx.fillStyle = 'rgba(255, 248, 242, 0.55)';
  ctx.beginPath();
  ctx.arc(tip.x - w(0.9) * 0.18, tip.y - w(0.9) * 0.08, Math.max(0.8, w(0.9) * 0.1), 0, Math.PI * 2);
  ctx.fill();
  // The base darkens into the tongue.
  if (base) {
    const a = pts[0]!;
    const b = pts[Math.round(n * 0.6)]!;
    const g = ctx.createLinearGradient(a.x, a.y + 4, b.x, b.y);
    g.addColorStop(0, `${TONGUE}0.95)`);
    g.addColorStop(0.35, `${TONGUE}0.5)`);
    g.addColorStop(1, `${TONGUE}0)`);
    ctx.fillStyle = g;
    ctx.fillRect(a.x - 40, b.y - 10, 80, a.y - b.y + 30);
  }
  ctx.restore();
  // A thin soft outline, fading out towards the root so there is no hard bottom edge.
  ctx.save();
  tube(ctx, pts, w);
  const a = pts[0]!;
  const z = pts[n]!;
  const g = ctx.createLinearGradient(a.x, a.y, z.x, z.y);
  g.addColorStop(0, base ? 'rgba(60, 32, 28, 0)' : 'rgba(60, 32, 28, 0.35)');
  g.addColorStop(base ? 0.45 : 0.2, 'rgba(60, 32, 28, 0.45)');
  // The stem's top end melts into the arms at the fork; an arm's tip keeps its line.
  if (base) g.addColorStop(0.72, 'rgba(60, 32, 28, 0.4)');
  g.addColorStop(1, base ? 'rgba(60, 32, 28, 0)' : 'rgba(60, 32, 28, 0.5)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 1;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A soft dark pool on the tongue round the root and under the arms: it sits on the tongue, not on the picture. */
function contactShadow(ctx: CanvasRenderingContext2D, root: Pt): void {
  ctx.save();
  ctx.translate(root.x + 4, root.y - 8);
  ctx.scale(1, 0.38);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 40);
  g.addColorStop(0, 'rgba(36, 20, 16, 0.5)');
  g.addColorStop(0.5, 'rgba(36, 20, 16, 0.22)');
  g.addColorStop(1, 'rgba(36, 20, 16, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The two arms' and the stem's spines, for drawing and for checks. */
export function lureSpines(root: Pt, s: LureState): { readonly stem: Pt[]; readonly arms: readonly Pt[][] } {
  const sway = 0.12 * s.wiggle * Math.sin(s.phase * 0.5);
  const stem = spine(root, sway, STEM, (u) => 0.1 * s.wiggle * Math.sin(s.phase + u * 2));
  const fork = stem[stem.length - 1]!;
  const arms = SPREAD.map((lean, i) => {
    const off = i === 0 ? 0 : 2.1;
    return spine(fork, lean + sway, ARM, (u) => s.wiggle * (0.15 + 0.85 * u) * 0.75 * Math.sin(s.phase + off - u * 4.2));
  });
  return { stem, arms };
}

/** The box round the root the lure is painted in (world px): wide enough for both arms at their widest wriggle. */
const BOX = { left: 120, right: 120, up: 130, down: 24 } as const;
/** How far up from the root the base fades in from nothing, world px. */
const BASE_FADE = 22;
let layer: HTMLCanvasElement | null = null;

/**
 * Painted on a layer of its own at the screen's resolution, so its base can be faded out where it grows from the
 * tongue (no hard bottom edge), then laid on the picture.
 */
export function drawLure(ctx: CanvasRenderingContext2D, root: Pt, s: LureState): void {
  if (s.alpha <= 0) return;
  const { stem, arms } = lureSpines(root, s);
  const m = ctx.getTransform();
  const k = Math.max(1, Math.hypot(m.a, m.b));
  const x0 = root.x - BOX.left;
  const y0 = root.y - BOX.up;
  const w = BOX.left + BOX.right;
  const h = BOX.up + BOX.down;
  layer ??= document.createElement('canvas');
  layer.width = Math.ceil(w * k);
  layer.height = Math.ceil(h * k);
  const lc = layer.getContext('2d');
  if (!lc) throw new Error('snapper lure: no 2d context for the lure layer');
  lc.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
  // Arms taper to rounded tips; the stem flares a little where it grows from the tongue.
  for (const arm of arms) paintTube(lc, arm, (u) => STEM_W * 0.82 + (TIP_W - STEM_W * 0.82) * u ** 1.3, false);
  paintTube(lc, stem, (u) => STEM_W + 4 * (1 - u) ** 2, true);
  // Fade the base out into the tongue.
  const fade = lc.createLinearGradient(0, root.y + 2, 0, root.y - BASE_FADE);
  fade.addColorStop(0, 'rgba(0, 0, 0, 1)');
  fade.addColorStop(0.45, 'rgba(0, 0, 0, 0.55)');
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  lc.globalCompositeOperation = 'destination-out';
  lc.fillStyle = fade;
  lc.fillRect(x0, root.y - BASE_FADE, w, BASE_FADE + BOX.down);
  lc.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.globalAlpha = s.alpha;
  contactShadow(ctx, root);
  ctx.drawImage(layer, x0, y0, w, h);
  ctx.restore();
}
