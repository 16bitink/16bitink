import { INK, type Pt } from '../../../src/art/pen';
import { drawTube, glow, rgb } from '../inky/paint';
import { resample, spline } from '../octopus/geom';
import { lerp } from '../short';
import { drawEye } from './eye';
import { ball, CLUB, CREAM, LIGHT, limb, OLIVE, penOf, pt, shape, speckle } from './ink';

/**
 * Tyson from the front, as the viewer meets him through the glass: the two
 * stalked eyes, the antennules and paddle-shaped antennal scales, the shield
 * of his carapace, the folded raptorial legs with a club each held up like a
 * boxer's guard, and the thin walking legs behind. Drawn round (0, 0),
 * between his eyes, about 900 px wide.
 */
export interface Face {
  readonly l: Pt;
  readonly r: Pt;
  readonly angry: number;
  /** -0.35 wound back .. 0 in his guard .. 1 at the glass (see story.ts). */
  readonly punch: number;
  /** A phase in radians that goes round a whole number of times a loop. */
  readonly sway: number;
}

/** Where a landed punch is, in the face's own frame, and how big the club gets there. */
export const FIST = { x: -22, y: 330, r: 204 } as const;
const GUARD = { x: 190, y: 452, r: 92 } as const;

/** The right club for a punch: its place and size. Winding up pulls it back, small and to the side. */
export function clubAt(punch: number): { readonly x: number; readonly y: number; readonly r: number } {
  if (punch <= 0) return { x: GUARD.x + 150 * -punch * 1.6, y: GUARD.y - 60 * -punch, r: GUARD.r * (1 + 0.35 * punch) };
  // It grows faster the closer it gets.
  const near = Math.min(1.2, punch) ** 1.7;
  return { x: lerp(GUARD.x, FIST.x, punch), y: lerp(GUARD.y, FIST.y, punch), r: lerp(GUARD.r, FIST.r, near) };
}

