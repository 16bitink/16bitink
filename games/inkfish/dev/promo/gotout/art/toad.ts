import type { Pt } from '../../../../src/art/pen';
import { cubic, fillShape, inkLine, seeded, unitPx, within } from '../../pelican/art/ink';
import { columnWash, dab, edgeAt, mix, smoothLoop, softLine, taper, turn } from '../../seal/art/paint';
import { hatch, oval, paintWart, scatterWarts, shadow, washed, type Wart } from './wash';

/**
 * The Japanese common toad (Bufo japonicus) in profile, facing +x: a squat,
 * round, dry-skinned body on short legs, ochre-brown with rows of warts, a
 * long swollen gland behind the eye, a dark-and-pale band down the side, a
 * cream mottled belly, and a golden eye with a level pupil. NOT a frog: no
 * long folded jumping legs, a blunt snout, everything lumpy.
 *
 * Own units: the ground at y = 0; the snout at (152, -96); the back's top
 * at about y -146; the rump at x -124. The mouth opens on a hinge at (50, -90).
 */

export interface ToadPose {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly face: 1 | -1;
  readonly gape?: number;
  /** The tongue's tip in own units. */
  readonly tongue?: Pt;
  readonly press?: number;
  readonly look?: number;
  readonly blink?: number;
  /** 0 .. 1 a lump going down the throat. */
  readonly gulp?: number;
  /** Breathing: the throat in and out, -1 .. 1. */
  readonly breath?: number;
  /** Seconds, for nothing but the pen's boil. */
  readonly boil?: number;
}

export const TOAD_MOUTH: Pt = { x: 128, y: -78 };
const HINGE: Pt = { x: 50, y: -90 };
const EYE: Pt = { x: 101, y: -133 };
const C = { dark: '#4a331d', back: '#7a5630', side: '#a47c48', light: '#c9a56c', belly: '#ecdcb6', lip: '#d2b27c', wart: '#8f6636', wartLit: '#d2a566', red: '#8a4a28', iris: '#eab22e' } as const;

const TOP: readonly Pt[] = [
  { x: 152, y: -96 }, { x: 151, y: -106 }, { x: 144, y: -117 }, { x: 132, y: -126 }, { x: 124, y: -136 }, { x: 114, y: -148 }, { x: 101, y: -152 }, { x: 88, y: -147 }, { x: 78, y: -140 },
  { x: 58, y: -145 }, { x: 30, y: -148 }, { x: -4, y: -146 }, { x: -40, y: -139 }, { x: -74, y: -123 }, { x: -102, y: -96 }, { x: -119, y: -64 }, { x: -124, y: -36 }, { x: -114, y: -14 },
];
const UNDER: readonly Pt[] = [{ x: -114, y: -14 }, { x: -76, y: -4 }, { x: -22, y: -3 }, { x: 18, y: -14 }, { x: 38, y: -36 }, { x: 44, y: -66 }];
const MOUTH: readonly Pt[] = [{ x: 152, y: -96 }, { x: 140, y: -90 }, { x: 118, y: -86 }, { x: 92, y: -86 }, { x: 70, y: -89 }, HINGE];
const THROAT: readonly Pt[] = [{ x: 44, y: -44 }, { x: 72, y: -48 }, { x: 104, y: -58 }, { x: 130, y: -72 }, { x: 146, y: -86 }];
const UPPER_RAW: readonly Pt[] = [...TOP, ...UNDER.slice(1), ...[...MOUTH].reverse().slice(0, -1)];
const LOWER_RAW: readonly Pt[] = [...MOUTH, { x: 40, y: -74 }, { x: 36, y: -54 }, ...THROAT];
const UPPER = smoothLoop(UPPER_RAW, 4);
const LOWER = smoothLoop(LOWER_RAW, 4);
const UNDER_ALL: readonly Pt[] = [...UNDER, ...[...MOUTH].reverse()];
const GLAND = smoothLoop([{ x: 76, y: -134 }, { x: 52, y: -140 }, { x: 22, y: -138 }, { x: 4, y: -128 }, { x: 10, y: -117 }, { x: 38, y: -114 }, { x: 68, y: -120 }], 5);
const THIGH = smoothLoop([{ x: -118, y: -44 }, { x: -96, y: -68 }, { x: -58, y: -72 }, { x: -22, y: -52 }, { x: -10, y: -28 }, { x: -22, y: -10 }, { x: -70, y: -6 }, { x: -108, y: -14 }], 5);
const FOOT = smoothLoop([{ x: -96, y: -14 }, { x: -60, y: -18 }, { x: -24, y: -12 }, { x: -6, y: -5 }, { x: -20, y: 0 }, { x: -86, y: 1 }], 5);
const ARM = smoothLoop([{ x: 14, y: -62 }, { x: 40, y: -70 }, { x: 58, y: -54 }, { x: 68, y: -32 }, { x: 74, y: -10 }, { x: 62, y: -2 }, { x: 46, y: -8 }, { x: 34, y: -26 }, { x: 18, y: -42 }], 5);
const FINGERS: readonly Pt[] = [{ x: 90, y: -6 }, { x: 96, y: 0 }, { x: 86, y: 4 }, { x: 70, y: 5 }];
const TOES: readonly Pt[] = [{ x: 4, y: -9 }, { x: 14, y: -4 }, { x: 10, y: 1 }, { x: -6, y: 4 }];

