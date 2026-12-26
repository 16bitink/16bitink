import type { Pt } from '../../../../src/art/pen';
import { feather } from '../../pigeons/art/feather';
import { fillShape, inkLine, unitPx, within } from '../../pelican/art/ink';
import { columnWash, dab, edgeAt, mix, smoothLoop, softLine, type Stops, taper } from '../../seal/art/paint';
import { clamp01, plumage } from './brushes';
import { paintWing, shaded } from './wing';

/**
 * The Japanese white-eye (Zosterops japonicus), a warbler-sized songbird:
 * olive-green above, a clear yellow throat, brownish-white flanks and belly,
 * a crisp white ring round a dark eye, a slim dark pointed bill, slate legs.
 * Own units: facing +x, feet at y = 74, bill tip near (122, -60), tail tip
 * near (-150, 44): about 270 long.
 */

export interface WhiteEyePose {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly face: 1 | -1;
  readonly rot?: number;
  /** Bill open, 0 .. 1. */
  readonly gape?: number;
  /** Head turned down (+) or up (-), radians. */
  readonly nod?: number;
  readonly blink?: number;
  /** A lump going down the throat, 0 .. 1 (0 and 1 = none). */
  readonly gulp?: number;
  /** Null: perched with wings folded; otherwise the wingbeat, -1 down .. 1 up. */
  readonly beat?: number | null;
  /** Held in the bill (drawn at the bill's tip, in own units). */
  readonly holding?: (ctx: CanvasRenderingContext2D) => void;
}

const OLIVE = '#8fa531';
const OLIVE_LIT = '#b9c94c';
const OLIVE_DARK = '#5c7026';
const YELLOW = '#f6d73c';
const BUFF = '#e2d2b4';
const WHITE = '#f8f3e4';

const BODY_TOP: readonly Pt[] = [{ x: 74, y: -52 }, { x: 52, y: -72 }, { x: 24, y: -70 }, { x: -4, y: -52 }, { x: -36, y: -30 }, { x: -64, y: -10 }, { x: -88, y: 10 }];
const BODY_LOW: readonly Pt[] = [{ x: -88, y: 16 }, { x: -62, y: 32 }, { x: -30, y: 48 }, { x: 6, y: 54 }, { x: 38, y: 46 }, { x: 62, y: 24 }, { x: 76, y: -6 }, { x: 82, y: -34 }];
const BODY = smoothLoop([...BODY_TOP, ...BODY_LOW], 6);
const WING = smoothLoop([{ x: 46, y: -32 }, { x: 30, y: -42 }, { x: 0, y: -32 }, { x: -40, y: -8 }, { x: -84, y: 16 }, { x: -108, y: 28 }, { x: -78, y: 30 }, { x: -40, y: 27 }, { x: 4, y: 20 }, { x: 36, y: 2 }], 6);
const HEAD_AT: Pt = { x: 58, y: -56 };
const HEAD = smoothLoop([{ x: 44, y: -4 }, { x: 40, y: -22 }, { x: 24, y: -37 }, { x: 2, y: -41 }, { x: -20, y: -34 }, { x: -36, y: -16 }, { x: -38, y: 6 }, { x: -26, y: 26 }, { x: -2, y: 36 }, { x: 22, y: 30 }, { x: 38, y: 14 }], 6);
const EYE: Pt = { x: 17, y: -10 };
export const BILL_TIP: Pt = { x: 64 + HEAD_AT.x, y: 1 + HEAD_AT.y };

const topY = (x: number): number => edgeAt(BODY_TOP, x);
const lowY = (x: number): number => edgeAt(BODY_LOW, x);

function bodyStops(x: number): Stops {
  const front = clamp01((x - 18) / 40);
  return [[0, OLIVE_LIT], [0.16, OLIVE], [0.36, mix(OLIVE, YELLOW, front)], [0.6, mix(BUFF, YELLOW, front)], [0.8, mix(WHITE, '#f3dc7a', front * 0.7)], [1, mix('#cdb894', '#d9b95a', front)]];
}

function paintTail(ctx: CanvasRenderingContext2D, px: number, fan: number): void {
  for (let i = 0; i < 6; i++) {
    const v = i / 5 - 0.5;
    const a = Math.PI - 0.36 + v * (0.12 + 0.5 * fan);
    feather(ctx, { x: -72, y: 10 }, { x: -72 + Math.cos(a) * 78, y: 10 + Math.sin(a) * 78 }, 14, [[0, OLIVE], [0.5, '#6f7d34'], [1, '#474b2a']], px);
  }
}

