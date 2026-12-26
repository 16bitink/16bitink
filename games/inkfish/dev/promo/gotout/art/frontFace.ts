import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, inkLine, seeded, within } from '../../pelican/art/ink';
import { dab, mix, smoothLoop, softLine } from '../../seal/art/paint';
import { goldenEye } from './toad';
import { hatch, mirrored, oval, paintWart, scatterWarts, shadow, washed, type Wart } from './wash';

/**
 * Toads and frogs from the front, sitting up and looking at the camera: THE
 * FACE of scene 4, its jury, and scene 5's dinner guests. The cheeks fill,
 * the eyes cross, the mouth squirms.
 *
 * Own units: the middle of the head at 0,0; the head 380 wide, eyes' tops at
 * y -142, the chin at y 114, the feet at y 262.
 */

export interface FrontLook {
  readonly dark: string;
  readonly back: string;
  readonly side: string;
  readonly light: string;
  readonly belly: string;
  readonly iris: string;
  readonly warty: boolean;
  /** Round eardrums beside the eyes (frogs). */
  readonly ears: boolean;
}

export const TOAD_FRONT: FrontLook = { dark: '#4a331d', back: '#80592f', side: '#aa814a', light: '#d0ac72', belly: '#efe0ba', iris: '#eab22e', warty: true, ears: false };
export const BULLFROG_FRONT: FrontLook = { dark: '#33461c', back: '#577428', side: '#86a03e', light: '#c3c872', belly: '#f2eccb', iris: '#d9a634', warty: false, ears: true };

export interface FrontPose {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  /** 0 .. 1 pupils turned in to the nose. */
  readonly cross?: number;
  /** 0 .. 1 cheeks full. */
  readonly cheeks?: number;
  /** -1 glum .. 1 smiling. */
  readonly smile?: number;
  /** 0 .. 1 the mouth pressed into a squirming line. */
  readonly squirm?: number;
  readonly look?: number;
  readonly lookY?: number;
  readonly blink?: number;
  /** 0 .. 1 a queasy green over the skin. */
  readonly green?: number;
  /** 0 .. 1 sweat beads on the brow. */
  readonly sweat?: number;
  readonly t: number;
  readonly boil: number;
  readonly headOnly?: boolean;
  /** Both hands meet in front of the chest (to hold `held`). */
  readonly hold?: number;
}

const headHalf = (c: number): Pt[] => [
  { x: 0, y: -80 }, { x: 38, y: -84 }, { x: 62, y: -102 }, { x: 80, y: -130 }, { x: 114, y: -144 }, { x: 148, y: -128 }, { x: 160, y: -92 }, { x: 174 + 8 * c, y: -50 },
  { x: 190 + 44 * c, y: 2 }, { x: 186 + 66 * c, y: 48 + 6 * c }, { x: 150 + 48 * c, y: 90 + 14 * c }, { x: 80 + 14 * c, y: 110 + 6 * c }, { x: 0, y: 116 },
];
const REST_HEAD = mirrored(headHalf(0));
const EYES: readonly Wart[] = [-114, 114].map((x) => ({ x, y: -98, r: 48 }));
const MOUTH_KEEP: readonly Wart[] = Array.from({ length: 13 }, (_, i) => ({ x: -168 + i * 28, y: 34, r: 17 }));
const HEAD_WARTS = scatterWarts(REST_HEAD, 120, 2.2, 10, 21, [...EYES, ...MOUTH_KEEP, { x: 0, y: -10, r: 26 }]).filter((w) => w.y < 22 || Math.abs(w.x) > 172);
const CHIN_DOTS = scatterWarts(REST_HEAD, 70, 1.4, 3.2, 31, [...EYES, ...MOUTH_KEEP]).filter((w) => w.y > 54);
const FLECKS = scatterWarts(REST_HEAD, 34, 4, 11, 51, [...EYES, ...MOUTH_KEEP]).filter((w) => w.y < 14);
const BODY = mirrored([{ x: 0, y: 40 }, { x: 110, y: 50 }, { x: 190, y: 96 }, { x: 214, y: 168 }, { x: 196, y: 232 }, { x: 120, y: 258 }, { x: 0, y: 262 }]);

