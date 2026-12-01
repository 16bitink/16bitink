import { INK, type Pt } from '../../../../src/art/pen';
import { contour, dab, path, smoothLoop, softLine, turn } from '../../seal/art/paint';

/**
 * The African tigerfish (Hydrocynus vittatus), painted to the bar of
 * ../../gulpgull/trevally.ts: a long, deep-flanked, flat-sided body with a
 * pointed head; an olive-steel back washing down through bright silver flanks
 * to a white belly; dark horizontal stripes along the scale rows; red-orange
 * pelvic, anal and tail fins, the forked tail edged in black; a grey dorsal
 * with a dark tip and a small dark adipose fin; and the big conical fangs that
 * show outside the lips even with the mouth shut, the upper and lower rows
 * interlocking. A real eye: a gold iris, a black pupil, a fatty lid line and a
 * catchlight.
 *
 * Own units: 1000 long (snout to the tail's fork tips), facing +x, the body's
 * middle at the origin, y down. The lower jaw swings down on its hinge and the
 * upper jaw lifts a little as the mouth opens.
 */

export interface FishPose {
  /** Where the body's middle is, stage px. */
  readonly x: number;
  readonly y: number;
  /** Stage px per own unit. */
  readonly k: number;
  /** Radians, nose up positive. */
  readonly tilt: number;
  /** Mouth: 0 shut .. 1 gaping. */
  readonly jaw: number;
  /** Tail sweep, radians. */
  readonly sweep: number;
  /** Wet sheen on the body, 0 .. 1 (just out of the water). */
  readonly wet: number;
}

export const HINGE: Pt = { x: 352, y: 30 };
const UPPER_HINGE: Pt = { x: 380, y: 10 };
const UPPER_LIFT = 0.22;
const LOWER_DROP = 0.95;
export const EYE: Pt = { x: 400, y: -42 };
const EYE_R = 21;

function onJaw(p: Pt, w: number, jaw: number): Pt {
  const a = w > 0 ? w * LOWER_DROP * jaw : w * UPPER_LIFT * jaw;
  if (a === 0) return p;
  return turn(p, w > 0 ? HINGE : UPPER_HINGE, a);
}

type W = readonly [number, number, number];
/** The outline, clockwise from the upper lip's tip, each point with its jaw weight. */
const TOP: readonly W[] = [
  [502, 12, -1], [492, -8, -1], [462, -36, -0.6], [420, -64, -0.2], [350, -94, 0], [250, -116, 0], [120, -126, 0], [0, -122, 0],
  [-120, -96, 0], [-225, -58, 0], [-290, -36, 0], [-338, -29, 0],
];
const BOTTOM: readonly W[] = [
  [-338, 29, 0], [-290, 34, 0], [-200, 56, 0], [-80, 92, 0], [40, 112, 0], [160, 108, 0], [262, 92, 0.1], [330, 72, 0.55], [400, 54, 1],
  [462, 38, 1], [494, 26, 1],
];
const GAPE_LOWER: readonly W[] = [[492, 22, 1], [446, 30, 1], [396, 34, 1], [354, 32, 0.45]];
const GAPE_UPPER: readonly W[] = [[372, 26, -1], [432, 20, -1], [496, 14, -1]];

export interface Shape {
  readonly outline: Pt[];
  readonly gape: Pt[];
  readonly upperTip: Pt;
  readonly lowerTip: Pt;
}

export function shapeOf(jaw: number): Shape {
  const place = ([x, y, w]: W): Pt => onJaw({ x, y }, w, jaw);
  const top = TOP.map(place);
  const bottom = BOTTOM.map(place);
  const lowerIn = GAPE_LOWER.map(place);
  const upperIn = GAPE_UPPER.map(place);
  const body = smoothLoop([...top, ...bottom], 4);
  return {
    outline: [...body.slice(0, body.length - 3), ...lowerIn, ...upperIn],
    gape: [top[0]!, ...upperIn.slice().reverse(), ...lowerIn.slice().reverse()],
    upperTip: top[0]!,
    lowerTip: bottom[bottom.length - 1]!,
  };
}

/** The back and belly lines (shut mouth), for the stripes and washes. */
const BACK = smoothLoop([...TOP, ...BOTTOM].map(([x, y]) => ({ x, y })), 4);
const backAt = (x: number): number => edgeOf(BACK, x, -1);
const bellyAt = (x: number): number => edgeOf(BACK, x, 1);
function edgeOf(loop: readonly Pt[], x: number, side: 1 | -1): number {
  let best = side * -1e9;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i]!;
    const b = loop[(i + 1) % loop.length]!;
    if ((a.x - x) * (b.x - x) > 0 || a.x === b.x) continue;
    const y = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
    best = side > 0 ? Math.max(best, y) : Math.min(best, y);
  }
  return best;
}

