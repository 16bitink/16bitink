import type { Pt } from '../sprites';
import { bakeSprite, bakeStrip, drawSprite, type Sprite, type Strip } from '../sprites';
import { drawJawInNeck, edgeDistance, type JawEdge, jawEdge, seamWeight } from '../headSeam';
import { drawLip, drawLipShade, lipCurve } from '../gulpturtle/lip';
import { PYTHON_INSIDE } from '../gulpopossum/pythonJaws';
import { BOA_BODY } from '../heartbeat/boaArt';
import { BOA_LOWER, BOA_UPPER, JAW_ART } from '../heartbeat/boaHead';
import { ramp } from '../short';
import { BANDS, bandEdge } from './meal';
import { type HeadPose, headPose, type SpinePoint, spineAt, STEP } from './pose';
import { drawBoaEye, drawTongue } from './boaFace';
import { drawRidge, drawSkin, patternAlong, type Skin } from './skin';
import { type JawFrame, jawsAt, lumpDepth, lumpPlace, NECK_W, rimAt, snakeEye, swellBottom, swellTop, tongue } from './story';

/** The boa constrictor: heartbeat's painted head and back on the gulp shorts' rig (jaws hinged round the meal, the neck joined to the head's own edges, the skin stretched over the lump). */
export interface BoaCast {
  readonly strip: Strip;
  readonly upper: Readonly<Record<'open' | 'squeeze', Sprite>>;
  readonly lower: Sprite;
  readonly roof: Sprite;
  readonly floor: Sprite;
}

export const BOA_LINE = '#22140e';

export function bakeBoa(): BoaCast {
  return {
    strip: bakeStrip(BOA_BODY, 9),
    upper: { open: bakeSprite(BOA_UPPER, 'open', 8, 340), squeeze: bakeSprite(BOA_UPPER, 'squeeze', 8, 340) },
    lower: bakeSprite(BOA_LOWER, 'jaw', 8, 350),
    roof: bakeSprite(PYTHON_INSIDE, 'roof', 7, 360),
    floor: bakeSprite(PYTHON_INSIDE, 'floor', 7, 360),
  };
}

// ---------------------------------------------------------------- the pose

export interface JawPlace {
  readonly hingeU: Pt;
  readonly hingeL: Pt;
  readonly tipU: Pt;
  readonly tipL: Pt;
}
const along = (p: Pt, h: HeadPose, back: number, up: number): Pt => ({ x: p.x - h.e.x * back + h.up.x * up, y: p.y - h.e.y * back + h.up.y * up });

function jawPlace(h: HeadPose, j: JawFrame): JawPlace {
  const open = 0.04 + 0.5 * Math.min(1, (j.tipTop + j.tipBottom) / 120);
  const off = (hinge: number): number => Math.max(hinge - NECK_W / 2, 0) + (NECK_W / 2) * open;
  return { hingeU: along(h.p, h, j.reach, off(j.hingeTop)), hingeL: along(h.p, h, j.reach, -off(j.hingeBottom)), tipU: along(h.p, h, 0, j.tipTop), tipL: along(h.p, h, 0, -j.tipBottom) };
}

const SKULL_RISE = 11.3;
const CHIN_DROP = 9.2;
const FADE_ART = 12;
const EASE = 240;

export interface BoaPose {
  readonly h: HeadPose;
  readonly j: JawFrame;
  readonly q: JawPlace;
  readonly spine: readonly SpinePoint[];
  readonly upper: readonly Pt[];
  readonly lower: readonly Pt[];
  readonly stretch: readonly number[];
}

/** The body's half depth on one side at a point: the lump's swell, held to the head's own edge near it. */
function halfDepth(p: SpinePoint, up: Pt, swell: number, edge: JawEdge, room: number, gape: number): number {
  if (room <= 0) return swell;
  const held = edgeDistance(p, up, edge) ?? swell;
  const own = Math.min(Math.max(held, NECK_W * 0.4), Math.max(swell + 12 + 60 * gape, NECK_W * (0.6 + gape)));
  return Math.max(swell * (1 - room) + own * room, room < 0.98 ? Math.min(swell, own * room + swell * (1 - room)) : own);
}

/** On the inside of a bend the skin can't reach past the bend's own centre: the most half depth there is, above and below. */
function innerRoom(spine: readonly SpinePoint[], i: number, n: Pt): readonly [number, number] {
  const [a, b, c] = [spine[Math.max(0, i - 12)]!, spine[i]!, spine[Math.min(spine.length - 1, i + 12)]!];
  const bow = { x: (a.x + c.x) / 2 - b.x, y: (a.y + c.y) / 2 - b.y };
  const depth = Math.hypot(bow.x, bow.y);
  if (depth < 0.5) return [Infinity, Infinity];
  const chord = Math.hypot(a.x - c.x, a.y - c.y) / 2;
  const radius = (0.86 * (chord * chord + depth * depth)) / (2 * depth);
  return bow.x * n.x + bow.y * n.y > 0 ? [radius, Infinity] : [Infinity, radius];
}

