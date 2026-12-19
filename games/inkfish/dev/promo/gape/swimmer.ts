import { bodyProportions, FISH_TEX, type FishShape } from '../../../src/art/fishArt';
import { C, heightAt, xAt } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import { INK, PAPER } from '../../../src/art/pen';
import type { Pose } from '../chain';
import type { Sprite } from '../sprites';
import { restEdges, type MouthLayer, type RestLips, type ViperMouth } from './viperMouth';

/**
 * The shared swimmer (../swimmer.ts), copied for the gape short and changed
 * where a viperfish swallowing something its own size needs it:
 * - the swelling is a broad, round belly (a whole fish), not a little lump;
 * - the viper's upper fangs hang from its upper jaw as the mouth opens
 *   (its drawing has them across the shut gape, so they would ride down
 *   with the lower jaw);
 * - closed eyes take an explicit lid colour (the viper's eye sits in a ring
 *   of dark ink, which the shared lid sampler picks up);
 * - `clipToGape` limits drawing to the open mouth and the water in front of
 *   it, so a meal half way in is seen going in, never poking out of the
 *   back of the head;
 * - `pointOn` maps a point of the drawing to the screen, bend, gape and
 *   swelling included, so the fish's lights stay on its body;
 * - `mouth` (opt-in, the viper only) opens the game's own painted mouth,
 *   taken apart (viperMouth.ts), instead of cutting through it: shut, the
 *   viper is the game's drawing; opening moves its jaws apart, the lower
 *   jaw with its chin and lower fangs, the upper lip with its upper fangs,
 *   and the gape between them grows. No second mouth rides on the jaw.
 *
 * As in the shared one, the game's drawing is cut into thin columns: the
 * tail half bends with a travelling wave; to open the mouth, each head
 * column is split at the mouth line and the halves pushed apart.
 */

interface Pt { readonly x: number; readonly y: number }

/** Where the mouth opens, in fish-texture px (fish facing right), and how far each jaw moves (in half-heights). */
interface MouthSpec {
  readonly tip: Pt;
  readonly hinge: Pt;
  readonly lower: number;
  readonly upper: number;
  readonly ink: string;
}

function mouthSpec(shape: FishShape): MouthSpec {
  const a = ANATOMY[shape];
  return {
    tip: { x: xAt(a, 0) + 1, y: C + 0.5 },
    // Hinged well back under the eye, so the whole front of the head opens.
    hinge: { x: xAt(a, 0.3), y: C + heightAt(a, 0.3) * 0.12 },
    lower: 0.95,
    upper: 0.32,
    ink: a.ink ?? INK,
  };
}

const specs = new Map<FishShape, MouthSpec>();
const specOf = (shape: FishShape): MouthSpec => specs.get(shape) ?? specs.set(shape, mouthSpec(shape)).get(shape)!;

export interface SwimLook {
  /** Height and length multipliers (squash and stretch). */
  readonly squash?: number;
  readonly stretch?: number;
  readonly alpha?: number;
  /** Jaw opening, 0 shut .. 1 the shared swimmer's widest; the viper goes to 3. */
  readonly jaw?: number;
  /** A swallowed meal: how much it swells the body there (0 none, 1 twice as deep), where (0 nose .. 1 tail base) and how long a stretch (body lengths). */
  readonly belly?: { readonly size: number; readonly at: number; readonly width: number };
  /** Eyes closed: squeezed tight, or curved shut in contentment. */
  readonly eyes?: 'squeeze' | 'happy' | null;
  /** The lid's colour when the eyes are closed. */
  readonly lid?: string;
  /**
   * 'mouth' draws only the inside of the open mouth, 'body' everything else; a meal drawn between them is seen going in.
   * 'fangs' draws only the fangs again (with `mouth`), over whatever was drawn over the lips.
   */
  readonly part?: 'all' | 'mouth' | 'body' | 'fangs';
  /** The viper's painted mouth in pieces (makeViperMouth), to open instead of cutting the drawing; same res as the sprite. */
  readonly mouth?: ViperMouth;
}

