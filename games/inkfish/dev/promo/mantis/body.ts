import { INK, type Pt } from '../../../src/art/pen';
import { drawTube, rgb } from '../inky/paint';
import { resample, spline } from '../octopus/geom';
import { lerp } from '../short';
import { drawEye } from './eye';
import { CLUB, CREAM, LIGHT, limb, OLIVE, penOf, pt, shape, speckle } from './ink';

/**
 * Tyson from the side, facing right: a long low body of overlapping rings, a
 * fan of a tail with spines, leaf-shaped swimmerets under it, three pairs of
 * thin walking legs, eyes on stalks, and the big raptorial leg folded under
 * his front. The leg's last joint swings forward, club first, when he
 * strikes. Tail to face he is 1000 units long.
 */
export interface Side {
  /** 0 stretched out straight .. 1 reared up, front half off the floor .. 2 bolt upright on his tail. */
  readonly rear: number;
  /** 0 folded .. 1 struck out, near and far leg. */
  readonly strike: number;
  readonly farStrike: number;
  readonly gaze: Pt;
  readonly angry: number;
  /** Radians, going round a whole number of times a loop. */
  readonly sway: number;
  /** Where the floor is, in his units. */
  readonly floor: number;
}

const FLAT: readonly Pt[] = [pt(-430, 14), pt(-300, -14), pt(-150, -30), pt(20, -34), pt(180, -28), pt(320, -20), pt(440, -8)];
const REARED: readonly Pt[] = [pt(-400, 176), pt(-290, 128), pt(-160, 104), pt(-26, 70), pt(84, -30), pt(160, -168), pt(262, -262)];
const UPRIGHT: readonly Pt[] = [pt(-380, 330), pt(-240, 328), pt(-90, 290), pt(20, 170), pt(56, 10), pt(96, -140), pt(216, -216)];

const N = 121;
interface Spine { readonly pts: readonly Pt[] }
export function spineOf(rear: number, sway: number): Spine {
  const breathe = 5 * Math.sin(sway * 10);
  const [from, to, u] = rear <= 1 ? [FLAT, REARED, rear] : [REARED, UPRIGHT, rear - 1];
  return { pts: resample(spline(from.map((p, i) => pt(lerp(p.x, to[i]!.x, u), lerp(p.y, to[i]!.y, u) + (breathe * i) / 6)), 14), N) };
}

interface At { readonly p: Pt; readonly along: Pt; readonly up: Pt }
function at(s: Spine, u: number): At {
  const i = Math.max(0, Math.min(N - 1, Math.round(u * (N - 1))));
  const [a, b] = [s.pts[Math.max(0, i - 2)]!, s.pts[Math.min(N - 1, i + 2)]!];
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const along = pt((b.x - a.x) / d, (b.y - a.y) / d);
  return { p: s.pts[i]!, along, up: pt(along.y, -along.x) };
}
/** A point `f` px forward and `h` px up from the spine at u. */
const off = (s: Spine, u: number, f: number, h: number): Pt => {
  const a = at(s, u);
  return pt(a.p.x + a.along.x * f + a.up.x * h, a.p.y + a.along.y * f + a.up.y * h);
};

const WIDTH: readonly (readonly [number, number])[] = [[0, 56], [0.1, 70], [0.3, 73], [0.5, 66], [0.66, 60], [0.78, 72], [0.9, 66], [1, 44]];
function radius(u: number): number {
  let i = 0;
  while (i < WIDTH.length - 2 && u > WIDTH[i + 1]![0]) i++;
  const [[a, ra], [b, rb]] = [WIDTH[i]!, WIDTH[i + 1]!];
  return lerp(ra, rb, Math.max(0, Math.min(1, (u - a) / (b - a))));
}

/** The rings of his back from the tail forward, then the carapace. */
const RINGS: readonly (readonly [number, number])[] = [[0.02, 0.1], [0.1, 0.18], [0.18, 0.26], [0.26, 0.34], [0.34, 0.42], [0.42, 0.5], [0.5, 0.555], [0.555, 0.61], [0.61, 0.665], [0.665, 0.72], [0.72, 1]];

