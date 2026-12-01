import { cub, type Draw, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { NECK_ROOT } from './cobraCoils';
import { C, ramp } from './cobraTone';
import { glazeIn, inside, place, through } from './paint';

/**
 * The neck and the spread hood as one form, its front towards us (the cobra
 * faces right, turned three-quarters to the viewer): the neck rises out of
 * the coils and widens into a broad rounded hood, widest a third of the way
 * down, its near (left) lobe wider than the far one. The front is pale: a
 * cream throat crossed by the belly plates, two dark spots high on the
 * lobes and a dark band below them (as on Naja naja's underside), buff
 * lobes with the long ribs showing faintly under the skin, and the brown of
 * the back showing at the rims where the hood curls back.
 */

export interface HoodPose {
  /** The back of the head, on the hood's top (the head pivots here). */
  readonly at: Pt;
  readonly lean: number;
  readonly spread: number;
}

/** Half widths: the neck, and the hood's lobes fully spread (near/left, far/right). */
const NECK = { l: 30, r: 27 } as const;
const LOBE = { l: 138, r: 98 } as const;
/** Down from the hood's top: where it is widest, and how far below that it has narrowed into the neck. */
const WIDE = 78;
const TAPER = 270;
const CAP = 12;

/** The front's colour by how far out from the middle it is (0 the throat's middle .. 1 the rim): a thin brown rim, flat buff lobes, a cream throat. */
const FRONT_STOPS: readonly (readonly [number, string])[] = [
  [1, '#4a3318'], [0.95, '#6c4e28'], [0.9, '#8f6f42'], [0.84, '#a3844f'], [0.55, '#ad8f5c'], [0.44, '#c3a571'], [0.36, '#dcc495'], [0.26, '#e8d6aa'], [0, '#efe0b8'],
];
const BANDS = 44;
const FRONT = Array.from({ length: BANDS }, (_, i) => {
  const k = 1 - (i / BANDS) * 0.84;
  let j = 0;
  while (j < FRONT_STOPS.length - 2 && FRONT_STOPS[j + 1]![0] > k) j++;
  const [k0, c0] = FRONT_STOPS[j]!;
  const [k1, c1] = FRONT_STOPS[j + 1]!;
  return { k, colour: ramp([c0, c1], 11)[Math.round(((k0 - k) / (k0 - k1)) * 10)]! };
});

const smooth = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

export interface Front {
  /** The spine from the cap above the head's back down to the neck's root, with its distance down from the top. */
  readonly spine: readonly Pt[];
  readonly down: readonly number[];
  readonly right: readonly Pt[];
  readonly wl: readonly number[];
  readonly wr: readonly number[];
  readonly shape: Pt[];
}

/** 0 .. 1: how far out the hood is at `d` down from the top, folded into the neck at 0 spread. */
function lobe(d: number, taper: number): number {
  if (d < WIDE) return Math.sqrt(Math.max(0, 1 - ((WIDE - d) / (WIDE + CAP)) ** 2));
  // Below its widest the hood narrows in long, nearly straight lines (a shield, not a bulb), easing into the neck.
  const u = Math.min(1, (d - WIDE) / taper);
  return 1 - (0.75 * u ** 1.15 + 0.25 * smooth(u));
}

export function frontOf(p: HoodPose): Front {
  const up = place(pt(0, 0), p.lean, pt(0, -1));
  const top = pt(p.at.x + up.x * CAP, p.at.y + up.y * CAP);
  const k = Math.min(260, Math.hypot(p.at.x - NECK_ROOT.x, p.at.y - NECK_ROOT.y) * 0.55);
  const curve = cub(p.at, pt(p.at.x - up.x * k, p.at.y - up.y * k), pt(NECK_ROOT.x, NECK_ROOT.y - 110), NECK_ROOT, 40);
  const spine = [top, ...curve];
  const down: number[] = [-CAP];
  for (let i = 1; i < spine.length; i++) down.push(down[i - 1]! + Math.hypot(spine[i]!.x - spine[i - 1]!.x, spine[i]!.y - spine[i - 1]!.y));
  const right = spine.map((_, i) => {
    const a = spine[Math.max(0, i - 1)]!;
    const b = spine[Math.min(spine.length - 1, i + 1)]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    // The spine runs down; this normal points to the viewer's right, the far lobe's side.
    return pt((b.y - a.y) / len, -(b.x - a.x) / len);
  });
  // A low, bent pose has less neck to spread over: the hood narrows into the neck sooner, well above the coils.
  const taper = Math.max(120, Math.min(TAPER, down[down.length - 1]! - WIDE - 70));
  const half = (n: number, l: number, d: number): number => {
    const e = lobe(d, taper);
    if (d < WIDE) return (n + (l - n) * p.spread) * e;
    return n + (l - n) * p.spread * e;
  };
  const wl = down.map((d) => half(NECK.l, LOBE.l, d));
  const wr = down.map((d) => half(NECK.r, LOBE.r, d));
  const at = (k2: number): Pt[] => {
    const far = spine.map((q, i) => pt(q.x + right[i]!.x * wr[i]! * k2, q.y + right[i]!.y * wr[i]! * k2));
    const near = spine.map((q, i) => pt(q.x - right[i]!.x * wl[i]! * k2, q.y - right[i]!.y * wl[i]! * k2));
    return [...far, ...near.reverse()];
  };
  return { spine, down, right, wl, wr, shape: at(1) };
}

/** A point on the front: `d` down from the top, `k` across (−1 the near rim, 0 the middle, +1 the far rim). */
export function frontPt(f: Front, d: number, k: number): Pt {
  let i = 0;
  while (i < f.down.length - 2 && f.down[i + 1]! < d) i++;
  const u = Math.max(0, Math.min(1, (d - f.down[i]!) / ((f.down[i + 1]! - f.down[i]!) || 1)));
  const mix = (a: number, b: number): number => a + (b - a) * u;
  const q = pt(mix(f.spine[i]!.x, f.spine[i + 1]!.x), mix(f.spine[i]!.y, f.spine[i + 1]!.y));
  const r = pt(mix(f.right[i]!.x, f.right[i + 1]!.x), mix(f.right[i]!.y, f.right[i + 1]!.y));
  const w = k < 0 ? mix(f.wl[i]!, f.wl[i + 1]!) : mix(f.wr[i]!, f.wr[i + 1]!);
  return pt(q.x + r.x * w * k, q.y + r.y * w * k);
}

/** The front's outline at `k` of its width (the bands painted from the rim in). */
function shapeAt(f: Front, k: number): Pt[] {
  const far = f.spine.map((q, i) => pt(q.x + f.right[i]!.x * f.wr[i]! * k, q.y + f.right[i]!.y * f.wr[i]! * k));
  const near = f.spine.map((q, i) => pt(q.x - f.right[i]!.x * f.wl[i]! * k, q.y - f.right[i]!.y * f.wl[i]! * k));
  return [...far, ...near.reverse()];
}

/** A line across the front at `d`, from `k0` to `k1`. */
const across = (f: Front, d: number, k0: number, k1: number, sag = 0): Pt[] =>
  through([frontPt(f, d + sag, k0), frontPt(f, d, (k0 + k1) / 2), frontPt(f, d + sag, k1)], 6);

export function paintFront(d: Draw, f: Front, spread: number): void {
  const { ctx } = d.pen;
  const body = [f.shape];
  inside(ctx, body, () => {
    // Rim to throat in bands, so the lobes round towards us and the throat glows pale.
    for (const b of FRONT) d.pen.fill(shapeAt(f, b.k), b.colour, 1);
    // The neck's sides turn away from us as round as the body's.
    glazeIn(d, body, frontPt(f, WIDE + TAPER + 60, -0.9), 22, 120, 0, C.shade, 0.35);
    glazeIn(d, body, frontPt(f, WIDE + TAPER + 60, 0.9), 22, 120, 0, C.shade, 0.45);
    // The ribs fanning out under the skin of each lobe, each a faint ridge: a light line over a dark one.
    for (const side of [-1, 1] as const) {
      const count = side < 0 ? 9 : 7;
      for (let j = 0; j < count; j++) {
        const dRoot = 10 + (j / (count - 1)) * 210;
        const root = frontPt(f, dRoot, side * 0.3);
        const mid = frontPt(f, dRoot - 18, side * 0.66);
        const end = frontPt(f, dRoot - 34 - j * 2, side * 0.97);
        d.pen.hair(through([root, mid, end], 6), 2.4, C.shade, 0.24 * spread);
        d.pen.hair(through([root, mid, end], 6).map((q) => pt(q.x + 2.5, q.y - 3)), 1.6, C.light, 0.24 * spread);
      }
    }
    // The small smooth scales of the lobes, in rows that follow the hood's curve.
    const lobeScales = new Path2D();
    for (let dd = 4; dd < 300; dd += 8) {
      const row = Math.round(dd / 8) % 2 ? 0.035 : 0;
      for (const side of [-1, 1] as const) {
        for (let k = 0.44 + row; k < 0.97; k += 0.07) {
          const c = frontPt(f, dd, side * k);
          const o = frontPt(f, dd + 3, side * (k + 0.03));
          lobeScales.moveTo(c.x - 3, c.y);
          lobeScales.quadraticCurveTo(o.x, o.y, c.x + 3, c.y + 1);
        }
      }
    }
    ctx.save();
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = 'rgba(40, 26, 10, 0.16)';
    ctx.stroke(lobeScales);
    ctx.restore();
    // The hood's top, behind and above the head, is the back of the neck: brown, so the head's back runs on into it.
    const crown = frontPt(f, 4, -0.05);
    glaze(ctx, crown.x, crown.y, 70, 34, 0, '#7d5c30', 0.85);
    // The belly plates down the throat and the neck.
    for (let y = 24; y < f.down[f.down.length - 1]!; y += 11) d.pen.hair(across(f, y, -0.36, 0.36, 3), 1, C.plate, 0.32);
    // The dark throat bands low on the hood (Naja naja's underside), the upper one broad, the lower faint.
    // A broad collar of dark ventral scales right across the front, edged in rows of scales (not a single curved line).
    const wavy = (d0: number, from: number, to: number): Pt[] =>
      through(Array.from({ length: 9 }, (_, i) => frontPt(f, d0 + 3 * Math.sin(i * 2.7 + d0), from + ((to - from) * i) / 8)), 4);
    const collar = [...wavy(238, -1, 1), ...wavy(270, 1, -1)];
    d.pen.fill(collar, C.band, 0.62);
    d.pen.stroke(across(f, 288, -0.9, 0.9, 0), 4, C.band, 0.3, false);
    // Light from the upper left: the near lobe catches it, the far lobe and the throat's far side fall into shade.
    const near = frontPt(f, 70, -0.55);
    glaze(ctx, near.x, near.y, 70, 46, -0.4, C.light, 0.16);
    const shine = frontPt(f, 52, -0.4);
    glaze(ctx, shine.x, shine.y, 18, 8, -0.5, '#ffffff', 0.2);
    const far = frontPt(f, 110, 0.75);
    glaze(ctx, far.x, far.y, 70, 150, 0.1, C.shade, 0.2);
    const throat = frontPt(f, 60, 0.12);
    glaze(ctx, throat.x, throat.y, 40, 70, 0, '#fffaf0', 0.3);
  });
}