export function placeFish(ctx: CanvasRenderingContext2D, p: FishPose): void {
  ctx.translate(p.x, p.y);
  ctx.rotate(-p.tilt);
  ctx.scale(p.k, p.k);
}

/** A point of the fish in stage px. */
export function fishPoint(p: FishPose, q: Pt): Pt {
  const [c, s] = [Math.cos(-p.tilt), Math.sin(-p.tilt)];
  return { x: p.x + p.k * (q.x * c - q.y * s), y: p.y + p.k * (q.x * s + q.y * c) };
}

/** The middle between the lips' tips, and the way out of the mouth, in stage px. */
export function mouthOf(p: FishPose): { readonly at: Pt; readonly out: Pt; readonly upper: Pt; readonly lower: Pt } {
  const s = shapeOf(p.jaw);
  const [u, l] = [fishPoint(p, s.upperTip), fishPoint(p, s.lowerTip)];
  const across = { x: l.x - u.x, y: l.y - u.y };
  const len = Math.hypot(across.x, across.y) || 1;
  return { at: { x: (u.x + l.x) / 2, y: (u.y + l.y) / 2 }, out: { x: across.y / len, y: -across.x / len }, upper: u, lower: l };
}

/** Clips to where a meal may show: the open mouth, and everything in front of the lips' tips. */
export function clipToMouth(ctx: CanvasRenderingContext2D, p: FishPose): void {
  const s = shapeOf(p.jaw);
  const d = { x: s.upperTip.x - s.lowerTip.x, y: s.upperTip.y - s.lowerTip.y };
  const len = Math.hypot(d.x, d.y) || 1;
  const [ux, uy] = [d.x / len, d.y / len];
  const [nx, ny] = [-uy, ux];
  const far = 6000;
  ctx.save();
  placeFish(ctx, p);
  path(ctx, [
    ...s.gape, { x: s.lowerTip.x - ux * far, y: s.lowerTip.y - uy * far }, { x: s.lowerTip.x - ux * far + nx * far, y: s.lowerTip.y - uy * far + ny * far },
    { x: s.upperTip.x + ux * far + nx * far, y: s.upperTip.y + uy * far + ny * far }, { x: s.upperTip.x + ux * far, y: s.upperTip.y + uy * far },
  ]);
  ctx.restore();
  ctx.clip();
}

function ink(ctx: CanvasRenderingContext2D, w: number, alpha: number): void {
  ctx.strokeStyle = INK;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = w;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

function stroke(ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.stroke();
}

// ---------------------------------------------------------------- fins

type Stops = readonly (readonly [number, string])[];
const fin = (pts: readonly Pt[], sharp: readonly number[]): Pt[] => smoothLoop(pts.flatMap((p, i) => (sharp.includes(i) ? [p, p] : [p])), 5);
const RED: Stops = [[0, '#c8563a'], [0.55, '#e0703c'], [1, '#c2412a']];

function paintFin(ctx: CanvasRenderingContext2D, shape: readonly Pt[], from: Pt, to: Pt, stops: Stops, px: number, rays: readonly (readonly [Pt, Pt])[], edge?: { readonly pts: readonly Pt[]; readonly w: number }): void {
  const g = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
  for (const [at, c] of stops) g.addColorStop(at, c);
  ctx.save();
  ctx.fillStyle = g;
  path(ctx, shape);
  ctx.fill();
  ctx.clip();
  dab(ctx, from.x, from.y, Math.hypot(to.x - from.x, to.y - from.y) * 0.7, '255,214,170', 0.25);
  if (edge) softLine(ctx, edge.pts, edge.w, '#16120f', 0.95, 4);
  ink(ctx, px * 1, 0.28);
  for (const [a, b] of rays) stroke(ctx, [a, b]);
  ctx.restore();
  ctx.save();
  ink(ctx, px * 2.2, 0.85);
  path(ctx, shape);
  ctx.stroke();
  ctx.restore();
}

function fan(base0: Pt, base1: Pt, edge: readonly Pt[], n: number): (readonly [Pt, Pt])[] {
  return Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n;
    const b = { x: base0.x + (base1.x - base0.x) * u, y: base0.y + (base1.y - base0.y) * u };
    const e = edge[Math.min(edge.length - 1, Math.floor(u * edge.length))]!;
    return [b, { x: e.x + (e.x - b.x) * 0.15, y: e.y + (e.y - b.y) * 0.15 }] as const;
  });
}

