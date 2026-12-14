import { INK, type Pt } from '../../../src/art/pen';
import { dab, path, smoothLoop, softLine } from '../seal/art/paint';
import { drawFins, drawTail } from './fins';

/**
 * The giant trevally (Caranx ignobilis), painted to the bar of the seal
 * short's blue shark: a deep, flat-sided body with a steep blunt head, a
 * silver-blue back fading through silver flanks to a white belly, the arched
 * lateral line running into the bony scutes of the tail stalk, a long sickle
 * pectoral, falcate second dorsal and anal lobes, a deeply forked tail, and a
 * big dark eye with a catchlight. The game's `jack`, drawn big.
 *
 * Own units: 1000 long (snout to the tail's fork tips), facing +x, the body's
 * middle at the origin, y down. The lower jaw swings down on its hinge and the
 * upper jaw lifts a little as the mouth opens.
 */

export interface TrevallyPose {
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
  /** Eye: 0 ahead .. 1 turned up; `squeeze` shuts it to a crease. */
  readonly look: number;
  readonly squeeze: number;
  /** The meal in the belly: 0 none .. 1 a whole pelican's lump (more as it lands). */
  readonly lump: number;
}

/** The lower jaw's hinge, and the upper jaw's (the head tips up as the mouth opens). */
export const HINGE: Pt = { x: 262, y: 92 };
const UPPER_HINGE: Pt = { x: 300, y: 30 };
const UPPER_LIFT = 0.12;
const LOWER_DROP = 1.1;
/**
 * Jacks shoot their upper jaw forward as they strike (the premaxilla
 * protrudes): opening, the upper lip slides forward over the prey, so the
 * mouth closes round a big meal as a deep V with the upper jaw over its back
 * and the lower jaw under its belly, instead of a shallow slot.
 */
const PROTRUDE = 140;
export const EYE: Pt = { x: 372, y: -58 };
const EYE_R = 30;

/** A point of the head moved with the jaws: `w` > 0 rides the lower jaw, < 0 the upper (pushed forward, then lifted). */
function onJaw(p: Pt, w: number, jaw: number): Pt {
  const a = w > 0 ? w * LOWER_DROP * jaw : w * UPPER_LIFT * jaw;
  if (a === 0) return p;
  const q = w < 0 ? { x: p.x + PROTRUDE * -w * jaw, y: p.y - 8 * -w * jaw } : p;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const o = w > 0 ? HINGE : UPPER_HINGE;
  const [dx, dy] = [q.x - o.x, q.y - o.y];
  return { x: o.x + dx * c - dy * s, y: o.y + dx * s + dy * c };
}

type W = readonly [number, number, number];
/** The outline, clockwise from the upper lip, each point with its jaw weight. The mouth's notch closes when the jaw is shut. */
const TOP: readonly W[] = [
  [480, 24, -1], [474, 4, -1], [456, -38, -0.7], [424, -108, -0.3], [372, -170, -0.08], [300, -214, 0], [190, -242, 0], [80, -248, 0], [-40, -224, 0],
  [-160, -170, 0], [-270, -102, 0], [-350, -50, 0], [-405, -31, 0], [-428, -27, 0],
];
const BOTTOM: readonly W[] = [
  [-428, 27, 0], [-405, 31, 0], [-350, 52, 0], [-260, 112, 0], [-140, 178, 0], [-20, 218, 0], [100, 230, 0], [200, 216, 0.1], [262, 188, 0.4],
  [330, 150, 0.8], [400, 100, 1], [468, 54, 1],
];
/** Inside the gape: the lower lip back to the corner, then the upper jaw's edge forward. */
const GAPE_LOWER: readonly W[] = [[462, 44, 1], [380, 66, 1], [300, 84, 1], [270, 90, 0.5]];
const GAPE_UPPER: readonly W[] = [[310, 70, -1], [390, 52, -1], [470, 30, -1]];
/** Opening, the jaws' inner edges bow apart (y, own units at a full gape): the upper lip arches over what it holds, the lower cradles it. Shut, they meet. */
const UPPER_BOW = [0, -18, 0] as const;
const LOWER_BOW = [0, 12, 8, 0] as const;

