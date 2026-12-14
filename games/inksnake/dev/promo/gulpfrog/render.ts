import { COBRA_ART } from '../../../src/art/chapters/jungleSnake';
import { INK, RED } from '../../../src/art/palette';
import { drawTextLine } from '../captions';
import { drawJawInNeck, jawEdge } from '../headSeam';
import { type Short, VIDEO } from '../short';
import { bakeSprite, bakeStrip, boilAt, drawSprite, type Pt, type Sprite, type Strip } from '../sprites';
import { renderGulpFrogAudio } from './audio';
import { along, axisOf, drawSnakeBody, drawSnakeShadow, HEAD_W, headAxis, type HeadRoom, TOP_BACK, TOP_CHORD } from './body';
import { groundAt, shakeAt, toScreen, type View, viewAt } from './camera';
import { drawSand, paintSand, type Sand } from './ground';
import { CHIN_DROP_ART, COBRA_LOWER, COBRA_UPPER, JAW_ART, JAW_FADE_ART, SKULL_RISE_ART } from './cobraSide';
import { insideShown, jawDepth, type JawFrame, jawsAt } from './jaws';
import { drawLipCorner, type JawPlace, lipCorner } from './lips';
import { pathAt } from './path';
import { BALL_A, mealRim, STRIKE_AT } from './story';
import { BODY_LEN, type EyeState, frogAt, headU, LOOP_S, NECK_W, sideView, snakeEye, tongue, wrap } from './story';
import { bakeFrog, drawAlarm, drawFrog, drawFrogShadow, type FrogCast } from './frogDraw';
import { biggerAt, CAPTIONS, captionAlpha, CREDIT_TEXT, CROAK_TEXT, croakTextAt, MUFFLED_TEXT, muffledAt, scoreAt, SCORE_TEXT } from './words';

/** Draws the king cobra and the croaking bullfrog short (story.ts has the beats). */

const ART = COBRA_ART!;

interface Cast {
  readonly sand: Sand;
  readonly strip: Strip;
  readonly head: Sprite;
  readonly tongue: Sprite;
  readonly upper: Readonly<Record<EyeState, Sprite>>;
  readonly lower: Sprite;
  readonly frog: FrogCast;
}

function bakeCast(): Cast {
  return {
    sand: paintSand(),
    strip: bakeStrip(ART, 9),
    head: bakeSprite(ART.head, 'shut', 9, 300),
    tongue: bakeSprite(ART.tongue, 'flick', 9, 320),
    upper: {
      open: bakeSprite(COBRA_UPPER, 'open', 7, 340),
      squeeze: bakeSprite(COBRA_UPPER, 'squeeze', 7, 340),
      happy: bakeSprite(COBRA_UPPER, 'happy', 7, 340),
    },
    lower: bakeSprite(COBRA_LOWER, 'jaw', 7, 350),
    frog: bakeFrog(),
  };
}

// ---------------------------------------------------------------- the head

/** Once the ball's widest is past them the hinges stay near the tips' line, and the ball bulges the cheeks behind. */
const MAX_FALL = 70;

function jawPlace(t: number, j: JawFrame): JawPlace {
  const { p, q: back, heading } = headAxis(t, j.reach);
  const a = axisOf(heading);
  // Shut, the lips meet back to the hinge; open, the jaws spring from the top and bottom of the neck.
  const open = Math.min(1, (j.tipTop + j.tipBottom) / 120);
  // Clamped on the frog's head, the lips meet at the hinges: the gape is just the head's wedge.
  const hinge = 0.04 + 0.68 * open * (1 - j.clamp);
  const offU = Math.min(Math.max(j.hingeTop - NECK_W / 2, 0) + (NECK_W / 2) * hinge, j.tipTop + 4 + MAX_FALL * open);
  const offL = Math.min(Math.max(j.hingeBottom - NECK_W / 2, 0) + (NECK_W / 2) * hinge, j.tipBottom + 4 + MAX_FALL * open);
  return { hingeU: along(back, a, 0, offU), hingeL: along(back, a, 0, -offL), tipU: along(p, a, 0, j.tipTop), tipL: along(p, a, 0, -j.tipBottom) };
}

