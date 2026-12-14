import { HOG_TONGUE } from '../../../src/art/chapters/barrensSnakeHead';
import { KINGSNAKE_ART } from '../../../src/art/chapters/dunesRival';
import { SIDEWINDER_ART } from '../../../src/art/chapters/dunesSnake';
import { INK, RED } from '../../../src/art/palette';
import { makeCanvas } from '../../../src/art/pen';
import { drawTextLine } from '../captions';
import { lerp, type Short, VIDEO } from '../short';
import { bakeSprite, bakeStrip, boilAt, drawBody, drawSprite, type Pt, type Sprite, type Strip, taper } from '../sprites';
import { drawJawInNeck, edgeDistance, type JawEdge, jawEdge, seamWeight } from '../headSeam';
import { renderGulpRattleAudio } from './audio';
import { drawGround, type Ground, paintGround } from './ground';
import { JAW_ART, KING_INSIDE, KING_LOWER, KING_UPPER } from './kingJaws';
import { alarmAnchor, gritAt, swAt, swHead, swShadow, type SwPose, swSpine, type SpinePoint } from './meal';
import { headAxis, neckAt, neckOf, TOP_HEAD_BACK } from './neck';
import { RATTLE_A, SW_ART, SW_LEN, swHalf } from './profile';
import { drawBuzzMarks, drawRattle } from './rattle';
import { drawSoftShadow } from './shadow';
import { drawStretchedBody } from './stretch';
import { SW_HEAD, type SwEye } from './swHead';
import {
  alarmAt, BODY_LEN, CAPTIONS, captionAlpha, CREDIT_TEXT, groundAt, headU, insideShown, type JawFrame, jawsAt, lumpDepthOf, lumpSize, LOOP_S, mealRim, muffledAt, NECK_W, PACKED,
  rattleAt, RIM_FULL, shakeAt, sideView, swell, swPlaceAt, tongue, toScreen, type View, viewAt, wrap,
} from './story';

/** Draws the kingsnake and sidewinder short (story.ts has the beats, meal.ts the sidewinder). */

/** The sidewinder's body width its pattern is laid for (its thickest). */
const SW_W = 180;

interface Cast {
  readonly ground: Ground;
  readonly strip: Strip;
  readonly swStrip: Strip;
  readonly head: Sprite;
  readonly tongue: Sprite;
  readonly upper: Sprite;
  readonly lower: Sprite;
  readonly roof: Sprite;
  readonly floor: Sprite;
  readonly swHead: Readonly<Record<SwEye, Sprite>>;
  /** A scratch layer the size of the frame, for fading the next sidewinder in. */
  readonly fade: { readonly canvas: HTMLCanvasElement; readonly ctx: CanvasRenderingContext2D };
}

function bakeCast(): Cast {
  if (!SIDEWINDER_ART) throw new Error('gulprattle: the sidewinder art is missing');
  return {
    ground: paintGround(),
    strip: bakeStrip(KINGSNAKE_ART, 9),
    swStrip: bakeStrip(SIDEWINDER_ART, 9, 23),
    head: bakeSprite(KINGSNAKE_ART.head!, 'shut', 9, 300),
    tongue: bakeSprite(HOG_TONGUE, 'flick', 9, 320),
    upper: bakeSprite(KING_UPPER, 'open', 7, 340),
    lower: bakeSprite(KING_LOWER, 'jaw', 7, 350),
    roof: bakeSprite(KING_INSIDE, 'roof', 7, 360),
    floor: bakeSprite(KING_INSIDE, 'floor', 7, 360),
    swHead: { wide: bakeSprite(SW_HEAD, 'wide', 7, 400), glare: bakeSprite(SW_HEAD, 'glare', 7, 400) },
    fade: makeCanvas(VIDEO.width, VIDEO.height),
  };
}

// ---------------------------------------------------------------- the kingsnake

interface Axis {
  readonly e: Pt;
  readonly up: Pt;
}

const axisOf = (heading: number): Axis => {
  const e = { x: Math.cos(heading), y: Math.sin(heading) };
  return { e, up: { x: -e.y, y: e.x } };
};

const along = (p: Pt, a: Axis, forward: number, up: number): Pt => ({ x: p.x + a.e.x * forward + a.up.x * up, y: p.y + a.e.y * forward + a.up.y * up });

interface HeadRoom {
  readonly reach: number;
  readonly side: number;
  /** The skull's top and the chin's underside, which the neck carries on behind the hinges. */
  readonly skull: JawEdge;
  readonly chin: JawEdge;
  /** How far behind the tip the jaw art has faded out. */
  readonly hold: number;
}