/** The belly's swelling over a pelican-shaped lump, own units (x along the body): ballooned behind the gills, one wingtip's bump at its back. */
function bulge(x: number, lump: number): number {
  const u = (x - 110) / 290;
  return lump * (125 * Math.max(0, 1 - u * u) + 26 * Math.exp(-(((x + 150) / 28) ** 2)));
}

export interface Shape {
  readonly outline: Pt[];
  readonly gape: Pt[];
  readonly upperTip: Pt;
  readonly lowerTip: Pt;
}

/** An open line rounded by corner cutting (Chaikin), its ends kept. */
function rounded(pts: readonly Pt[], passes: number): Pt[] {
  let line = [...pts];
  for (let n = 0; n < passes; n++) {
    const next: Pt[] = [line[0]!];
    for (let i = 0; i < line.length - 1; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      next.push({ x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y }, { x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y });
    }
    next.push(line[line.length - 1]!);
    line = next;
  }
  return line;
}

export function shapeOf(jaw: number, lump: number): Shape {
  const place = ([x, y, w]: W, swell: number): Pt => onJaw({ x, y: y + swell * bulge(x, lump) }, w, jaw);
  const top = TOP.map((p) => place(p, -0.25));
  const bottom = BOTTOM.map((p) => place(p, 1));
  const lowerIn = GAPE_LOWER.map(([x, y, w], i) => place([x, y + LOWER_BOW[i]! * jaw, w], 0));
  const upperIn = GAPE_UPPER.map(([x, y, w], i) => place([x, y + UPPER_BOW[i]! * jaw, w], 0));
  // The mouth's inner edge, lower lip back round the corner to the upper lip: rounded, never a straight-edged slot.
  const inner = rounded([...lowerIn, ...upperIn], 3);
  const head = smoothLoop([...top, ...bottom], 4);
  return {
    outline: [...head.slice(0, head.length - 3), ...inner],
    gape: [top[0]!, ...inner.slice().reverse()],
    upperTip: top[0]!,
    lowerTip: lowerIn[0]!,
  };
}

/** Enters the fish's own units on a stage-space context. */
export function placeFish(ctx: CanvasRenderingContext2D, p: TrevallyPose): void {
  ctx.translate(p.x, p.y);
  ctx.rotate(-p.tilt);
  ctx.scale(p.k, p.k);
}

/** A point of the fish in stage px. */
export function fishPoint(p: TrevallyPose, q: Pt): Pt {
  const [c, s] = [Math.cos(-p.tilt), Math.sin(-p.tilt)];
  return { x: p.x + p.k * (q.x * c - q.y * s), y: p.y + p.k * (q.x * s + q.y * c) };
}

/** The mouth's frame: origin between the lips' tips, `ex` out of the mouth, `ey` across it towards the lower jaw; stage px. */
export interface MouthFrame {
  readonly origin: Pt;
  readonly ex: Pt;
  readonly ey: Pt;
  /** Stage px per fish unit. */
  readonly k: number;
}

export function mouthFrame(p: TrevallyPose): MouthFrame {
  const s = shapeOf(p.jaw, 0);
  const [u, l] = [fishPoint(p, s.upperTip), fishPoint(p, s.lowerTip)];
  const ey = { x: (l.x - u.x) / Math.hypot(l.x - u.x, l.y - u.y), y: (l.y - u.y) / Math.hypot(l.x - u.x, l.y - u.y) };
  return { origin: { x: (u.x + l.x) / 2, y: (u.y + l.y) / 2 }, ex: { x: ey.y, y: -ey.x }, ey, k: p.k };
}

export const inMouth = (f: MouthFrame, q: Pt): Pt => ({
  x: f.origin.x + f.k * (f.ex.x * q.x + f.ey.x * q.y),
  y: f.origin.y + f.k * (f.ex.y * q.x + f.ey.y * q.y),
});