function paintLegs(ctx: CanvasRenderingContext2D, boil: number, tucked: boolean): void {
  if (tucked) {
    for (const x of [-22, -8]) taper(ctx, [{ x, y: 42 }, { x: x - 22, y: 54 }, { x: x - 34, y: 53 }], 6, 3, '#6d7480', 1);
    return;
  }
  for (const x of [-6, 22]) {
    const foot = { x: x + 4, y: 74 };
    taper(ctx, [{ x, y: 44 }, { x: x - 3, y: 58 }, foot], 7, 5, '#7b8390', 1);
    softLine(ctx, [{ x: x - 1, y: 48 }, { x: x - 2, y: 60 }, foot], 2, '#c3cad3', 0.7, 2);
    for (const [dx, dy] of [[15, 3], [11, 8], [-11, 6]] as const) {
      const tip = { x: foot.x + dx, y: foot.y + dy };
      taper(ctx, [foot, { x: foot.x + dx * 0.55, y: foot.y - 2 }, tip], 5, 2.5, '#7b8390', 1);
      inkLine(ctx, [foot, { x: foot.x + dx * 0.55, y: foot.y - 3 }, tip], 1.1, 0.6, boil);
    }
  }
}

function paintFolded(ctx: CanvasRenderingContext2D, px: number, boil: number): void {
  for (let i = 0; i < 7; i++) {
    const tip = { x: -112 + i * 11, y: 30 + (i % 2) };
    feather(ctx, { x: 6 - i * 3, y: -8 + i * 2 }, tip, 15, [[0, OLIVE], [0.45, '#6b7a2e'], [1, '#3c3f26']], px);
    softLine(ctx, [{ x: 0 - i * 3, y: -12 + i * 2 }, { x: (tip.x - 4) / 2, y: 8 + i }, { x: tip.x + 6, y: tip.y - 3 }], 1.8, '#d4e06a', 0.8, 1);
  }
  const g = ctx.createLinearGradient(20, -44, -20, 24);
  g.addColorStop(0, OLIVE_LIT);
  g.addColorStop(0.55, OLIVE);
  g.addColorStop(1, 'rgba(110,128,48,0)');
  fillShape(ctx, WING, g);
  within(ctx, WING, () => {
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 8; i++) {
        const p = { x: 36 - i * 13 - row * 5, y: -34 + row * 11 + i * 6.2 };
        feather(ctx, p, { x: p.x - 19, y: p.y + 9 }, 12, [[0, OLIVE], [0.75, OLIVE_LIT], [1, OLIVE_DARK]], px);
      }
    }
  });
  plumage(ctx, WING, () => 2.7, { dark: OLIVE_DARK, light: '#dbe77e', n: 90, len: 9, w: 1.4, seed: 21 });
  inkLine(ctx, WING.slice(0, 40), 1.6, 0.55, boil);
}

function paintBill(ctx: CanvasRenderingContext2D, gape: number, boil: number): void {
  const half = (s: 1 | -1): Pt[] => (s < 0
    ? [{ x: 34, y: -6 }, { x: 48, y: -6 }, { x: 65, y: 2 }, { x: 50, y: 2 }, { x: 34, y: 3 }]
    : [{ x: 34, y: 2 }, { x: 50, y: 2 }, { x: 63, y: 3 }, { x: 48, y: 8 }, { x: 34, y: 9 }]);
  const turned = (pts: readonly Pt[], a: number): Pt[] => pts.map((p) => ({ x: 34 + (p.x - 34) * Math.cos(a) - (p.y - 2) * Math.sin(a), y: 2 + (p.x - 34) * Math.sin(a) + (p.y - 2) * Math.cos(a) }));
  if (gape > 0.02) fillShape(ctx, [{ x: 34, y: 2 }, turned(half(-1), -0.32 * gape)[2]!, turned(half(1), 0.34 * gape)[2]!], '#c4545a');
  for (const [s, a, c] of [[1, 0.34 * gape, '#77808c'], [-1, -0.32 * gape, '#4a505a']] as const) {
    const shape = turned(half(s), a);
    fillShape(ctx, shape, c);
    if (s < 0) softLine(ctx, [shape[0]!, shape[1]!, shape[2]!].map((p) => ({ x: p.x, y: p.y + 2.5 })), 2, '#b7c0cb', 0.8, 2);
    inkLine(ctx, shape, 1.7, 0.85, boil, true);
  }
}