/** The mouth line's height at texture x, and how far the upper and lower jaw move there (texture px). */
interface Gape { readonly line: number; readonly up: number; readonly down: number }

function gapeAt(spec: MouthSpec, hh: number, open: number, x: number): Gape | null {
  if (open <= 0 || x <= spec.hinge.x) return null;
  const f = Math.min(1, (x - spec.hinge.x) / (spec.tip.x - spec.hinge.x));
  // A rounded gape: tight at the corner, opening quickly, near its widest well before the front.
  const ease = Math.sin((Math.PI / 2) * f) ** 0.85;
  const line = spec.hinge.y + (spec.tip.y - spec.hinge.y) * f;
  return { line, up: spec.upper * hh * open * ease, down: spec.lower * hh * open * ease };
}

/**
 * Where a head column is cut, texture px: the drawing above `top` moves up by `up`, below `bottom` down by
 * `down`; between them is the mouth. Without a painted mouth at rest the cut is a line, opening as gapeAt says.
 */
interface Cut { readonly top: number; readonly bottom: number; readonly up: number; readonly down: number }

/** How much of the jaw's drop the rest gape soaks up while the mouth opens a little, and how soft the hand-over is (texture px). */
const REST_GIVE = 0.4;
const REST_SOFT = 6;
/** How far the painted mouth opens (in `jaw` units) before its inside is the dark open mouth, not the painted slit's colour. */
const INSIDE_BLEND = 0.2;
const insideOf = (open: number): number => Math.min(1, open / INSIDE_BLEND);
const softMax = (a: number, b: number): number => (a + b + Math.hypot(a - b, REST_SOFT)) / 2;

function cutAt(spec: MouthSpec, hh: number, open: number, x: number, rest?: RestLips): Cut | null {
  if (!rest) {
    const g = gapeAt(spec, hh, open, x);
    return g && { top: g.line, bottom: g.line, up: g.up, down: g.down };
  }
  if (x <= spec.hinge.x) return null;
  // The painted mouth already gapes at rest: the lower jaw drops from there, a little at first, and once the
  // mouth is well open its lips are where the plain cut puts them, so the meals sized to it still fit.
  const unit = gapeAt(spec, hh, 1, x)!;
  const { top, bottom } = restEdges(rest, spec.hinge, x);
  const lowerAt = (o: number): number => softMax(bottom + REST_GIVE * unit.down * o, unit.line + unit.down * o);
  return { top, bottom, up: unit.up * open, down: lowerAt(open) - lowerAt(0) };
}

/** The open mouth's outline, texture px: upper lip from the corner to the front, and the lower lip likewise. */
function mouthOutline(spec: MouthSpec, hh: number, open: number, rest?: RestLips): { readonly upper: Pt[]; readonly lower: Pt[] } {
  const upper: Pt[] = [];
  const lower: Pt[] = [];
  if (rest) {
    for (let i = 0; i <= 32; i++) {
      const x = spec.hinge.x + ((spec.tip.x - spec.hinge.x) * i) / 32;
      const c = cutAt(spec, hh, open, x + 1e-6, rest)!;
      upper.push({ x, y: c.top - c.up });
      lower.push({ x, y: c.bottom + c.down });
    }
    return { upper, lower };
  }
  for (let i = 0; i <= 16; i++) {
    const x = spec.hinge.x + ((spec.tip.x - spec.hinge.x) * i) / 16;
    const g = gapeAt(spec, hh, open, x + 1e-6) ?? { line: spec.hinge.y, up: 0, down: 0 };
    upper.push({ x, y: g.line - g.up });
    lower.push({ x, y: g.line + g.down });
  }
  return { upper, lower };
}

/** Texture px to sprite px at resolution R, centred. */
const toSprite = (p: Pt, R: number): Pt => ({ x: (p.x - FISH_TEX / 2) * R, y: (p.y - FISH_TEX / 2) * R });

