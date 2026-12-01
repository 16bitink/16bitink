import { INK, makeCanvas, PAPER, type Pt } from '../../../../src/art/pen';
import type { WhaleId } from './ids';

/**
 * The one shape every cetacean in the whale size comparison is drawn
 * through (sharksize's contract, for whales). KEEP THIS STABLE: painters
 * work against it in parallel with the engine.
 *
 * A full side view, FACING LEFT, placed by its SNOUT TIP: (x, y) is the tip
 * of the snout or beak (the upper jaw's tip; the narwhal's tusk is an
 * `extra` past it), and `length` is the total length, snout tip to the
 * notch of the flukes, straight along the body. The body extends to the
 * RIGHT of (x, y); belly down.
 *
 * Paintings implement `RawWhale`: drawn FACING RIGHT around the origin at
 * roughly `len` px. `fitWhale` measures the drawing once (gulp 0, no extras)
 * on an offscreen canvas, finds its real snout tip and length, and places it
 * exactly from then on, mirrored to face left.
 *
 * Fading: `pose.alpha` below 1 paints the animal on a scratch canvas first
 * and lays that down faded. Never fade a painting with globalAlpha straight
 * on the frame: column-drawn bodies (the sperm whale's beating tail, the
 * baked sheets) overlap their strips and stripe.
 */

export interface WhalePose {
  /** The snout tip, canvas px. */
  readonly x: number;
  readonly y: number;
  /** Snout tip to fluke notch, px. */
  readonly length: number;
  /** 0 jaw shut .. 1 wide open (rorquals: the lunge, throat ballooning; bowhead and gray: the feeding gape). */
  readonly gulp: number;
  /** Seconds, for idle motion (line boil, a blink). Must not move the snout tip. */
  readonly t: number;
  /** Fluke-beat phase, radians. Defaults to swimming with `t`. */
  readonly beat?: number;
  /** Turned about the snout tip, radians, positive = nose up. */
  readonly tilt?: number;
  /** 0..1, through the scratch canvas (see the header). Default 1. */
  readonly alpha?: number;
  /** 0..1, how much of the species' extra is out (the narwhal's tusk growing along the ruler). Default 1. */
  readonly extra?: number;
}

/** A cetacean's build: for the placeholders and for every ghost's dashed outline. */
export interface Build {
  /** Body depth (no fins) over length. */
  readonly depth: number;
  /** 'beak': a dolphin's rostrum; 'round': a blunt porpoise/pilot head; 'melon': the beluga's bulge; 'square': the sperm whale's case; 'rorqual': a long flat rostrum; 'bow': the bowhead's arched mouth. */
  readonly head: 'beak' | 'round' | 'melon' | 'square' | 'rorqual' | 'bow';
  /** 'none': beluga, narwhal, bowhead; 'tall': orca; 'hump': humpback, sperm; 'small': rorquals. */
  readonly dorsal: 'none' | 'low' | 'tall' | 'falcate' | 'hump' | 'small';
  /** Flipper length over body length (humpback ~0.3). */
  readonly flipper: number;
}

/** What a painting provides. */
export interface RawWhale {
  readonly id: WhaleId;
  readonly name: string;
  /** True for real paintings (reused or new); false for the labelled placeholders. */
  readonly painted: boolean;
  /** A painting of another species standing in (named in MISSING.md). */
  readonly standIn?: string;
  readonly build: Build;
  readonly prepare?: () => void | Promise<void>;
  /** Facing RIGHT around the origin, about `len` px long. */
  readonly draw: (ctx: CanvasRenderingContext2D, len: number, gulp: number, t: number, beat: number) => void;
  /** Drawn after the body in the same frame, NOT measured: things past the snout (the narwhal's tusk). `u` 0..1 grows it. */
  readonly drawExtra?: (ctx: CanvasRenderingContext2D, len: number, u: number, t: number) => void;
  /** Where meals go in, as fractions of the length: back from the snout tip, and down from it. */
  readonly mouth: { readonly along: number; readonly below: number };
}

export interface WhaleArt {
  readonly id: WhaleId;
  readonly name: string;
  readonly painted: boolean;
  readonly standIn?: string;
  readonly build: Build;
  /** Height over length, measured (fins included); the top's height above the snout tip, over length. */
  readonly depth: number;
  readonly top: number;
  readonly draw: (ctx: CanvasRenderingContext2D, pose: WhalePose) => void;
  readonly mouthAt: (pose: WhalePose) => Pt;
}

const PROBE = 1000;
const PROBE_W = 1800;
const PROBE_H = 1100;

interface Fit {
  readonly dx: number;
  readonly dy: number;
  readonly k: number;
  readonly depth: number;
  readonly top: number;
}