/** Art units the skull's back stands off the upper jaw's hinge line, and the chin's off the lower's. */
const SKULL_RISE_ART = 14.5;
const CHIN_DROP_ART = 10.6;
/** Art units behind the hinge where the jaws' fade has cleared them. */
const JAW_FADE_ART = 24;
/** World units over which the neck eases from the head's edges to its own. */
const SEAM_EASE = 260;

function headRoom(q: JawPlace, reach: number, side: number, heading: number): HeadRoom {
  const up = axisOf(heading).up;
  const down = { x: -up.x, y: -up.y };
  const k = Math.hypot(q.tipU.x - q.hingeU.x, q.tipU.y - q.hingeU.y) / JAW_ART;
  return {
    reach,
    side,
    skull: jawEdge(q.hingeU, q.tipU, JAW_ART, SKULL_RISE_ART, up),
    chin: jawEdge(q.hingeL, q.tipL, JAW_ART, CHIN_DROP_ART, down),
    hold: reach + JAW_FADE_ART * k,
  };
}

interface BodyShape {
  readonly d0: number;
  readonly spine: readonly Pt[];
  readonly upper: readonly Pt[];
  readonly lower: readonly Pt[];
  readonly widths: readonly number[];
  readonly swollen: readonly boolean[];
  /** The skin's stretch over the sidewinder (≥ 1), and the sidewinder's place under each point. */
  readonly stretch: readonly number[];
  readonly place: readonly number[];
}

const BODY_STEP = 4;

function bodyWorld(t: number, d0: number, head: HeadRoom): BodyShape {
  const h = headU(t);
  const neck = neckOf(t, head.reach, head.side);
  const rim = mealRim(t);
  const size = lumpSize(t);
  const spine: Pt[] = [];
  const upper: Pt[] = [];
  const lower: Pt[] = [];
  const widths: number[] = [];
  const swollen: boolean[] = [];
  const stretch: number[] = [];
  const place: number[] = [];
  for (let d = d0; d <= BODY_LEN; d += BODY_STEP) {
    const p = neckAt(neck, h, d);
    const thin = taper(d / BODY_LEN, 0.55, 0.03);
    // Under the jaws' faded backs the neck keeps to the skull's top and the chin's underside, then eases to its own outline.
    const room = head.side * seamWeight(d, head.hold, SEAM_EASE);
    const a = swPlaceAt(rim, d);
    const lump = swell(a, size) * thin;
    const axis = axisOf(p.heading);
    const floor = (NECK_W / 2) * thin;
    const skull = room > 0 ? Math.max(floor, edgeDistance(p, axis.up, head.skull) ?? lump) : lump;
    const chin = room > 0 ? Math.max(floor, edgeDistance(p, { x: -axis.up.x, y: -axis.up.y }, head.chin) ?? lump) : lump;
    const top = lump + room * (skull - lump);
    const bottom = lump + room * (chin - lump);
    spine.push(p);
    upper.push(along(p, axis, 0, top));
    lower.push(along(p, axis, 0, -bottom));
    widths.push(2 * Math.max(top, bottom));
    swollen.push(room > 0.02 || Math.max(top, bottom) > (NECK_W / 2 + 3) * thin);
    stretch.push(d > head.reach + 60 ? lump / floor : 1);
    place.push(a);
  }
  return { d0, spine, upper, lower, widths, swollen, stretch, place };
}

