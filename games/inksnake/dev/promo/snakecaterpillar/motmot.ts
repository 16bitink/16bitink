import type { Draw } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { css, hex, mixRgb, type Rgb } from '../spidertail/noise';
import type { BirdPose } from './story';

/**
 * A blue-crowned motmot, the hungry bird: upright, big-headed, a heavy
 * down-curved bill, a turquoise band round a dark cap, a black mask, a red
 * eye, a cinnamon breast, and the long tail with bare shafts and two rackets
 * at its end that it swings like a pendulum. Painted in small overlapping
 * feathers and inked. Drawn from its feet at (0, 0), facing +x.
 */
const LINE = '#14201c';
const C = {
  back: hex('#4f8a4a'), backLit: hex('#8dbb5a'), belly: hex('#d08f3f'), bellyLit: hex('#edc27a'), throat: hex('#a9b04e'),
  wing: hex('#1f7a78'), wingLit: hex('#4fc0b4'), flight: hex('#1d3f73'), crown: '#35c3dd', crownDeep: '#1868b8', mask: '#0d1114', tail: hex('#1c7f8c'), racket: '#142a5c',
} as const;

const rot = (p: Pt, a: number): Pt => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) });

/** A closed shape with its corners rounded off, filled and, with `line`, inked. */
function blob(d: Draw, pts: readonly Pt[], fill: string, line = 0): void {
  const { ctx } = d.pen;
  ctx.beginPath();
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    if (i === 0) ctx.moveTo((p.x + pts[pts.length - 1]!.x) / 2, (p.y + pts[pts.length - 1]!.y) / 2);
    ctx.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (line <= 0) return;
  ctx.strokeStyle = LINE;
  ctx.lineWidth = line;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function feather(d: Draw, x: number, y: number, a: number, len: number, wid: number, col: Rgb, line = 0.5): void {
  const { ctx } = d.pen;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const at = (u: number, v: number): Pt => ({ x: x + c * len * u - s * wid * v, y: y + s * len * u + c * wid * v });
  const [t, l, r] = [at(1, 0), at(0.55, 0.75), at(0.55, -0.75)];
  ctx.fillStyle = css(col);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(l.x, l.y, t.x, t.y);
  ctx.quadraticCurveTo(r.x, r.y, x, y);
  ctx.fill();
  if (line <= 0) return;
  ctx.strokeStyle = css(mixRgb(col, hex(LINE), 0.7));
  ctx.globalAlpha = line;
  ctx.lineWidth = 1.8;
  const [m, n] = [at(0.6, 0.42), at(0.6, -0.42)];
  ctx.beginPath();
  ctx.moveTo(m.x, m.y);
  ctx.quadraticCurveTo(at(0.9, 0.3).x, at(0.9, 0.3).y, t.x, t.y);
  ctx.quadraticCurveTo(at(0.9, -0.3).x, at(0.9, -0.3).y, n.x, n.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function tail(d: Draw, swing: number): void {
  const { ctx } = d.pen;
  ctx.save();
  ctx.translate(-132, 6);
  ctx.rotate(swing);
  for (const [k, len] of [[2, 170], [-2, 180], [1, 235], [-1, 245]] as const) {
    d.pen.fill([{ x: 20, y: k * 8 - 12 }, { x: -len, y: k * 9 - 10 }, { x: -len - 16, y: k * 9 }, { x: -len, y: k * 9 + 12 }, { x: 20, y: k * 8 + 14 }], css(mixRgb(C.tail, C.flight, 0.2 + 0.15 * Math.abs(k))), 1);
    d.pen.hair([{ x: 10, y: k * 8 }, { x: -len, y: k * 9 }], 2.6, LINE, 0.8);
    d.pen.stroke([{ x: 20, y: k * 8 - 12 }, { x: -len, y: k * 9 - 10 }, { x: -len - 16, y: k * 9 }, { x: -len, y: k * 9 + 12 }, { x: 20, y: k * 8 + 14 }], 3, LINE, 0.85, false);
  }
  for (const k of [-0.7, 0.7]) {
    const y = k * 16;
    d.pen.stroke([{ x: -230, y: k * 8 }, { x: -330, y: y * 1.2 }], 5, LINE, 0.95, false);
    const racket = [{ x: -322, y: y * 1.2 }, { x: -352, y: y * 1.3 - 21 }, { x: -412, y: y * 1.5 - 22 }, { x: -440, y: y * 1.6 }, { x: -412, y: y * 1.5 + 22 }, { x: -352, y: y * 1.3 + 21 }];
    blob(d, racket, C.racket, 4);
    d.pen.fill(racket.map((p) => ({ x: -372 + (p.x + 372) * 0.62, y: y * 1.4 + (p.y - y * 1.4) * 0.6 })), '#2f78b4', 0.8);
  }
  ctx.restore();
}

const BODY: readonly Pt[] = [{ x: 152, y: -34 }, { x: 120, y: -78 }, { x: 40, y: -100 }, { x: -60, y: -76 }, { x: -140, y: -26 }, { x: -150, y: 12 }, { x: -100, y: 58 }, { x: -20, y: 98 }, { x: 70, y: 100 }, { x: 130, y: 66 }, { x: 158, y: 16 }];

function body(d: Draw, fluff: number): void {
  const { ctx } = d.pen;
  ctx.save();
  const edge = new Path2D();
  BODY.forEach((p, i) => {
    const q = BODY[(i + 1) % BODY.length]!;
    const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    if (i === 0) edge.moveTo(m.x, m.y);
    else edge.quadraticCurveTo(p.x, p.y, m.x, m.y);
  });
  const [p0, p1] = [BODY[0]!, BODY[1]!];
  edge.quadraticCurveTo(p0.x, p0.y, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
  // Frightened, its feathers stand out all round.
  if (fluff > 0.1) {
    const tuft = createRng(8);
    for (let i = 0; i < 90; i++) {
      const a = tuft() * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      feather(d, c * 128, s * 78, a + (tuft() - 0.5) * 0.9, (28 + 30 * tuft()) * fluff, 17, s < -0.2 ? (i % 2 ? C.back : C.backLit) : i % 2 ? C.belly : C.bellyLit, 0.9);
    }
  }
  ctx.fillStyle = css(C.belly);
  ctx.fill(edge);
  const rng = createRng(31);
  const dabs = Array.from({ length: 330 }, () => ({ x: -150 + rng() * 310, y: -100 + rng() * 205, v: rng(), w: rng() }))
    .filter((p) => (p.x / 158) ** 2 + (p.y / 104) ** 2 < 1.02).sort((a, b) => b.x - a.x).reverse();
  ctx.save();
  ctx.clip(edge);
  for (const f of dabs.reverse()) {
    const v = (f.y + 100) / 200;
    const col = v < 0.42 ? mixRgb(C.backLit, C.back, v * 1.6 + f.v * 0.4) : v < 0.56 ? mixRgb(C.back, C.throat, (v - 0.42) * 7) : mixRgb(C.belly, C.bellyLit, (v - 0.56) * 1.3 + f.v * 0.35);
    feather(d, f.x, f.y, Math.PI - 0.25 + v * 0.35 + (f.w - 0.5) * (0.4 + fluff * 0.5), (38 + f.w * 16) * (1 + 0.2 * fluff), 22, col, 0.42);
  }
  ctx.restore();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 4.4;
  ctx.globalAlpha = 0.9;
  ctx.stroke(edge);
  ctx.globalAlpha = 1;
  d.pen.hatch([{ x: -120, y: 40 }, { x: -20, y: 90 }, { x: 70, y: 92 }, { x: 20, y: 52 }], 9, 0.5, 2, { color: LINE, alpha: 0.4 });
  // The black breast spot.
  feather(d, 122, 44, Math.PI - 0.4, 46, 13, hex(C.mask), 0);
  feather(d, 116, 56, Math.PI - 0.3, 40, 11, hex(C.mask), 0);
  ctx.restore();
}

function foldedWing(d: Draw): void {
  for (let i = 6; i >= 0; i--) feather(d, 10 - i * 5, -8 + i * 8, Math.PI + 0.06 - i * 0.035, 196 - i * 17, 24, mixRgb(C.flight, C.wing, i / 7), 0.85);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++) feather(d, 78 - i * 26 - row * 12, -44 + row * 21 + i * 2, Math.PI - 0.06, 62, 27, mixRgb(row === 2 ? C.wing : C.back, row ? C.wingLit : C.backLit, 0.25 + 0.1 * (i % 3)), 0.8);
}

function openWing(d: Draw, open: number, far: boolean): void {
  const { ctx } = d.pen;
  ctx.save();
  ctx.translate(far ? 66 : 44, far ? -62 : -44);
  ctx.rotate(-Math.PI * (0.38 + 0.26 * open));
  const dim = far ? 0.45 : 0;
  for (let i = 0; i < 9; i++) feather(d, 30 + i * 12, 4, -0.1 - (8 - i) * 0.16, 150 + i * 11, 27, mixRgb(mixRgb(C.flight, C.wing, 0.1 + (8 - i) / 11), hex(LINE), dim), 0.9);
  for (let i = 0; i < 8; i++) feather(d, 4 + i * 15, 2, -0.2 - (7 - i) * 0.15, 84, 25, mixRgb(mixRgb(C.wing, C.wingLit, 0.4), hex(LINE), dim), 0.85);
  for (let i = 0; i < 7; i++) feather(d, 0 + i * 16, 4, -0.2 - (6 - i) * 0.14, 46, 21, mixRgb(mixRgb(C.back, C.backLit, 0.5), hex(LINE), dim), 0.8);
  ctx.restore();
}

function head(d: Draw, b: BirdPose): void {
  const { ctx } = d.pen;
  const r = 82;
  const g = b.beak;
  // The lower half of the bill, then the upper, serrated and hooked.
  const low = [{ x: 58, y: 18 }, { x: 118, y: 24 }, { x: 178, y: 42 }, { x: 118, y: 42 }, { x: 58, y: 40 }].map((p) => rot({ x: p.x - 50, y: p.y - 18 }, g * 0.5)).map((p) => ({ x: p.x + 50, y: p.y + 18 }));
  const up = [{ x: 54, y: -20 }, { x: 118, y: -14 }, { x: 170, y: 8 }, { x: 200, y: 44 }, { x: 166, y: 28 }, { x: 118, y: 22 }, { x: 54, y: 22 }].map((p) => rot({ x: p.x - 50, y: p.y }, -g * 0.24)).map((p) => ({ x: p.x + 50, y: p.y }));
  if (g > 0.06) d.pen.fill([{ x: 60, y: 14 }, up[4]!, low[2]!, { x: 60, y: 34 }], '#a84a4e', 1);
  d.pen.fill(low, '#23282b', 1);
  d.pen.stroke([...low, low[0]!], 3.4, LINE, 1, false);
  d.pen.fill(up, '#2d3438', 1);
  d.pen.stroke([...up, up[0]!], 3.8, LINE, 1, false);
  d.pen.hair([{ x: up[0]!.x + 14, y: up[0]!.y + 9 }, { x: up[1]!.x, y: up[1]!.y + 7 }, { x: up[2]!.x - 6, y: up[2]!.y + 6 }], 5, '#8d9a9e', 0.85);
  for (let i = 0; i < 6; i++) d.pen.hair([{ x: 84 + i * 14, y: 22 - g * 22 * (0.3 + i * 0.12) }, { x: 89 + i * 14, y: 14 - g * 22 * (0.3 + i * 0.12) }], 2.6, '#d5dcdc', 0.8);

  ctx.save();
  ctx.fillStyle = css(C.throat);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.02, r * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();
  const rng = createRng(12);
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const q = Math.sqrt(rng()) * r * 0.9;
    const y = Math.sin(a) * q;
    feather(d, Math.cos(a) * q, y, Math.PI + (rng() - 0.5) * 0.7, 26, 14, y > 10 ? mixRgb(C.throat, C.bellyLit, rng() * 0.5) : mixRgb(C.back, C.backLit, rng()), 0.45);
  }
  ctx.restore();
  // The cap: dark in the middle, ringed turquoise, violet-blue to the back; it stands up in a fright.
  const lift = b.alarm * 26;
  const band: Pt[] = [{ x: 78, y: -26 }, { x: 62, y: -62 }, { x: 14, y: -86 - lift * 0.5 }, { x: -42, y: -80 - lift }, { x: -90, y: -36 - lift * 0.7 }, { x: -70, y: -20 }, { x: -20, y: -34 }, { x: 40, y: -34 }];
  blob(d, band, C.crown);
  blob(d, [{ x: -22, y: -40 }, { x: -44, y: -78 - lift }, { x: -86, y: -38 - lift * 0.7 }, { x: -68, y: -24 }], C.crownDeep);
  blob(d, [{ x: 46, y: -62 }, { x: 10, y: -80 - lift * 0.5 }, { x: -44, y: -74 - lift }, { x: -40, y: -54 }, { x: 8, y: -52 }], '#10191c');
  for (let i = 0; i < 12; i++) {
    const a = -0.5 - i * 0.19;
    d.pen.hair([{ x: Math.cos(a) * 60, y: Math.sin(a) * 62 }, { x: Math.cos(a - 0.06) * (84 + lift * 0.5), y: Math.sin(a - 0.06) * (84 + lift * 0.7) }], 3, i % 2 ? '#d8f7fa' : LINE, 0.6);
  }
  blob(d, band, 'rgba(0,0,0,0)', 4);
  // The mask through the eye, edged turquoise below.
  const mask: Pt[] = [{ x: 84, y: -14 }, { x: 40, y: -30 }, { x: -10, y: -28 }, { x: -86, y: 4 }, { x: -40, y: 14 }, { x: 30, y: 22 }, { x: 80, y: 20 }];
  blob(d, mask.map((p) => ({ x: p.x - 3, y: p.y + (p.y > 0 ? 13 : 0) })), C.crown, 3);
  blob(d, mask, C.mask);
  // The red eye: white all round it in a fright, the pupil gone small.
  const er = 19 + 11 * b.alarm;
  const [ex, ey] = [22, -6];
  if (b.alarm > 0.05) d.pen.dot(ex, ey, er + 5, '#fbf7ea');
  d.pen.dot(ex, ey, b.alarm > 0.5 ? 16 : er, '#b8321c');
  d.pen.dot(ex + 3 + 5 * b.alarm, ey + 1, 10.5 - 5 * b.alarm, '#070606');
  d.pen.dot(ex - 5, ey - 7, 4.6, '#ffffff');
  d.pen.circle(ex, ey, er + (b.alarm > 0.05 ? 5 : 1), 3.2, LINE);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.02, r * 0.94, 0, 0.45, Math.PI * 0.82);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** One short leg from the belly to a foot that grips the perch (or hangs, toes curled, in the air). */
function leg(d: Draw, hip: Pt, foot: Pt, air: boolean): void {
  const knee = { x: (hip.x + foot.x) / 2 - 12, y: (hip.y + foot.y) / 2 };
  for (const [w, c] of [[17, LINE], [11, '#7a6a5c']] as const) {
    d.pen.stroke([hip, knee, foot], w, c, 1, false);
    const toes = air ? [[20, 20], [4, 28], [-12, 20]] : [[44, 6], [30, 18], [-28, 12]];
    for (const [x, y] of toes) d.pen.stroke([foot, { x: foot.x + x! * 0.6, y: foot.y + y! * 0.35 }, { x: foot.x + x!, y: foot.y + y! }], w * 0.62, c, 1, false);
  }
}

export function drawMotmot(d: Draw, b: BirdPose, foot: Pt, size: number): void {
  const { ctx } = d.pen;
  ctx.save();
  ctx.translate(foot.x, foot.y);
  ctx.scale(size, size);
  const lean = -0.98 + b.lean;
  const mid = { x: 0, y: -176 - b.lift };
  const toBody = (p: Pt): Pt => {
    const q = rot(p, lean);
    return { x: mid.x + q.x, y: mid.y + q.y };
  };
  const air = b.lift > 6;
  const step = (i: 0 | 1): number => b.feet[i] * 40;
  const footAt = (x: number, i: 0 | 1): Pt => (air ? { x: x - 4, y: -b.lift - 8 } : { x: x + step(i) * 0.5, y: -step(i) - 6 });
  ctx.save();
  ctx.translate(mid.x, mid.y);
  ctx.rotate(lean);
  if (b.wing > 0.04) openWing(d, b.wing, true);
  tail(d, b.tail);
  ctx.restore();
  leg(d, toBody({ x: -62, y: 72 }), footAt(34, 1), air);
  leg(d, toBody({ x: -86, y: 52 }), footAt(-20, 0), air);
  ctx.save();
  ctx.translate(mid.x, mid.y);
  ctx.rotate(lean);
  body(d, b.alarm);
  if (b.wing > 0.04) openWing(d, b.wing, false);
  else foldedWing(d);
  ctx.restore();
  const h = toBody({ x: 158, y: -8 });
  ctx.save();
  ctx.translate(h.x + 6, h.y - 8);
  ctx.rotate(0.02 - 0.12 * b.alarm + (b.lean - 0.24) * 0.4);
  head(d, b);
  ctx.restore();
  ctx.restore();
}
