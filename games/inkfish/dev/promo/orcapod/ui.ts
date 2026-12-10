import { INK, PAPER } from '../../../src/art/pen';
import { CAPTION_FONT, type TextInk } from '../captions';
import { drawYouFigure } from '../sharksize/art/you';
import { clamp01, smooth } from '../short';
import { drawCard, drawText, fitSize, INK_ON_PAPER, PAPER_ON_INK, YELLOW, YELLOW_ON_INK } from '../swallowyou/text';

/**
 * The game-look pieces every scene shares: stamps (MEASURED, ESTIMATED,
 * REPORTED, DISPUTED, UNVERIFIED), dark info pills with a stamp after them,
 * paper cards, the big cartoon captions (Luckiest Guy, fat black outline),
 * the YOU swimmer with its fat yellow arrow, rulers, the crown, bars, the
 * blow and bubbles. Hand lettering (Caveat) for facts, the cartoon face for
 * the game's own words (LEVEL, LEVEL UP!, numbers).
 */

export const W = 1920;
export const H = 1080;
export { INK, PAPER, PAPER_ON_INK, YELLOW, YELLOW_ON_INK, INK_ON_PAPER };

export const ease = (u: number): number => smooth(clamp01(u));
/** 0 → 1 over `s` from a, held, 1 → 0 over `s` ending at b. */
export const win = (t: number, a: number, b: number, s = 0.3): number => (t < a || t > b ? 0 : ease((t - a) / s) * (1 - ease((t - b + s) / s)));
export const along = (t: number, a: number, b: number): number => ease((t - a) / (b - a));
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
/** A quick overshoot pop 0 → 1 from `at`. */
export const pop = (t: number, at: number, d = 0.25): number => {
  const u = (t - at) / d;
  if (u <= 0) return 0;
  return u >= 1 ? 1 : 0.6 + 0.4 * u + 0.3 * Math.sin(Math.PI * u);
};

export const BOY = '#3d8bff';
export const GIRL = '#ff8c1a';
export const GOLD = '#ffc21a';
export const RED = '#e8322b';
export const GREEN = '#46d46e';
/** The six levels' colours (numbers, badges, the line-up). */
export const LEVEL_COLOURS = ['#ff8a3d', '#2fd36b', '#22b8ff', '#ff4f9a', '#8f6bff', GOLD] as const;

export type Verdict = 'MEASURED' | 'ESTIMATED' | 'REPORTED' | 'DISPUTED' | 'UNVERIFIED';
const VERDICT_INK: Readonly<Record<Verdict, string>> = {
  MEASURED: YELLOW, ESTIMATED: '#f2ead7', REPORTED: '#9fd8ff', DISPUTED: '#ff6a5c', UNVERIFIED: '#ffb347',
};

/**
 * Half the capital height of `font`. Text drawn with an alphabetic baseline
 * at y + capHalf has its capitals centred on y (Caveat and Luckiest Guy sit
 * high with a 'middle' or a plain alphabetic baseline).
 */
export function capHalf(ctx: CanvasRenderingContext2D, font: string): number {
  ctx.save();
  ctx.font = font;
  const h = ctx.measureText('H').actualBoundingBoxAscent;
  ctx.restore();
  return h / 2;
}

/** Hand lettering centred on y (capitals), centred on x or starting at x with `left`. */
function lettering(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, maxWidth: number, weight: 500 | 700, alpha: number, colour: TextInk, left = false): void {
  const s = fitSize(ctx, text, size, weight, maxWidth);
  drawText(ctx, text, { x, y: y + capHalf(ctx, `${weight} ${s}px ${CAPTION_FONT}`), size, maxWidth, left }, weight, alpha, colour);
}

/** A stamp thumping on at `at`, centred at (x, y), its word centred in its box. */
export function stamp(ctx: CanvasRenderingContext2D, v: Verdict, x: number, y: number, t: number, at: number, alpha = 1, size = 26, rot = -0.06): void {
  const u = (t - at) / 0.2;
  if (u <= 0 || alpha <= 0) return;
  const k = u >= 1 ? 1 : 1.8 - 0.8 * smooth(u);
  const a = alpha * clamp01(u * 3);
  const colour = VERDICT_INK[v];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(k, k);
  ctx.globalAlpha = a;
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const w = Math.max(size * 2.4, ctx.measureText(v).width + size * 0.9);
  ctx.fillStyle = 'rgba(10,6,4,0.35)';
  ctx.strokeStyle = colour;
  ctx.lineWidth = size * 0.11;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -size * 0.72, w, size * 1.44, size * 0.2);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 1;
  lettering(ctx, v, 0, 0, size, size * 9, 700, a, { fill: colour, halo: INK });
  ctx.restore();
}