function tracePath(ctx: CanvasRenderingContext2D, pts: readonly Pt[], R: number, moveFirst = true): void {
  pts.forEach((p, i) => {
    const q = toSprite(p, R);
    if (i === 0 && moveFirst) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
  });
}

/** The open mouth: along the upper lip, round the front in a curve that dips inwards, and back along the lower lip. */
function mouthPath(ctx: CanvasRenderingContext2D, upper: readonly Pt[], lower: readonly Pt[], R: number, straight = false): void {
  const top = toSprite(upper[upper.length - 1]!, R);
  const bottom = toSprite(lower[lower.length - 1]!, R);
  const inward = straight ? 0 : (bottom.y - top.y) * 0.35;
  ctx.beginPath();
  tracePath(ctx, upper, R);
  ctx.quadraticCurveTo(top.x - inward, (top.y + bottom.y) / 2, bottom.x, bottom.y);
  tracePath(ctx, [...lower].reverse(), R, false);
  ctx.closePath();
}

/** The fish's frame: origin at its centre, x towards its nose, in sprite px. */
function enterFrame(ctx: CanvasRenderingContext2D, sprite: Sprite, pose: Pose, look: SwimLook): void {
  const scale = pose.length / sprite.bodyPx;
  ctx.translate(pose.x, pose.y);
  ctx.scale(pose.facing, 1);
  ctx.rotate(-pose.tilt);
  ctx.scale(scale * (look.stretch ?? 1), scale * (look.squash ?? 1));
}

/** How much the body is swollen at `along` (0 nose .. 1 tail base): 1 is not at all. A round belly with soft ends. */
function swellAt(look: SwimLook, along: number): number {
  const b = look.belly;
  if (!b || b.size <= 0) return 1;
  const u = (along - b.at) / (b.width / 2);
  if (Math.abs(u) >= 1) return 1;
  return 1 + b.size * Math.cos((Math.PI / 2) * u) ** 1.3;
}

interface Column {
  /** Vertical shift of the whole column (tail wave), the swelling (scale about the middle) and the belly's sag, sprite px. */
  readonly dy: number;
  readonly swell: number;
  readonly sag: number;
}

function columnAt(sprite: Sprite, pose: Pose, look: SwimLook, sx: number): Column {
  const R = sprite.res;
  const { hl, hh } = bodyProportions(pose.shape);
  const head = (FISH_TEX / 2 + hl) * R;
  const along = (head - sx) / (2 * hl * R);
  const bend = Math.max(0, (along - 0.3) / 0.7);
  const amp = hh * R * (0.12 + 0.14 * pose.effort);
  const dy = amp * bend * bend * Math.sin(pose.beat - 2.4 * along);
  const swell = swellAt(look, along);
  // The belly sags: most of the swelling goes down.
  const sag = (swell - 1) * hh * R * 0.5;
  return { dy, swell, sag };
}

