import type { Pt } from '../../../../src/art/pen';
import { feather } from '../../pigeons/art/feather';
import { band, cubic, fillShape, inkLine, seeded, unitPx, within } from '../../pelican/art/ink';
import { columnWash, dab, edgeAt, smoothLoop, softLine, type Stops, taper } from '../../seal/art/paint';
import { plumage } from './brushes';
import { paintWing, shaded } from './wing';

/**
 * The mallard (Anas platyrhynchos). The drake: glossy green head, thin white
 * collar, chestnut breast, pale grey flanks, black stern with curled feathers,
 * yellow bill, orange feet. The hen: mottled brown, orange and brown bill, a
 * dark line through the eye. Both have the blue wing patch edged in white.
 * Own units: facing +x, afloat with the waterline at y = 0, about 260 long.
 */

export interface MallardPose {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly face: 1 | -1;
  readonly sex: 'drake' | 'hen';
  readonly rot?: number;
  /** The head's middle, own units (default: up and alert). */
  readonly head?: Pt;
  /** The head's tilt, radians, + down. */
  readonly headRot?: number;
  readonly gape?: number;
  readonly blink?: number;
  /** The wingbeat, -1 .. 1, or null with wings folded. */
  readonly beat?: number | null;
  /** Orange feet: how far they paddle, 0 hidden. */
  readonly feet?: number;
}

export const HEAD_UP: Pt = { x: 98, y: -122 };
export const HEAD_FLY: Pt = { x: 176, y: -56 };

interface Coat { readonly stops: (x: number) => Stops; readonly neck: readonly string[]; readonly dark: string; readonly light: string; readonly covert: string; readonly covertTip: string }

const TOP: readonly Pt[] = [{ x: 104, y: -34 }, { x: 88, y: -62 }, { x: 58, y: -72 }, { x: 14, y: -76 }, { x: -36, y: -76 }, { x: -84, y: -66 }, { x: -126, y: -62 }, { x: -150, y: -66 }];
const LOW: readonly Pt[] = [{ x: -148, y: -58 }, { x: -122, y: -40 }, { x: -96, y: -14 }, { x: -58, y: 10 }, { x: -6, y: 18 }, { x: 48, y: 14 }, { x: 88, y: -4 }];
const BODY = smoothLoop([...TOP, ...LOW], 6);
const FOLD = smoothLoop([{ x: 52, y: -58 }, { x: 20, y: -72 }, { x: -34, y: -74 }, { x: -92, y: -64 }, { x: -132, y: -64 }, { x: -98, y: -44 }, { x: -48, y: -30 }, { x: 6, y: -26 }, { x: 44, y: -36 }], 6);
const HEAD = smoothLoop([{ x: 30, y: 2 }, { x: 29, y: -13 }, { x: 15, y: -28 }, { x: -6, y: -31 }, { x: -24, y: -20 }, { x: -30, y: 0 }, { x: -24, y: 18 }, { x: -4, y: 25 }, { x: 18, y: 20 }], 6);
const BILL_TOP: readonly Pt[] = [{ x: 24, y: -12 }, { x: 38, y: -5 }, { x: 56, y: 3 }, { x: 74, y: 5 }, { x: 78, y: 10 }, { x: 70, y: 13 }, { x: 46, y: 12 }, { x: 26, y: 11 }];
const BILL_LOW: readonly Pt[] = [{ x: 26, y: 10 }, { x: 46, y: 12 }, { x: 72, y: 12 }, { x: 66, y: 17 }, { x: 42, y: 18 }, { x: 24, y: 15 }];

const DRAKE: Coat = {
  stops: (x) => {
    if (x > 52) return [[0, '#8a4a30'], [0.4, '#7a3a26'], [1, '#54261a']];
    if (x < -100) return [[0, '#e9e7e0'], [0.45, '#f7f5ee'], [0.6, '#23242a'], [1, '#111216']];
    if (x < -74) return [[0, '#2b2d33'], [1, '#121317']];
    return [[0, '#8f8478'], [0.3, '#a9a196'], [0.55, '#d6d3cb'], [0.8, '#efece4'], [1, '#aca79e']];
  },
  neck: ['#7a3a26', '#7a3a26', '#f7f5ee', '#0f5a3c', '#157a4c'], dark: '#5f5a55', light: '#ffffff', covert: '#9a9187', covertTip: '#6f675f',
};
const HEN: Coat = {
  stops: (x) => [[0, '#7c5a36'], [0.35, '#a27a4a'], [0.7, '#cfa871'], [1, x > 40 ? '#a87845' : '#8b6740']],
  neck: ['#b08552', '#b98f5c', '#c49c68', '#c6a273', '#b99262'], dark: '#3f2a18', light: '#f0d9ae', covert: '#a27c4d', covertTip: '#4c3520',
};

