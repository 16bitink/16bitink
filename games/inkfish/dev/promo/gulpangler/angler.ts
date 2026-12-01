import { makeCanvas } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { curve, ink as shellInk, rng, trace, type Pt } from '../gulplobster/shell';

/**
 * The black seadevil (Melanocetus, the game's 'seadevil'), painted: a velvet
 * black ball that is nearly all head, the lower jaw jutting past the snout,
 * the mouth SHUT along an oblique line with its glassy needle fangs locked
 * across it, a tiny eye with a catchlight, pale sense pores, soft folds, a
 * cool rim light off the water so it reads against the dark, and the lure's
 * light on its face. Body units, facing right (+x), y down: the tail fin's
 * tip at x 0, the lower jaw's tip at 446, the body's middle on y 0.
 *
 * The body is painted once per line-boil frame; the tail fin, the pectoral
 * fin and the eye move, so they are drawn live (the rod and lure: lure.ts).
 */

export const PAL = {
  ink: '#050408',
  black: '#0c0a10',
  deep: '#16131b',
  base: '#221e29',
  side: '#2f2a37',
  belly: '#423b4b',
  fin: '#2a2531',
  finLit: '#5a5268',
  fold: '#5d5569',
  rim: '#9fc0ef',
  light: '#d8f4ff',
  pore: '#d4cde2',
  fang: '#f1f5f8',
  lip: '#3a313f',
} as const;

const p = (x: number, y: number): Pt => ({ x, y });
/** An ink line in the seadevil's own blue-black (the shell kit's default is the lobster's red-brown). */
const ink = (c: CanvasRenderingContext2D, pts: readonly Pt[], width: number, boil: number, close = false, color: string = PAL.ink, alpha = 1): void =>
  shellInk(c, pts, width, boil, close, color, alpha);

/** Where the rod hinges on the snout, the eye, the pectoral fin's root. */
export const ROD_ROOT: Pt = p(402, -104);
export const EYE: Pt = p(362, -50);
export const PECTORAL: Pt = p(262, 30);
/** The ball's half-height, for squeezing it into the jaws. */
export const HALF_HEIGHT = 146;
export const NOSE_X = 446;

/** The outline from the peduncle over the back, the snout, the jutting lower jaw and the chin, and back under the belly. */
export const OUTLINE: readonly Pt[] = curve([
  p(84, -22), p(112, -30), p(140, -56), p(176, -94), p(222, -127), p(274, -146), p(326, -147), p(366, -133), p(392, -114), p(412, -94), p(425, -79),
  p(436, -84), p(445, -76), p(448, -54), p(444, -18), p(430, 24), p(404, 66), p(368, 102), p(320, 128), p(264, 140), p(210, 128), p(166, 102), p(134, 66),
  p(110, 30), p(84, 20),
], true, 8);

/** The shut mouth: from between the jaws' tips, down and back to the corner. */
export const MOUTH: readonly Pt[] = curve([p(432, -80), p(422, -58), p(404, -28), p(380, 2), p(354, 26), p(330, 40)], false, 10);

/** Sprite px per body unit. */
const RES = 2.6;
const BOX = { x: 70, y: -170, w: 390, h: 330 } as const;

export interface AnglerArt {
  readonly body: readonly HTMLCanvasElement[];
}

export function makeAnglerArt(): AnglerArt {
  return {
    body: Array.from({ length: BOIL_FRAMES }, (_, boil) => {
      const { canvas, ctx } = makeCanvas(Math.ceil(BOX.w * RES), Math.ceil(BOX.h * RES));
      ctx.scale(RES, RES);
      ctx.translate(-BOX.x, -BOX.y);
      paintBody(ctx, boil);
      return canvas;
    }),
  };
}

export function drawBody(c: CanvasRenderingContext2D, art: AnglerArt, boil: number): void {
  c.drawImage(art.body[boil % BOIL_FRAMES]!, BOX.x, BOX.y, BOX.w, BOX.h);
}