export function drawSwimmer(ctx: CanvasRenderingContext2D, sprite: Sprite, pose: Pose, boil: number, look: SwimLook = {}): void {
  const painted = look.mouth;
  const drawing = painted ? painted.body : sprite;
  const canvas = drawing.frames[boil % drawing.frames.length]!;
  const side = canvas.width;
  const half = side / 2;
  const R = sprite.res;
  const scale = pose.length / sprite.bodyPx;
  const { hh } = bodyProportions(pose.shape);
  const open = Math.max(0, look.jaw ?? 0);
  const spec = specOf(pose.shape);
  const rest = painted?.rest;
  const part = look.part ?? 'all';
  const step = Math.max(4, Math.min(48, Math.ceil(2 / scale)));
  // A painted mouth is a mouth even shut; the cut one only once open.
  const mouth = rest || open > 0.01 ? mouthOutline(spec, hh, open, rest) : null;

  ctx.save();
  ctx.globalAlpha = look.alpha ?? 1;
  enterFrame(ctx, sprite, pose, look);

  /** One column of `from` (cut at sprite px `ox`, `oy`), its source rows `top`..`bottom`, moved down by `shift` sprite px. */
  const piece = (from: HTMLCanvasElement, ox: number, oy: number, sx: number, top: number, bottom: number, shift: number): void => {
    const col = columnAt(sprite, pose, look, sx + step / 2);
    const w = step + 0.75 / scale;
    ctx.drawImage(from, sx - ox, top - oy, step, bottom - top, sx - half, (top - half) * col.swell + shift + col.dy + col.sag, w, (bottom - top) * col.swell);
  };
  const cutOf = (sx: number): Cut | null => cutAt(spec, hh, open, (sx + step / 2) / R, rest);
  /** A layer of the painted mouth, whole columns riding with the upper or the lower jaw. */
  const drawLayer = (layer: MouthLayer, jaw: 'upper' | 'lower'): void => {
    const from = layer.frames[boil % layer.frames.length]!;
    for (let sx = layer.x; sx < layer.x + from.width; sx += step) {
      const c = cutOf(sx);
      const shift = c ? (jaw === 'upper' ? -c.up : c.down) * R : 0;
      piece(from, layer.x, layer.y, sx, layer.y, layer.y + from.height, shift);
    }
  };

  if (part === 'fangs') {
    if (painted) {
      drawLayer(painted.upper, 'upper');
      drawLayer(painted.fangs, 'lower');
    }
    ctx.restore();
    return;
  }
  if (mouth && part !== 'body') drawMouthInside(ctx, mouth.upper, mouth.lower, hh, R, painted ? { colour: painted.gape, open } : undefined);
  if (part === 'mouth') {
    ctx.restore();
    return;
  }
  if (mouth) drawThroatShadow(ctx, spec, mouth.upper, mouth.lower, R, painted ? insideOf(open) : 1);

  for (let sx = 0; sx < side; sx += step) {
    const c = cutOf(sx);
    if (!c) {
      piece(canvas, 0, 0, sx, 0, side, 0);
      continue;
    }
    piece(canvas, 0, 0, sx, 0, c.top * R, -c.up * R);
    piece(canvas, 0, 0, sx, c.bottom * R, side, c.down * R);
  }

  if (painted && mouth) {
    // In the game's order: lower jaw, upper lip and fangs, lower fangs, then the eye over the lip it overlaps.
    drawLayer(painted.jaw, 'lower');
    drawLayer(painted.upper, 'upper');
    drawLayer(painted.fangs, 'lower');
    drawEyeOver(ctx, canvas, painted.eye, R, step, cutOf, (sx) => piece(canvas, 0, 0, sx, 0, side, -(cutOf(sx)?.up ?? 0) * R));
    drawCorner(ctx, spec, painted.rest, mouth.upper, mouth.lower, open, R);
  } else if (mouth) {
    if (pose.shape === 'viperfish') drawUpperFangs(ctx, spec, mouth.upper, hh, open, R);
    drawLips(ctx, spec, mouth.upper, mouth.lower, R);
  }
  if (look.eyes) drawClosedEye(ctx, sprite, pose.shape, spec, hh, open, look.eyes, look.lid ?? PAPER);
  ctx.restore();
}

/** The eye again, over the painted lip and fangs (the game draws it last): whole columns riding with the upper jaw, clipped to the eye. */
function drawEyeOver(
  ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, eye: ViperMouth['eye'], R: number, step: number,
  cutOf: (sx: number) => Cut | null, column: (sx: number) => void,
): void {
  // Just the eye and its inked rim (the rim stroke reaches about half its width past the radius).
  const r = eye.r + 0.35;
  const up = cutOf(eye.x * R - step / 2)?.up ?? 0;
  const c = toSprite({ x: eye.x, y: eye.y - up }, R);
  ctx.save();
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * R, 0, Math.PI * 2);
  ctx.clip();
  const from = Math.floor(((eye.x - r - 2) * R) / step) * step;
  for (let sx = from; sx < (eye.x + r + 2) * R && sx < canvas.width; sx += step) column(sx);
  ctx.restore();
}