const PATCH: Stops = [[0, '#a39a90'], [0.4, '#a39a90'], [0.46, '#ffffff'], [0.52, '#14161c'], [0.57, '#2743b8'], [0.8, '#3f6be0'], [0.87, '#14161c'], [0.92, '#ffffff'], [1, '#ffffff']];
const LONG: Stops = [[0, '#968d82'], [0.6, '#6d655d'], [1, '#3e3934']];

function paintTail(ctx: CanvasRenderingContext2D, drake: boolean, px: number, fan: number): void {
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + 0.06 - (i / 5 - 0.45) * (0.34 + 0.6 * fan);
    feather(ctx, { x: -112, y: -54 }, { x: -112 + Math.cos(a) * 66, y: -54 + Math.sin(a) * 66 }, 16, drake ? [[0, '#d8d4ca'], [1, '#faf8f2']] : [[0, '#a27a4a'], [0.7, '#e2c69a'], [1, '#6a4a2a']], px);
  }
  if (!drake) return;
  for (const r of [16, 12]) {
    const c = Array.from({ length: 12 }, (_, i) => ({ x: -112 - Math.sin(i * 0.36) * r * 0.9, y: -66 - r + Math.cos(i * 0.36) * r }));
    taper(ctx, c, 8, 2, '#15171b', 1);
  }
}

function paintBody(ctx: CanvasRenderingContext2D, coat: Coat, drake: boolean, boil: number): void {
  within(ctx, BODY, () => {
    columnWash(ctx, -154, 106, 3, (x) => edgeAt(TOP, x), (x) => edgeAt(LOW, x), coat.stops, 30);
    if (drake) softLine(ctx, [{ x: 54, y: -72 }, { x: 60, y: -30 }, { x: 48, y: 18 }], 16, '#c9b8a8', 0.6, 4);
    dab(ctx, 0, 34, 74, '60,48,40', 0.35);
    dab(ctx, 84, -40, 30, '255,214,170', 0.28);
  });
  if (drake) {
    // Fine grey pencilling on the flank.
    plumage(ctx, BODY.filter((q) => q.x < 50 && q.x > -72), () => 1.35, { dark: coat.dark, light: coat.light, n: 420, len: 9, w: 1.1, seed: 4, alpha: 0.4 });
  } else {
    within(ctx, BODY, () => {
      const rng = seeded(31);
      for (let row = 0; row < 8; row++) {
        for (let i = 0; i < 16; i++) {
          const q = { x: 98 - i * 16 - (row % 2) * 8 + (rng() - 0.5) * 9, y: -68 + row * 12 + (rng() - 0.5) * 8 };
          softLine(ctx, [{ x: q.x + 5, y: q.y - 5 }, { x: q.x - 6, y: q.y }, { x: q.x + 4, y: q.y + 5 }], 4.6, coat.dark, 0.62, 2);
          softLine(ctx, [{ x: q.x + 7, y: q.y - 6 }, { x: q.x - 9, y: q.y }, { x: q.x + 6, y: q.y + 7 }], 1.4, coat.light, 0.7, 1);
        }
      }
    });
  }
  inkLine(ctx, BODY, 2.4, 0.88, boil, true);
}

function paintFold(ctx: CanvasRenderingContext2D, coat: Coat, px: number, boil: number): void {
  for (let i = 0; i < 6; i++) feather(ctx, { x: -30, y: -50 + i * 2 }, { x: -140 + i * 12, y: -64 + i * 4 }, 14, LONG, px);
  for (let i = 0; i < 6; i++) feather(ctx, { x: 6 - i * 8, y: -44 + i }, { x: -58 - i * 7, y: -27 - i * 4 }, 17, PATCH, px);
  within(ctx, FOLD, () => {
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 9; i++) {
        const p = { x: 56 - i * 17 - row * 5, y: -76 + row * 9 + i * 0.8 };
        feather(ctx, p, { x: p.x - 30, y: p.y + 7 }, 15, [[0, coat.covert], [0.7, coat.covert], [1, coat.covertTip]], px);
      }
    }
  });
  inkLine(ctx, FOLD.slice(0, 26), 1.7, 0.6, boil);
}