const AVOID: readonly Wart[] = [{ ...EYE, r: 24 }, { x: 60, y: -127, r: 14 }, { x: 34, y: -127, r: 16 }, { x: 14, y: -127, r: 12 }, { x: 150, y: -92, r: 10 }, { x: 120, y: -88, r: 9 }, { x: 90, y: -90, r: 9 }, { x: 65, y: -92, r: 9 }];
const WARTS = scatterWarts(UPPER_RAW, 130, 1.8, 7.5, 5, AVOID).filter((w) => w.y < edgeAt(TOP, w.x) + (edgeAt(UNDER_ALL, w.x) - edgeAt(TOP, w.x)) * 0.74);
const LEG_WARTS = scatterWarts(THIGH, 20, 1.6, 4.6, 9);
const ARM_WARTS = scatterWarts(ARM, 10, 1.4, 3, 12);

/** The outline without its joins (the neck is skin, not an edge). */
const smoothOpen = (pts: readonly Pt[]): Pt[] => smoothLoop([pts[0]!, ...pts, pts[pts.length - 1]!], 4).slice(4, (pts.length + 1) * 4 - 3);

const s01 = (u: number): number => {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
};
const up = (p: Pt, gape: number): Pt => turn(p, HINGE, -0.26 * gape * s01((p.x - 34) / 60));
const low = (p: Pt, gape: number): Pt => turn(p, HINGE, 0.52 * gape * s01((p.x - 36) / 50));

/** The mouth's middle on screen, for things that go in and come out. */
export function toadPoint(p: ToadPose, q: Pt): Pt {
  return { x: p.x + q.x * p.k * p.face, y: p.y + q.y * p.k };
}

function paintLeg(ctx: CanvasRenderingContext2D, shape: readonly Pt[], warts: readonly Wart[], line: number, boil: number, dim = 0): void {
  washed(ctx, shape, [[0, mix(C.back, C.dark, 0.2 + dim)], [0.5, mix(C.side, C.dark, dim)], [1, mix(C.light, C.dark, dim * 0.8)]], line, boil, () => {
    for (const w of warts) paintWart(ctx, w, C.wart, C.wartLit, C.dark);
    hatch(ctx, shape, 0.9, 5, 0.25, 4, '#2a1a0c', 0.55, 1);
  });
}

function digits(ctx: CanvasRenderingContext2D, root: Pt, tips: readonly Pt[], w: number, line: number, boil: number, dim = 0): void {
  tips.forEach((tip) => {
    const mid = { x: (root.x + tip.x) / 2, y: (root.y + tip.y) / 2 - 2 };
    taper(ctx, [root, mid, tip], w + 1.4, w * 0.75 + 1.2, '#1b1a1f', 0.9);
    taper(ctx, [root, mid, tip], w, w * 0.7, mix(C.side, C.dark, dim), 1);
    fillShape(ctx, oval(tip.x, tip.y, w * 0.42, w * 0.38, 0, 10), mix(C.light, C.dark, dim));
  });
  inkLine(ctx, [{ x: root.x - 4, y: root.y - 3 }, root], line * 0.4, 0.3, boil);
}

