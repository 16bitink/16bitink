import { COBRA_ART } from '../../../src/art/chapters/jungleSnake';
import { INK } from '../../../src/art/palette';
import { pathAt } from '../gulphen/path';
import { lerp, ramp } from '../short';
import { bakeSprite, bakeStrip, drawSprite, type Pt, type Sprite, type Strip, taper } from '../sprites';
import { drawJawInNeck, edgeDistance, type JawEdge, jawEdge, seamWeight } from '../headSeam';
import { COBRA_INSIDE, COBRA_LOWER, COBRA_UPPER, JAW_ART } from '../gulppython/cobraJaws';
import { drawStretchedBody } from '../gulppython/stretch';
import { drawLip, drawLipShade, lipCurve } from '../gulpturtle/lip';
import { drawSoftShadow } from '../gulpturtle/shadow';
import { toScreen, type View } from './camera';
import { BODY_LEN, headU, HOOD_REAR, HOOD_SPREAD, hoodAt, type JawFrame, jawsAt, LIFT, LIFT_REACH, lumpPlace, lumpSize, mealRim, NECK_W, rearAt, SIDE_VIEW_AT, sideView, snakeEye, swellBottom, swellTop, tongue } from './story';

/**
 * The king cobra, gulppython's (its painted side head split at the jaws, the
 * game's body strip with the chevrons spreading over a lump, the hood's pale
 * throat), with the later shorts' fixes: a soft shadow, the meal seen only
 * between the jaws and past their tips, and a curved lip at the corner of
 * the mouth (gulpturtle). Over the wide shot it's the game's top-down head.
 */

export interface CobraCast {
  readonly strip: Strip;
  readonly head: Sprite;
  readonly tongue: Sprite;
  readonly upper: Readonly<Record<'open' | 'squeeze' | 'happy', Sprite>>;
  readonly lower: Sprite;
  readonly roof: Sprite;
  readonly floor: Sprite;
}

export function bakeCobra(): CobraCast {
  const cobra = COBRA_ART;
  if (!cobra?.head || !cobra.tongue) throw new Error('gulprat: the king cobra art is missing');
  return {
    strip: bakeStrip(cobra, 9),
    head: bakeSprite(cobra.head, 'shut', 9, 300),
    tongue: bakeSprite(cobra.tongue, 'flick', 9, 320),
    upper: { open: bakeSprite(COBRA_UPPER, 'open', 7, 340), squeeze: bakeSprite(COBRA_UPPER, 'squeeze', 7, 340), happy: bakeSprite(COBRA_UPPER, 'happy', 7, 340) },
    lower: bakeSprite(COBRA_LOWER, 'jaw', 7, 350),
    roof: bakeSprite(COBRA_INSIDE, 'roof', 7, 360),
    floor: bakeSprite(COBRA_INSIDE, 'floor', 7, 360),
  };
}

// ---------------------------------------------------------------- the head on the path, and the neck behind it

interface Axis {
  readonly e: Pt;
  readonly up: Pt;
}
const axisOf = (heading: number): Axis => {
  const e = { x: Math.cos(heading), y: Math.sin(heading) };
  return { e, up: { x: -e.y, y: e.x } };
};
const along = (p: Pt, a: Axis, forward: number, up: number): Pt => ({ x: p.x + a.e.x * forward + a.up.x * up, y: p.y + a.e.y * forward + a.up.y * up });

/** How far behind the tip the game's top-down head sprite's origin sits, world units. */
const TOP_HEAD_BACK = (COBRA_ART?.snout ?? 22) * (NECK_W / 22);

/** The head's tip on the path, the point `back` behind it, and the heading from that point to the tip (so a turning head stays on its neck). */
/** Reared, the head and the front of the body are lifted off the ground (up the screen), less and less further back. */
function raise<P extends Pt>(p: P, d: number, k: number): P {
  if (k <= 0 || d >= LIFT_REACH) return p;
  return { ...p, y: p.y - LIFT * k * (1 - Math.max(0, d) / LIFT_REACH) ** 2 };
}

function headAxis(t: number, back: number, k = rearAt(t)): { p: Pt; q: Pt; heading: number } {
  const h = headU(t);
  const p = raise(pathAt(h), 0, k);
  const q = raise(pathAt(h - back), back, k);
  const heading = Math.hypot(p.x - q.x, p.y - q.y) > 1e-6 ? Math.atan2(p.y - q.y, p.x - q.x) : p.heading;
  return { p, q, heading };
}