function paintNeck(ctx: CanvasRenderingContext2D, coat: Coat, head: Pt, headRot: number, drake: boolean, boil: number): void {
  const root = { x: 72, y: -44 };
  const back = { x: head.x - Math.cos(headRot) * 10, y: head.y - Math.sin(headRot) * 10 + 4 };
  const d = Math.hypot(back.x - root.x, back.y - root.y);
  const line = cubic(root, { x: root.x + 20, y: root.y - d * 0.28 }, { x: back.x - (back.x - root.x) * 0.3 - 6, y: back.y - (back.y - root.y) * 0.3 }, back, 20);
  const b = band(line, 60, 42);
  const g = ctx.createLinearGradient(root.x, root.y, back.x, back.y);
  const stops = drake ? [0.1, 0.42, 0.47, 0.57, 0.62] : [0, 0.25, 0.5, 0.75, 1];
  g.addColorStop(0, coat.neck[0]!);
  if (drake) {
    g.addColorStop(0.42, coat.neck[1]!);
    g.addColorStop(0.44, coat.neck[2]!);
    g.addColorStop(0.53, coat.neck[2]!);
    g.addColorStop(0.55, coat.neck[3]!);
    g.addColorStop(1, coat.neck[4]!);
  } else stops.forEach((s, i) => g.addColorStop(s, coat.neck[i]!));
  fillShape(ctx, b.shape, g);
  within(ctx, b.shape, () => {
    softLine(ctx, b.right.map((p) => ({ x: p.x, y: p.y })), 22, drake ? '#061d18' : '#5a3d22', 0.45, 5);
    softLine(ctx, line.map((p) => ({ x: p.x - 3, y: p.y })), 12, drake ? '#6fe0a0' : '#f3dcb4', 0.26, 4);
  });
  const a = Math.atan2(back.y - root.y, back.x - root.x);
  plumage(ctx, b.shape, () => a + Math.PI, { dark: drake ? '#1c1a16' : coat.dark, light: drake ? '#8fe8b8' : coat.light, n: 90, len: 8, w: 1.3, seed: 14, alpha: 0.3 });
  inkLine(ctx, b.left.slice(3), 2.2, 0.85, boil);
  inkLine(ctx, b.right.slice(3), 2.2, 0.85, boil);
}

function paintBill(ctx: CanvasRenderingContext2D, drake: boolean, gape: number, boil: number): void {
  const [lit, deep] = drake ? ['#f7dc52', '#c9a01e'] : ['#ef9a42', '#a65a1e'];
  ctx.save();
  ctx.translate(26, 11);
  ctx.rotate(0.3 * gape);
  ctx.translate(-26, -11);
  fillShape(ctx, BILL_LOW, deep);
  inkLine(ctx, BILL_LOW, 1.6, 0.85, boil, true);
  ctx.restore();
  const g = ctx.createLinearGradient(30, -10, 34, 16);
  g.addColorStop(0, lit);
  g.addColorStop(1, deep);
  const top = smoothLoop(BILL_TOP, 4);
  fillShape(ctx, top, g);
  if (!drake) within(ctx, top, () => dab(ctx, 48, 0, 20, '60,34,18', 0.75));
  softLine(ctx, [{ x: 32, y: -3 }, { x: 50, y: 4 }, { x: 68, y: 7 }], 4, '#fff8d0', 0.6, 3);
  taper(ctx, [{ x: 71, y: 5 }, { x: 78, y: 11 }], 5, 3, '#1f1b18', 0.95);
  taper(ctx, [{ x: 36, y: -1 }, { x: 43, y: 2 }], 3.4, 2, '#3a2a14', 0.9);
  softLine(ctx, [{ x: 26, y: 9 }, { x: 46, y: 12 }, { x: 62, y: 11 }], 1.4, '#3a2a14', 0.8, 1);
  inkLine(ctx, top, 1.9, 0.88, boil, true);
}