function mouthLine(p: FrontPose): Pt[] {
  const [smile, squirm, c] = [p.smile ?? 0, p.squirm ?? 0, p.cheeks ?? 0];
  const half = 158 * (1 - 0.42 * squirm);
  return Array.from({ length: 41 }, (_, i) => {
    const u = i / 20 - 1;
    const wave = squirm * (9 * Math.sin(u * 13 + p.t * 9) + 4 * Math.sin(u * 23 - p.t * 13)) * (1 - u * u * 0.6);
    return { x: u * half, y: 32 - smile * 20 * u * u + smile * 6 + wave + 6 * c };
  });
}

function paintBody(ctx: CanvasRenderingContext2D, L: FrontLook, line: number, boil: number): void {
  // Folded thighs either side, then the pale belly.
  for (const s of [-1, 1]) {
    const thigh = smoothLoop([{ x: s * 130, y: 150 }, { x: s * 200, y: 122 }, { x: s * 262, y: 156 }, { x: s * 278, y: 214 }, { x: s * 240, y: 256 }, { x: s * 150, y: 262 }], 5);
    washed(ctx, thigh, [[0, L.back], [0.6, L.side], [1, L.light]], line, boil, () => {
      if (L.warty) for (const w of scatterWartsOnce(s)) paintWart(ctx, w, L.back, L.light, L.dark);
      else for (const w of scatterWartsOnce(s)) fillShape(ctx, oval(w.x, w.y, w.r * 1.5, w.r * 0.9, 0.3, 12), L.dark, 0.55);
      hatch(ctx, thigh, 0.8, 9, 0.25, 3, L.dark, 0.5, 1);
    });
    const foot = smoothLoop([{ x: s * 150, y: 250 }, { x: s * 210, y: 240 }, { x: s * 268, y: 256 }, { x: s * 292, y: 270 }, { x: s * 214, y: 272 }, { x: s * 146, y: 268 }], 5);
    washed(ctx, foot, [[0, L.side], [1, L.light]], line, boil);
  }
  washed(ctx, BODY, [[0, L.side], [0.35, L.belly], [0.85, L.belly], [1, mix(L.belly, L.dark, 0.25)]], line, boil, () => {
    const rng = seeded(88);
    for (let i = 0; i < 40; i++) dab(ctx, (rng() - 0.5) * 360, 130 + rng() * 120, 5 + rng() * 9, '110,84,46', 0.3);
    dab(ctx, 0, 116, 150, '40,24,8', 0.35);
    softLine(ctx, [{ x: -204, y: 120 }, { x: -200, y: 200 }], 30, L.side, 0.8, 4);
    softLine(ctx, [{ x: 204, y: 120 }, { x: 200, y: 200 }], 30, L.side, 0.8, 4);
  });
}

const thighWarts = new Map<number, Wart[]>();
function scatterWartsOnce(s: number): Wart[] {
  const have = thighWarts.get(s);
  if (have) return have;
  const made = scatterWarts(oval(s * 212, 192, 56, 56), 16, 3, 8, s > 0 ? 71 : 72);
  thighWarts.set(s, made);
  return made;
}