/** The skull's top and the chin's underside for the neck to carry on, the jaws' art `depth` deep (drawJaw). */
function headRoom(q: JawPlace, reach: number, side: number, heading: number, depth: number): HeadRoom {
  const up = axisOf(heading).up;
  const down = { x: -up.x, y: -up.y };
  const lenU = Math.hypot(q.tipU.x - q.hingeU.x, q.tipU.y - q.hingeU.y);
  const lenL = Math.hypot(q.tipL.x - q.hingeL.x, q.tipL.y - q.hingeL.y);
  const deep = (len: number): number => Math.max(1, depth / Math.max(1, len));
  return {
    reach, side,
    skull: jawEdge(q.hingeU, q.tipU, JAW_ART, SKULL_RISE_ART * deep(lenU), up),
    chin: jawEdge(q.hingeL, q.tipL, JAW_ART, CHIN_DROP_ART * deep(lenL), down),
    hold: reach + (JAW_FADE_ART * lenU) / JAW_ART,
  };
}

/** The mouth's outline from the hinges to the tips, and its back and front middles, on screen. */
function mouthPath(ctx: CanvasRenderingContext2D, view: View, q: JawPlace, bow: number): { back: Pt; front: Pt } {
  const [hu, hl, tu, tl] = [q.hingeU, q.hingeL, q.tipU, q.tipL].map((p) => toScreen(view, p)) as [Pt, Pt, Pt, Pt];
  const back = { x: (hu.x + hl.x) / 2, y: (hu.y + hl.y) / 2 };
  const front = { x: (tu.x + tl.x) / 2, y: (tu.y + tl.y) / 2 };
  ctx.beginPath();
  ctx.moveTo(hu.x, hu.y);
  ctx.lineTo(tu.x, tu.y);
  ctx.quadraticCurveTo(front.x + (back.x - front.x) * bow, front.y + (back.y - front.y) * bow, tl.x, tl.y);
  ctx.lineTo(hl.x, hl.y);
  for (const p of [...lipCorner(q)].reverse().map((c) => toScreen(view, c))) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  return { back, front };
}

/** The inside of the mouth, behind whatever is in it; `shut` of it a dark slit, as when clamped on the frog. */
function drawMouth(ctx: CanvasRenderingContext2D, view: View, q: JawPlace, alpha: number, shut: number): void {
  ctx.save();
  const { back, front } = mouthPath(ctx, view, q, 0.28);
  const g = ctx.createLinearGradient(back.x, back.y, front.x, front.y);
  g.addColorStop(0, '#2c0c12');
  g.addColorStop(0.3, '#6a2632');
  g.addColorStop(0.62, '#c47a84');
  g.addColorStop(1, '#efbcb8');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fill();
  if (shut > 0) {
    ctx.globalAlpha = alpha * shut;
    ctx.fillStyle = '#24100f';
    ctx.fill();
  }
  ctx.restore();
}