export function boaPose(t: number): BoaPose {
  const h = headPose(t);
  const j = jawsAt(t);
  const q = jawPlace(h, j);
  const rim = rimAt(t) ?? -1000;
  const spine = spineAt(t, j.reach + 20);
  const down = { x: -h.up.x, y: -h.up.y };
  const skull = jawEdge(q.hingeU, q.tipU, JAW_ART, SKULL_RISE, h.up);
  const chin = jawEdge(q.hingeL, q.tipL, JAW_ART, CHIN_DROP, down);
  const hold = j.reach + (FADE_ART * j.reach) / JAW_ART;
  const gape = ramp(j.tipTop + j.tipBottom, 40, 160);
  const rows = spine.map((p, i) => {
    const up = { x: Math.sin(p.heading), y: -Math.cos(p.heading) };
    // The spine runs back from the head: turned so that "up" is the crown's side.
    const n = { x: -up.x, y: -up.y };
    const a = lumpPlace(rim, p.d);
    const room = seamWeight(p.d, hold, EASE);
    const [st, sb] = [swellTop(a, t), swellBottom(a, t)];
    // Past the hinges a big lump swells straight out from the head's edges.
    const free = ramp(p.d, j.reach, j.reach + 90);
    const swollen = (half: number, swell: number): number => half + free * Math.max(0, swell - Math.max(half, NECK_W / 2));
    const top = swollen(halfDepth(p, n, st, skull, room, gape), st);
    const bottom = swollen(halfDepth(p, { x: -n.x, y: -n.y }, sb, chin, room, gape), sb);
    const [inTop, inBottom] = innerRoom(spine, i, n);
    return { u: { x: p.x + n.x * Math.min(top, inTop), y: p.y + n.y * Math.min(top, inTop) }, l: { x: p.x - n.x * Math.min(bottom, inBottom), y: p.y - n.y * Math.min(bottom, inBottom) }, s: Math.max(1, (st + sb) / NECK_W) };
  });
  return { h, j, q, spine, upper: rows.map((r) => r.u), lower: rows.map((r) => r.l), stretch: rows.map((r) => r.s) };
}

// ---------------------------------------------------------------- drawing