/** Clips to what the meal may show through: the open mouth, and the water in front of the lips. */
export function clipToGape(ctx: CanvasRenderingContext2D, p: TrevallyPose): void {
  const s = shapeOf(p.jaw, 0);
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

/** The inside of the open mouth: dark at the throat, pink at the lips. */
export function drawMouthInside(ctx: CanvasRenderingContext2D, p: TrevallyPose): void {
  if (p.jaw < 0.02) return;
  const s = shapeOf(p.jaw, 0);
  ctx.save();
  placeFish(ctx, p);
  const g = ctx.createRadialGradient(HINGE.x, HINGE.y, 10, HINGE.x, HINGE.y, 190);
  g.addColorStop(0, '#1e0a10');
  g.addColorStop(0.55, '#4f1a22');
  g.addColorStop(1, '#a4535c');
  ctx.fillStyle = g;
  path(ctx, s.gape);
  ctx.fill();
  ctx.restore();
}

/** The mouth's dark rim inside each lip, over whatever is in the gape (call it clipped to the gape). */
export function drawGapeRim(ctx: CanvasRenderingContext2D, p: TrevallyPose): void {
  if (p.jaw < 0.05) return;
  const s = shapeOf(p.jaw, 0);
  ctx.save();
  placeFish(ctx, p);
  path(ctx, s.gape);
  ctx.clip();
  // A soft shadow just inside both lips, all round the mouth's rounded inner edge.
  const alpha = 0.5 * Math.min(1, p.jaw * 3);
  softLine(ctx, s.gape.slice(1), 28, '#2a0b12', alpha, 6);
  ctx.restore();
}

/** The body's washes: silver-blue back, silver flanks, white belly, with light on the shoulder. */
function paintBody(ctx: CanvasRenderingContext2D, s: Shape, p: TrevallyPose, px: number): void {
  ctx.save();
  path(ctx, s.outline);
  ctx.clip();
  const g = ctx.createLinearGradient(0, -250, 0, 260);
  g.addColorStop(0, '#2d4964');
  g.addColorStop(0.16, '#46698a');
  g.addColorStop(0.38, '#8fa8bc');
  g.addColorStop(0.55, '#c7d3dc');
  g.addColorStop(0.75, '#e7ecef');
  g.addColorStop(1, '#f7f8f6');
  ctx.fillStyle = g;
  ctx.fillRect(-500, -300, 1050, 760);
  dab(ctx, 120, -130, 260, '28,52,84', 0.35);
  dab(ctx, 330, -20, 150, '40,62,90', 0.3);
  dab(ctx, 60, -40, 220, '226,238,246', 0.35);
  dab(ctx, -150, 40, 200, '206,222,234', 0.25);
  dab(ctx, 120, 205, 180, '96,116,140', 0.22);
  softLine(ctx, [{ x: 260, y: 10 }, { x: 80, y: -10 }, { x: -120, y: 0 }, { x: -330, y: 8 }], 70, '#f4f8fb', 0.4, 6);
  paintScales(ctx, px);
  paintLump(ctx, p.lump, px);
  ctx.restore();
}

/** Small scale rows, barely there, catching the light. */
function paintScales(ctx: CanvasRenderingContext2D, px: number): void {
  ctx.lineWidth = px * 0.9;
  for (let row = 0; row < 11; row++) {
    for (let i = 0; i < 22; i++) {
      const x = 250 - i * 30 - (row % 2) * 15;
      const y = -190 + row * 36 + Math.abs(x) * 0.05;
      ctx.strokeStyle = (row + i) % 4 ? 'rgba(30,50,76,0.09)' : 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.arc(x, y, 14, 0.3 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }
}

/** The pelican inside: the belly's skin stretched pale and thin over it, its shape showing through as a soft shadow (body, folded wing) and its long bill, the last bit in, a straight ridge pointing forward to the throat. */
function paintLump(ctx: CanvasRenderingContext2D, lump: number, px: number): void {
  if (lump < 0.02) return;
  const a = Math.min(1, lump);
  const body = smoothLoop([{ x: -170, y: 205 }, { x: -60, y: 150 }, { x: 80, y: 140 }, { x: 200, y: 160 }, { x: 236, y: 140 }, { x: 284, y: 150 }, { x: 290, y: 182 },
    { x: 250, y: 204 }, { x: 180, y: 250 }, { x: 40, y: 300 }, { x: -90, y: 290 }, { x: -190, y: 240 }], 6);
  ctx.save();
  ctx.globalAlpha = a;
  // The stretched skin: paler and glossy where it is pulled thin.
  dab(ctx, 110, 220, 300, '250,252,253', 0.85);
  softLine(ctx, [{ x: -60, y: 200 }, { x: 110, y: 185 }, { x: 240, y: 175 }], 34, '#ffffff', 0.6, 4);
  // The pelican's shape through it.
  ctx.save();
  path(ctx, body);
  ctx.clip();
  dab(ctx, 40, 240, 260, '44,66,96', 0.42);
  dab(ctx, 262, 170, 50, '44,66,96', 0.35);
  softLine(ctx, [{ x: 150, y: 196 }, { x: 20, y: 205 }, { x: -170, y: 222 }], 22, '#2c4560', 0.4, 4);
  ctx.restore();
  ink(ctx, px * 2, 0.45 * a);
  path(ctx, body);
  ctx.stroke();
  // The long bill, swallowed last and pointing forward: a straight ridge with the skin pulled tight over it, its hooked tip a small knob.
  const bill = [{ x: -10, y: 226 }, { x: 120, y: 196 }, { x: 250, y: 168 }];
  softLine(ctx, bill, 30, '#2c4560', 0.3, 4);
  softLine(ctx, bill.map((q) => ({ x: q.x + 3, y: q.y - 9 })), 9, '#ffffff', 0.55, 3);
  dab(ctx, 254, 170, 14, '44,66,96', 0.35);
  ink(ctx, px * 1.4, 0.4 * a);
  ctx.beginPath();
  ctx.moveTo(-10, 240);
  ctx.lineTo(250, 180);
  ctx.quadraticCurveTo(268, 170, 252, 158);
  ctx.lineTo(-10, 212);
  ctx.stroke();
  // Stretch marks fanning over the swell.
  ink(ctx, px * 1.2, 0.3 * a);
  for (let i = 0; i < 5; i++) {
    const x = -60 + i * 70;
    ctx.beginPath();
    ctx.moveTo(x, 170);
    ctx.quadraticCurveTo(x + 14, 250, x + 4, 320);
    ctx.stroke();
  }
  ctx.restore();
}

/** The lateral line, arched over the pectoral, then straight down the tail stalk in bony scutes. */
function paintLateral(ctx: CanvasRenderingContext2D, px: number): void {
  ctx.save();
  ink(ctx, px * 1.3, 0.45);
  ctx.beginPath();
  ctx.moveTo(285, -112);
  ctx.bezierCurveTo(160, -160, 30, -130, -110, -30);
  ctx.quadraticCurveTo(-170, -4, -230, 0);
  ctx.lineTo(-420, 0);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const x = -200 - i * 18;
    const h = 11 + 9 * Math.sin((Math.PI * i) / 11);
    ctx.fillStyle = i % 2 ? '#7f93a6' : '#94a7b8';
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(x + 9, 0);
    ctx.lineTo(x - 3, -h);
    ctx.lineTo(x - 12, 0);
    ctx.lineTo(x - 3, h);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.stroke();
  }
  ctx.restore();
}

/** The gill cover's edge and the shade behind it, the maxilla's plate and the line of the lower jaw. */
function paintHead(ctx: CanvasRenderingContext2D, p: TrevallyPose, px: number): void {
  const up = (q: Pt): Pt => onJaw(q, -1, p.jaw);
  const low = (q: Pt): Pt => onJaw(q, 1, p.jaw);
  ctx.save();
  softLine(ctx, [{ x: 268, y: -150 }, { x: 250, y: 0 }, { x: 268, y: 160 }], 26, '#22374e', 0.35, 4);
  ink(ctx, px * 1.5, 0.6);
  ctx.beginPath();
  ctx.moveTo(300, -158);
  ctx.bezierCurveTo(262, -80, 262, 70, 296, 168);
  ctx.stroke();
  ink(ctx, px * 1.1, 0.4);
  ctx.beginPath();
  ctx.moveTo(335, -118);
  ctx.bezierCurveTo(305, -40, 310, 40, 330, 100);
  ctx.stroke();
  // The maxilla: a plate along the upper jaw, widening back under the eye.
  const plate = [up({ x: 462, y: 12 }), up({ x: 390, y: 26 }), up({ x: 316, y: 44 }), up({ x: 312, y: 62 }), up({ x: 390, y: 46 }), up({ x: 462, y: 26 })];
  ctx.fillStyle = 'rgba(70,96,122,0.22)';
  path(ctx, smoothLoop(plate, 3));
  ctx.fill();
  ink(ctx, px * 1.2, 0.55);
  path(ctx, smoothLoop(plate, 3));
  ctx.stroke();
  // Lips: a firm pale edge to each jaw, and the dentary's seam.
  const upperLip = [up({ x: 474, y: 28 }), up({ x: 390, y: 50 }), up({ x: 310, y: 68 })];
  const lowerLip = [low({ x: 462, y: 46 }), low({ x: 380, y: 68 }), low({ x: 300, y: 86 })];
  if (p.jaw > 0.05) {
    // A pale lip with an ink edge on each jaw, so the open jaws read as jaws.
    softLine(ctx, lowerLip, 8, '#f1e8e2', 0.75, 3);
    ink(ctx, px * 1.6, 0.7);
    ctx.beginPath();
    lowerLip.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.stroke();
  }
  softLine(ctx, upperLip, 8, '#f1e8e2', 0.75, 3);
  ink(ctx, px * 1.6, 0.7);
  ctx.beginPath();
  upperLip.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.stroke();
  ink(ctx, px * 1, 0.4);
  const a = low({ x: 450, y: 66 });
  const b = low({ x: 360, y: 104 });
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
}

/** The big dark eye, a paler fatty lid round it, a catchlight; turned up to look at what flies over; or squeezed shut. */
function paintEye(ctx: CanvasRenderingContext2D, p: TrevallyPose, px: number): void {
  const { x, y } = EYE;
  ctx.save();
  dab(ctx, x, y, EYE_R * 1.9, '214,226,236', 0.5);
  if (p.squeeze > 0.5) {
    ink(ctx, px * 2.4, 0.85);
    ctx.beginPath();
    ctx.moveTo(x - EYE_R, y + 2);
    ctx.quadraticCurveTo(x, y - 14, x + EYE_R, y + 2);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const iris = ctx.createRadialGradient(x, y, 4, x, y, EYE_R);
  iris.addColorStop(0, '#0c0d10');
  iris.addColorStop(0.62, '#1d1c1a');
  iris.addColorStop(0.86, '#6b5530');
  iris.addColorStop(1, '#3a3222');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(x, y, EYE_R, 0, Math.PI * 2);
  ctx.fill();
  const [lx, ly] = [x + 7 * (1 - p.look) - 2 * p.look, y - 9 * p.look];
  ctx.fillStyle = '#050506';
  ctx.beginPath();
  ctx.arc(lx, ly, EYE_R * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - 9, y - 11, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.arc(x + 10, y + 10, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ink(ctx, px * 1.6, 0.8);
  ctx.beginPath();
  ctx.arc(x, y, EYE_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The whole fish, in stage space, with `ink` screen px per stage px (the camera's zoom). */
export function drawTrevally(ctx: CanvasRenderingContext2D, p: TrevallyPose, zoom: number, boil: number): void {
  const px = 1 / (p.k * zoom);
  const s = shapeOf(p.jaw, p.lump);
  ctx.save();
  placeFish(ctx, p);
  drawTail(ctx, p.sweep, px, boil);
  drawFins(ctx, 'back', px, boil);
  paintBody(ctx, s, p, px);
  paintLateral(ctx, px);
  paintHead(ctx, p, px);
  paintEye(ctx, p, px);
  ctx.save();
  ink(ctx, px * 2.8, 0.85);
  path(ctx, s.outline);
  ctx.stroke();
  ctx.restore();
  drawFins(ctx, 'front', px, boil);
  ctx.restore();
}