/** The round golden eye with its level pupil and its catchlight. */
export function goldenEye(ctx: CanvasRenderingContext2D, e: Pt, r: number, o: { look?: number; lookY?: number; shut?: number; lid?: string; iris?: string; line: number; boil: number; wide?: number }): void {
  const iris = o.iris ?? C.iris;
  const shape = oval(e.x, e.y, r, r, 0, 30);
  within(ctx, shape, () => {
    const g = ctx.createRadialGradient(e.x - r * 0.2, e.y - r * 0.2, r * 0.06, e.x, e.y, r);
    g.addColorStop(0, mix(iris, '#fff6c8', 0.5));
    g.addColorStop(0.55, iris);
    g.addColorStop(0.86, mix(iris, '#5a2c08', 0.6));
    g.addColorStop(1, '#1c1206');
    ctx.fillStyle = g;
    ctx.fillRect(e.x - r, e.y - r, 2 * r, 2 * r);
    const rng = seeded(41);
    for (let i = 0; i < 40; i++) {
      const a = rng() * Math.PI * 2;
      const [d0, d1] = [r * (0.45 + rng() * 0.2), r * (0.7 + rng() * 0.28)];
      softLine(ctx, [{ x: e.x + Math.cos(a) * d0, y: e.y + Math.sin(a) * d0 }, { x: e.x + Math.cos(a + 0.05) * d1, y: e.y + Math.sin(a + 0.05) * d1 }], r * 0.04, '#5a2c08', 0.5, 1);
    }
    const px = e.x + (o.look ?? 0) * r * 0.34;
    const py = e.y + (o.lookY ?? 0) * r * 0.3 + r * 0.03;
    const [pw, ph] = [r * 0.5, r * (0.3 + 0.16 * (o.wide ?? 0))];
    fillShape(ctx, oval(px, py, pw * 1.12, ph * 1.18), '#fbe38a', 0.65);
    fillShape(ctx, oval(px, py, pw, ph), '#070504');
    dab(ctx, e.x, e.y - r * 1.05, r, '30,16,4', 0.6);
    fillShape(ctx, oval(e.x - r * 0.3, e.y - r * 0.4, r * 0.2, r * 0.15, -0.5, 16), '#ffffff', 0.96);
    fillShape(ctx, oval(e.x + r * 0.36, e.y + r * 0.4, r * 0.08, r * 0.07, 0, 10), '#ffffff', 0.6);
    const shut = o.shut ?? 0;
    if (shut > 0.01) {
      const lid = o.lid ?? C.back;
      const [a, b] = [e.y - r + r * 1.25 * shut, e.y + r - r * 0.78 * shut];
      fillShape(ctx, [{ x: e.x - r, y: e.y - r }, { x: e.x + r, y: e.y - r }, { x: e.x + r, y: a }, { x: e.x, y: a + r * 0.16 }, { x: e.x - r, y: a }], lid);
      fillShape(ctx, [{ x: e.x - r, y: e.y + r }, { x: e.x + r, y: e.y + r }, { x: e.x + r, y: b }, { x: e.x, y: b + r * 0.06 }, { x: e.x - r, y: b }], lid);
      inkLine(ctx, cubic({ x: e.x - r, y: a }, { x: e.x - r / 2, y: a + r * 0.16 }, { x: e.x + r / 2, y: a + r * 0.16 }, { x: e.x + r, y: a }), o.line, 0.9, o.boil);
    }
  });
  inkLine(ctx, shape, o.line, 0.95, o.boil, true);
}