/** The throat's shadow over the frog's front inside the mouth: its snout goes on into the dark, so the jaws read as full. */
function drawThroat(ctx: CanvasRenderingContext2D, view: View, q: JawPlace, alpha: number): void {
  ctx.save();
  const { back, front } = mouthPath(ctx, view, q, 0);
  const g = ctx.createLinearGradient(back.x, back.y, front.x, front.y);
  g.addColorStop(0, 'rgba(30, 8, 13, 0.97)');
  g.addColorStop(0.4, 'rgba(30, 8, 13, 0.88)');
  g.addColorStop(0.62, 'rgba(30, 8, 13, 0.45)');
  g.addColorStop(0.86, 'rgba(30, 8, 13, 0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

/** A jaw from its hinge to its tip, `depth` its art's depth as the jaw length it would have drawn true (jaws.ts jawDepth). */
function drawJaw(ctx: CanvasRenderingContext2D, sprite: Sprite, boil: number, view: View, hinge: Pt, tip: Pt, alpha: number, neck: readonly Pt[], depth: number): void {
  const [h, e] = [toScreen(view, hinge), toScreen(view, tip)];
  const rotation = Math.atan2(e.y - h.y, e.x - h.x);
  const len = Math.hypot(e.x - h.x, e.y - h.y);
  const deep = Math.max(1, (depth * view.zoom) / Math.max(1, len));
  drawJawInNeck(ctx, h, e, neck, () => drawSprite(ctx, sprite, boil, { x: h.x, y: h.y, rotation, flip: -deep, scale: len / JAW_ART, alpha }));
}

function drawTopHead(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number, view: View, alpha: number): void {
  const k = (NECK_W * view.zoom) / HEAD_W;
  const { p, heading } = headAxis(t, TOP_CHORD);
  const c = toScreen(view, along(p, axisOf(heading), -TOP_BACK, 0));
  drawSprite(ctx, cast.head, boil, { x: c.x, y: c.y, rotation: heading, flip: -1, scale: k, alpha });
}

function drawTongue(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number, view: View): void {
  const out = tongue(t);
  if (out <= 0) return;
  const { p, heading } = headAxis(t, TOP_CHORD);
  const k = (NECK_W * view.zoom) / HEAD_W;
  const tip = toScreen(view, along(p, axisOf(heading), -6 + 100 * out - 60, 0));
  drawSprite(ctx, cast.tongue, boil, { x: tip.x, y: tip.y, rotation: heading, scale: k * 0.9 });
}

/** The frog shows only between the jaws and past their tips: never behind the hinges, above the upper jaw or under the lower. */
function clipToMouth(ctx: CanvasRenderingContext2D, view: View, q: JawPlace): void {
  const dir = (a: Pt, b: Pt): Pt => {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
  };
  const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const fwd = dir(mid(q.hingeU, q.hingeL), mid(q.tipU, q.tipL));
  const gap = { x: q.tipU.x - q.tipL.x, y: q.tipU.y - q.tipL.y };
  const up = Math.hypot(gap.x, gap.y) > 20 ? dir(q.tipL, q.tipU) : { x: -fwd.y, y: fwd.x };
  const off = (p: Pt, f: number, u: number): Pt => ({ x: p.x + fwd.x * f + up.x * u, y: p.y + fwd.y * f + up.y * u });
  // A little into the jaws' own depth, so their lips overlap its edge.
  const lip = 24;
  const corners = [
    off(q.hingeU, -10, lip), off(q.tipU, -8, lip), off(q.tipU, -8, 3000), off(q.tipU, 5000, 3000),
    off(q.tipL, 5000, -3000), off(q.tipL, -8, -3000), off(q.tipL, -8, -lip), off(q.hingeL, -10, -lip),
    ...[...lipCorner(q)].reverse().map((p) => off(p, -10, 0)),
  ].map((p) => toScreen(view, p));
  ctx.beginPath();
  corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
}

// ---------------------------------------------------------------- words

/** The canopy's shade over the jungle floor, deepest at the frame's edges, so the yellow frog stands out from it. */
function drawShade(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#6c6650';
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  ctx.restore();
  const g = ctx.createRadialGradient(VIDEO.width / 2, 820, 380, VIDEO.width / 2, 900, 1250);
  g.addColorStop(0, 'rgba(24,38,22,0)');
  g.addColorStop(0.6, 'rgba(24,38,22,0.3)');
  g.addColorStop(1, 'rgba(18,32,18,0.62)');
  ctx.fillStyle = g;
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
}

function drawWords(ctx: CanvasRenderingContext2D, t: number, view: View): void {
  const head = toScreen(view, pathAt(headU(t)));
  const croak = croakTextAt(t);
  if (croak) drawTextLine(ctx, CROAK_TEXT, Math.min(860, Math.max(220, head.x - 330)), head.y - 150 - 60 * croak.rise, croak.size, 700, croak.alpha, { fill: '#2f62b8', halo: '#fffaf0' });
  const muffled = muffledAt(t);
  if (muffled) {
    const lump = toScreen(view, pathAt(headU(t) - mealRim(t) + BALL_A));
    drawTextLine(ctx, MUFFLED_TEXT, Math.min(840, Math.max(240, lump.x)), lump.y - 150 - 60 * muffled.rise, 84, 700, muffled.alpha * 0.9);
  }
  const score = scoreAt(t);
  if (score) drawTextLine(ctx, SCORE_TEXT, Math.max(220, head.x + 60), head.y - 190 - 90 * score.rise, 128, 700, score.alpha);
  const bigger = biggerAt(t);
  if (bigger) drawTextLine(ctx, 'Bigger!', 540, 1170 - 70 * bigger.rise, 140, 700, bigger.alpha, { fill: RED, halo: '#fffaf0' });
  for (const c of CAPTIONS) drawTextLine(ctx, c.text, VIDEO.width / 2, c.y, c.size, 700, captionAlpha(c, t));
  drawTextLine(ctx, CREDIT_TEXT.text, VIDEO.width / 2, CREDIT_TEXT.y, CREDIT_TEXT.size, 700, CREDIT_TEXT.alpha);
}

// ---------------------------------------------------------------- a frame

/** How far behind the tip the body passes under the frog rather than over it. */
const UNDER_FROM = 900;

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const shake = shakeAt(t);
  const view = viewAt(t);
  const side = sideView(t);
  const frog = frogAt(t);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  ctx.fillStyle = '#2b2a17';
  ctx.fillRect(-40, -40, VIDEO.width + 80, VIDEO.height + 80);
  drawSand(ctx, cast.sand, groundAt(t));
  drawShade(ctx);
  const j = jawsAt(t);
  const q = jawPlace(t, j);
  const depth = jawDepth(t);
  const room = headRoom(q, j.reach, side, headAxis(t, j.reach).heading, depth);
  // The ball past the hinges' line bulges the cheeks between the jaws' backs.
  const bulge = Math.min(1, Math.max(0, (Math.max(j.hingeTop - j.tipTop, j.hingeBottom - j.tipBottom) - MAX_FALL) / 80));
  const d0 = 60 + side * (j.reach * (0.86 - 0.36 * bulge) - 60);
  drawSnakeShadow(ctx, t, view, d0, room);
  if (frog) {
    // The far loop of the body lies under the frog; the neck over it.
    drawSnakeBody(ctx, cast.strip, t, boil, view, d0, { from: UNDER_FROM, to: BODY_LEN }, room, []);
    drawFrogShadow(ctx, frog, view);
  }
  if (side > 0 && j.tipTop + j.tipBottom > 8) drawMouth(ctx, view, q, side, 1 - insideShown(t));
  if (frog) {
    ctx.save();
    if (t < 6 || t > STRIKE_AT) clipToMouth(ctx, view, q);
    const inMouth = side > 0 && j.tipTop + j.tipBottom > 8;
    drawFrog(ctx, cast.frog, frog, boil, view);
    if (inMouth) drawThroat(ctx, view, q, side);
    ctx.restore();
  }
  const mouth = side > 0.5 ? [q.tipU, ...lipCorner(q), q.tipL].map((p) => toScreen(view, p)) : [];
  const neck = drawSnakeBody(ctx, cast.strip, t, boil, view, d0, { from: 0, to: frog ? UNDER_FROM + 4 : BODY_LEN }, room, mouth);
  if (side > 0.5) drawLipCorner(ctx, view, q, side);
  if (side > 0) {
    // The inside of the mouth is drawMouth's gradient alone: the old pink roof and floor strips read as blocky planks.
    drawJaw(ctx, cast.lower, boil, view, q.hingeL, q.tipL, side, neck, depth);
    drawJaw(ctx, cast.upper[snakeEye(t)], boil, view, q.hingeU, q.tipU, side, neck, depth);
  }
  if (side < 1) drawTopHead(ctx, cast, t, boil, view, 1 - side);
  drawTongue(ctx, cast, t, boil, view);
  drawAlarm(ctx, t, frog, view);
  ctx.restore();
  drawWords(ctx, t, view);
}

export function createGulpFrog(ctx: CanvasRenderingContext2D): Short {
  const cast = bakeCast();
  return { loopSeconds: LOOP_S, draw: (seconds) => drawFrame(ctx, cast, wrap(seconds)), audio: renderGulpFrogAudio };
}