function paintArms(ctx: CanvasRenderingContext2D, L: FrontLook, hold: number, line: number, boil: number): void {
  for (const s of [-1, 1]) {
    const m = (a: Pt, b: Pt): Pt => ({ x: s * (a.x + (b.x - a.x) * hold), y: a.y + (b.y - a.y) * hold });
    const shoulder = m({ x: 138, y: 118 }, { x: 150, y: 124 });
    const elbow = m({ x: 156, y: 192 }, { x: 138, y: 202 });
    const wrist = m({ x: 110, y: 246 }, { x: 62, y: 182 });
    const w0 = 26;
    const arm = smoothLoop([
      { x: shoulder.x - s * w0, y: shoulder.y }, { x: shoulder.x + s * w0 * 0.8, y: shoulder.y + 4 }, { x: elbow.x + s * 24, y: elbow.y + 4 }, { x: wrist.x + s * 10, y: wrist.y + 15 },
      { x: wrist.x - s * 8, y: wrist.y + 6 }, { x: wrist.x - s * 4, y: wrist.y - 12 }, { x: elbow.x - s * 20, y: elbow.y - 14 },
    ], 5);
    for (let i = 0; i < 4; i++) {
      const a = hold > 0.5 ? (s > 0 ? Math.PI : 0) + s * (i - 1.5) * 0.42 : Math.PI / 2 + s * (0.95 - i * 0.55);
      const tip = { x: wrist.x + Math.cos(a) * 34, y: wrist.y + 6 + Math.sin(a) * (hold > 0.5 ? 30 : 18) };
      const f = cubic(wrist, { x: (wrist.x + tip.x) / 2, y: (wrist.y + tip.y) / 2 - 4 }, tip, tip, 6);
      softLine(ctx, f, 13, '#1b1a1f', 1, 1);
      softLine(ctx, f, 10, L.side, 1, 1);
      fillShape(ctx, oval(tip.x, tip.y, 6, 5.4, 0, 10), L.light);
    }
    washed(ctx, arm, [[0, L.back], [0.6, L.side], [1, L.light]], line, boil, () => hatch(ctx, arm, 1.1, 8, 0.25, 5, L.dark, 0.5, 1));
  }
}

function paintSkin(ctx: CanvasRenderingContext2D, L: FrontLook, p: FrontPose, head: readonly Pt[], line: number): void {
  const c = p.cheeks ?? 0;
  const green = p.green ?? 0;
  const g = ctx.createLinearGradient(0, -144, 0, 120);
  const tint = (col: string): string => col;
  g.addColorStop(0, tint(L.dark));
  g.addColorStop(0.2, tint(L.back));
  g.addColorStop(0.55, tint(L.side));
  g.addColorStop(0.67, tint(L.light));
  g.addColorStop(0.76, L.belly);
  g.addColorStop(1, mix(L.belly, L.dark, 0.18));
  ctx.fillStyle = g;
  ctx.fillRect(-290, -160, 580, 300);
  dab(ctx, 0, -30, 120, '255,226,170', 0.22);
  if (!L.warty) for (const w of FLECKS) fillShape(ctx, oval(w.x, w.y, w.r * 1.3, w.r * 0.8, w.x * 0.01, 14), L.dark, 0.42);
  const spread = (w: Wart): Wart => ({ ...w, x: w.x * (1 + 0.16 * c * Math.max(0, (w.y + 60) / 90)) });
  if (L.warty) {
    for (const w of HEAD_WARTS) paintWart(ctx, spread(w), w.r > 7.5 ? '#8a4a28' : L.back, w.r > 7.5 ? '#c98452' : L.light, L.dark);
    for (const s of [-1, 1]) {
      const gland = oval(s * (178 + 14 * c), -52, 15, 40, s * -0.42);
      washed(ctx, gland, [[0, '#c08c50'], [1, '#7a4e26']], line * 0.7, p.boil, () => dab(ctx, s * 176, -68, 16, '255,220,160', 0.5));
    }
  }
  for (const w of CHIN_DOTS) dab(ctx, spread(w).x, w.y, w.r * 2, '110,80,44', 0.4);
  // The full cheeks: a stretched shine and a flush on each.
  for (const s of [-1, 1]) {
    dab(ctx, s * (172 + 34 * c), 44, 40 + 50 * c, '226,96,70', 0.1 + 0.4 * c);
    dab(ctx, s * (178 + 40 * c), 14, 22 + 24 * c, '255,250,226', 0.15 + 0.45 * c);
  }
  hatch(ctx, head, -0.3, 8, 0.17, 14, L.dark, 0.55, 1);
  if (green > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = green * 0.55;
    ctx.fillStyle = '#a8e07a';
    ctx.fillRect(-290, -160, 580, 300);
    ctx.restore();
  }
  // Nostrils and the bridge between them.
  for (const s of [-1, 1]) {
    fillShape(ctx, oval(s * 20, -14, 5.5, 3.6, s * 0.5, 14), '#1a0f06', 0.9);
    dab(ctx, s * 20, -21, 8, '255,236,190', 0.35);
  }
}