function paintMouth(ctx: CanvasRenderingContext2D, gape: number, line: number, boil: number): void {
  if (gape < 0.02) return;
  const upLip = MOUTH.map((p) => up(p, gape));
  const lowLip = MOUTH.map((p) => low(p, gape));
  const [f0, f1] = [lowLip[0]!, upLip[0]!];
  const front = cubic(f1, { x: f1.x - 26, y: f1.y + (f0.y - f1.y) * 0.3 }, { x: f0.x - 30, y: f1.y + (f0.y - f1.y) * 0.75 }, f0, 10);
  const hole = [...[...upLip].reverse(), ...front, ...lowLip];
  within(ctx, hole, () => {
    const g = ctx.createRadialGradient(HINGE.x, HINGE.y, 4, HINGE.x + 20, HINGE.y, 120);
    g.addColorStop(0, '#32100e');
    g.addColorStop(0.5, '#8c3a34');
    g.addColorStop(1, '#e09a84');
    ctx.fillStyle = g;
    ctx.fillRect(20, -220, 220, 260);
    softLine(ctx, lowLip.slice(1, 5).map((p) => ({ x: p.x - 4, y: p.y - 7 })), 13, '#e8928c', 0.95, 4);
  });
  inkLine(ctx, upLip, line, 0.85, boil);
  inkLine(ctx, lowLip, line, 0.85, boil);
}

function paintBody(ctx: CanvasRenderingContext2D, gape: number, line: number, boil: number): void {
  const upper = UPPER.map((p) => up(p, gape));
  const b = (p: Pt): Pt => up(p, gape);
  within(ctx, upper, () => {
    columnWash(ctx, -128, 156, Math.max(0.5, 2 * unitPx(ctx)), (x) => b({ x, y: edgeAt(TOP, x) }).y, (x) => b({ x, y: edgeAt(UNDER_ALL, x) }).y, (x) => {
      const h = s01((x - 20) / 60);
      return [[0, C.dark], [0.13, C.back], [0.45, C.side], [0.7 + 0.12 * h, h > 0.5 ? C.side : C.light], [0.88 + 0.06 * h, h > 0.5 ? C.lip : C.belly], [1, h > 0.5 ? C.lip : C.belly]];
    }, 40);
    // The side band: dark over pale, broken up.
    const band = [{ x: 74, y: -108 }, { x: 44, y: -102 }, { x: 4, y: -94 }, { x: -40, y: -80 }, { x: -78, y: -58 }].map(b);
    softLine(ctx, band, 13, '#3a2210', 0.75, 4);
    softLine(ctx, band.map((p) => ({ x: p.x, y: p.y + 11 })), 9, '#f0dcae', 0.75, 4);
    for (const w of WARTS) {
      const q = b(w);
      const red = w.r > 5.5;
      paintWart(ctx, { ...q, r: w.r }, red ? C.red : C.wart, red ? '#c98452' : C.wartLit, C.dark);
    }
    // Mottling low on the belly.
    const rng = seeded(77);
    for (let i = 0; i < 26; i++) dab(ctx, -100 + rng() * 140, -8 - rng() * 24, 3 + rng() * 5, '96,70,40', 0.35);
    softLine(ctx, [{ x: 60, y: -142 }, { x: 10, y: -144 }, { x: -44, y: -134 }, { x: -84, y: -112 }].map(b), 7, '#ffe9bc', 0.3, 4);
    softLine(ctx, MOUTH.slice(0, 5).map(b).map((p) => ({ x: p.x, y: p.y - 4 })), 6, '#ecd09a', 0.7, 3);
    hatch(ctx, UPPER_RAW, -0.5, 6, 0.2, 8, '#2a1a0c', 0.45, 0.95);
  });
  inkLine(ctx, smoothOpen([...TOP, ...UNDER.slice(1, 5)]).map(b), line, 0.9, boil);
  const gland = GLAND.map(b);
  washed(ctx, gland, [[0, '#c08c50'], [0.55, '#a06c38'], [1, '#6a4422']], line * 0.75, boil, () => {
    softLine(ctx, [{ x: 66, y: -132 }, { x: 40, y: -134 }, { x: 16, y: -129 }].map(b), 5, '#f2cc90', 0.7, 3);
    const rng = seeded(19);
    for (let i = 0; i < 26; i++) dab(ctx, 8 + rng() * 64, -137 + rng() * 20, 1.6, '60,34,14', 0.6);
  });
}