function drawRing(ctx: CanvasRenderingContext2D, s: Spine, ring: readonly [number, number], i: number, boil: number): void {
  const [a, b] = ring;
  const pen = penOf(ctx, 700 + i, boil, 0.9);
  const carapace = i === RINGS.length - 1;
  const [i0, i1] = [Math.round(a * (N - 1)), Math.round(Math.min(1, b + 0.012) * (N - 1))];
  const path = s.pts.slice(i0, i1 + 1);
  const r = (u: number): number => radius(lerp(a, b, u)) * (1.09 - 0.1 * u);
  // The ring's back edge, bulging over the one behind.
  const back = Array.from({ length: 17 }, (_, k) => {
    const v = -1 + (k / 16) * 2;
    return off(s, a, -(carapace ? 26 : 13) * Math.sqrt(1 - v * v), v * r(0));
  });
  const mid = at(s, a);
  const g = ctx.createLinearGradient(mid.p.x + mid.up.x * r(0), mid.p.y + mid.up.y * r(0), mid.p.x - mid.up.x * r(0), mid.p.y - mid.up.y * r(0));
  for (const [u, k] of [[0, 3], [0.25, 4], [0.6, 2], [1, 1]] as const) g.addColorStop(u, rgb(OLIVE[k]!));
  ctx.fillStyle = g;
  ctx.beginPath();
  back.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  drawTube(ctx, { path, radius: r, n: carapace ? 60 : 26, seed: 700 + i, boil, detail: 0, ramp: OLIVE, line: 4 }, LIGHT);
  // Pale trim and ink along the back edge.
  const inner = back.map((p) => pt(p.x + mid.along.x * 8, p.y + mid.along.y * 8));
  pen.stroke(inner.slice(1, -1), 4.4, '#f0e494', 0.95, false);
  pen.stroke(back, 3.8, INK, 1, false);
  // Hatching low on the ring, and speckles.
  const steps = carapace ? 13 : 4;
  for (let k = 1; k <= steps; k++) {
    const u = lerp(a, b, k / (steps + 1));
    const w = radius(u);
    pen.hair([off(s, u, 0, -w * 0.94), off(s, u, 4, -w * 0.7), off(s, u, 5, -w * (0.42 - 0.1 * (k % 2)))], 1.9, INK, 0.55);
  }
  const c = off(s, (a + b) / 2, 0, radius((a + b) / 2) * 0.3);
  speckle(ctx, c.x, c.y, carapace ? 90 : 26, 32, carapace ? 46 : 12, 3, '#2a3810', 0.6, 730 + i);
  if (!carapace) speckle(ctx, c.x, c.y - 10, 18, 16, 3, 3.6, '#fbf4b4', 0.8, 760 + i);
}

function drawTail(ctx: CanvasRenderingContext2D, s: Spine, sway: number, boil: number): void {
  const pen = penOf(ctx, 780, boil, 0.9);
  const P = (f: number, h: number): Pt => off(s, 0.02, f, h);
  const flap = 6 * Math.sin(sway * 9);
  // The side paddles of the fan, spines between.
  for (const [h, spread] of [[-40, -1], [34, 1]] as const) {
    const y = h + spread * (28 + flap);
    const paddle = spline([P(6, h * 0.7), P(-50, y - 22), P(-116, y - 24 + spread * 12), P(-146, y + spread * 20), P(-112, y + 26 + spread * 14), P(-46, y + 22), P(6, h * 0.7)], 7);
    const [a, b] = [P(0, h), P(-146, y)];
    const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    g.addColorStop(0, rgb(OLIVE[2]!));
    g.addColorStop(0.6, rgb(OLIVE[3]!));
    g.addColorStop(0.72, '#f08a50');
    g.addColorStop(1, '#f4b878');
    for (let i = 0; i < 9; i++) {
      const q = paddle[12 + i * 2]!;
      const m = P(-70, y);
      const d = Math.hypot(q.x - m.x, q.y - m.y);
      pen.hair([q, pt(q.x + ((q.x - m.x) / d) * 15, q.y + ((q.y - m.y) / d) * 15)], 2, '#f2dca0', 0.9);
    }
    shape(ctx, pen, paddle, g, 3.8);
    shape(ctx, pen, [P(-8, h * 0.6), P(-104, h * 0.6 + spread * 13), P(-8, h * 0.6 + spread * 18)], rgb(CREAM[4]!), 2.6);
  }
  // The tail plate, ridged and spined.
  const plate = [P(24, 52), P(-46, 50), P(-92, 42), P(-124, 32), P(-98, 20), P(-118, 9), P(-96, 0), P(-118, -9), P(-98, -20), P(-124, -32), P(-92, -42), P(-46, -50), P(24, -52)];
  const [a, b] = [P(-40, 52), P(-40, -52)];
  const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  for (const [u, k] of [[0, 3], [0.3, 4], [0.65, 2], [1, 1]] as const) g.addColorStop(u, rgb(OLIVE[k]!));
  shape(ctx, pen, plate, g, 4);
  for (const h of [24, 4, -18]) pen.hair([P(10, h), P(-40, h * 0.9), P(-88, h * 0.8)], 3, h === 4 ? '#f0e494' : INK, 0.75);
}