/** A soft rayed fin from `root` (its base from a to b) out to the points of `edge`. */
function fin(c: CanvasRenderingContext2D, base: readonly [Pt, Pt], edge: readonly Pt[], boil: number, lit: number): void {
  const shape = [base[0], ...curve(edge, false, 6), base[1]];
  c.save();
  trace(c, shape, true);
  const mid = edge[Math.floor(edge.length / 2)]!;
  const g = c.createLinearGradient(base[0].x, base[0].y, mid.x, mid.y);
  g.addColorStop(0, PAL.black);
  g.addColorStop(1, PAL.fin);
  c.fillStyle = g;
  c.globalAlpha = 0.95;
  c.fill();
  c.clip();
  c.globalAlpha = 1;
  // The rays, from the root out to the rim, lit a little at the edge.
  const pts = curve(edge, false, 6);
  for (let i = 0; i < pts.length; i += 2) {
    const u = i / (pts.length - 1);
    const from = { x: lerpN(base[0].x, base[1].x, u), y: lerpN(base[0].y, base[1].y, u) };
    ink(c, [from, pts[i]!], 1.1, boil, false, PAL.finLit, 0.55);
  }
  c.globalAlpha = 0.35 * lit;
  c.strokeStyle = PAL.rim;
  c.lineWidth = 4;
  trace(c, pts, false);
  c.stroke();
  c.restore();
  ink(c, shape, 2.2, boil, true);
}

const lerpN = (a: number, b: number, u: number): number => a + (b - a) * u;