/** Draws `raw` facing right at PROBE px, gulp shut, and measures its opaque box and its snout tip. */
function measure(raw: RawWhale): Fit {
  const { ctx: g } = makeCanvas(PROBE_W, PROBE_H);
  const ox = PROBE_W / 2;
  const oy = PROBE_H / 2;
  g.save();
  g.translate(ox, oy);
  raw.draw(g, PROBE, 0, 0, 0);
  g.restore();
  const { data } = g.getImageData(0, 0, PROBE_W, PROBE_H);
  let [left, right, top, bottom] = [PROBE_W, -1, PROBE_H, -1];
  for (let y = 0; y < PROBE_H; y += 2) {
    for (let x = 0; x < PROBE_W; x += 2) {
      if (data[(y * PROBE_W + x) * 4 + 3]! < 40) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) throw new Error(`${raw.id}: the drawing is empty`);
  const width = right - left;
  let sum = 0;
  let n = 0;
  for (let y = top; y <= bottom; y++) {
    for (let x = Math.max(left, right - Math.ceil(width * 0.01)); x <= right; x++) {
      if (data[(y * PROBE_W + x) * 4 + 3]! < 40) continue;
      sum += y;
      n++;
    }
  }
  const snoutY = n ? sum / n : (top + bottom) / 2;
  return { dx: (right - ox) / PROBE, dy: (snoutY - oy) / PROBE, k: width / PROBE, depth: (bottom - top) / width, top: (snoutY - top) / width };
}

let scratch: CanvasRenderingContext2D | null = null;

/** Paints `paint` on a scratch canvas the size of ctx's, with ctx's transform, and lays it down at `alpha`. */
export function paintFaded(ctx: CanvasRenderingContext2D, alpha: number, paint: (c: CanvasRenderingContext2D) => void): void {
  if (alpha <= 0) return;
  if (alpha >= 1) return paint(ctx);
  const { width, height } = ctx.canvas;
  if (!scratch || scratch.canvas.width !== width || scratch.canvas.height !== height) scratch = makeCanvas(width, height).ctx;
  const s = scratch;
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.clearRect(0, 0, width, height);
  s.setTransform(ctx.getTransform());
  paint(s);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha *= alpha;
  ctx.drawImage(s.canvas, 0, 0);
  ctx.restore();
}

/** Wraps a painting so it's placed by its snout tip and true length, facing left. Call after its prepare(). */
export function fitWhale(raw: RawWhale): WhaleArt {
  const fit = measure(raw);
  const paint = (ctx: CanvasRenderingContext2D, p: WhalePose): void => {
    const len = p.length / fit.k;
    const beat = p.beat ?? p.t * 4;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.tilt ?? 0);
    ctx.scale(-1, 1);
    ctx.translate(-fit.dx * len, -fit.dy * len);
    raw.draw(ctx, len, Math.max(0, Math.min(1, p.gulp)), p.t, beat);
    ctx.restore();
    if (raw.drawExtra && (p.extra ?? 1) > 0) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.tilt ?? 0);
      ctx.scale(-1, 1);
      raw.drawExtra(ctx, p.length, p.extra ?? 1, p.t);
      ctx.restore();
    }
  };
  const draw = (ctx: CanvasRenderingContext2D, p: WhalePose): void => {
    if (p.length < 1) return;
    paintFaded(ctx, p.alpha ?? 1, (c) => paint(c, p));
  };
  const mouthAt = (p: WhalePose): Pt => {
    const a = p.tilt ?? 0;
    const along = raw.mouth.along * p.length;
    const below = raw.mouth.below * p.length;
    return { x: p.x + along * Math.cos(a) - below * Math.sin(a), y: p.y + along * Math.sin(a) + below * Math.cos(a) };
  };
  return { id: raw.id, name: raw.name, painted: raw.painted, standIn: raw.standIn, build: raw.build, depth: fit.depth, top: fit.top, draw, mouthAt };
}

// ---------------------------------------------------------------- the generic outline (placeholders and ghosts)