/** One club: the swollen heel of the last joint, its spike folded back behind, and the joint it sits on. */
export function drawClub(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, side: number, boil: number, seed: number): void {
  const line = Math.max(2.6, r * 0.036);
  const pen = penOf(ctx, seed, boil, 1.1);
  const at = (px: number, py: number): Pt => pt(x + side * px * r, y + py * r);
  // The spike, folded back over the top.
  const spike = spline([at(0.12, -0.8), at(0.2, -1.14), at(0.52, -1.42), at(0.98, -1.5), at(0.68, -1.26), at(0.62, -0.8)], 6);
  shape(ctx, pen, spike, ball(ctx, x + side * 0.4 * r, y - 1.1 * r, r * 0.6, CLUB), line * 0.8, { below: y - 1.2 * r, gap: r * 0.06 });
  // The joint behind it.
  const cuff = spline([at(0.1, -0.98), at(0.8, -1.06), at(1.36, -0.62), at(1.4, 0.1), at(0.92, 0.72), at(0.3, 0.2), at(0.1, -0.98)], 7);
  shape(ctx, pen, cuff, ball(ctx, x + side * 0.7 * r, y - 0.2 * r, r * 0.95, OLIVE), line, { below: y - r * 0.2, gap: r * 0.075, angle: 0.9 });
  // The heel: a hard round hammer.
  const heel = Array.from({ length: 56 }, (_, i) => {
    const a = (i / 56) * Math.PI * 2;
    const q = 1 + 0.035 * Math.cos(2 * a + 0.4) + 0.02 * Math.sin(3 * a);
    return pt(x + Math.cos(a) * r * q, y + Math.sin(a) * r * q * 0.96);
  });
  shape(ctx, pen, heel, ball(ctx, x, y, r, CLUB), line * 1.35);
  pen.clipped(heel, () => {
    // Shading rings that follow the ball, and the bare, battered striking face.
    for (let i = 0; i < 9; i++) {
      const q = 0.97 - i * 0.055;
      const arc = Array.from({ length: 22 }, (_, j) => {
        const a = -0.35 + (j / 21) * (2.1 - i * 0.11);
        return pt(x + Math.cos(a) * r * q, y + Math.sin(a) * r * q * 0.96);
      });
      pen.hair(arc, line * 0.42, INK, 0.5 - i * 0.035);
    }
    speckle(ctx, x - r * 0.1, y - r * 0.05, r * 0.8, r * 0.75, 46, r * 0.018, '#7a3414', 0.5, seed + 5);
    for (const [a, b, c] of [[-0.42, 0.18, 0.2], [-0.12, 0.42, 0.24], [0.18, 0.08, 0.16]] as const) {
      pen.hair([pt(x + a * r, y + b * r), pt(x + (a + c * 0.5) * r, y + (b - 0.07) * r), pt(x + (a + c) * r, y + (b - 0.16) * r)], line * 0.55, '#8a3c18', 0.75);
    }
    // The seam where the hard striking heel is set into the joint.
    const seam = spline([at(-0.5, -0.86), at(0.16, -0.5), at(0.5, 0.06), at(0.42, 0.66), at(0.2, 0.98)], 8);
    pen.fill([...seam, at(1.2, 1.1), at(1.2, -1.1)], rgb(OLIVE[2]!), 0.42);
    pen.stroke(seam, line * 0.95, INK, 0.85, false);
    pen.hair(seam.map((p) => pt(p.x - side * line * 1.3, p.y)), line * 0.8, '#fff0c8', 0.8);
    ctx.fillStyle = 'rgba(255,255,248,0.9)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.42, y - r * 0.5, r * 0.2, r * 0.11, -0.65, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** An arm in the guard: the thick upper joint out from under the head, the next folded back up to the club. */
function drawArm(ctx: CanvasRenderingContext2D, side: number, club: { x: number; y: number; r: number }, out: number, boil: number): void {
  const root = pt(side * 120, 236);
  const elbow = pt(side * lerp(338, 300, Math.max(0, out)), lerp(330, 250, Math.max(0, out)));
  limb(ctx, [root, pt(side * 236, 232), elbow], 58, 66, OLIVE, 510 + side, boil, 4.5);
  // The pale "meral spot" on the upper joint.
  const spot = pt(side * 236, 252);
  ctx.fillStyle = rgb(CREAM[5]!);
  ctx.beginPath();
  ctx.ellipse(spot.x, spot.y, 27, 20, side * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2603c';
  ctx.beginPath();
  ctx.ellipse(spot.x, spot.y, 15, 11, side * 0.4, 0, Math.PI * 2);
  ctx.fill();
  const c = pt(club.x + side * club.r * 0.5, club.y - club.r * 0.05);
  const mid = pt((elbow.x + c.x) / 2 + side * 34 * (1 - Math.max(0, out)), (elbow.y + c.y) / 2 + 26);
  const grow = Math.max(44, club.r * 0.62);
  limb(ctx, spline([elbow, mid, c], 10), 54, grow, CREAM, 520 + side, boil, 4.5);
  drawClub(ctx, club.x, club.y, club.r, side, boil, 530 + side);
}

/** The rest of him behind: the long ringed body curling round to one side, and the fan of his tail. */
function drawTrail(ctx: CanvasRenderingContext2D, sway: number, boil: number): void {
  const lift = 12 * Math.sin(sway * 7);
  const path = resample(spline([pt(60, 330), pt(190, 476), pt(322, 540), pt(438, 486), pt(478, 366 + lift * 0.5), pt(452, 262 + lift)], 14), 60);
  const pen = penOf(ctx, 640, boil, 1);
  const end = path[59]!;
  const before = path[54]!;
  const a = Math.atan2(end.y - before.y, end.x - before.x);
  const T = (f: number, h: number): Pt => pt(end.x + Math.cos(a) * f - Math.sin(a) * h, end.y + Math.sin(a) * f + Math.cos(a) * h);
  for (const h of [-1, 1]) {
    const fan = spline([T(-14, h * 20), T(40, h * 78), T(104, h * 96), T(134, h * 62), T(96, h * 28), T(-14, h * 20)], 7);
    const g = ctx.createLinearGradient(T(0, 0).x, T(0, 0).y, T(130, 0).x, T(130, 0).y);
    g.addColorStop(0, rgb(OLIVE[2]!));
    g.addColorStop(0.6, rgb(OLIVE[3]!));
    g.addColorStop(0.75, '#f08a50');
    g.addColorStop(1, '#f4b878');
    shape(ctx, pen, fan, g, 4);
  }
  shape(ctx, pen, [T(-20, -44), T(60, -40), T(104, -30), T(84, -12), T(112, 0), T(84, 12), T(104, 30), T(60, 40), T(-20, 44)], rgb(OLIVE[3]!), 4);
  // Rings, the tail end first, each one nearer overlapping the last.
  for (let i = 7; i >= 0; i--) {
    const [i0, i1] = [Math.max(0, i * 7 - 1), Math.min(59, i * 7 + 9)];
    const r = (s: number): number => lerp(102, 50, (i + s) / 8) * (1 + 0.08 * s);
    drawTube(ctx, { path: path.slice(i0, i1 + 1), radius: r, n: 20, seed: 641 + i, boil, detail: 0, ramp: OLIVE, line: 4 }, LIGHT);
    const [p, q] = [path[i1]!, path[i1 - 1]!];
    const d = Math.hypot(p.x - q.x, p.y - q.y) || 1;
    const [nx, ny] = [-(p.y - q.y) / d, (p.x - q.x) / d];
    const rim = [-1, -0.5, 0, 0.5, 1].map((k) => pt(p.x + nx * k * r(1) + ((p.x - q.x) / d) * 10 * (1 - k * k), p.y + ny * k * r(1) + ((p.y - q.y) / d) * 10 * (1 - k * k)));
    pen.stroke(rim.map((m) => pt(m.x - ((p.x - q.x) / d) * 7, m.y - ((p.y - q.y) / d) * 7)), 4.2, '#f0e494', 0.9, false);
    pen.stroke(rim, 4, INK, 1, false);
  }
}

function drawShield(ctx: CanvasRenderingContext2D, boil: number): void {
  const pen = penOf(ctx, 560, boil, 1.4);
  // The body behind: rings of his back, receding.
  for (const [w, y, k] of [[176, -40, 0.5], [206, 0, 0.72]] as const) {
    const ring = Array.from({ length: 30 }, (_, i) => pt(Math.cos(Math.PI + (i / 29) * Math.PI) * w, y + 210 + Math.sin(Math.PI + (i / 29) * Math.PI) * 236));
    const g = ctx.createLinearGradient(0, y - 40, 0, y + 260);
    g.addColorStop(0, `rgba(${98 * k + 40},${116 * k + 50},${40 * k + 20},1)`);
    g.addColorStop(1, rgb(OLIVE[0]!));
    shape(ctx, pen, [...ring, pt(w * 0.8, 380), pt(-w * 0.8, 380)], g, 4);
    pen.hair(ring.map((p) => pt(p.x * 0.96, p.y + 9)), 5, '#e8dc8c', 0.65);
  }
  // The carapace: a shield with a keel down the middle.
  const half = [pt(0, -14), pt(70, -8), pt(136, 26), pt(192, 104), pt(212, 214), pt(194, 330), pt(140, 410), pt(66, 446), pt(0, 454)];
  const curve = spline(half, 6);
  const plate = [...curve, ...[...curve].reverse().map((p) => pt(-p.x, p.y))];
  const g = ctx.createRadialGradient(-80, 40, 20, 0, 180, 330);
  for (const [u, i] of [[0, 4], [0.34, 3], [0.68, 2], [1, 1]] as const) g.addColorStop(u, rgb(OLIVE[i]!));
  shape(ctx, pen, plate, g, 5.5, { below: 190, gap: 11, angle: 0.6, alpha: 0.3 });
  pen.clipped(plate, () => {
    speckle(ctx, 0, 190, 250, 220, 130, 4.4, '#28360f', 0.55, 561);
    speckle(ctx, -40, 110, 200, 130, 60, 4, '#f4efae', 0.6, 562);
    for (const s of [-1, 1]) {
      pen.stroke(spline([pt(s * 70, 10), pt(s * 96, 120), pt(s * 102, 250), pt(s * 70, 400)], 8), 4, INK, 0.65, false);
      pen.hair(spline([pt(s * 152, 70), pt(s * 178, 190), pt(s * 158, 320)], 8), 3, '#efe79c', 0.6);
    }
  });
}

/** The mouth: the plate over it, two dark jaws, and the small feeding limbs folded under. */
function drawMouth(ctx: CanvasRenderingContext2D, angry: number, boil: number): void {
  const pen = penOf(ctx, 570, boil, 1);
  for (const s of [-1, 1]) {
    limb(ctx, spline([pt(s * 96, 236), pt(s * 118, 296), pt(s * 78, 338)], 6), 20, 16, CREAM, 571 + s, boil, 3);
    ctx.fillStyle = rgb(CREAM[4]!);
    ctx.beginPath();
    ctx.ellipse(s * 70, 340, 27, 21, s * -0.5, 0, Math.PI * 2);
    ctx.fill();
    pen.stroke(Array.from({ length: 18 }, (_, i) => pt(s * 70 + Math.cos((i / 17) * Math.PI * 2) * 27, 340 + Math.sin((i / 17) * Math.PI * 2) * 21)), 3, INK, 1, false);
  }
  const w = 92;
  const open = lerp(10, 34, angry);
  const top = spline([pt(-w, 256 + 22 * angry), pt(-46, 214), pt(0, 204), pt(46, 214), pt(w, 256 + 22 * angry)], 7);
  const low = spline([pt(w, 256 + 22 * angry), pt(44, 222 + open), pt(0, 214 + open * 1.25), pt(-44, 222 + open), pt(-w, 256 + 22 * angry)], 7);
  shape(ctx, pen, [...top, ...low], '#2a0f0c', 5);
  // The two jaws, notched, meeting in the middle.
  for (const s of [-1, 1]) shape(ctx, pen, [pt(s * 60, 226 + open * 0.3), pt(s * 34, 212), pt(s * 5, 213), pt(s * 16, 213 + open * 0.42), pt(s * 5, 213 + open * 0.7), pt(s * 40, 222 + open * 0.8)], '#fff3cf', 2.6);
}

function drawFeelers(ctx: CanvasRenderingContext2D, f: Face, boil: number): void {
  const pen = penOf(ctx, 580, boil, 0.9);
  const wave = (n: number, a: number): number => a * Math.sin(f.sway * n);
  for (const s of [-1, 1]) {
    // The paddle-shaped antennal scale, fringed.
    const c = pt(s * 250, 96);
    const tip = pt(s * (446 + wave(6, 10)), 30 + wave(8, 14));
    const dx = tip.x - c.x;
    const dy = tip.y - c.y;
    const len = Math.hypot(dx, dy);
    const n = pt(-dy / len, dx / len);
    const paddle = spline([pt(c.x, c.y), pt(c.x + dx * 0.3 + n.x * 52, c.y + dy * 0.3 + n.y * 52), pt(c.x + dx * 0.8 + n.x * 62, c.y + dy * 0.8 + n.y * 62), pt(tip.x + dx * 0.12, tip.y + dy * 0.12), pt(c.x + dx * 0.8 - n.x * 62, c.y + dy * 0.8 - n.y * 62), pt(c.x + dx * 0.3 - n.x * 52, c.y + dy * 0.3 - n.y * 52), pt(c.x, c.y)], 7);
    for (let i = 5; i < paddle.length - 5; i += 2) {
      const p = paddle[i]!;
      const m = pt(c.x + dx * 0.55, c.y + dy * 0.55);
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      pen.hair([p, pt(p.x + ((p.x - m.x) / d) * 22, p.y + ((p.y - m.y) / d) * 22)], 2.4, '#f2dca0', 0.9);
    }
    const g = ctx.createLinearGradient(c.x, c.y, tip.x, tip.y);
    g.addColorStop(0, rgb(OLIVE[2]!));
    g.addColorStop(0.65, rgb(OLIVE[4]!));
    g.addColorStop(1, '#ee8a52');
    shape(ctx, pen, paddle, g, 4.5);
    pen.hair([c, pt(c.x + dx * 0.9, c.y + dy * 0.9)], 3.4, INK, 0.6);
    limb(ctx, [pt(s * 170, 150), pt(s * 214, 120), pt(s * 262, 100)], 36, 32, OLIVE, 583 + s, boil, 4);
    // Antennules: one stalk, three whips.
    const base = pt(s * 34, 6);
    const knee = pt(s * (52 + wave(5, 4)), -104);
    limb(ctx, [base, pt(s * 38, -52), knee], 15, 11, CREAM, 586 + s, boil, 3);
    for (let i = 0; i < 3; i++) {
      const out = 24 + i * 58;
      const whip = spline([knee, pt(knee.x + s * out * 0.45, knee.y - 76), pt(knee.x + s * (out + 12) + wave(9 + i, 12), knee.y - 158 + i * 16), pt(knee.x + s * (out * 1.5 + 30) + wave(9 + i, 26), knee.y - 226 + i * 38)], 8);
      pen.stroke(whip, 8.5, INK, 1, false);
      pen.stroke(whip, 4.2, '#f0b266', 1, false);
    }
  }
}

/** Everything but the punching arm, back to front. `through`: that arm is drawn later, over the broken glass. */
export function drawFace(ctx: CanvasRenderingContext2D, f: Face, boil: number, through: boolean): void {
  const bob = 5 * Math.sin(f.sway * 10);
  ctx.save();
  ctx.translate(0, bob);
  glow(ctx, 0, 190, 560, 520, [4, 30, 44], 0.55);
  drawTrail(ctx, f.sway, boil);
  // Walking legs, thin, splayed behind.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = 130 + i * 34;
      const step = 8 * Math.sin(f.sway * 8 + i * 2 + s);
      limb(ctx, spline([pt(s * 170, 360 + i * 24), pt(s * (x + 90), 400 + i * 44), pt(s * (x + 128 + step), 560 + i * 52), pt(s * (x + 104 + step), 700 + i * 46)], 7), 19, 8, CREAM, 540 + i + s * 10, boil, 3.4);
    }
  }
  drawShield(ctx, boil);
  drawFeelers(ctx, f, boil);
  drawMouth(ctx, f.angry, boil);
  // The eyes on their stalks, tipped in when he's angry.
  for (const s of [-1, 1]) {
    const gaze = s < 0 ? f.l : f.r;
    const ex = s * (176 + 4 * Math.sin(f.sway * 7 + s));
    const ey = -54 + 5 * Math.sin(f.sway * 9 + s * 2);
    limb(ctx, spline([pt(s * 60, 62), pt(s * 112, 48), pt(ex, ey + 60)], 6), 42, 52, OLIVE, 600 + s, boil, 4.5);
    drawEye(ctx, { x: ex, y: ey, rx: 116, ry: 142, roll: s * lerp(-0.12, 0.2, f.angry) + gaze.x * 0.16, gaze, lid: 0.12 + 0.36 * f.angry, slant: -s * (0.25 + 0.75 * f.angry) }, boil, 610 + s);
  }
  // The little shield between the eyes.
  const pen = penOf(ctx, 620, boil, 1);
  const snout = spline([pt(-62, 86), pt(-44, 26), pt(0, -14), pt(44, 26), pt(62, 86), pt(0, 112), pt(-62, 86)], 7);
  shape(ctx, pen, snout, ball(ctx, 0, 46, 84, OLIVE), 4.5, { below: 60, gap: 9 });
  if (f.angry > 0.5) for (const s of [-1, 1]) pen.stroke([pt(s * 15, 40), pt(s * 9, 62), pt(s * 13, 84)], 4.5, INK, f.angry, false);
  drawArm(ctx, -1, { x: -GUARD.x, y: GUARD.y + 6 * Math.sin(f.sway * 11), r: GUARD.r }, 0, boil);
  if (!through) drawPunchArm(ctx, f, boil, false);
  ctx.restore();
}

/** The punching arm, in the face's frame. */
export function drawPunchArm(ctx: CanvasRenderingContext2D, f: Face, boil: number, through: boolean): void {
  const club = clubAt(f.punch);
  drawArm(ctx, 1, through ? club : { ...club, y: club.y + (f.punch <= 0 ? 6 * Math.sin(f.sway * 11 + 2) : 0) }, Math.max(0, f.punch), boil);
}