/** The painted toad. `held` is painted between the mouth and the jaws (what goes in or comes out). */
export function drawToad(ctx: CanvasRenderingContext2D, p: ToadPose, held?: () => void): void {
  const gape = p.gape ?? 0;
  const boil = p.boil ?? 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.k * p.face, p.k);
  const line = Math.max(1.6, Math.min(4, 1.2 + p.k * 0.42));
  shadow(ctx, 0, 2, 170, 26, 0.75);
  ctx.save();
  ctx.translate(20, -4);
  paintLeg(ctx, ARM, [], line, boil, 0.45);
  digits(ctx, { x: 66, y: -6 }, FINGERS, 5, line, boil, 0.45);
  ctx.restore();
  paintMouth(ctx, gape, line, boil);
  if (p.tongue) {
    const root = low({ x: 124, y: -88 }, gape);
    const tip = p.tongue;
    const pts = cubic(root, { x: root.x + (tip.x - root.x) * 0.4, y: root.y - 16 }, { x: root.x + (tip.x - root.x) * 0.75, y: tip.y - 14 }, tip, 18);
    taper(ctx, pts, 13, 17, '#1b1a1f', 0.9);
    taper(ctx, pts, 11, 15, '#e07a80', 1);
    taper(ctx, pts.map((q) => ({ x: q.x, y: q.y - 2 })), 3, 5, '#ffc4c0', 0.7);
  }
  held?.();
  const gulp = p.gulp ?? 0;
  const lower = LOWER.map((q) => {
    const bent = low(q, gape);
    const deep = Math.max(0, q.y - edgeAt(MOUTH, q.x) - 6) / 34;
    if (deep <= 0 || q.x < 40) return bent;
    const lump = gulp > 0 && gulp < 1 ? 20 * Math.sin(Math.PI * gulp) * Math.exp(-(((q.x - (128 - 80 * gulp)) / 24) ** 2)) : 0;
    return { x: bent.x, y: bent.y + Math.min(1, deep) * (lump + 4 * (p.breath ?? 0)) };
  });
  const jaw = smoothOpen([...THROAT.slice(1), MOUTH[0]!]).map((q) => low(q, gape));
  within(ctx, lower, () => {
    const g = ctx.createLinearGradient(0, -100, 0, low({ x: 100, y: -58 }, gape).y + 10);
    for (const [at, col] of [[0, C.lip], [0.4, C.belly], [1, '#c9b184']] as const) g.addColorStop(at, col);
    ctx.fillStyle = g;
    ctx.fillRect(0, -140, 200, 240);
    hatch(ctx, lower, 0.35, 6, 0.28, 6, '#5a3c1c', 0.55, 1);
  });
  inkLine(ctx, gulp > 0 && gulp < 1 ? lower.filter((q) => q.x > 60 && q.y > -84) : jaw, line, 0.9, boil);
  paintBody(ctx, gape, line, boil);
  // The neck: one skin from the chest to the throat.
  if (gape < 0.02) for (let y = -80; y <= -46; y += 8) dab(ctx, 45, y, 15, '222,196,146', 0.55);
  if (gape < 0.02) inkLine(ctx, MOUTH, line * 1.2, 0.95, boil);
  const n = up({ x: 143, y: -108 }, gape);
  taper(ctx, [{ x: n.x - 4, y: n.y + 1 }, { x: n.x + 2, y: n.y - 1 }], 3.4, 2, '#1a0f06', 0.9);
  const e = up(EYE, gape);
  dab(ctx, e.x, e.y + 5, 28, '40,22,8', 0.45);
  goldenEye(ctx, { x: e.x, y: e.y + 9 * (p.press ?? 0) }, 16.5, { look: p.look ?? 0.2, shut: Math.max(p.blink ?? 0, (p.press ?? 0) * 0.75), line: line * 0.9, boil });
  // The heavy brow over it.
  inkLine(ctx, cubic({ x: e.x - 19, y: e.y - 6 }, { x: e.x - 12, y: e.y - 20 }, { x: e.x + 12, y: e.y - 20 }, { x: e.x + 19, y: e.y - 5 }), line * 0.8, 0.6, boil);
  washed(ctx, FOOT, [[0, C.side], [1, C.light]], line, boil);
  digits(ctx, { x: -18, y: -5 }, TOES, 6, line, boil);
  paintLeg(ctx, THIGH, LEG_WARTS, line, boil);
  paintLeg(ctx, ARM, ARM_WARTS, line, boil);
  digits(ctx, { x: 64, y: -6 }, FINGERS, 6, line, boil);
  ctx.restore();
}