interface Neck {
  readonly p: Pt;
  readonly e: Pt;
  readonly len: number;
  readonly chord: number;
  /** How much further the neck runs on straight behind the head: held out stiff under a spread hood. */
  readonly hold: number;
  /** How far it's reared, 0 .. 1. */
  readonly lift: number;
}

/** Under the spread hood the neck is held out straight for this far before it bends back onto the path. */
const HOOD_HOLD = 380;
/** The part of it held from the cut to the side view, before the hood spreads. */
const RAISED_HOLD = 0.45;
function neckOf(t: number, reach: number, side: number, lift: number): Neck {
  const len = 2 * TOP_HEAD_BACK + (reach - 2 * TOP_HEAD_BACK) * side;
  const { p, q, heading } = headAxis(t, len, lift);
  // Side on again for the rear, the neck is held out a little straight behind the head from the cut on, before the hood
  // spreads (then all of HOOD_HOLD): bent away at once, the skull's straight top would stand off it in a box.
  const raised = t >= SIDE_VIEW_AT ? RAISED_HOLD : 0;
  const spread = Math.max(raised, Math.min(1, (hoodAt(t) - 1) / (HOOD_SPREAD - 1)));
  return { p, e: { x: Math.cos(heading), y: Math.sin(heading) }, len, chord: Math.hypot(p.x - q.x, p.y - q.y), hold: HOOD_HOLD * spread * side, lift };
}
/** The spine point `d` behind the tip: on the head's straight line near it, on the path further back. */
function neckAt(n: Neck, h: number, d: number): { x: number; y: number; heading: number } {
  const path = raise(pathAt(h - d), d, n.lift);
  const w = Math.min(1, Math.max(0, (d - n.len - n.hold) / (n.len * 1.4 + n.hold * 0.8)));
  if (w >= 1) return path;
  const s = w * w * (3 - 2 * w);
  const back = d <= n.len ? (d * n.chord) / n.len : n.chord + (d - n.len);
  const straight = { x: n.p.x - n.e.x * back, y: n.p.y - n.e.y * back };
  const heading = Math.atan2(n.e.y, n.e.x);
  const dh = Math.atan2(Math.sin(path.heading - heading), Math.cos(path.heading - heading));
  return { x: straight.x + (path.x - straight.x) * s, y: straight.y + (path.y - straight.y) * s, heading: heading + dh * s };
}

interface HeadRoom {
  readonly reach: number;
  readonly side: number;
  readonly skull: JawEdge;
  readonly chin: JawEdge;
  readonly hold: number;
}
const SKULL_RISE_ART = 14;
const CHIN_DROP_ART = 10.4;
const JAW_FADE_ART = 24;
const SEAM_EASE = 260;

interface JawPlace {
  readonly hingeU: Pt;
  readonly hingeL: Pt;
  readonly tipU: Pt;
  readonly tipL: Pt;
}

function jawPlace(t: number, j: JawFrame): JawPlace {
  const { p, q: back, heading } = headAxis(t, j.reach);
  const a = axisOf(heading);
  const hinge = 0.04 + 0.68 * Math.min(1, (j.tipTop + j.tipBottom) / 120);
  const offU = Math.max(j.hingeTop - NECK_W / 2, 0) + (NECK_W / 2) * hinge;
  const offL = Math.max(j.hingeBottom - NECK_W / 2, 0) + (NECK_W / 2) * hinge;
  return { hingeU: along(back, a, 0, offU), hingeL: along(back, a, 0, -offL), tipU: along(p, a, 0, j.tipTop), tipL: along(p, a, 0, -j.tipBottom) };
}

function headRoom(q: JawPlace, reach: number, side: number, heading: number): HeadRoom {
  const up = axisOf(heading).up;
  const down = { x: -up.x, y: -up.y };
  const k = Math.hypot(q.tipU.x - q.hingeU.x, q.tipU.y - q.hingeU.y) / JAW_ART;
  return { reach, side, skull: jawEdge(q.hingeU, q.tipU, JAW_ART, SKULL_RISE_ART, up), chin: jawEdge(q.hingeL, q.tipL, JAW_ART, CHIN_DROP_ART, down), hold: reach + JAW_FADE_ART * k };
}