function drawUnder(ctx: CanvasRenderingContext2D, s: Spine, sway: number, floor: number, far: boolean, boil: number): void {
  const pen = penOf(ctx, 800, boil, 0.8);
  // Swimmerets: fringed leaves, beating one after the other.
  for (let i = 0; i < 5; i++) {
    const u = 0.12 + i * 0.078;
    const root = off(s, u, far ? 16 : 0, -radius(u) * 0.8);
    const a = Math.PI / 2 + 0.3 + 0.36 * Math.sin(sway * 30 - i * 0.9 + (far ? 1.4 : 0));
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const leaf = spline([root, pt(root.x + dx * 26 - dy * 18, root.y + dy * 26 + dx * 18), pt(root.x + dx * 64 - dy * 14, root.y + dy * 64 + dx * 14), pt(root.x + dx * 80, root.y + dy * 80), pt(root.x + dx * 60 + dy * 15, root.y + dy * 60 - dx * 15), pt(root.x + dx * 24 + dy * 14, root.y + dy * 24 - dx * 14), root], 6);
    shape(ctx, pen, leaf, far ? rgb(CREAM[2]!) : rgb(CREAM[4]!), 3);
    pen.hair([root, pt(root.x + dx * 66, root.y + dy * 66)], 2, INK, 0.5);
  }
  // Three walking legs, thin, down to the floor.
  for (let i = 0; i < 3; i++) {
    const u = 0.53 + i * 0.058;
    const hip = off(s, u, far ? 20 : 0, -radius(u) * 0.72);
    const step = 9 * Math.sin(sway * 14 + i * 2.1 + (far ? 1.6 : 0));
    const foot = pt(hip.x + (i - 1) * 46 + (far ? 26 : -8) + step, floor - (far ? 12 : 0) - Math.max(0, step) * 0.5);
    const knee = pt((hip.x + foot.x) / 2 + (i - 1) * 24 + 16, lerp(hip.y, foot.y, 0.42));
    limb(ctx, spline([hip, knee, foot], 8), 13, 5, far ? OLIVE : CREAM, 810 + i, boil, 3);
  }
}

/** Where the raptorial leg is: its shoulder, wrist and the club, in his units. */
export function clawAt(side: Pick<Side, 'rear' | 'sway'>, strike: number, far = false): { readonly root: Pt; readonly wrist: Pt; readonly club: Pt; readonly dir: Pt } {
  const s = spineOf(side.rear, side.sway);
  const root = off(s, 0.84, far ? 36 : 6, -radius(0.84) * 0.55);
  // Upper joint: slung under him, then thrust forward; the last joint swings round from under it, club leading.
  const upper = lerp(0.62, 0.02, strike) - 0.12 * side.rear;
  const wrist = pt(root.x + Math.cos(upper) * 168, root.y + Math.sin(upper) * 168);
  const lower = lerp(upper + 2.72, upper + 0.02, strike);
  const dir = pt(Math.cos(lower), Math.sin(lower));
  return { root, wrist, dir, club: pt(wrist.x + dir.x * 148, wrist.y + dir.y * 148) };
}

export const CLUB_R = 50;