/** A stamp's width at `size`. */
export const stampWidth = (v: Verdict, size = 26): number => Math.max(size * 2.4, v.length * size * 0.6 + size * 1.1);

/** The width `text` takes in the hand lettering at `size`, shrunk to `maxWidth`. */
export function textWidth(ctx: CanvasRenderingContext2D, text: string, size: number, weight: 500 | 700 = 700, maxWidth = 1800): number {
  const s = fitSize(ctx, text, size, weight, maxWidth);
  ctx.save();
  ctx.font = `${weight} ${s}px ${CAPTION_FONT}`;
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

export interface PillOpts {
  readonly size?: number;
  /** 'c' centres the pill (and its stamp) on x; 'l' starts at x; 'r' ends at x. */
  readonly align?: 'c' | 'l' | 'r';
  readonly ink?: TextInk;
  readonly maxWidth?: number;
  readonly v?: Verdict;
  /** When the stamp thumps (defaults to the pill's fade-in + 0.35 s). */
  readonly at?: number;
  readonly bg?: string;
  readonly edge?: string;
}

/**
 * A line of fact on a dark rounded pill, its stamp after it; returns the
 * pill's width. `alpha` fades it; the pill slides up 12 px as it arrives.
 */
export function pill(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, alpha: number, t: number, o: PillOpts = {}): number {
  if (alpha <= 0) return 0;
  const size = o.size ?? 38;
  const max = o.maxWidth ?? 1500;
  const sw = o.v ? stampWidth(o.v, size * 0.7) + 24 : 0;
  const tw = textWidth(ctx, text, size, 700, max - sw);
  const pad = size * 0.55;
  const w = tw + pad * 2 + sw;
  const h = size * 1.45;
  const left = o.align === 'l' ? x : o.align === 'r' ? x - w : x - w / 2;
  const dy = (1 - ease(alpha)) * 12;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = o.bg ?? 'rgba(6,18,34,0.82)';
  ctx.beginPath();
  ctx.roundRect(left, y - h / 2 + dy, w, h, h / 2.4);
  ctx.fill();
  if (o.edge) {
    ctx.strokeStyle = o.edge;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.restore();
  lettering(ctx, text, left + pad, y + dy, size, max - sw, 700, alpha, o.ink ?? PAPER_ON_INK, true);
  if (o.v) stamp(ctx, o.v, left + pad + tw + 14 + (sw - 24) / 2, y + dy, t, o.at ?? t + 1e9, alpha, size * 0.7);
  return w;
}

/** A pill whose stamp thumps at a beat: the usual call (fades with `a`, stamp at `at + 0.35`). */
export function fact(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, a: number, t: number, at: number, v?: Verdict, o: PillOpts = {}): number {
  return pill(ctx, text, x, y, a, t, { ...o, v, at: o.at ?? at + 0.35 });
}

/** The big cartoon caption: Luckiest Guy, a fat black outline, a shadow. */
export function big(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, alpha = 1, rot = 0, maxWidth = 1800, scale = 1): void {
  if (alpha <= 0 || scale <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.font = `400 ${size}px "Luckiest Guy"`;
  const fitted = Math.floor(size * Math.min(1, maxWidth / ctx.measureText(text).width));
  ctx.font = `400 ${fitted}px "Luckiest Guy"`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const dy = capHalf(ctx, ctx.font);
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,10,30,0.55)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 7;
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = fitted * 0.22;
  ctx.strokeText(text, 0, dy);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, dy);
  ctx.restore();
}

/** A paper card. */
export function paper(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha: number, fill = PAPER): void {
  drawCard(ctx, x, y, w, h, alpha * 0.96, fill);
}

/** Ink text on paper, its capitals centred on y, centred at x (or left with `left`). */
export function ink(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, alpha: number, maxWidth: number, weight: 500 | 700 = 700, left = false, colour: TextInk = INK_ON_PAPER): void {
  lettering(ctx, text, x, y, size, maxWidth, weight, alpha, colour, left);
}

/** A titled paper note card (a study, a name, a date) sliding up; lines after the title are smaller. */
export function note(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, a: number, lines: readonly string[], t: number, v?: Verdict, at = -1e9, size = 42): void {
  if (a <= 0) return;
  const h = 46 + size + (lines.length - 1) * (size * 0.8 + 12) + (v ? 54 : 18);
  const dy = (1 - ease(a)) * 40;
  paper(ctx, x - w / 2, y + dy, w, h, a);
  lines.forEach((ln, k) => ink(ctx, ln, x, y + dy + 32 + size / 2 + (k === 0 ? 0 : size + 8 + (k - 1) * (size * 0.8 + 12)), k === 0 ? size : size * 0.8, a, w - 40, k === 0 ? 700 : 500));
  if (v) stamp(ctx, v, x, y + dy + h - 36, t, at + 0.4, a, 26, -0.04);
}

/** The YOU swimmer (5 ft 9 in, a slate silhouette, no face) standing with its feet at (x, feet), `h` px tall, the fat yellow arrow over its head. */
export function you(ctx: CanvasRenderingContext2D, x: number, feet: number, h: number, t: number, alpha = 1, label = true): void {
  if (alpha <= 0) return;
  drawYouFigure(ctx, x, feet + 2 * Math.sin(t * 1.4), h, t, alpha);
  if (!label) return;
  const bob = 6 * Math.sin(t * 3);
  const top = feet - h - 30 + bob;
  ctx.save();
  ctx.globalAlpha = alpha;
  yellowArrow(ctx, x, top - 30, 64, Math.PI / 2);
  ctx.restore();
  big(ctx, 'YOU', x, top - 92, 40, YELLOW, alpha);
}

/** The fat yellow arrow, centred at (x, y), pointing along `rot` (0 = right). */
export function yellowArrow(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(-s, -s * 0.32);
  ctx.lineTo(s * 0.15, -s * 0.32);
  ctx.lineTo(s * 0.15, -s * 0.75);
  ctx.lineTo(s, 0);
  ctx.lineTo(s * 0.15, s * 0.75);
  ctx.lineTo(s * 0.15, s * 0.32);
  ctx.lineTo(-s, s * 0.32);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = size * 0.12;
  ctx.stroke();
  ctx.fillStyle = YELLOW;
  ctx.fill();
  ctx.restore();
}

/** A vertical measuring bar from y0 (top) to y1 at x, ticks at both ends, drawn in by `a`. */
export function ruler(ctx: CanvasRenderingContext2D, x: number, y0: number, y1: number, a: number, colour = YELLOW): void {
  if (a <= 0) return;
  const top = lerp(y1, y0, ease(a));
  ctx.save();
  ctx.globalAlpha = Math.min(1, a * 2);
  ctx.lineCap = 'round';
  for (const [c, w] of [['#0b0b10', 12], [colour, 6]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x, top);
    ctx.moveTo(x - 18, y1);
    ctx.lineTo(x + 18, y1);
    ctx.moveTo(x - 18, top);
    ctx.lineTo(x + 18, top);
    ctx.stroke();
  }
  ctx.restore();
}

/** A small gold crown sitting on (x, y) (its base's middle), `w` px wide, with an optional glint. */
export function crown(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, alpha = 1, rot = 0, glint = 0): void {
  if (alpha <= 0) return;
  const h = w * 0.7;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.lineTo(-w / 2, -h * 0.55);
  ctx.lineTo(-w * 0.27, -h * 0.25);
  ctx.lineTo(0, -h);
  ctx.lineTo(w * 0.27, -h * 0.25);
  ctx.lineTo(w / 2, -h * 0.55);
  ctx.lineTo(w / 2, 0);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#3a2400';
  ctx.lineWidth = Math.max(3, w * 0.07);
  ctx.stroke();
  const g = ctx.createLinearGradient(0, -h, 0, 0);
  g.addColorStop(0, '#fff2a0');
  g.addColorStop(0.5, GOLD);
  g.addColorStop(1, '#d98a00');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = '#e8322b';
  ctx.beginPath();
  ctx.arc(0, -h * 0.28, w * 0.08, 0, Math.PI * 2);
  ctx.fill();
  if (glint > 0) sparkle(ctx, w * 0.3, -h * 0.85, w * 0.5 * glint, glint);
  ctx.restore();
}

/** A four-point sparkle. */
export function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha = 1, colour = '#fffbe0'): void {
  if (alpha <= 0 || r <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const rr = k % 2 ? r * 0.22 : r;
    ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A spray blow from a blowhole at (x, y): a column that bursts and drifts, from `at`, for ~1.6 s. */
export function blow(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, t: number, at: number): void {
  const u = (t - at) / 1.6;
  if (u <= 0 || u >= 1) return;
  ctx.save();
  for (let k = 0; k < 26; k++) {
    const r0 = ((k * 73) % 100) / 100;
    const ang = -Math.PI / 2 + (r0 - 0.5) * 0.9;
    const d = size * (0.3 + r0 * 0.9) * ease(u * 1.6);
    const px = x + Math.cos(ang) * d * 0.6 + u * size * 0.25;
    const py = y + Math.sin(ang) * d;
    ctx.globalAlpha = (1 - u) * 0.75;
    ctx.fillStyle = k % 3 ? '#f4fbff' : '#cfe6f2';
    ctx.beginPath();
    ctx.arc(px, py, size * (0.05 + 0.07 * r0) * (0.6 + u), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Rising bubbles from (x, y) over a window. */
export function bubbles(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, a: number, spread = 120, n = 14): void {
  if (a <= 0) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(235,250,255,0.8)';
  ctx.lineWidth = 2.5;
  for (let k = 0; k < n; k++) {
    const ph = ((t * (0.5 + (k % 4) * 0.12) + k * 0.37) % 1 + 1) % 1;
    const bx = x + ((k * 53) % spread) - spread / 2 + 10 * Math.sin(t * 2 + k);
    const by = y - ph * 260;
    ctx.globalAlpha = a * (1 - ph);
    ctx.beginPath();
    ctx.arc(bx, by, 4 + (k % 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A labelled horizontal bar (charts): `value` 0..1 of `w`, grown in by `a`. */
export function hbar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, value: number, a: number, colour: string, label: string, valueText: string, t: number): void {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a * 2);
  ctx.fillStyle = 'rgba(6,18,34,0.7)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(h, w * value * ease(a)), h, h / 2);
  ctx.fill();
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  drawText(ctx, label, { x, y: y - 26, size: 34, maxWidth: w, left: true }, 700, Math.min(1, a * 2), PAPER_ON_INK);
  big(ctx, valueText, x + Math.max(h, w * value * ease(a)) + 90, y + h / 2, 44, PAPER, Math.min(1, a * 2));
  void t;
}

/** A vertical bar (charts) standing on `base`, `hPx` tall when full. */
export function vbar(ctx: CanvasRenderingContext2D, x: number, base: number, w: number, hPx: number, a: number, colour: string, label: string): void {
  if (a <= 0) return;
  const h = hPx * ease(a);
  ctx.save();
  ctx.globalAlpha = Math.min(1, a * 3);
  ctx.fillStyle = colour;
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, base - h, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawText(ctx, label, { x, y: base + 34, size: 32, maxWidth: w + 80 }, 700, Math.min(1, a * 3), PAPER_ON_INK);
}

/** A dotted line from a to b (tethers, travel lines, paths), drawn in by `a`. */
export function dotted(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[], a: number, colour = PAPER, width = 6, gap = 16): void {
  if (a <= 0 || pts.length < 2) return;
  const lens = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i]!.x, p.y - pts[i]!.y));
  const total = lens.reduce((s, l) => s + l, 0);
  let left = total * ease(a);
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.setLineDash([2, gap]);
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const l = lens[i - 1]!;
    const u = Math.min(1, left / l);
    ctx.lineTo(lerp(pts[i - 1]!.x, pts[i]!.x, u), lerp(pts[i - 1]!.y, pts[i]!.y, u));
    left -= l;
  }
  ctx.stroke();
  ctx.restore();
}

/** A small heart / tick / cross style badge circle with a glyph. */
export function badge(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, r: number, fill: string, alpha = 1, scale = 1): void {
  if (alpha <= 0 || scale <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  big(ctx, text, x, y, r * 1.1, PAPER, alpha, 0, r * 1.7, scale);
}