// ---------------------------------------------------------------- the body

interface BodyShape {
  readonly spine: readonly Pt[];
  readonly upper: readonly Pt[];
  readonly lower: readonly Pt[];
  readonly widths: readonly number[];
  readonly swollen: readonly boolean[];
  readonly hood: readonly number[];
  readonly stretch: readonly number[];
}

/** Side on, the neck's own flare: frame 1's spread, but slim again under the reared shield so the shield shows round it. */
function neckFlare(t: number): number {
  const h = hoodAt(t);
  const rear = Math.max(0, Math.min(1, (h - HOOD_SPREAD) / (HOOD_REAR - HOOD_SPREAD)));
  return Math.min(h, HOOD_SPREAD) * (1 - rear) + rear;
}

/** The hood's flare behind the head, world units: a narrow flare at rest, spread as deep as the rat. */
function hoodFlare(t: number, d: number, reach: number): number {
  const s = (d - reach + 10) / 400;
  return s <= 0 || s >= 1 ? 0 : 0.42 * NECK_W * neckFlare(t) * Math.sin(Math.PI * s ** 0.85) ** 1.1;
}

function bodyWorld(t: number, d0: number, head: HeadRoom, lift: number): BodyShape {
  const h = headU(t);
  const neck = neckOf(t, head.reach, head.side, lift);
  const rim = mealRim(t);
  const size = lumpSize(t);
  const out = { spine: [] as Pt[], upper: [] as Pt[], lower: [] as Pt[], widths: [] as number[], swollen: [] as boolean[], hood: [] as number[], stretch: [] as number[] };
  for (let d = d0; d <= BODY_LEN; d += 4) {
    const p = neckAt(neck, h, d);
    const thin = taper(d / BODY_LEN, 0.55, 0.03);
    const room = head.side * seamWeight(d, head.hold, SEAM_EASE);
    const hood = hoodFlare(t, d, head.reach);
    const a = lumpPlace(rim, d);
    const [lt, lb] = [swellTop(a, size), swellBottom(a, size)];
    const swellT = Math.max(lt, NECK_W / 2 + 0.62 * hood) * thin;
    const swellB = Math.max(lb, NECK_W / 2 + 0.38 * hood) * thin;
    const axis = axisOf(p.heading);
    const floor = (NECK_W / 2) * thin;
    // Where the neck bends away from the head's straight edges, they'd stand off it in a spike: held to a little over its own depth.
    const cap = (v: number, own: number): number => Math.min(v, Math.max(own, NECK_W * 1.3 * thin));
    const skull = room > 0 ? cap(Math.max(floor, edgeDistance(p, axis.up, head.skull) ?? swellT), swellT) : swellT;
    const chin = room > 0 ? cap(Math.max(floor, edgeDistance(p, { x: -axis.up.x, y: -axis.up.y }, head.chin) ?? swellB), swellB) : swellB;
    // Behind the hinges the lump and the spread hood are never squeezed to the head's edges: the skin swells out from them.
    const free = Math.min(1, Math.max(0, (d - head.reach) / 120));
    const holdT = swellT + room * (skull - swellT);
    const holdB = swellB + room * (chin - swellB);
    const top = holdT + free * Math.max(0, swellT - holdT);
    const bottom = holdB + free * Math.max(0, swellB - holdB);
    out.spine.push(p);
    out.upper.push(along(p, axis, 0, top));
    out.lower.push(along(p, axis, 0, -bottom));
    out.widths.push(2 * Math.max(top, bottom));
    out.swollen.push(room > 0.02 || Math.max(top, bottom) > (NECK_W / 2 + 3) * thin);
    out.hood.push(Math.max(lt, lb) > NECK_W / 2 + 4 ? 0 : Math.min(1, hood / (0.42 * NECK_W)));
    out.stretch.push(d > head.reach + 60 ? Math.max(lt, lb) / (NECK_W / 2) : 1);
  }
  return out;
}