const TAIL_ROOT: Pt = { x: -335, y: 0 };
const TAIL: readonly Pt[] = [
  { x: -334, y: -24 }, { x: -380, y: -80 }, { x: -440, y: -150 }, { x: -505, y: -200 }, { x: -470, y: -120 }, { x: -432, y: -50 }, { x: -412, y: 0 },
  { x: -432, y: 50 }, { x: -470, y: 120 }, { x: -505, y: 200 }, { x: -440, y: 150 }, { x: -380, y: 80 }, { x: -334, y: 24 },
];
/** The tail's black trailing edge: from the top tip in along the fork and out to the bottom tip. */
const TAIL_EDGE: readonly Pt[] = [{ x: -505, y: -200 }, { x: -470, y: -120 }, { x: -432, y: -50 }, { x: -412, y: 0 }, { x: -432, y: 50 }, { x: -470, y: 120 }, { x: -505, y: 200 }];
const DORSAL: readonly Pt[] = [{ x: 70, y: -118 }, { x: 40, y: -200 }, { x: 18, y: -226 }, { x: -10, y: -196 }, { x: -70, y: -150 }, { x: -110, y: -106 }];
const ADIPOSE: readonly Pt[] = [{ x: -206, y: -52 }, { x: -226, y: -76 }, { x: -250, y: -74 }, { x: -268, y: -34 }];
const ANAL: readonly Pt[] = [{ x: -110, y: 86 }, { x: -130, y: 150 }, { x: -150, y: 166 }, { x: -200, y: 128 }, { x: -262, y: 78 }, { x: -240, y: 60 }];
const PELVIC: readonly Pt[] = [{ x: 60, y: 108 }, { x: 10, y: 168 }, { x: -12, y: 180 }, { x: 0, y: 140 }, { x: 20, y: 108 }];
const PECTORAL: readonly Pt[] = [{ x: 294, y: 64 }, { x: 238, y: 92 }, { x: 186, y: 114 }, { x: 170, y: 100 }, { x: 214, y: 68 }, { x: 280, y: 46 }];

function drawTail(ctx: CanvasRenderingContext2D, sweep: number, px: number): void {
  const bend = (p: Pt): Pt => turn({ x: p.x, y: p.y * Math.cos(sweep) }, TAIL_ROOT, 0.25 * sweep);
  const shape = fin(TAIL, [3, 6, 9]).map(bend);
  const rays = [-200, -150, -100, -50, 50, 100, 150, 200].map((y): readonly [Pt, Pt] => [TAIL_ROOT, bend({ x: -470, y })]);
  paintFin(ctx, shape, TAIL_ROOT, { x: -500, y: 0 }, [[0, '#b65a3c'], [0.35, '#e0703c'], [0.8, '#d8542e'], [1, '#a8361f']], px, rays, { pts: TAIL_EDGE.map(bend), w: 34 });
}

function drawBackFins(ctx: CanvasRenderingContext2D, px: number): void {
  paintFin(ctx, fin(DORSAL, [2]), { x: 0, y: -120 }, { x: 18, y: -226 }, [[0, '#7d8584'], [0.6, '#5e6563'], [1, '#2a2826']], px, fan({ x: 66, y: -120 }, { x: -106, y: -108 }, DORSAL.slice(1, 5), 10),
    { pts: [{ x: 40, y: -200 }, { x: 18, y: -226 }, { x: -10, y: -196 }], w: 22 });
  paintFin(ctx, fin(ADIPOSE, []), { x: -236, y: -50 }, { x: -238, y: -78 }, [[0, '#6c6a66'], [0.6, '#4a3a34'], [1, '#2a2220']], px, []);
  paintFin(ctx, fin(ANAL, [2]), { x: -160, y: 80 }, { x: -150, y: 166 }, RED, px, fan({ x: -112, y: 88 }, { x: -250, y: 66 }, ANAL.slice(1, 5), 9),
    { pts: [{ x: -130, y: 150 }, { x: -150, y: 166 }, { x: -200, y: 128 }], w: 10 });
  paintFin(ctx, fin(PELVIC, [2]), { x: 40, y: 110 }, { x: -12, y: 180 }, RED, px, fan({ x: 58, y: 108 }, { x: 20, y: 108 }, PELVIC.slice(1, 4), 5));
}