function paintBody(c: CanvasRenderingContext2D, boil: number): void {
  const r = rng(77);
  // The soft dorsal and anal fins, far back, behind the body.
  fin(c, [p(150, -66), p(196, -104)], [p(138, -92), p(150, -116), p(172, -128), p(196, -124)], boil, 1);
  fin(c, [p(150, 72), p(192, 104)], [p(140, 96), p(152, 116), p(174, 126), p(196, 120)], boil, 0.5);

  c.save();
  trace(c, OUTLINE, true);
  const g = c.createLinearGradient(0, -150, 0, 142);
  g.addColorStop(0, PAL.black);
  g.addColorStop(0.3, PAL.deep);
  g.addColorStop(0.62, PAL.base);
  g.addColorStop(0.86, PAL.side);
  g.addColorStop(1, PAL.belly);
  c.fillStyle = g;
  c.fill();
  c.clip();
  // The round of the ball: a soft sheen high on the flank.
  const dome = c.createRadialGradient(300, -40, 10, 290, -10, 170);
  dome.addColorStop(0, 'rgba(92,84,110,0.42)');
  dome.addColorStop(0.55, 'rgba(60,54,74,0.18)');
  dome.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = dome;
  c.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
  // Mottled washes, laid over each other.
  for (let i = 0; i < 34; i++) {
    c.globalAlpha = 0.06 + 0.07 * r();
    c.fillStyle = r() < 0.6 ? PAL.black : '#4b4357';
    c.beginPath();
    c.ellipse(110 + 330 * r(), -140 + 270 * r(), 18 + 40 * r(), 12 + 26 * r(), r() * 3, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  // The lure's cold light on the face and the forehead.
  const face = c.createRadialGradient(440, -150, 0, 430, -120, 150);
  face.addColorStop(0, 'rgba(200,236,255,0.42)');
  face.addColorStop(0.5, 'rgba(160,205,245,0.14)');
  face.addColorStop(1, 'rgba(160,205,245,0)');
  c.fillStyle = face;
  c.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
  // Soft folds of the velvet skin behind the head.
  for (const [x, top, bottom, lean] of [[214, -112, 96, -10], [252, -128, 60, 6], [286, -118, 112, -14], [318, -96, 40, 8]] as const) {
    const fold = curve([p(x + 4, top), p(x - 6 + lean, (top + bottom) / 2 - 20), p(x - 2 - lean, bottom)], false, 8);
    ink(c, fold, 2.6, boil, false, PAL.black, 0.32);
    ink(c, fold.map((q) => p(q.x + 3, q.y)), 1.1, boil, false, PAL.fold, 0.28);
  }
  // Velvet: fine dark and pale specks.
  for (let i = 0; i < 1500; i++) {
    const x = 90 + 360 * r();
    const y = -150 + 295 * r();
    c.globalAlpha = 0.2 + 0.4 * r();
    c.fillStyle = r() < 0.7 ? PAL.ink : '#6e6680';
    c.fillRect(x, y, 0.9 + r(), 0.9 + r());
  }
  c.globalAlpha = 1;
  // Reflected light along the belly, and the cool rim light along the back.
  const under = c.createLinearGradient(0, 70, 0, 142);
  under.addColorStop(0, 'rgba(120,140,190,0)');
  under.addColorStop(1, 'rgba(120,140,190,0.3)');
  c.fillStyle = under;
  c.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
  c.strokeStyle = 'rgba(130,160,215,0.38)';
  c.lineWidth = 7;
  c.lineJoin = 'round';
  trace(c, OUTLINE, true);
  c.stroke();
  const rim = c.createLinearGradient(0, -150, 0, -10);
  rim.addColorStop(0, 'rgba(180,212,255,1)');
  rim.addColorStop(1, 'rgba(165,198,245,0)');
  c.strokeStyle = rim;
  c.lineWidth = 16;
  c.lineJoin = 'round';
  trace(c, OUTLINE, true);
  c.stroke();
  paintMouth(c, boil);
  pores(c, r);
  c.restore();
  ink(c, OUTLINE, 3.4, boil, true);
  fangs(c, boil);
}

/** The jutting lower jaw, a little paler, its lip lit; the dark seam of the shut mouth. */
function paintMouth(c: CanvasRenderingContext2D, boil: number): void {
  const jaw = [...MOUTH, p(300, 60), p(330, 118), p(410, 70), p(446, 0), p(452, -78)];
  c.save();
  trace(c, jaw, true);
  c.clip();
  const g = c.createLinearGradient(440, -80, 330, 90);
  g.addColorStop(0, 'rgba(78,70,90,0.55)');
  g.addColorStop(1, 'rgba(40,34,48,0.1)');
  c.fillStyle = g;
  c.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
  c.restore();
  // The lower lip, just under the seam, catching the light.
  ink(c, MOUTH.map((q) => p(q.x + 3, q.y + 6)), 5, boil, false, PAL.lip, 0.9);
  ink(c, MOUTH.map((q) => p(q.x + 4, q.y + 8)), 1.6, boil, false, '#8c8199', 0.7);
  // The seam itself: a deep shadow and the ink.
  ink(c, MOUTH, 7, boil, false, PAL.ink, 0.6);
  ink(c, MOUTH, 2.8, boil, false, PAL.ink, 1);
  // The cheek's crease behind the corner.
  ink(c, curve([p(330, 40), p(312, 50), p(300, 66)], false, 6), 2, boil, false, PAL.ink, 0.6);
}

/** Pale sense pores in lines over the head and down the flank, as the game draws them. */
function pores(c: CanvasRenderingContext2D, r: () => number): void {
  const rows: readonly (readonly Pt[])[] = [
    [p(380, -94), p(330, -112), p(270, -112), p(210, -92), p(160, -62)],
    [p(340, -30), p(290, -38), p(230, -30), p(180, -10), p(140, 14)],
    [p(316, 70), p(266, 86), p(214, 82), p(170, 62)],
  ];
  for (const row of rows) {
    const pts = curve(row, false, 4);
    for (let i = 0; i < pts.length; i += 2) {
      const q = pts[i]!;
      c.globalAlpha = 0.55 + 0.3 * r();
      c.fillStyle = PAL.pore;
      c.beginPath();
      c.arc(q.x, q.y, 1.5 + 0.6 * r(), 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 0.5;
      c.fillStyle = PAL.ink;
      c.beginPath();
      c.arc(q.x + 0.6, q.y + 0.7, 0.7, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.globalAlpha = 1;
}

/** The needle fangs, locked across the shut mouth: the lower jaw's stand up outside the upper lip, the upper ones hang down over the lower lip. */
function fangs(c: CanvasRenderingContext2D, boil: number): void {
  const n = MOUTH.length;
  const count = 11;
  for (let i = 0; i < count; i++) {
    const s = 0.04 + (i / (count - 1)) * 0.86;
    const k = Math.min(n - 2, Math.floor(s * (n - 1)));
    const a = MOUTH[k]!;
    const b = MOUTH[k + 1]!;
    const len0 = Math.hypot(b.x - a.x, b.y - a.y);
    const tx = (b.x - a.x) / len0;
    const ty = (b.y - a.y) / len0;
    // The normal out of the mouth on the upper side (up and forward).
    const nx = ty;
    const ny = -tx;
    const lower = i % 2 === 0;
    const len = (lower ? 40 : 28) * (1 - 0.6 * s) + 7;
    const dir = lower ? 1 : -1;
    const root = { x: a.x - dir * nx * 5, y: a.y - dir * ny * 5 };
    // Swept a little back along the mouth, as fangs rake.
    const tip = { x: root.x + dir * nx * len + tx * len * 0.22, y: root.y + dir * ny * len + ty * len * 0.22 };
    const w = (lower ? 3.8 : 3.1) * (1 - 0.3 * s);
    const shape = [{ x: root.x - tx * w, y: root.y - ty * w }, tip, { x: root.x + tx * w, y: root.y + ty * w }];
    c.save();
    trace(c, shape, true);
    const g = c.createLinearGradient(root.x, root.y, tip.x, tip.y);
    g.addColorStop(0, 'rgba(236,242,246,0.98)');
    g.addColorStop(0.7, 'rgba(226,236,244,0.85)');
    g.addColorStop(1, 'rgba(210,228,244,0.55)');
    c.fillStyle = g;
    c.fill();
    c.restore();
    ink(c, shape, 1.1, boil, true, PAL.ink, 0.85);
    // The glint down its length.
    ink(c, [{ x: root.x + dir * nx * len * 0.2, y: root.y + dir * ny * len * 0.2 }, { x: root.x + dir * nx * len * 0.65, y: root.y + dir * ny * len * 0.65 }], 0.9, boil, false, '#ffffff', 0.9);
  }
}

// ---------------------------------------------------------------- the moving parts

/** The tail fin: a rounded fan off the peduncle, swaying by `sway` (radians). */
export function drawTail(c: CanvasRenderingContext2D, sway: number, boil: number): void {
  c.save();
  c.translate(96, 0);
  c.rotate(sway);
  const edge = [p(-30, -64), p(-62, -58), p(-86, -36), p(-96, -4), p(-88, 30), p(-64, 54), p(-30, 62)];
  fin(c, [p(2, -24), p(2, 22)], edge, boil, 0.8);
  c.restore();
}

/** The little pectoral fin behind the mouth's corner, paddling by `flap` (-1 .. 1). */
export function drawPectoral(c: CanvasRenderingContext2D, flap: number, boil: number): void {
  c.save();
  c.translate(PECTORAL.x, PECTORAL.y);
  c.rotate(0.35 * flap);
  c.scale(1, 1 - 0.25 * Math.abs(flap));
  const edge = [p(-30, -14), p(-52, -6), p(-60, 10), p(-52, 26), p(-30, 30)];
  fin(c, [p(4, -10), p(4, 12)], edge, boil, 1);
  c.restore();
}

export interface EyeLook {
  /** 0 ahead .. 1 turned back to the jaws. */
  readonly turn: number;
  /** 0 .. 1 wide open in alarm. */
  readonly wide: number;
  /** 0 open .. 1 squeezed shut. */
  readonly shut: number;
}

/** The tiny eye: a dark socket, a deep blue-grey iris, the pupil, a lid, a catchlight. */
export function drawEye(c: CanvasRenderingContext2D, look: EyeLook, boil: number): void {
  const { x, y } = EYE;
  const rr = 8 + 1.5 * look.wide;
  c.save();
  c.fillStyle = PAL.ink;
  c.globalAlpha = 0.7;
  c.beginPath();
  c.ellipse(x, y, rr + 4, rr + 3, 0, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = 1;
  if (look.shut > 0.6) {
    c.restore();
    ink(c, curve([p(x - rr - 2, y + 1), p(x, y + 4), p(x + rr + 2, y + 1)], false, 6), 2.4, boil);
    ink(c, [p(x - rr - 4, y - 5), p(x - rr + 1, y - 2)], 1.6, boil);
    return;
  }
  const iris = c.createRadialGradient(x - 2, y - 2, 1, x, y, rr);
  iris.addColorStop(0, '#5c7690');
  iris.addColorStop(0.6, '#2c3d52');
  iris.addColorStop(1, '#151c27');
  c.fillStyle = iris;
  c.beginPath();
  c.arc(x, y, rr, 0, Math.PI * 2);
  c.fill();
  const px = x + 2.5 - 5 * look.turn;
  c.fillStyle = '#020204';
  c.beginPath();
  c.ellipse(px, y + 0.5, 4.2, 4.6, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(px + 2, y - 2.6, 1.7, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = 0.5;
  c.beginPath();
  c.arc(px - 2.4, y + 2.4, 0.8, 0, Math.PI * 2);
  c.fill();
  c.restore();
  // The lid's line over the top, lower when it squints; a thin pale ring round the eye.
  ink(c, curve([p(x - rr - 2, y - rr * (0.4 - look.shut * 0.4)), p(x, y - rr - 2 + look.shut * 6 - look.wide * 2), p(x + rr + 2, y - rr * (0.4 - look.shut * 0.4))], false, 6), 2, boil);
  c.save();
  c.strokeStyle = '#a7b6cc';
  c.globalAlpha = 0.5;
  c.lineWidth = 1;
  c.beginPath();
  c.arc(x, y, rr + 1.5, 0.4, Math.PI - 0.4);
  c.stroke();
  c.restore();
}