function strokeRuns(ctx: CanvasRenderingContext2D, edge: readonly Pt[], on: readonly boolean[], width: number, from: number): void {
  ctx.beginPath();
  edge.forEach((p, i) => {
    if (i < from || !on[i]) return;
    if (i === from || !on[i - 1]) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** The hood's pale cream throat, along the low side of the flare, its edge inked. */
function drawThroat(ctx: CanvasRenderingContext2D, body: BodyShape, view: View): void {
  const idx = body.hood.map((h, i) => (h > 0.05 ? i : -1)).filter((i) => i >= 0);
  if (idx.length < 3) return;
  const edge = idx.map((i) => toScreen(view, body.lower[i]!));
  const inner = idx.map((i) => {
    const [lo, sp] = [body.lower[i]!, body.spine[i]!];
    const k = 0.55 * Math.min(1, body.hood[i]! * 1.6);
    return toScreen(view, { x: lo.x + (sp.x - lo.x) * k, y: lo.y + (sp.y - lo.y) * k });
  });
  ctx.save();
  ctx.beginPath();
  [...edge, ...[...inner].reverse()].forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = 'rgba(236,224,172,0.82)';
  ctx.fill();
  ctx.beginPath();
  inner.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = 'rgba(40,36,20,0.55)';
  ctx.lineWidth = 2.4 * view.zoom;
  ctx.stroke();
  ctx.restore();
}

/**
 * The swallowed rat showing through the stretched skin: a soft, rounded
 * grey-brown shadow inside the lump, well in from its edges, blurred.
 */
function drawGhost(ctx: CanvasRenderingContext2D, body: BodyShape, view: View): void {
  const idx = body.stretch.map((s, i) => (s > 1.15 ? i : -1)).filter((i) => i >= 0);
  if (idx.length < 6) return;
  const inset = (i: number, edge: Pt): Pt => {
    const sp = body.spine[i]!;
    const k = 0.6 * Math.min(1, (body.stretch[i]! - 1.1) / 0.9);
    return toScreen(view, { x: sp.x + (edge.x - sp.x) * k, y: sp.y + (edge.y - sp.y) * k });
  };
  const shape = [...idx.map((i) => inset(i, body.upper[i]!)), ...[...idx].reverse().map((i) => inset(i, body.lower[i]!))];
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.filter = `blur(${Math.max(2, 16 * view.zoom)}px)`;
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#8a7f74';
  ctx.beginPath();
  shape.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * The spread hood as a shield behind the neck: the neck's ribs swung out
 * into a broad flattened flap, about 2.5 times the neck across when it's
 * reared, olive with dark bands, its pale lining showing either side of the
 * neck, inked round. It grows from nothing as the hood spreads.
 */
function drawHoodShield(ctx: CanvasRenderingContext2D, t: number, body: BodyShape, d0: number, reach: number, view: View, alpha: number): void {
  const k = Math.max(0, Math.min(1, (hoodAt(t) - 1.15) / (HOOD_REAR - 1.15)));
  if (k <= 0.02 || alpha <= 0) return;
  const i0 = Math.round((reach + 75 - d0) / 4);
  const [a, c, b] = [body.spine[Math.max(0, i0 - 6)], body.spine[i0], body.spine[Math.min(body.spine.length - 1, i0 + 6)]];
  if (!a || !b || !c) return;
  const at = toScreen(view, c);
  const heading = Math.atan2(b.y - a.y, b.x - a.x);
  const along = NECK_W * (0.7 + 0.9 * k) * view.zoom;
  const across = NECK_W * (0.5 + 0.8 * k) * view.zoom;
  ctx.save();
  ctx.globalAlpha = alpha * Math.min(1, k * 2.5);
  ctx.translate(at.x, at.y);
  ctx.rotate(heading);
  const shield = (): void => {
    ctx.beginPath();
    ctx.ellipse(-along * 0.05, 0, along, across, 0, 0, Math.PI * 2);
  };
  shield();
  const g = ctx.createLinearGradient(0, -across, 0, across);
  g.addColorStop(0, '#4c4826');
  g.addColorStop(0.22, '#8a8150');
  g.addColorStop(0.5, '#a89c62');
  g.addColorStop(0.78, '#8a8150');
  g.addColorStop(1, '#4c4826');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  shield();
  ctx.clip();
  // Its pale lining, either side of the neck.
  ctx.fillStyle = 'rgba(242,232,182,0.95)';
  ctx.beginPath();
  ctx.ellipse(-along * 0.12, 0, along * 0.6, across * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The dark bands swept round with the ribs, and the ribs themselves.
  ctx.strokeStyle = 'rgba(30,30,16,0.85)';
  ctx.lineWidth = Math.max(3, 15 * view.zoom);
  for (const f of [-0.55, 0.05, 0.62]) {
    ctx.beginPath();
    ctx.ellipse(along * f - along * 1.1, 0, along * 1.1, across * 1.05, 0, -0.9, 0.9);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(40,36,20,0.4)';
  ctx.lineWidth = Math.max(1, 2.2 * view.zoom);
  for (let r = -4; r <= 4; r++) {
    ctx.beginPath();
    ctx.moveTo(-along * 0.6 + r * along * 0.12, 0);
    ctx.quadraticCurveTo(r * along * 0.12, (r % 2 ? 1 : -1) * across * 0.2, r * along * 0.16, Math.sign(r || 1) * across);
    ctx.stroke();
  }
  ctx.restore();
  shield();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, 6 * view.zoom);
  ctx.stroke();
  ctx.restore();
}

/** Across the spread hood, the king cobra's dark bands, stretched wide with the skin. */
function drawHoodBands(ctx: CanvasRenderingContext2D, body: BodyShape, view: View): void {
  ctx.save();
  ctx.lineCap = 'butt';
  for (let i = 0; i < body.hood.length; i += 1) {
    const h = body.hood[i]!;
    if (h < 0.35 || i % 17 > 4) continue;
    const [u, l] = [toScreen(view, body.upper[i]!), toScreen(view, body.lower[i]!)];
    ctx.strokeStyle = `rgba(32,34,18,${0.42 * Math.min(1, (h - 0.35) * 1.6)})`;
    ctx.lineWidth = 5 * view.zoom;
    ctx.beginPath();
    ctx.moveTo(u.x, u.y);
    ctx.lineTo(l.x, l.y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Along the jaws from the hinges (0) to the tips (1): where the lip joins them, and where its middle is pulled back to. */
const LIP_JOIN = 0.36;
const LIP_PULL = -0.22;

interface Corner {
  readonly curve: readonly Pt[];
  readonly alpha: number;
}

/** The corner of the mouth round the meal only: not on the open strike of frame 1, nor once the jaws have shut. */
function mouthCorner(t: number, q: JawPlace, view: View): Corner {
  const on = t < 7 ? ramp(t, 0.35, 0.85) : 0;
  const gap = Math.hypot(q.tipU.x - q.tipL.x, q.tipU.y - q.tipL.y);
  const mix = (h: Pt, e: Pt, f: number): Pt => ({ x: h.x + (e.x - h.x) * f, y: h.y + (e.y - h.y) * f });
  const [join, pull] = [0.14 + (LIP_JOIN - 0.14) * on, 0.14 + (LIP_PULL - 0.14) * on];
  const [u, l, cu, cl] = [mix(q.hingeU, q.tipU, join), mix(q.hingeL, q.tipL, join), mix(q.hingeU, q.tipU, pull), mix(q.hingeL, q.tipL, pull)];
  const curve = lipCurve(l, { x: (cu.x + cl.x) / 2, y: (cu.y + cl.y) / 2 }, u).map((p) => toScreen(view, p));
  return { curve, alpha: on * ramp(gap, 30, 110) };
}

function drawBody(ctx: CanvasRenderingContext2D, cast: CobraCast, t: number, boil: number, view: View, d0: number, head: HeadRoom, body: BodyShape, corner: Corner): readonly Pt[] {
  const upper = body.upper.map((p) => toScreen(view, p));
  const lower = body.lower.map((p) => toScreen(view, p));
  const pose = { spine: body.spine.map((p) => toScreen(view, p)), widths: body.widths.map((w) => w * view.zoom), along: (NECK_W * view.zoom) / 24, offset: d0 / (NECK_W / 24) };
  if (corner.alpha > 0) drawLipShade(ctx, corner.curve, view.zoom, corner.alpha);
  const hinge = head.side >= 1 ? Math.max(0, Math.round((head.reach - d0) / 4)) : 0;
  const front = head.side >= 1 ? corner.curve : [];
  const neck = [...upper.slice(hinge), ...lower.slice(hinge).reverse(), ...front];
  ctx.save();
  ctx.beginPath();
  neck.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  drawStretchedBody(ctx, cast.strip, boil, pose, body.stretch);
  drawGhost(ctx, body, view);
  drawHoodBands(ctx, body, view);
  drawThroat(ctx, body, view);
  ctx.restore();
  if (corner.alpha > 0) drawLip(ctx, corner.curve, axisOf(headAxis(t, head.reach).heading).e, view.zoom, corner.alpha);
  const from = head.side > 0.5 ? Math.max(0, Math.round((head.reach + 8 - d0) / 4)) : 0;
  strokeRuns(ctx, upper, body.swollen, 6 * view.zoom, from);
  strokeRuns(ctx, lower, body.swollen, 7.5 * view.zoom, from);
  return neck;
}

// ---------------------------------------------------------------- the mouth and head

function drawMouth(ctx: CanvasRenderingContext2D, view: View, q: JawPlace, alpha: number): void {
  const [hu, hl, tu, tl] = [q.hingeU, q.hingeL, q.tipU, q.tipL].map((p) => toScreen(view, p)) as [Pt, Pt, Pt, Pt];
  const back = { x: (hu.x + hl.x) / 2, y: (hu.y + hl.y) / 2 };
  const front = { x: (tu.x + tl.x) / 2, y: (tu.y + tl.y) / 2 };
  const g = ctx.createLinearGradient(back.x, back.y, front.x, front.y);
  g.addColorStop(0, '#4a1a20');
  g.addColorStop(0.18, '#94404a');
  g.addColorStop(0.5, '#d88c90');
  g.addColorStop(1, '#f0c4bc');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(hu.x, hu.y);
  ctx.lineTo(tu.x, tu.y);
  ctx.quadraticCurveTo(front.x + (back.x - front.x) * 0.28, front.y + (back.y - front.y) * 0.28, tl.x, tl.y);
  ctx.lineTo(hl.x, hl.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawJaw(ctx: CanvasRenderingContext2D, sprite: Sprite, boil: number, view: View, hinge: Pt, tip: Pt, alpha: number, neck: readonly Pt[]): void {
  const [h, e] = [toScreen(view, hinge), toScreen(view, tip)];
  const rotation = Math.atan2(e.y - h.y, e.x - h.x);
  drawJawInNeck(ctx, h, e, neck, () => drawSprite(ctx, sprite, boil, { x: h.x, y: h.y, rotation, flip: -1, scale: Math.hypot(e.x - h.x, e.y - h.y) / JAW_ART, alpha }));
}

/** The game's top-down head, for the wide shot. */
function drawTopHead(ctx: CanvasRenderingContext2D, cast: CobraCast, t: number, boil: number, view: View, alpha: number): void {
  const k = (NECK_W * view.zoom) / 22;
  const { p, heading } = headAxis(t, 2 * TOP_HEAD_BACK);
  const c = toScreen(view, along(p, axisOf(heading), -TOP_HEAD_BACK, 0));
  drawSprite(ctx, cast.head, boil, { x: c.x, y: c.y, rotation: heading, scale: k, alpha });
}

function drawTongue(ctx: CanvasRenderingContext2D, cast: CobraCast, t: number, boil: number, view: View): void {
  const out = tongue(t);
  if (out <= 0) return;
  const { p, heading } = headAxis(t, 2 * TOP_HEAD_BACK);
  const k = (NECK_W * view.zoom) / 22;
  const tip = toScreen(view, along(p, axisOf(heading), -6 + 95 * out - 60, 0));
  drawSprite(ctx, cast.tongue, boil, { x: tip.x, y: tip.y, rotation: heading, scale: k * 0.9 });
}

/** The meal shows only between the jaws (below the upper one's line, above the lower one's) and past their tips. */
function clipToMouth(ctx: CanvasRenderingContext2D, view: View, q: JawPlace): void {
  const hinge = { x: (q.hingeU.x + q.hingeL.x) / 2, y: (q.hingeU.y + q.hingeL.y) / 2 };
  const tip = { x: (q.tipU.x + q.tipL.x) / 2, y: (q.tipU.y + q.tipL.y) / 2 };
  const gap = { x: q.tipU.x - q.tipL.x, y: q.tipU.y - q.tipL.y };
  const fwd = { x: tip.x - hinge.x, y: tip.y - hinge.y };
  const up = Math.hypot(gap.x, gap.y) > 20 ? gap : { x: fwd.y, y: -fwd.x };
  const len = Math.hypot(up.x, up.y) || 1;
  const n = { x: (up.x / len) * 4000, y: (up.y / len) * 4000 };
  const square = { x: -n.y, y: n.x };
  const out = square.x * fwd.x + square.y * fwd.y > 0 ? square : { x: -square.x, y: -square.y };
  const corners = [
    q.hingeU, q.tipU, { x: q.tipU.x + n.x, y: q.tipU.y + n.y }, { x: q.tipU.x + n.x + out.x, y: q.tipU.y + n.y + out.y },
    { x: q.tipL.x - n.x + out.x, y: q.tipL.y - n.y + out.y }, { x: q.tipL.x - n.x, y: q.tipL.y - n.y }, q.tipL, q.hingeL,
  ].map((p) => toScreen(view, p));
  ctx.beginPath();
  corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
}

// ---------------------------------------------------------------- the whole cobra round its meal

/** Draws the shadow and the mouth, then the meal in it (`meal`), then the rest of the cobra over it. */
interface Pose {
  readonly side: number;
  readonly j: JawFrame;
  readonly q: JawPlace;
  readonly d0: number;
  readonly room: HeadRoom;
  readonly lift: number;
  readonly body: BodyShape;
}

function poseAt(t: number): Pose {
  const side = sideView(t);
  const j = jawsAt(t);
  const q = jawPlace(t, j);
  const d0 = lerp(70, j.reach * (1 - LIP_JOIN), ramp(side, 0.5, 1));
  const room = headRoom(q, j.reach, side, headAxis(t, j.reach).heading);
  const lift = rearAt(t);
  return { side, j, q, d0, room, lift, body: bodyWorld(t, d0, room, lift) };
}

/** The cobra's outline in world units, for the test: the jaws' hinges and tips, and the body's edges from `d0` behind the tip, every 4 units. */
export function cobraOutline(t: number): { readonly jaws: JawPlace; readonly d0: number; readonly upper: readonly Pt[]; readonly lower: readonly Pt[] } {
  const { q, d0, body } = poseAt(t);
  return { jaws: q, d0, upper: body.upper, lower: body.lower };
}

export function drawCobra(ctx: CanvasRenderingContext2D, cast: CobraCast, t: number, boil: number, view: View, meal: () => void): void {
  const { side, j, q, d0, room, lift, body } = poseAt(t);
  const [sideIn, topOut] = [ramp(side, 0, 0.5), ramp(side, 0.5, 1)];
  // The shadow stays on the ground under a reared head: the body's outline as it would lie, thrown further the higher it is.
  const ground = lift > 0 ? bodyWorld(t, d0, room, 0) : body;
  const outline = [...ground.upper, ...[...ground.lower].reverse()].map((p) => toScreen(view, { x: p.x + 60 * lift, y: p.y + 40 * lift }));
  drawSoftShadow(ctx, outline, NECK_W * view.zoom);
  drawHoodShield(ctx, t, body, d0, j.reach, view, sideIn);
  if (side > 0 && j.tipTop + j.tipBottom > 8) drawMouth(ctx, view, q, sideIn);
  ctx.save();
  if (t < 6) clipToMouth(ctx, view, q);
  meal();
  ctx.restore();
  const neck = drawBody(ctx, cast, t, boil, view, d0, room, body, mouthCorner(t, q, view));
  if (side > 0) {
    const open = sideIn * Math.min(1, Math.max(0, (j.tipTop + j.tipBottom - 12) / 70));
    drawJaw(ctx, cast.floor, boil, view, q.hingeL, q.tipL, open, neck);
    drawJaw(ctx, cast.lower, boil, view, q.hingeL, q.tipL, sideIn, neck);
    drawJaw(ctx, cast.roof, boil, view, q.hingeU, q.tipU, open, neck);
    drawJaw(ctx, cast.upper[snakeEye(t)], boil, view, q.hingeU, q.tipU, sideIn, neck);
  }
  if (side < 1) drawTopHead(ctx, cast, t, boil, view, 1 - topOut);
  drawTongue(ctx, cast, t, boil, view);
}

/** The head's tip on screen, for placing the score. */
export const headOnScreen = (t: number, view: View): Pt => toScreen(view, pathAt(headU(t)));