function drawClaw(ctx: CanvasRenderingContext2D, side: Side, strike: number, far: boolean, boil: number): void {
  const c = clawAt(side, strike, far);
  const pen = penOf(ctx, 830 + (far ? 7 : 0), boil, 0.9);
  const upper = (): void => {
    limb(ctx, spline([c.root, pt((c.root.x + c.wrist.x) / 2, (c.root.y + c.wrist.y) / 2 + 9), c.wrist], 8), 43, 31, OLIVE, 831, boil, 4);
    const m = pt(lerp(c.root.x, c.wrist.x, 0.56), lerp(c.root.y, c.wrist.y, 0.56) + 4);
    for (const [r, fill] of [[17, rgb(CREAM[5]!)], [9.5, '#e2603c']] as const) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  // Folded, the last joint tucks in behind the upper one; struck out, it leads.
  const fore = (): void => {
    const n = pt(-c.dir.y, c.dir.x);
    limb(ctx, [c.wrist, pt((c.wrist.x + c.club.x) / 2, (c.wrist.y + c.club.y) / 2), c.club], 27, 33, CREAM, 832, boil, 3.8);
    const Q = (f: number, h: number): Pt => pt(c.club.x + c.dir.x * f + n.x * h, c.club.y + c.dir.y * f + n.y * h);
    // The spike of the last joint, folded back along the arm.
    shape(ctx, pen, spline([Q(12, 34), Q(-34, 54), Q(-104, 48), Q(-50, 32), Q(0, 14)], 6), rgb(CLUB[4]!), 3);
    const heel = Array.from({ length: 34 }, (_, i) => {
      const a = (i / 34) * Math.PI * 2;
      return pt(c.club.x + Math.cos(a) * CLUB_R * 1.04, c.club.y + Math.sin(a) * CLUB_R * 0.98);
    });
    const g = ctx.createRadialGradient(c.club.x - 17, c.club.y - 21, 3, c.club.x, c.club.y, CLUB_R * 1.08);
    for (const [u, k] of [[0, 5], [0.25, 4], [0.55, 3], [0.8, 2], [1, 1]] as const) g.addColorStop(u, rgb(CLUB[k]!));
    shape(ctx, pen, heel, g, 4.6, { below: c.club.y + 12, gap: 7, angle: 0.5, alpha: 0.45 });
    ctx.fillStyle = 'rgba(255,255,248,0.9)';
    ctx.beginPath();
    ctx.ellipse(c.club.x - 19, c.club.y - 25, 11, 6, -0.6, 0, Math.PI * 2);
    ctx.fill();
  };
  if (strike < 0.5) {
    fore();
    upper();
  } else {
    upper();
    fore();
  }
}

function drawHead(ctx: CanvasRenderingContext2D, s: Spine, side: Side, boil: number): void {
  const pen = penOf(ctx, 850, boil, 0.9);
  const wave = (n: number, a: number): number => a * Math.sin(side.sway * n);
  const H = (f: number, h: number): Pt => off(s, 1, f, h);
  // Antennules: a stalk and three whips.
  const knee = H(74, 26 + wave(8, 4));
  limb(ctx, [H(4, 12), H(40, 14), knee], 12, 9, CREAM, 851, boil, 2.8);
  for (let i = 0; i < 3; i++) {
    const whip = spline([knee, H(116, 44 + i * 16 - 14), H(168 - i * 10, 52 + i * 34 - 22 + wave(12 + i, 8)), H(214 - i * 26, 42 + i * 54 - 26 + wave(12 + i, 18))], 7);
    pen.stroke(whip, 6.6, INK, 1, false);
    pen.stroke(whip, 3.2, '#f0b266', 1, false);
  }
  // The antennal scale.
  const paddle = spline([H(-6, -20), H(30, -6), H(92, -10 + wave(9, 6)), H(124, -30 + wave(9, 9)), H(88, -52 + wave(9, 7)), H(26, -46), H(-6, -20)], 7);
  const [a, b] = [H(0, -24), H(124, -30)];
  const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, rgb(OLIVE[2]!));
  g.addColorStop(0.6, rgb(OLIVE[4]!));
  g.addColorStop(1, '#f08a50');
  shape(ctx, pen, paddle, g, 3.6);
  // Feeding limbs.
  for (const [u, k] of [[0.95, 0], [0.99, 1]] as const) {
    const r = off(s, u, 0, -radius(u) * 0.7);
    limb(ctx, spline([r, pt(r.x + 12, r.y + 36), pt(r.x + 40 + k * 8, r.y + 46 + wave(16 + k, 5))], 6), 11, 10, CREAM, 853 + k, boil, 2.8);
  }
  // The face, rounding off the front, and a set mouth.
  const face = spline([H(-30, 48), H(12, 42), H(38, 14), H(36, -20), H(8, -44), H(-30, -48)], 7);
  shape(ctx, pen, face, rgb(OLIVE[3]!), 4, { below: H(0, 0).y + 6, gap: 7 });
  pen.stroke([H(8, -26), H(24, -20), H(33, -24 - 6 * side.angry)], 3.8, INK, 1, false);
  // Eyes: the far one first.
  const { x: fx, y: fy } = at(s, 1).along;
  const tilt = Math.atan2(fy, fx);
  for (const far of [true, false]) {
    const root = H(far ? 10 : -14, 34);
    const eye = pt(root.x + (far ? 58 : 34), root.y - (far ? 52 : 60) + wave(far ? 9 : 7, 3));
    limb(ctx, [root, pt((root.x + eye.x) / 2 - 3, (root.y + eye.y) / 2), eye], 19, 23, OLIVE, 855, boil, 3.4);
    drawEye(ctx, { x: eye.x, y: eye.y - 14, rx: far ? 40 : 46, ry: far ? 47 : 54, roll: 0.12 + tilt * 0.2 + side.gaze.y * 0.12, gaze: side.gaze, lid: 0.1 + 0.38 * side.angry, slant: 0.2 + 0.8 * side.angry }, boil, 856 + (far ? 1 : 0));
  }
}

/** All of him, in his own units (the caller scales and places). */
export function drawSide(ctx: CanvasRenderingContext2D, side: Side, boil: number): void {
  const s = spineOf(side.rear, side.sway);
  drawClaw(ctx, side, side.farStrike, true, boil);
  drawUnder(ctx, s, side.sway, side.floor, true, boil);
  drawTail(ctx, s, side.sway, boil);
  drawUnder(ctx, s, side.sway, side.floor, false, boil);
  RINGS.forEach((r, i) => drawRing(ctx, s, r, i, boil));
  drawHead(ctx, s, side, boil);
  drawClaw(ctx, side, side.strike, false, boil);
}