const trace = (ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void => {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
};

const LIP_JOIN = 0.34;
const LIP_PULL = -0.2;

interface Corner {
  readonly curve: readonly Pt[];
  readonly alpha: number;
}
function mouthCorner(q: JawPlace): Corner {
  const gap = Math.hypot(q.tipU.x - q.tipL.x, q.tipU.y - q.tipL.y);
  const on = ramp(gap, 60, 170);
  const mix = (a: Pt, b: Pt, f: number): Pt => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
  const [join, pull] = [0.16 + (LIP_JOIN - 0.16) * on, 0.16 + (LIP_PULL - 0.16) * on];
  const [cu, cl] = [mix(q.hingeU, q.tipU, pull), mix(q.hingeL, q.tipL, pull)];
  return { curve: lipCurve(mix(q.hingeL, q.tipL, join), mix(cu, cl, 0.5), mix(q.hingeU, q.tipU, join)), alpha: on };
}

function drawMouth(ctx: CanvasRenderingContext2D, cast: BoaCast, q: JawPlace, boil: number, open: number): void {
  if (open <= 0) return;
  const back = { x: (q.hingeU.x + q.hingeL.x) / 2, y: (q.hingeU.y + q.hingeL.y) / 2 };
  const front = { x: (q.tipU.x + q.tipL.x) / 2, y: (q.tipU.y + q.tipL.y) / 2 };
  const g = ctx.createLinearGradient(back.x, back.y, front.x, front.y);
  g.addColorStop(0, '#3c141c');
  g.addColorStop(0.25, '#8a3a46');
  g.addColorStop(0.6, '#d08488');
  g.addColorStop(1, '#ecbcb4');
  ctx.save();
  ctx.globalAlpha = open;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(q.hingeU.x, q.hingeU.y);
  ctx.lineTo(q.tipU.x, q.tipU.y);
  ctx.quadraticCurveTo(front.x + (back.x - front.x) * 0.45, front.y + (back.y - front.y) * 0.45, q.tipL.x, q.tipL.y);
  ctx.lineTo(q.hingeL.x, q.hingeL.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  drawJaw(ctx, cast.floor, boil, q.hingeL, q.tipL, [], open);
  drawJaw(ctx, cast.roof, boil, q.hingeU, q.tipU, [], open);
}

function drawJaw(ctx: CanvasRenderingContext2D, sprite: Sprite, boil: number, hinge: Pt, tip: Pt, neck: readonly Pt[], alpha = 1): void {
  const rotation = Math.atan2(tip.y - hinge.y, tip.x - hinge.x);
  const scale = Math.hypot(tip.x - hinge.x, tip.y - hinge.y) / JAW_ART;
  drawJawInNeck(ctx, hinge, tip, neck, () => drawSprite(ctx, sprite, boil, { x: hinge.x, y: hinge.y, rotation, flip: -1, scale, alpha }));
}

/** The meal shows only between the jaws and past their tips. */
function clipToMouth(ctx: CanvasRenderingContext2D, q: JawPlace, h: HeadPose): void {
  const far = (p: Pt, out: number, up: number): Pt => ({ x: p.x + h.e.x * out + h.up.x * up, y: p.y + h.e.y * out + h.up.y * up });
  trace(ctx, [q.hingeU, q.tipU, far(q.tipU, 0, 4000), far(q.tipU, 4000, 4000), far(q.tipL, 4000, -4000), far(q.tipL, 0, -4000), q.tipL, q.hingeL]);
  ctx.closePath();
  ctx.clip();
}

function drawRidges(ctx: CanvasRenderingContext2D, skin: Skin, pose: BoaPose, rim: number, d0: number): void {
  for (let k = 0; k <= BANDS; k++) {
    const d = lumpDepth(rim, bandEdge(k));
    const i = Math.round(d / STEP) - d0;
    if (i < 1 || i >= skin.upper.length) continue;
    drawRidge(ctx, skin, i, ramp(d, pose.j.reach + 10, pose.j.reach + 90) * ramp(skin.stretch[i]!, 1.2, 1.7));
  }
}

/** A jaw sloping up (or down) to its hinge is cut square to itself: the neck starts this many points further forward, under it, so no wedge is left open. */
function lead(hinge: Pt, tip: Pt, h: HeadPose, side: 1 | -1): number {
  const len = Math.hypot(tip.x - hinge.x, tip.y - hinge.y) || 1;
  const slope = (side * ((hinge.x - tip.x) * h.up.x + (hinge.y - tip.y) * h.up.y)) / len;
  return Math.ceil((Math.max(0, slope) * 85) / STEP);
}

function drawBody(ctx: CanvasRenderingContext2D, cast: BoaCast, pose: BoaPose, t: number, boil: number): readonly Pt[] {
  const corner = mouthCorner(pose.q);
  if (corner.alpha > 0) {
    ctx.save();
    clipToMouth(ctx, pose.q, pose.h);
    drawLipShade(ctx, corner.curve, 0.9, corner.alpha);
    ctx.restore();
  }
  const d0 = Math.max(0, Math.floor((pose.j.reach * (1 - LIP_JOIN)) / STEP));
  const hinge = Math.round(pose.j.reach / STEP);
  const [fromU, fromL] = [hinge - lead(pose.q.hingeU, pose.q.tipU, pose.h, 1), hinge - lead(pose.q.hingeL, pose.q.tipL, pose.h, -1)];
  const neck = [...pose.upper.slice(fromU), ...pose.lower.slice(fromL).reverse(), ...corner.curve];
  const u = patternAlong(pose.stretch, STEP, NECK_W / 24);
  const skin: Skin = { upper: pose.upper.slice(d0), lower: pose.lower.slice(d0), stretch: pose.stretch.slice(d0), u: u.slice(d0) };
  ctx.save();
  trace(ctx, neck);
  ctx.closePath();
  ctx.clip();
  drawSkin(ctx, cast.strip, boil, skin);
  drawRidges(ctx, skin, pose, rimAt(t) ?? -1000, d0);
  ctx.restore();
  if (corner.alpha > 0) drawLip(ctx, corner.curve, pose.h.e, 0.62, corner.alpha);
  ctx.save();
  ctx.strokeStyle = BOA_LINE;
  ctx.lineJoin = 'round';
  for (const [edge, w] of [[pose.upper.slice(fromU), 5], [pose.lower.slice(fromL), 6.5]] as const) {
    trace(ctx, edge);
    ctx.lineWidth = w;
    ctx.stroke();
  }
  ctx.restore();
  return neck;
}

/** The mouth, then the meal's legs still outside it (they hang below the lower jaw), then the meal in it, then the rest of the snake over it. */
export function drawBoa(ctx: CanvasRenderingContext2D, cast: BoaCast, t: number, boil: number, meal: () => void, legs: (clip: () => void) => void): void {
  const pose = boaPose(t);
  const { q, h, j } = pose;
  drawMouth(ctx, cast, q, boil, ramp(j.tipTop + j.tipBottom, 6, 50));
  legs(() => clipToMouth(ctx, q, h));
  ctx.save();
  if (rimAt(t) !== null) clipToMouth(ctx, q, h);
  meal();
  ctx.restore();
  drawTongue(ctx, h, tongue(t));
  const body = drawBody(ctx, cast, pose, t, boil);
  // Shut, the jaws' faded backs lie within the neck by themselves; open, they're cut to it.
  const neck = j.tipTop + j.tipBottom < 60 ? [] : body;
  const state = snakeEye(t);
  drawJaw(ctx, cast.lower, boil, q.hingeL, q.tipL, neck);
  drawJaw(ctx, cast.upper[state === 'open' ? 'open' : 'squeeze'], boil, q.hingeU, q.tipU, neck);
  drawBoaEye(ctx, q.hingeU, q.tipU, state, t);
}