/**
 * Behind the painted corner the mouth opens further back, to the hinge: inked lips there, coming in as the
 * jaws part (shut, the game's drawing has no line there).
 */
function drawCorner(ctx: CanvasRenderingContext2D, spec: MouthSpec, rest: RestLips, upper: readonly Pt[], lower: readonly Pt[], open: number, R: number): void {
  const show = Math.min(1, open / 0.4);
  if (show <= 0) return;
  const behind = (pts: readonly Pt[]): Pt[] => pts.filter((p) => p.x <= rest.corner.x + 1);
  ctx.save();
  ctx.globalAlpha *= show;
  ctx.strokeStyle = spec.ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.3 * R;
  for (const lip of [behind(upper), behind(lower)]) {
    ctx.beginPath();
    tracePath(ctx, lip, R);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Clips to the open mouth and everything in front of the lips, in the fish's
 * frame. Call inside save/restore; the clip outlives the transform.
 */
export function clipToGape(ctx: CanvasRenderingContext2D, sprite: Sprite, pose: Pose, look: SwimLook): void {
  const open = Math.max(0, look.jaw ?? 0);
  const R = sprite.res;
  const spec = specOf(pose.shape);
  const { hh } = bodyProportions(pose.shape);
  const before = ctx.getTransform();
  enterFrame(ctx, sprite, pose, look);
  const far = FISH_TEX * R * 4;
  const rest = look.mouth?.rest;
  // The open mouth from the corner along the upper lip, out round the water in front, and back along the lower lip.
  const m = mouthOutline(spec, hh, Math.max(open, 0.001), rest);
  const top = toSprite(m.upper[m.upper.length - 1]!, R);
  const bottom = toSprite(m.lower[m.lower.length - 1]!, R);
  ctx.beginPath();
  tracePath(ctx, m.upper, R);
  ctx.lineTo(top.x, -far);
  ctx.lineTo(far, -far);
  ctx.lineTo(far, far);
  if (rest) {
    // Under the painted jaw: everything below its chin shows, back to where the chin meets the belly.
    const chin = rest.chin.map((p) => ({ x: p.x, y: p.y + (cutAt(spec, hh, open, p.x, rest)?.down ?? 0) }));
    const back = toSprite(chin[chin.length - 1]!, R);
    ctx.lineTo(back.x, far);
    tracePath(ctx, [...chin].reverse(), R, false);
  } else {
    ctx.lineTo(bottom.x, far);
  }
  tracePath(ctx, [...m.lower].reverse(), R, false);
  ctx.closePath();
  ctx.setTransform(before);
  ctx.clip('nonzero');
}

/** A point of the fish's drawing (texture px, facing right) where it is on screen, bent, gaping and swollen as drawn. */
export function pointOn(sprite: Sprite, pose: Pose, look: SwimLook, tex: Pt): Pt {
  const R = sprite.res;
  const { hh } = bodyProportions(pose.shape);
  const half = (FISH_TEX * R) / 2;
  const sx = tex.x * R;
  const col = columnAt(sprite, pose, look, sx);
  const cut = cutAt(specOf(pose.shape), hh, Math.max(0, look.jaw ?? 0), tex.x, look.mouth?.rest);
  const shift = cut ? shiftAt(cut, tex.y) * R : 0;
  const local = { x: sx - half, y: (tex.y * R - half) * col.swell + shift + col.dy + col.sag };
  const scale = pose.length / sprite.bodyPx;
  const lx = local.x * scale * (look.stretch ?? 1);
  const ly = local.y * scale * (look.squash ?? 1);
  const c = Math.cos(-pose.tilt);
  const s = Math.sin(-pose.tilt);
  return { x: pose.x + pose.facing * (lx * c - ly * s), y: pose.y + lx * s + ly * c };
}

/** The viper's two long upper fangs, hanging from the front of its upper jaw, white against the dark gape. */
function drawUpperFangs(ctx: CanvasRenderingContext2D, spec: MouthSpec, upper: readonly Pt[], hh: number, open: number, R: number): void {
  const grow = Math.min(1, open / 0.6);
  ctx.save();
  ctx.lineJoin = 'round';
  for (const [i, len, w] of [[15, 1.05, 4.2], [11, 0.7, 3.2]] as const) {
    const root = upper[i]!;
    const a = toSprite({ x: root.x + 1.5, y: root.y }, R);
    const b = toSprite({ x: root.x - w + 1.5, y: root.y }, R);
    const tip = toSprite({ x: root.x - w * 0.9, y: root.y + hh * len * grow }, R);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(a.x + 0.4 * R, (a.y + tip.y) / 2, tip.x, tip.y);
    ctx.quadraticCurveTo(b.x + 0.6 * R, (b.y + tip.y) / 2, b.x, b.y);
    ctx.closePath();
    ctx.fillStyle = '#fbf6ea';
    ctx.fill();
    ctx.lineWidth = 0.9 * R;
    ctx.strokeStyle = spec.ink;
    ctx.stroke();
  }
  ctx.restore();
}

/** Paints a lid over the eye and inks it shut: a tight crease, or a happy upturned arc. */
function drawClosedEye(
  ctx: CanvasRenderingContext2D, sprite: Sprite, shape: FishShape, spec: MouthSpec, hh: number, open: number, how: 'squeeze' | 'happy', lid: string,
): void {
  const a = ANATOMY[shape];
  const R = sprite.res;
  const ex = xAt(a, a.eye.t);
  // The eye rides up with the upper jaw when the mouth is open.
  const ey = C - heightAt(a, a.eye.t) * 0.3 - (gapeAt(spec, hh, open, ex)?.up ?? 0);
  const r = a.eye.r * 1.15;
  const c = toSprite({ x: ex, y: ey }, R);
  ctx.save();
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * R, 0, Math.PI * 2);
  ctx.fillStyle = lid;
  ctx.fill();
  ctx.strokeStyle = spec.ink;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.3, r * 0.2) * R;
  ctx.beginPath();
  if (how === 'happy') {
    ctx.moveTo(c.x - r * 0.75 * R, c.y + r * 0.25 * R);
    ctx.quadraticCurveTo(c.x, c.y - r * 0.75 * R, c.x + r * 0.75 * R, c.y + r * 0.25 * R);
  } else {
    // Squeezed tight: a crease with crow's feet.
    ctx.moveTo(c.x - r * 0.8 * R, c.y - r * 0.1 * R);
    ctx.quadraticCurveTo(c.x, c.y + r * 0.3 * R, c.x + r * 0.8 * R, c.y - r * 0.1 * R);
    for (const k of [-1, 0, 1]) {
      ctx.moveTo(c.x - r * 0.95 * R, c.y + k * r * 0.25 * R);
      ctx.lineTo(c.x - r * 1.35 * R, c.y + k * r * 0.45 * R);
    }
  }
  ctx.stroke();
  ctx.restore();
}

