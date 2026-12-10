import { spineOf } from '../pythonbear/python';
import type { Pt } from '../sprites';

/**
 * The pole scene's layout in world px (the wide shot is the 1080×1920 frame
 * itself; the close shots are the same world through a zoomed camera).
 * Seen from slightly below: the concrete pole tapers to its top, where a
 * stacked insulator holds the nearest wire (A, the bird's); two more wires
 * (B, C), further back, ride brackets on the pole's left and pass behind it.
 * The python's neck rises beside the insulator, its head below wire A,
 * reaching up toward the bird (so in frame 1 nothing of it crosses that wire). The python's path runs from the
 * head end (at the wire) down its neck along the pole's front, then round
 * and round the pole in a helix to below the frame: front arcs (in front of
 * the pole) bow up, as rings do seen from below; back arcs hide behind it.
 */
export const POLE = { x: 360, top: 830, rTop: 92, rBottom: 136 } as const;
export const poleR = (y: number): number => POLE.rTop + ((POLE.rBottom - POLE.rTop) * Math.max(0, y - POLE.top)) / (1920 - POLE.top);

/** The stacked insulator on the pole's top: from its base on the pole up to the wire's clamp. */
export const INSULATOR = { x: POLE.x, base: POLE.top + 6, top: 712, discs: 6, r: 52 } as const;
/** The brackets on the pole's left that hold wires B and C on small pin insulators. */
export const BRACKET_X = 252;

export interface Wire {
  readonly y0: number;
  /** Rise per px to the right (it sags gently away from the pole). */
  readonly slope: number;
  readonly r: number;
}
export const WIRE_A: Wire = { y0: INSULATOR.top - 4, slope: 0.034, r: 5.5 };
export const WIRE_B: Wire = { y0: 884, slope: -0.012, r: 3.6 };
export const WIRE_C: Wire = { y0: 958, slope: 0.01, r: 3.6 };
/** Wire y at world x (its centre line), measured from the pole. */
export const wireY = (w: Wire, x: number): number => w.y0 + w.slope * (x - POLE.x) + 0.00004 * (x - POLE.x) ** 2;

/** Where the bird perches: its feet gripping wire A. */
export const PERCH: Pt = { x: 840, y: wireY(WIRE_A, 840) - WIRE_A.r };
/** The bird's size: world px per bird unit (about 135 units bill to tail, so about 350 px). */
export const BIRD_K = 2.6;

// ---------------------------------------------------------------- the python's path

/** The helix: centre line radius, the ring's lift seen from below, and the climb per turn. */
export const HELIX = { R: 214, lift: 0.2, pitch: 330, turns: 4.2, topY: 1032, thetaTop: 0.6 } as const;
/** Where a coil turns round the pole's side (|cos θ| under this) it is drawn as an elbow, not a strip (the strip would fold). */
export const SIDE_COS = 0.5;
/** The body's widths: the neck at the head, the full body behind it. */
export const BODY = { neck: 96, full: 168, grow: 620, length: 4600 } as const;

/** The neck's knots from the head end (beyond the wire) back down to the top of the helix. */
const NECK_KNOTS: readonly Pt[] = [
  { x: 900, y: 700 }, { x: 800, y: 762 }, { x: 740, y: 800 }, { x: 670, y: 845 }, { x: 620, y: 885 }, { x: 582, y: 934 }, { x: 540, y: 975 },
];

export interface PathPoint extends Pt {
  /** Arc length from the head end, world px. */
  readonly s: number;
  /** In front of the pole (drawn over it). */
  readonly front: boolean;
  /** cos θ round the pole (1 on the neck): near 0 at the pole's sides. */
  readonly cos: number;
}

function helixPoint(theta: number): Pt & { front: boolean; cos: number } {
  const { R, lift, pitch, topY, thetaTop } = HELIX;
  const y = topY + ((thetaTop - theta) / (Math.PI * 2)) * pitch;
  const r = R * (1 + (0.07 * Math.max(0, y - topY)) / 900);
  return { x: POLE.x + r * Math.sin(theta), y: y - lift * r * Math.cos(theta), front: Math.cos(theta) > 0, cos: Math.cos(theta) };
}

function buildPath(): PathPoint[] {
  const neck = spineOf([...NECK_KNOTS, helixPoint(HELIX.thetaTop)], 4);
  const pts: (Pt & { front: boolean; cos: number })[] = neck.slice(0, -1).map((p) => ({ x: p.x, y: p.y, front: true, cos: 1 }));
  pts.push(helixPoint(HELIX.thetaTop));
  const n = Math.ceil(HELIX.turns * 260);
  for (let i = 1; i <= n; i++) pts.push(helixPoint(HELIX.thetaTop - (i / n) * HELIX.turns * Math.PI * 2));
  let s = 0;
  return pts.map((p, i) => {
    if (i > 0) s += Math.hypot(p.x - pts[i - 1]!.x, p.y - pts[i - 1]!.y);
    return { x: p.x, y: p.y, s, front: p.front, cos: p.cos };
  });
}

export const PATH: readonly PathPoint[] = buildPath();
export const PATH_LEN = PATH[PATH.length - 1]!.s;

/** The point on the path at arc length s (clamped). */
export function pathAt(s: number): Pt {
  const c = Math.max(0, Math.min(PATH_LEN, s));
  let lo = 0;
  let hi = PATH.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (PATH[mid]!.s <= c) lo = mid;
    else hi = mid;
  }
  const a = PATH[lo]!;
  const b = PATH[hi]!;
  const u = b.s > a.s ? (c - a.s) / (b.s - a.s) : 0;
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}

/** The arc length of the path point nearest p (on the neck). */
export function sNear(p: Pt): number {
  let best = 0;
  let d = Infinity;
  for (const q of PATH.slice(0, 400)) {
    const e = Math.hypot(q.x - p.x, q.y - p.y);
    if (e < d) {
      d = e;
      best = q.s;
    }
  }
  return best;
}

/** The body's width d px behind the head: the neck widening to the full body, the tail tapering at the far end. */
export function widthAt(d: number): number {
  const u = Math.max(0, Math.min(1, d / BODY.grow));
  const neck = BODY.neck + (BODY.full - BODY.neck) * u * u * (3 - 2 * u);
  const t = Math.max(0, Math.min(1, (d - (BODY.length - 900)) / 900));
  return neck * (1 - 0.85 * t * t * (3 - 2 * t));
}

/** Head positions (arc length of the neck's join to the head): frame 1, the push-in's end, touching the wire. */
export const HEAD_S = {
  hook: sNear({ x: 555, y: 960 }),
  close: sNear({ x: 604, y: 904 }),
  zap: sNear({ x: 650, y: 862 }),
} as const;