function drawPectoral(ctx: CanvasRenderingContext2D, px: number): void {
  ctx.save();
  ctx.globalAlpha = 0.92;
  paintFin(ctx, fin(PECTORAL, [2]), { x: 286, y: 58 }, { x: 150, y: 124 }, [[0, '#d9a07a'], [0.5, '#e27f4a'], [1, '#c4532f']], px, fan({ x: 290, y: 58 }, { x: 282, y: 50 }, PECTORAL.slice(1, 4), 7));
  ctx.restore();
}

// ---------------------------------------------------------------- body

/** Olive-steel back, bright silver flanks, white belly; light along the upper flank, a warm gold on the cheek. */
function paintBody(ctx: CanvasRenderingContext2D, s: Shape, p: FishPose, px: number): void {
  ctx.save();
  path(ctx, s.outline);
  ctx.clip();
  const g = ctx.createLinearGradient(0, -130, 0, 115);
  g.addColorStop(0, '#3e4a48');
  g.addColorStop(0.18, '#66736f');
  g.addColorStop(0.4, '#aeb8b8');
  g.addColorStop(0.6, '#d9dfe0');
  g.addColorStop(0.82, '#eef1f0');
  g.addColorStop(1, '#fbfbf8');
  ctx.fillStyle = g;
  ctx.fillRect(-360, -140, 880, 270);
  dab(ctx, 60, -95, 260, '44,54,52', 0.32);
  dab(ctx, 330, -60, 150, '70,80,70', 0.25);
  dab(ctx, 340, 10, 120, '232,198,120', 0.28);
  dab(ctx, 120, 90, 200, '120,132,140', 0.18);
  dab(ctx, -200, 50, 160, '130,140,146', 0.2);
  softLine(ctx, [{ x: 300, y: -40 }, { x: 120, y: -46 }, { x: -100, y: -30 }, { x: -300, y: -10 }], 40, '#ffffff', 0.38 + 0.25 * p.wet, 6);
  paintScales(ctx, px);
  paintStripes(ctx, px);
  if (p.wet > 0.02) paintWet(ctx, p.wet, px);
  ctx.restore();
}

/** Scale rows, barely there, catching the light. */
function paintScales(ctx: CanvasRenderingContext2D, px: number): void {
  ctx.lineWidth = px * 0.9;
  for (let row = 0; row < 10; row++) {
    for (let i = 0; i < 24; i++) {
      const x = 290 - i * 26 - (row % 2) * 13;
      const top = backAt(x);
      const y = top + (bellyAt(x) - top) * ((row + 0.6) / 10.5);
      ctx.strokeStyle = (row + i) % 4 ? 'rgba(40,50,56,0.1)' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(x, y, 12, 0.3 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }
}

/** The tiger stripes: dark lines along the scale rows, from behind the gill cover to the tail stalk, a little broken. */
function paintStripes(ctx: CanvasRenderingContext2D, px: number): void {
  const rows = [0.16, 0.27, 0.38, 0.49, 0.6, 0.71];
  rows.forEach((v, i) => {
    const x0 = 268 - i * 6;
    const x1 = -330 + i * 4;
    const line = contour(backAt, bellyAt, v, x0, x1, 6);
    const fade = i > 3 ? 0.65 : 1;
    softLine(ctx, line, 9, '#1c1e22', 0.75 * fade, 3);
    ctx.save();
    ink(ctx, px * 1.6, 0.55 * fade);
    // Broken here and there, as the scale rows are.
    for (let k = 0; k < line.length - 1; k += 1) {
      if ((k + i * 3) % 13 === 12) continue;
      stroke(ctx, [line[k]!, line[k + 1]!]);
    }
    ctx.restore();
  });
}

/** Water running off: a bright film and a few drops on the body. */
function paintWet(ctx: CanvasRenderingContext2D, wet: number, px: number): void {
  ctx.save();
  ctx.globalAlpha = wet;
  softLine(ctx, [{ x: 260, y: -90 }, { x: 60, y: -104 }, { x: -140, y: -80 }], 16, '#ffffff', 0.55, 4);
  for (const [x, y, r] of [[200, -60, 7], [40, -20, 6], [-90, 30, 7], [-210, -10, 5], [120, 50, 5], [-20, -70, 4]] as const) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.75, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,60,70,0.45)';
    ctx.lineWidth = px;
    ctx.stroke();
  }
  ctx.restore();
}