function paintEye(ctx: CanvasRenderingContext2D, blink: number): void {
  // The black lore from the bill to the eye, then the white ring in small feathers.
  softLine(ctx, [{ x: 41, y: -3 }, { x: 34, y: -5 }, { x: 28, y: -7 }], 7, '#2c2d1c', 0.9, 3);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(EYE.x, EYE.y, 15, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    softLine(ctx, [{ x: EYE.x + Math.cos(a) * 11, y: EYE.y + Math.sin(a) * 11 }, { x: EYE.x + Math.cos(a + 0.12) * 16, y: EYE.y + Math.sin(a + 0.12) * 16 }], 1, i % 3 ? '#ffffff' : '#9da08a', 0.9, 1);
  }
  const g = ctx.createRadialGradient(EYE.x + 2, EYE.y + 3, 1, EYE.x, EYE.y, 10);
  g.addColorStop(0, '#6b3f1e');
  g.addColorStop(0.55, '#2e180c');
  g.addColorStop(1, '#0c0806');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(EYE.x, EYE.y, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(EYE.x + 3.4, EYE.y - 4, 2.9, 0, Math.PI * 2);
  ctx.arc(EYE.x - 3.4, EYE.y + 3.8, 1.2, 0, Math.PI * 2);
  ctx.fill();
  if (blink > 0.05) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(EYE.x, EYE.y, 10.6, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#c9d07a';
    ctx.fillRect(EYE.x - 12, EYE.y - 12, 24, 24 * blink);
    ctx.restore();
  }
}

function paintHead(ctx: CanvasRenderingContext2D, p: WhiteEyePose, boil: number): void {
  paintBill(ctx, p.gape ?? 0, boil);
  const g = ctx.createLinearGradient(-10, -40, 8, 36);
  g.addColorStop(0, OLIVE_LIT);
  g.addColorStop(0.24, OLIVE);
  g.addColorStop(0.5, '#b0b834');
  g.addColorStop(0.68, YELLOW);
  g.addColorStop(0.86, YELLOW);
  g.addColorStop(1, 'rgba(246,215,60,0.25)');
  // The back of the head melts into the nape.
  fillShape(ctx, HEAD, g);
  within(ctx, HEAD, () => {
    dab(ctx, 2, -32, 24, '236,246,150', 0.45);
  });
  plumage(ctx, HEAD, (q) => (q.y > 6 ? 2.3 : 2.95), { dark: OLIVE_DARK, light: '#f3f2a0', n: 150, len: 9, w: 1.5, seed: 8 });
  paintEye(ctx, p.blink ?? 0);
  inkLine(ctx, HEAD.slice(0, 25), 2.4, 0.85, boil);
  inkLine(ctx, HEAD.slice(60), 2.2, 0.8, boil);
}

export function drawWhiteEye(ctx: CanvasRenderingContext2D, p: WhiteEyePose, boil: number): void {
  const beat = p.beat ?? null;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.face * p.k, p.k);
  ctx.rotate(p.rot ?? 0);
  const px = unitPx(ctx);
  const primary: Stops = [[0, OLIVE], [0.4, '#7c8b38'], [1, '#3c3f26']];
  const secondary: Stops = [[0, OLIVE_LIT], [0.6, OLIVE], [1, '#565f2b']];
  const wing = { span: 210, chord: 66, covert: OLIVE_LIT, covertTip: OLIVE_DARK, px };
  if (beat !== null) paintWing(ctx, { ...wing, root: { x: 34, y: -36 }, lift: beat * 0.92, primary: shaded(primary, '#26301a', 0.35), secondary: shaded(secondary, '#26301a', 0.35), covert: OLIVE });
  paintTail(ctx, px, beat === null ? 0.1 : 0.8);
  paintLegs(ctx, boil, beat !== null);
  within(ctx, BODY, () => {
    columnWash(ctx, -96, 92, 3, topY, lowY, bodyStops, 30);
    dab(ctx, 0, 60, 52, '120,92,54', 0.38);
    dab(ctx, 44, 8, 34, '255,250,214', 0.4);
  });
  plumage(ctx, BODY, (q) => (q.y < -10 ? 2.75 : 2.4), { dark: '#8a7746', light: '#fffbe6', n: 260, len: 11, w: 1.6, seed: 3, alpha: 0.32 });
  const gulp = p.gulp ?? 0;
  if (gulp > 0 && gulp < 1) {
    const at = { x: 70 - 12 * gulp, y: -22 + 40 * gulp };
    dab(ctx, at.x, at.y, 22, '255,246,170', 0.95);
    inkLine(ctx, Array.from({ length: 9 }, (_, i) => ({ x: at.x + 18 * Math.cos(-1.1 + i * 0.28), y: at.y + 18 * Math.sin(-1.1 + i * 0.28) })), 2.2, 0.8, boil);
  }
  inkLine(ctx, BODY, 2.4, 0.85, boil, true);
  if (beat === null) paintFolded(ctx, px, boil);
  ctx.save();
  ctx.translate(HEAD_AT.x, HEAD_AT.y);
  ctx.rotate(p.nod ?? 0);
  // Covers the ink where the neck joins.
  within(ctx, smoothLoop([{ x: 30, y: 6 }, { x: 0, y: -10 }, { x: -34, y: -12 }, { x: -30, y: 20 }, { x: -8, y: 50 }, { x: 18, y: 50 }], 5), () => {
    const g = ctx.createLinearGradient(-30, -10, 10, 48);
    g.addColorStop(0, OLIVE);
    g.addColorStop(0.42, '#a8b133');
    g.addColorStop(0.6, YELLOW);
    g.addColorStop(1, 'rgba(246,215,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-60, -30, 110, 100);
  });
  paintHead(ctx, p, boil);
  if (p.holding) {
    ctx.save();
    ctx.translate(BILL_TIP.x - HEAD_AT.x, BILL_TIP.y - HEAD_AT.y);
    p.holding(ctx);
    ctx.restore();
  }
  ctx.restore();
  if (beat !== null) paintWing(ctx, { ...wing, root: { x: 22, y: -32 }, lift: beat, primary, secondary });
  ctx.restore();
}