/** Traces a generic cetacean side view facing RIGHT, snout tip at (0, 0), `len` long: body, dorsal, flipper, flukes (edge-on). */
export function traceWhale(ctx: CanvasRenderingContext2D, len: number, b: Build): void {
  const L = len;
  const d = b.depth * L;
  const up = b.head === 'bow' ? -0.55 : b.head === 'rorqual' ? -0.35 : b.head === 'square' ? -0.5 : -0.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  // The head's top line.
  if (b.head === 'beak') {
    ctx.lineTo(-0.07 * L, -d * 0.12);
    ctx.quadraticCurveTo(-0.1 * L, -d * 0.45, -0.2 * L, d * up);
  } else if (b.head === 'melon') {
    ctx.bezierCurveTo(0.01 * L, -d * 0.4, -0.05 * L, -d * 0.62, -0.13 * L, -d * 0.5);
    ctx.quadraticCurveTo(-0.18 * L, -d * 0.42, -0.24 * L, d * up);
  } else if (b.head === 'square') {
    ctx.lineTo(0.004 * L, -d * 0.5);
    ctx.quadraticCurveTo(-0.01 * L, -d * 0.58, -0.08 * L, -d * 0.58);
    ctx.lineTo(-0.3 * L, d * up);
  } else if (b.head === 'bow') {
    ctx.quadraticCurveTo(-0.06 * L, -d * 0.55, -0.22 * L, -d * 0.62);
    ctx.quadraticCurveTo(-0.3 * L, -d * 0.5, -0.34 * L, d * up);
  } else if (b.head === 'rorqual') {
    ctx.quadraticCurveTo(-0.06 * L, -d * 0.2, -0.22 * L, d * up);
  } else {
    ctx.bezierCurveTo(0, -d * 0.35, -0.06 * L, -d * 0.48, -0.16 * L, d * up);
  }
  // The back to the dorsal, the dorsal, down to the tail stock.
  const dx = b.dorsal === 'hump' ? -0.62 : b.dorsal === 'small' ? -0.72 : -0.5;
  ctx.quadraticCurveTo(-0.4 * L, -d * 0.52, (dx + 0.04) * L, -d * 0.5);
  const fin = { none: 0, low: 0.35, tall: 1.1, falcate: 0.7, hump: 0.22, small: 0.25 }[b.dorsal];
  if (fin > 0) {
    ctx.quadraticCurveTo(dx * L + 0.01 * L, -d * (0.5 + fin * 0.6), (dx - (b.dorsal === 'tall' ? 0.02 : 0.05)) * L, -d * (0.5 + fin));
    ctx.quadraticCurveTo((dx - 0.04) * L, -d * (0.5 + fin * 0.5), (dx - 0.08) * L, -d * 0.44);
  }
  ctx.quadraticCurveTo(-0.82 * L, -d * 0.2, -0.9 * L, -d * 0.08);
  // The flukes, edge-on: a thin wedge spreading a little at the tips.
  ctx.lineTo(-L * 1.0, -d * 0.16);
  ctx.lineTo(-L * 0.975, 0);
  ctx.lineTo(-L * 1.0, d * 0.12);
  ctx.lineTo(-0.9 * L, d * 0.06);
  // The belly back to the chin, the flipper hanging under the front.
  ctx.quadraticCurveTo(-0.62 * L, d * 0.5, -0.3 * L, d * 0.5);
  const fx = b.head === 'rorqual' || b.head === 'bow' ? -0.3 : -0.2;
  ctx.lineTo((fx - b.flipper * 0.85) * L, d * 0.45 + b.flipper * L * 0.32);
  ctx.lineTo((fx + 0.02) * L, d * 0.42);
  ctx.quadraticCurveTo(-0.05 * L, d * 0.4, 0, d * 0.06);
  ctx.closePath();
}

export interface Look {
  /** Back and belly fills. */
  readonly back: string;
  readonly belly: string;
  /** Extra marks after the fill, in the same frame (facing right, snout at 0, 0). */
  readonly marks?: (ctx: CanvasRenderingContext2D, len: number, d: number) => void;
}

/** A labelled stand-in for a cetacean whose painting hasn't landed: its build filled in its colours, a jaw that opens, "· PLACEHOLDER". */
export function placeholderWhale(id: WhaleId, name: string, build: Build, look: Look, mouth: RawWhale['mouth'], extra?: Pick<RawWhale, 'drawExtra'>): RawWhale {
  return {
    id, name, painted: false, build, mouth, ...extra,
    draw(ctx, len, gulp) {
      // The drawing is centred so it fits the probe: the snout at +len/2.
      const d = build.depth * len;
      ctx.save();
      ctx.translate(len / 2, 0);
      traceWhale(ctx, len, build);
      const g = ctx.createLinearGradient(0, -d * 0.5, 0, d * 0.5);
      g.addColorStop(0, look.back);
      g.addColorStop(0.55, look.back);
      g.addColorStop(1, look.belly);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      ctx.clip();
      look.marks?.(ctx, len, d);
      ctx.restore();
      traceWhale(ctx, len, build);
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.2, len * 0.004);
      ctx.lineJoin = 'round';
      ctx.stroke();
      // The jaw: a dark wedge under the snout that opens with the gulp.
      if (gulp > 0.02) {
        ctx.fillStyle = '#4a1a22';
        ctx.beginPath();
        ctx.moveTo(-0.01 * len, d * 0.08);
        ctx.lineTo(-0.03 * len, d * (0.1 + 0.45 * gulp));
        ctx.lineTo(-mouth.along * len * 2.4, d * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // The eye.
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-(build.head === 'square' ? 0.28 : build.head === 'rorqual' || build.head === 'bow' ? 0.2 : 0.1) * len, d * 0.08, Math.max(1, len * 0.006), 0, Math.PI * 2);
      ctx.fill();
      if (len < 110) {
        ctx.restore();
        return;
      }
      ctx.fillStyle = PAPER;
      ctx.font = `700 ${Math.max(7, Math.round(len * 0.032))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // fitWhale mirrors the drawing to face left: mirror the label back so it reads.
      ctx.translate(-0.5 * len, 0);
      ctx.scale(-1, 1);
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1, len * 0.004);
      ctx.strokeText(`${name} · PLACEHOLDER`, 0, 0);
      ctx.fillText(`${name} · PLACEHOLDER`, 0, 0);
      ctx.restore();
    },
  };
}