/** How far a point at texture height y in a cut column moves: with the upper jaw above the cut, the lower below, in between across the gape. */
function shiftAt(cut: Cut, y: number): number {
  if (y <= cut.top) return -cut.up;
  if (y >= cut.bottom) return cut.down;
  return -cut.up + ((cut.up + cut.down) * (y - cut.top)) / (cut.bottom - cut.top);
}

/**
 * The inside of the open mouth: dark, with a little tongue. With `painted` it is square at the front as the game
 * draws it, and shut it is the painted gape's colour, turning to the dark inside and tongue as the jaws part.
 */
function drawMouthInside(
  ctx: CanvasRenderingContext2D, upper: readonly Pt[], lower: readonly Pt[], hh: number, R: number,
  painted?: { readonly colour: string; readonly open: number },
): void {
  ctx.save();
  mouthPath(ctx, upper, lower, R, !!painted);
  ctx.fillStyle = painted?.colour ?? '#2a1418';
  ctx.fill();
  if (painted) {
    // Shut it is the painted slit; as the jaws part, the dark open mouth.
    ctx.save();
    ctx.globalAlpha *= insideOf(painted.open);
    ctx.fillStyle = '#2a1418';
    ctx.fill();
    ctx.restore();
  }
  ctx.clip();
  const mid = lower[Math.round(lower.length * 0.45)]!;
  const tongue = toSprite({ x: mid.x, y: mid.y - hh * 0.08 }, R);
  ctx.fillStyle = '#8a3b44';
  ctx.globalAlpha = painted ? ctx.globalAlpha * 0.85 * insideOf(painted.open) : 0.85;
  ctx.beginPath();
  ctx.ellipse(tongue.x, tongue.y, hh * 0.5 * R, hh * 0.16 * R, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Darkness deepening towards the corner of the mouth, over whatever is being swallowed. */
function drawThroatShadow(ctx: CanvasRenderingContext2D, spec: MouthSpec, upper: readonly Pt[], lower: readonly Pt[], R: number, alpha = 1): void {
  if (alpha <= 0) return;
  const back = toSprite(spec.hinge, R);
  const lipUp = upper[upper.length - 1]!;
  const lipDown = lower[lower.length - 1]!;
  const front = toSprite({ x: (lipUp.x + lipDown.x) / 2, y: (lipUp.y + lipDown.y) / 2 }, R);
  ctx.save();
  ctx.globalAlpha *= alpha;
  mouthPath(ctx, upper, lower, R, alpha < 1);
  const shade = ctx.createLinearGradient(back.x, back.y, front.x, front.y);
  shade.addColorStop(0, 'rgba(20,8,10,1)');
  shade.addColorStop(0.5, 'rgba(30,12,16,0.8)');
  shade.addColorStop(1, 'rgba(42,20,24,0)');
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.restore();
}

/** Inked lips over the cut edges, in the fish's own ink. */
function drawLips(ctx: CanvasRenderingContext2D, spec: MouthSpec, upper: readonly Pt[], lower: readonly Pt[], R: number): void {
  ctx.save();
  ctx.strokeStyle = spec.ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.1 * R;
  for (const lip of [upper, lower]) {
    ctx.beginPath();
    tracePath(ctx, lip, R);
    ctx.stroke();
    const end = toSprite(lip[lip.length - 1]!, R);
    ctx.beginPath();
    ctx.arc(end.x, end.y, 1.7 * R, 0, Math.PI * 2);
    ctx.fillStyle = spec.ink;
    ctx.fill();
  }
  ctx.restore();
}

/** Where the open mouth's lips meet the water, texture px (facing right): the middle of the opening, and how tall it is. */
export function lipsOf(shape: FishShape, open: number, rest?: RestLips): { readonly mid: Pt; readonly height: number; readonly hinge: Pt } {
  const spec = specOf(shape);
  const { hh } = bodyProportions(shape);
  if (rest) {
    const c = cutAt(spec, hh, Math.max(0, open), spec.tip.x, rest)!;
    const upperLip = c.top - c.up;
    const lowerLip = c.bottom + c.down;
    return { mid: { x: spec.tip.x, y: (upperLip + lowerLip) / 2 }, height: lowerLip - upperLip, hinge: spec.hinge };
  }
  const g = gapeAt(spec, hh, open, spec.tip.x) ?? { line: spec.tip.y, up: 0, down: 0 };
  return { mid: { x: spec.tip.x, y: g.line + (g.down - g.up) / 2 }, height: g.up + g.down, hinge: spec.hinge };
}