function paintSweat(ctx: CanvasRenderingContext2D, p: FrontPose, line: number): void {
  const s = p.sweat ?? 0;
  if (s <= 0) return;
  [[-50, -62, 0], [44, -70, 0.35], [-196, -14, 0.6], [200, -24, 0.2]].forEach(([x, y, ph]) => {
    const u = (p.t * 0.7 + ph!) % 1;
    const r = 7 * s * Math.min(1, u * 4);
    const q = { x: x!, y: y! + u * 34 };
    const drop = smoothLoop([{ x: q.x, y: q.y - r * 1.9 }, { x: q.x + r * 0.9, y: q.y }, { x: q.x, y: q.y + r }, { x: q.x - r * 0.9, y: q.y }], 4);
    fillShape(ctx, drop, '#d6f2ff', 0.92);
    inkLine(ctx, drop, line * 0.6, 0.8, p.boil, true);
  });
}

/** The front view. `held` is painted in front of the chest, behind the fingers' tips. */
export function drawFront(ctx: CanvasRenderingContext2D, L: FrontLook, p: FrontPose, held?: () => void): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.k, p.k);
  const line = Math.max(1.6, Math.min(6, 1.4 + p.k * 1.1));
  const c = p.cheeks ?? 0;
  if (!p.headOnly) {
    shadow(ctx, 0, 264, 330, 34, 0.75);
    paintBody(ctx, L, line, p.boil);
  }
  const head = mirrored(headHalf(c));
  within(ctx, head, () => paintSkin(ctx, L, p, head, line));
  if (L.ears) {
    for (const s of [-1, 1]) washed(ctx, oval(s * 176, -34, 12, 26, s * -0.2), [[0, '#9a8a44'], [1, '#5c5224']], line * 0.7, p.boil);
  }
  inkLine(ctx, head, line, 0.92, p.boil, true);
  const m = mouthLine(p);
  softLine(ctx, m.map((q) => ({ x: q.x, y: q.y + 6 })), 12, mix(L.belly, '#ffffff', 0.4), 0.7, 3);
  inkLine(ctx, m, line * 1.35, 0.97, p.boil);
  for (const end of [m[0]!, m[m.length - 1]!]) {
    const s = Math.sign(end.x);
    inkLine(ctx, cubic({ x: end.x, y: end.y - 9 }, { x: end.x + s * 7, y: end.y - 4 }, { x: end.x + s * 7, y: end.y + 6 }, { x: end.x, y: end.y + 11 }, 8), line * 0.9, 0.85, p.boil);
  }
  for (const s of [-1, 1]) {
    const cross = p.cross ?? 0;
    const e = { x: s * 114, y: -98 };
    dab(ctx, e.x, e.y + 6, 56, '40,22,8', 0.4);
    goldenEye(ctx, e, 37, { look: (p.look ?? 0) * (1 - cross) - s * 1.15 * cross, lookY: (p.lookY ?? 0) * (1 - cross) + 0.75 * cross, shut: p.blink ?? 0, lid: L.back, iris: L.iris, wide: cross, line: line * 0.95, boil: p.boil });
  }
  paintSweat(ctx, p, line);
  if (!p.headOnly) {
    held?.();
    paintArms(ctx, L, p.hold ?? 0, line, p.boil);
  }
  ctx.restore();
}