/** The gill cover's edge with shade behind it, the cheek plates, the jaw lines and lips. */
function paintHead(ctx: CanvasRenderingContext2D, p: FishPose, px: number): void {
  const up = (q: Pt): Pt => onJaw(q, -1, p.jaw);
  const low = (q: Pt): Pt => onJaw(q, 1, p.jaw);
  ctx.save();
  softLine(ctx, [{ x: 296, y: -96 }, { x: 278, y: 0 }, { x: 292, y: 84 }], 24, '#2b3436', 0.3, 4);
  ink(ctx, px * 1.6, 0.65);
  ctx.beginPath();
  ctx.moveTo(318, -102);
  ctx.bezierCurveTo(290, -40, 290, 40, 316, 86);
  ctx.stroke();
  ink(ctx, px * 1.1, 0.4);
  ctx.beginPath();
  ctx.moveTo(352, -70);
  ctx.bezierCurveTo(332, -20, 334, 30, 350, 60);
  ctx.stroke();
  // The upper jaw's long bone, under the eye to the lip.
  const plate = [up({ x: 494, y: 6 }), up({ x: 430, y: 4 }), up({ x: 372, y: 8 }), up({ x: 366, y: 22 }), up({ x: 430, y: 18 }), up({ x: 494, y: 12 })];
  ctx.fillStyle = 'rgba(90,96,90,0.25)';
  path(ctx, smoothLoop(plate, 3));
  ctx.fill();
  ink(ctx, px * 1.2, 0.5);
  path(ctx, smoothLoop(plate, 3));
  ctx.stroke();
  // The nostril.
  ctx.fillStyle = 'rgba(20,20,22,0.7)';
  ctx.beginPath();
  ctx.ellipse(458, -34, 5, 3.5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  const upperLip = [up({ x: 498, y: 14 }), up({ x: 432, y: 20 }), up({ x: 372, y: 26 })];
  const lowerLip = [low({ x: 492, y: 22 }), low({ x: 446, y: 30 }), low({ x: 396, y: 34 }), low({ x: 354, y: 32 })];
  ink(ctx, px * 1.8, 0.75);
  stroke(ctx, upperLip);
  if (p.jaw > 0.04) stroke(ctx, lowerLip);
  // The lower jaw's underside line.
  ink(ctx, px * 1.1, 0.4);
  stroke(ctx, [low({ x: 478, y: 34 }), low({ x: 400, y: 50 }), low({ x: 340, y: 60 })]);
  ctx.restore();
}

/** The inside of the open mouth: dark at the throat, pink at the lips. */
function paintMouthInside(ctx: CanvasRenderingContext2D, s: Shape): void {
  ctx.save();
  const g = ctx.createRadialGradient(HINGE.x, HINGE.y, 6, HINGE.x, HINGE.y, 150);
  g.addColorStop(0, '#22090d');
  g.addColorStop(0.6, '#5a1e24');
  g.addColorStop(1, '#a5555a');
  ctx.fillStyle = g;
  path(ctx, s.gape);
  ctx.fill();
  ctx.restore();
}

/** One fang: a curved cone, ivory with a grey shade and an ink edge. */
function fang(ctx: CanvasRenderingContext2D, base: Pt, dir: Pt, len: number, wide: number, px: number): void {
  const n = { x: -dir.y, y: dir.x };
  const tip = { x: base.x + dir.x * len + n.x * len * 0.12, y: base.y + dir.y * len + n.y * len * 0.12 };
  const a = { x: base.x - n.x * wide, y: base.y - n.y * wide };
  const b = { x: base.x + n.x * wide, y: base.y + n.y * wide };
  const mid = (u: number, side: number): Pt => ({
    x: base.x + dir.x * len * u + n.x * wide * side * (1 - u) * 1.05,
    y: base.y + dir.y * len * u + n.y * wide * side * (1 - u) * 1.05,
  });
  const shape = [a, mid(0.5, -1), tip, mid(0.5, 1), b];
  const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, '#fbf6e8');
  g.addColorStop(0.6, '#e9e1cc');
  g.addColorStop(1, '#b8b09c');
  ctx.fillStyle = g;
  path(ctx, shape);
  ctx.fill();
  ink(ctx, px * 1.4, 0.85);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(mid(0.5, -1).x, mid(0.5, -1).y, tip.x, tip.y);
  ctx.quadraticCurveTo(mid(0.5, 1).x, mid(0.5, 1).y, b.x, b.y);
  ctx.stroke();
}