function paintHead(ctx: CanvasRenderingContext2D, drake: boolean, gape: number, blink: number, boil: number): void {
  paintBill(ctx, drake, gape, boil);
  const g = ctx.createLinearGradient(-6, -32, 10, 26);
  const tones = drake ? ['#2f9d63', '#157a4c', '#0c5238', '#093428'] : ['#7a5631', '#c19a66', '#d8b885', '#b48b58'];
  tones.forEach((c, i) => g.addColorStop(i / 3, c));
  fillShape(ctx, HEAD, g);
  within(ctx, HEAD, () => {
    if (drake) {
      dab(ctx, -4, -18, 20, '150,255,176', 0.5);
      dab(ctx, -14, 6, 18, '74,70,190', 0.42);
    } else {
      softLine(ctx, [{ x: 32, y: -4 }, { x: 8, y: -8 }, { x: -30, y: -4 }], 7, '#3b2615', 0.8, 3);
      dab(ctx, 4, 14, 16, '255,232,190', 0.5);
    }
  });
  plumage(ctx, HEAD, () => 2.95, { dark: drake ? '#04261b' : '#4a3019', light: drake ? '#a6f7c4' : '#f6e2bd', n: 130, len: 8, w: 1.3, seed: 6, alpha: 0.34 });
  ctx.fillStyle = drake ? '#062018' : '#2c1c10';
  ctx.beginPath();
  ctx.arc(8, -9, 8, 0, Math.PI * 2);
  ctx.fill();
  const iris = ctx.createRadialGradient(8, -8, 1, 8, -9, 6.6);
  iris.addColorStop(0, '#8a5a2a');
  iris.addColorStop(0.6, '#4a2a12');
  iris.addColorStop(1, '#170c06');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(8, -9, 6.4, 0, Math.PI * 2);
  ctx.fill();
  if (blink > 0.05) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(8, -9, 7, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = drake ? '#2b8a5a' : '#c9a673';
    ctx.fillRect(0, -17, 16, 16 * blink);
    ctx.restore();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(10.4, -11.8, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  inkLine(ctx, HEAD.slice(0, 32), 2.2, 0.88, boil);
  inkLine(ctx, HEAD.slice(44), 2, 0.8, boil);
}

function foot(ctx: CanvasRenderingContext2D, hip: Pt, a: number, boil: number): void {
  const ankle = { x: hip.x + Math.cos(a) * 34, y: hip.y + Math.sin(a) * 34 };
  taper(ctx, [hip, ankle], 9, 7, '#e0701f', 1);
  const web = [ankle, ...[-0.55, -0.2, 0.18, 0.5].map((v) => ({ x: ankle.x + Math.cos(a - 0.5 + v) * 34, y: ankle.y + Math.sin(a - 0.5 + v) * 34 }))];
  fillShape(ctx, web, '#f48a34');
  for (const w of web.slice(1)) inkLine(ctx, [ankle, w], 1.5, 0.6, boil);
  inkLine(ctx, web, 1.8, 0.85, boil, true);
}

export function drawMallard(ctx: CanvasRenderingContext2D, p: MallardPose, boil: number): void {
  const drake = p.sex === 'drake';
  const coat = drake ? DRAKE : HEN;
  const beat = p.beat ?? null;
  const head = p.head ?? (beat === null ? HEAD_UP : HEAD_FLY);
  const headRot = p.headRot ?? 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.face * p.k, p.k);
  ctx.rotate(p.rot ?? 0);
  const px = unitPx(ctx);
  const wing = { span: 262, chord: 78, px, primary: LONG, secondary: PATCH, covert: coat.covert, covertTip: coat.covertTip };
  if (beat !== null) paintWing(ctx, { ...wing, root: { x: 48, y: -58 }, lift: beat * 0.92, primary: shaded(LONG, '#2a2622', 0.35), secondary: shaded(PATCH, '#2a2622', 0.35) });
  const feet = p.feet ?? 0;
  if (feet) {
    foot(ctx, { x: -34, y: 10 }, 1.9 + 0.5 * feet, boil);
    foot(ctx, { x: -10, y: 12 }, 1.9 - 0.5 * feet, boil);
  }
  paintTail(ctx, drake, px, beat === null ? 0 : 0.6);
  if (beat !== null) for (const x of [-60, -48]) taper(ctx, [{ x, y: -10 }, { x: x - 40, y: -22 }, { x: x - 74, y: -26 }], 8, 12, '#ee7f2b', 1);
  paintBody(ctx, coat, drake, boil);
  if (beat === null) paintFold(ctx, coat, px, boil);
  paintNeck(ctx, coat, head, headRot, drake, boil);
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(headRot);
  paintHead(ctx, drake, p.gape ?? 0, p.blink ?? 0, boil);
  ctx.restore();
  if (beat !== null) paintWing(ctx, { ...wing, root: { x: 36, y: -54 }, lift: beat });
  ctx.restore();
}

/** The whole outline as filled shapes, for a duck as a dark cut-out (own units). */
export function mallardShadow(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient): void {
  const neck = band(cubic({ x: 72, y: -44 }, { x: 92, y: -72 }, { x: 78, y: -98 }, { x: 90, y: -118 }, 14), 62, 44).shape;
  const at = (s: readonly Pt[]): Pt[] => s.map((q) => ({ x: q.x + HEAD_UP.x, y: q.y + HEAD_UP.y }));
  for (const s of [BODY, neck, at(HEAD), at(BILL_TOP), at(BILL_LOW)]) fillShape(ctx, s, fill);
}