function strokeRuns(ctx: CanvasRenderingContext2D, edge: readonly Pt[], on: readonly boolean[], width: number): void {
  ctx.beginPath();
  edge.forEach((p, i) => {
    if (!on[i]) return;
    if (i === 0 || !on[i - 1]) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** The swallowed sidewinder's blotches showing faintly through the kingsnake's stretched skin. */
function drawGhost(ctx: CanvasRenderingContext2D, cast: Cast, boil: number, view: View, body: BodyShape): void {
  const idx = body.stretch.map((s, i) => (s > 1.04 ? i : -1)).filter((i) => i >= 0);
  if (idx.length < 3) return;
  const first = idx[0]!;
  const last = idx[idx.length - 1]!;
  const run = Array.from({ length: last - first + 1 }, (_, k) => first + k);
  const pose = {
    spine: run.map((i) => toScreen(view, body.spine[i]!)),
    widths: run.map((i) => Math.max(2, body.widths[i]! - NECK_W * 0.75) * view.zoom),
    along: (0.7 * SW_W * PACKED * view.zoom) / 24,
    offset: -body.place[first]! / ((0.7 * SW_W) / 24),
  };
  ctx.save();
  ctx.globalAlpha = 0.16;
  drawBody(ctx, cast.swStrip, boil, pose);
  ctx.restore();
}

function drawSnakeBody(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number, view: View, d0: number, head: HeadRoom): { outline: readonly Pt[]; body: BodyShape } {
  const body = bodyWorld(t, d0, head);
  const upper = body.upper.map((p) => toScreen(view, p));
  const lower = body.lower.map((p) => toScreen(view, p));
  const pose = { spine: body.spine.map((p) => toScreen(view, p)), widths: body.widths.map((w) => w * view.zoom), along: (NECK_W * view.zoom) / 24, offset: d0 / (NECK_W / 24) };
  const outline = [...upper, ...[...lower].reverse()];
  drawSoftShadow(ctx, outline, NECK_W * view.zoom);
  ctx.save();
  ctx.beginPath();
  outline.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  drawStretchedBody(ctx, cast.strip, boil, pose, body.stretch);
  drawGhost(ctx, cast, boil, view, body);
  ctx.restore();
  strokeRuns(ctx, upper, body.swollen, 6 * view.zoom);
  strokeRuns(ctx, lower, body.swollen, 7.5 * view.zoom);
  return { outline, body };
}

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

/** The inside of the mouth, behind whatever is in it. */
function drawMouth(ctx: CanvasRenderingContext2D, view: View, q: JawPlace, alpha: number, shut: number): void {
  const [hu, hl, tu, tl] = [q.hingeU, q.hingeL, q.tipU, q.tipL].map((p) => toScreen(view, p)) as [Pt, Pt, Pt, Pt];
  const back = { x: (hu.x + hl.x) / 2, y: (hu.y + hl.y) / 2 };
  const front = { x: (tu.x + tl.x) / 2, y: (tu.y + tl.y) / 2 };
  const g = ctx.createLinearGradient(back.x, back.y, front.x, front.y);
  g.addColorStop(0, '#4e1c26');
  g.addColorStop(0.18, '#94404a');
  g.addColorStop(0.5, '#d88c90');
  g.addColorStop(1, '#f0c8c4');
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
  // Clamped shut on the snout, the slit between the lips is in shadow.
  if (shut > 0) {
    ctx.globalAlpha = alpha * shut;
    ctx.fillStyle = '#2e1418';
    ctx.fill();
  }
  ctx.restore();
}

function drawJaw(ctx: CanvasRenderingContext2D, sprite: Sprite, boil: number, view: View, hinge: Pt, tip: Pt, alpha: number, neck: readonly Pt[]): void {
  const [h, e] = [toScreen(view, hinge), toScreen(view, tip)];
  const rotation = Math.atan2(e.y - h.y, e.x - h.x);
  drawJawInNeck(ctx, h, e, neck, () => drawSprite(ctx, sprite, boil, { x: h.x, y: h.y, rotation, flip: -1, scale: Math.hypot(e.x - h.x, e.y - h.y) / JAW_ART, alpha }));
}

/** The game's top-down head, for the wide shot. */
function drawTopHead(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number, view: View, alpha: number): void {
  const k = (NECK_W * view.zoom) / 22;
  const { p, heading } = headAxis(t, 2 * TOP_HEAD_BACK);
  const c = toScreen(view, along(p, axisOf(heading), -TOP_HEAD_BACK, 0));
  drawSprite(ctx, cast.head, boil, { x: c.x, y: c.y, rotation: heading, scale: k, alpha });
}

function drawTongue(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number, view: View): void {
  const out = tongue(t);
  if (out <= 0) return;
  const { p, heading } = headAxis(t, 2 * TOP_HEAD_BACK);
  const k = (NECK_W * view.zoom) / 22;
  const tip = toScreen(view, along(p, axisOf(heading), -6 + 95 * out - 60, 0));
  drawSprite(ctx, cast.tongue, boil, { x: tip.x, y: tip.y, rotation: heading, scale: k * 0.9 });
}

/** The muffled rattling, shown as buzz ticks either side of the lump where the rattle lies (it went in last, so just behind the head). */
function drawInsideBuzz(ctx: CanvasRenderingContext2D, t: number, view: View, body: BodyShape): void {
  const level = muffledAt(t);
  if (level <= 0) return;
  const d = lumpDepthOf(RIM_FULL, (RATTLE_A + SW_LEN) / 2);
  const i = Math.round((d - body.d0) / BODY_STEP);
  const [p, q] = [body.spine[i], body.spine[i + 3]];
  if (!p || !q) return;
  const s = toScreen(view, p);
  const r = toScreen(view, q);
  const len = Math.hypot(r.x - s.x, r.y - s.y) || 1;
  const across = { x: -(r.y - s.y) / len, y: (r.x - s.x) / len };
  drawBuzzMarks(ctx, s, across, (body.widths[i]! / 2) * view.zoom, level, t);
}

// ---------------------------------------------------------------- the sidewinder

function clipPastHinge(ctx: CanvasRenderingContext2D, view: View, q: JawPlace): void {
  const hinge = { x: (q.hingeU.x + q.hingeL.x) / 2, y: (q.hingeU.y + q.hingeL.y) / 2 };
  const up = { x: q.tipU.x - q.tipL.x, y: q.tipU.y - q.tipL.y };
  const len = Math.hypot(up.x, up.y) || 1;
  const n = { x: (up.x / len) * 4000, y: (up.y / len) * 4000 };
  const out = { x: -n.y, y: n.x };
  const forward = out.x * (q.tipU.x - hinge.x) + out.y * (q.tipU.y - hinge.y) > 0 ? out : { x: -out.x, y: -out.y };
  const corners = [
    { x: hinge.x + n.x, y: hinge.y + n.y }, { x: hinge.x + n.x + forward.x, y: hinge.y + n.y + forward.y },
    { x: hinge.x - n.x + forward.x, y: hinge.y - n.y + forward.y }, { x: hinge.x - n.x, y: hinge.y - n.y },
  ].map((p) => toScreen(view, p));
  ctx.beginPath();
  corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
}

/** The body's outline on screen, for its shadow. */
function outlineOf(spine: readonly Pt[], widths: readonly number[]): Pt[] {
  const left: Pt[] = [];
  const right: Pt[] = [];
  spine.forEach((p, i) => {
    const a = spine[Math.max(0, i - 1)]!;
    const c = spine[Math.min(spine.length - 1, i + 1)]!;
    const len = Math.hypot(c.x - a.x, c.y - a.y) || 1;
    const n = { x: -(c.y - a.y) / len, y: (c.x - a.x) / len };
    const w = widths[i]! / 2;
    left.push({ x: p.x + n.x * w, y: p.y + n.y * w });
    right.push({ x: p.x - n.x * w, y: p.y - n.y * w });
  });
  return [...left, ...right.reverse()];
}

/** The rattle at the tail's end, buzzing. */
function drawSwRattle(ctx: CanvasRenderingContext2D, spine: readonly SpinePoint[], t: number, view: View): void {
  const base = spine.find((q) => q.a >= RATTLE_A);
  const tip = spine[spine.length - 1];
  if (!base || !tip || tip.a < SW_LEN - 1) return;
  const [b, e] = [toScreen(view, base), toScreen(view, tip)];
  const len = Math.hypot(e.x - b.x, e.y - b.y);
  if (len < 2) return;
  drawRattle(ctx, { base: b, dir: { x: (e.x - b.x) / len, y: (e.y - b.y) / len }, half: swHalf(RATTLE_A + 4) * view.zoom * 1.15, len: (SW_LEN - RATTLE_A) * view.zoom * 1.25, buzz: rattleAt(t), clock: t });
}

/** The sidewinder's body from under its head back to the tail, its rattle, and its head. */
function drawSidewinder(ctx: CanvasRenderingContext2D, cast: Cast, p: SwPose, t: number, boil: number, view: View, stage: 'shadow' | 'snake'): void {
  if (p.alpha <= 0) return;
  if (p.alpha < 1) {
    // Faded in whole, so its overlapping slices never show through each other.
    const layer = cast.fade;
    layer.ctx.setTransform(1, 0, 0, 1, 0, 0);
    layer.ctx.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
    layer.ctx.setTransform(ctx.getTransform());
    drawSidewinder(layer.ctx, cast, { ...p, alpha: 1 }, t, boil, view, stage);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha *= p.alpha;
    ctx.drawImage(layer.canvas, 0, 0);
    ctx.restore();
    return;
  }
  const spine = swSpine(p);
  const body = spine.filter((q) => q.a >= 230 && q.a <= RATTLE_A + 6);
  if (body.length > 1) {
    const pose = {
      spine: body.map((q) => toScreen(view, q)),
      widths: body.map((q) => 2 * Math.max(swHalf(q.a), 3) * view.zoom),
      // A shorter step along the body than the pattern's own, so the slices overlap less round its tight bends.
      along: (0.7 * SW_W * view.zoom) / 24,
      offset: body[0]!.a / ((0.7 * SW_W) / 24),
    };
    if (stage === 'shadow') {
      ctx.save();
      ctx.globalAlpha = swShadow(t);
      drawSoftShadow(ctx, outlineOf(pose.spine, pose.widths), SW_W * 0.8 * view.zoom);
      ctx.restore();
    } else drawBody(ctx, cast.swStrip, boil, pose);
  }
  if (stage === 'shadow') return;
  drawSwRattle(ctx, spine, t, view);
  const head = swHead(spine);
  if (!head) return;
  const c = toScreen(view, head.at);
  drawSprite(ctx, cast.swHead[p.eye], boil, { x: c.x, y: c.y, rotation: head.angle, scale: SW_ART * view.zoom });
}

function drawGrit(ctx: CanvasRenderingContext2D, t: number, view: View): void {
  for (const g of gritAt(t)) {
    const q = toScreen(view, g);
    const r = 6 * g.size * view.zoom;
    ctx.save();
    ctx.globalAlpha = g.alpha;
    ctx.fillStyle = g.size > 1 ? '#d8c296' : '#b89a6c';
    ctx.beginPath();
    ctx.ellipse(q.x, q.y, r, r * 0.75, g.size * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ---------------------------------------------------------------- marks and words

function drawAlarm(ctx: CanvasRenderingContext2D, t: number, p: SwPose | null, view: View): void {
  const a = alarmAt(t);
  const at = p ? alarmAnchor(swSpine(p)) : null;
  if (a <= 0 || !at) return;
  const q = toScreen(view, at);
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(0.12);
  ctx.scale(a, a);
  drawTextLine(ctx, '!', 0, 80, 280 * view.zoom, 700, 1, { fill: RED, halo: '#fffaf0' });
  ctx.restore();
}

function drawWords(ctx: CanvasRenderingContext2D, t: number): void {
  for (const c of CAPTIONS) drawTextLine(ctx, c.text, VIDEO.width / 2, c.y, c.size, 700, captionAlpha(c, t));
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

/** Dusk over the dunes (sidewinders hunt at night): a cool shade over the sand and a darker rim, so the pale sidewinder stands out. */
function drawDusk(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#a08c80';
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  ctx.restore();
  const g = ctx.createRadialGradient(VIDEO.width / 2, 820, 380, VIDEO.width / 2, 900, 1250);
  g.addColorStop(0, 'rgba(30,22,34,0)');
  g.addColorStop(0.6, 'rgba(30,22,34,0.35)');
  g.addColorStop(1, 'rgba(22,16,26,0.7)');
  ctx.fillStyle = g;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
}

// ---------------------------------------------------------------- a frame

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view = viewAt(t);
  const side = sideView(t);
  const meal = swAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.fillStyle = '#6e5e4c';
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawGround(ctx, cast.ground, groundAt(t));
  drawDusk(ctx);
  if (meal) drawSidewinder(ctx, cast, meal, t, boil, view, 'shadow');
  const j = jawsAt(t);
  const q = jawPlace(t, j);
  if (side > 0 && j.tipTop + j.tipBottom > 8) drawMouth(ctx, view, q, side, 0.9 * (1 - insideShown(t)));
  const { outline, body } = drawSnakeBody(ctx, cast, t, boil, view, lerp(70, j.reach * 0.86, side), headRoom(q, j.reach, side, headAxis(t, j.reach).heading));
  // Over the kingsnake's coils, so its S-curve and rattle stay in sight; inside the mouth it is cut off at the hinge.
  if (meal) {
    ctx.save();
    if (t < 6) clipPastHinge(ctx, view, q);
    drawSidewinder(ctx, cast, meal, t, boil, view, 'snake');
    ctx.restore();
  }
  if (side > 0) {
    const open = side * insideShown(t) * Math.min(1, Math.max(0, (j.tipTop + j.tipBottom - 12) / 70));
    drawJaw(ctx, cast.floor, boil, view, q.hingeL, q.tipL, open, outline);
    drawJaw(ctx, cast.lower, boil, view, q.hingeL, q.tipL, side, outline);
    drawJaw(ctx, cast.roof, boil, view, q.hingeU, q.tipU, open, outline);
    drawJaw(ctx, cast.upper, boil, view, q.hingeU, q.tipU, side, outline);
  }
  if (side < 1) drawTopHead(ctx, cast, t, boil, view, 1 - side);
  drawTongue(ctx, cast, t, boil, view);
  drawInsideBuzz(ctx, t, view, body);
  drawGrit(ctx, t, view);
  drawAlarm(ctx, t, meal, view);
  ctx.restore();
  drawWords(ctx, t);
}

export async function createGulpRattle(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast = bakeCast();
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpRattleAudio };
}