/** The fangs: upper ones hang over the lower lip, lower ones stand over the upper lip, interlocking. `upTo` stops them short of a held meal. */
function paintTeeth(ctx: CanvasRenderingContext2D, p: FishPose, px: number, upTo: number): void {
  ctx.save();
  const upA = -UPPER_LIFT * p.jaw;
  const lowA = LOWER_DROP * p.jaw;
  const down = { x: -Math.sin(upA), y: Math.cos(upA) };
  const upDir = { x: Math.sin(lowA), y: -Math.cos(lowA) };
  for (let i = 0; i < 7; i++) {
    const x = 384 + i * 17;
    if (x > upTo) break;
    const len = 20 + 12 * Math.sin((Math.PI * (i + 1)) / 8);
    const lipY = 26 - ((x - 372) / 126) * 12;
    fang(ctx, onJaw({ x, y: lipY - 3 }, -1, p.jaw), down, len, 5.5, px);
  }
  for (let i = 0; i < 6; i++) {
    const x = 392 + i * 17;
    if (x > upTo) break;
    const len = 18 + 12 * Math.sin((Math.PI * (i + 1)) / 7);
    const lipY = 34 - ((x - 396) / 96) * 12;
    fang(ctx, onJaw({ x, y: lipY + 3 }, 1, p.jaw), upDir, len, 5, px);
  }
  ctx.restore();
}

/** A gold iris, a black pupil, a lid line over it and a catchlight. */
function paintEye(ctx: CanvasRenderingContext2D, px: number): void {
  const { x, y } = EYE;
  ctx.save();
  dab(ctx, x, y, EYE_R * 1.9, '226,230,226', 0.5);
  const iris = ctx.createRadialGradient(x, y, 3, x, y, EYE_R);
  iris.addColorStop(0, '#0b0b0c');
  iris.addColorStop(0.5, '#1a1813');
  iris.addColorStop(0.62, '#8a6a22');
  iris.addColorStop(0.86, '#d5ad4a');
  iris.addColorStop(1, '#6d5524');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(x, y, EYE_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#050506';
  ctx.beginPath();
  ctx.arc(x + 2, y, EYE_R * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - 5, y - 7, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(x + 7, y + 7, 2, 0, Math.PI * 2);
  ctx.fill();
  ink(ctx, px * 1.6, 0.85);
  ctx.beginPath();
  ctx.arc(x, y, EYE_R, 0, Math.PI * 2);
  ctx.stroke();
  // The fatty lid over the top of the eye, a fierce brow.
  softLine(ctx, [{ x: x - 28, y: y - 18 }, { x: x - 4, y: y - 28 }, { x: x + 26, y: y - 20 }], 10, '#3b4240', 0.5, 3);
  ink(ctx, px * 1.5, 0.7);
  ctx.beginPath();
  ctx.moveTo(x - 27, y - 14);
  ctx.quadraticCurveTo(x, y - 30, x + 27, y - 15);
  ctx.stroke();
  ctx.restore();
}

/** Teeth that stop short of where a meal is held (own x), or none. */
export interface FishExtras {
  readonly teethTo?: number;
}

/** The whole fish in stage space; `zoom` is screen px per stage px. */
export function drawTigerfish(ctx: CanvasRenderingContext2D, p: FishPose, zoom = 1, extras: FishExtras = {}): void {
  const px = 1 / (p.k * zoom);
  const s = shapeOf(p.jaw);
  ctx.save();
  placeFish(ctx, p);
  drawTail(ctx, p.sweep, px);
  drawBackFins(ctx, px);
  paintBody(ctx, s, p, px);
  paintHead(ctx, p, px);
  if (p.jaw > 0.03) paintMouthInside(ctx, s);
  paintEye(ctx, px);
  ctx.save();
  ink(ctx, px * 2.8, 0.85);
  path(ctx, s.outline);
  ctx.stroke();
  ctx.restore();
  drawPectoral(ctx, px);
  paintTeeth(ctx, p, px, extras.teethTo ?? 1e9);
  ctx.restore();
}

/** The fish as a dark shape under the water (no detail): for the shadow rising from below. */
export function drawFishShadow(ctx: CanvasRenderingContext2D, p: FishPose, colour: string, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  placeFish(ctx, p);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  path(ctx, shapeOf(0).outline);
  ctx.fill();
  path(ctx, fin(TAIL, [3, 6, 9]));
  ctx.fill();
  path(ctx, fin(DORSAL, [2]));
  ctx.fill();
  ctx.restore();
}
