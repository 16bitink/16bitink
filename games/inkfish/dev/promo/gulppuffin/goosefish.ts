import { INK } from '../../../src/art/pen';
import { inkLine } from '../pelican/art/ink';
import { curve, rng, type Pt } from '../gulplobster/shell';

/**
 * The goosefish (monkfish, Lophius), in pen and ink: a flat, wide head that is
 * nearly all mouth, a smooth mottled brown back, a pale belly, small eyes on
 * top, a fringe along the jaws, two lure rods and a tail. The mouth is cut in
 * two (upper body, lower jaw) so it can open wide: the jaw swings about the
 * hinge and its skin bends as it goes, with inward-slanting teeth on both lips.
 *
 * Units: facing right, the mouth's tip at (0,0), y down; the tail's end at
 * x -985. The caller scales and rotates.
 */

export const PAL = {
  back: '#6a5a45',
  backDark: '#3f3427',
  mottle: '#8a7858',
  belly: '#cfc2a2',
  bellyShade: '#8f8368',
  inside: '#2b1519',
  tongue: '#7a3a3a',
  tooth: '#f4eeda',
  fin: '#8b7a5c',
  lure: '#fff1b0',
} as const;

const p = (x: number, y: number): Pt => ({ x, y });
export const HINGE: Pt = p(-340, 58);
/** The jaw's skin is stiff from here forward and still at the hinge. */
const BEND_FROM = -335;
const BEND_FULL = -150;

const MOUTH_LINE: readonly Pt[] = curve([p(0, -2), p(-70, 12), p(-170, 34), p(-260, 50), p(-340, 58)], false, 6);
const TOP: readonly Pt[] = curve([
  p(0, -2), p(-20, -42), p(-62, -92), p(-122, -130), p(-200, -152), p(-290, -160), p(-380, -152), p(-470, -134), p(-580, -102), p(-700, -68), p(-800, -42), p(-880, -24),
], false, 6);
const UNDER: readonly Pt[] = curve([p(-880, 24), p(-780, 50), p(-660, 88), p(-540, 126), p(-430, 150), p(-335, 150)], false, 6);
const TAIL: readonly Pt[] = curve([p(-880, -24), p(-935, -62), p(-985, -66), p(-972, -20), p(-980, 22), p(-985, 68), p(-935, 62), p(-880, 24)], false, 5);
/** The lower jaw at rest: its edge along the mouth line, the chin, the underside back to the body. */
const CHIN: readonly Pt[] = curve([p(0, -2), p(-4, 34), p(-50, 96), p(-180, 138), p(-335, 150)], false, 6);

const rotAbout = (pt: Pt, about: Pt, a: number): Pt => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [dx, dy] = [pt.x - about.x, pt.y - about.y];
  return { x: about.x + dx * c - dy * s, y: about.y + dx * s + dy * c };
};
const weight = (x: number): number => {
  const u = Math.max(0, Math.min(1, (x - BEND_FROM) / (BEND_FULL - BEND_FROM)));
  return u * u * (3 - 2 * u);
};
/** A point of the lower jaw's rest drawing, bent open by `jaw` radians. */
export const bent = (pt: Pt, jaw: number): Pt => rotAbout(pt, HINGE, jaw * weight(pt.x));

const jawPoly = (jaw: number): Pt[] => [...MOUTH_LINE.slice().reverse().map((q) => bent(p(q.x, q.y + 3), jaw)), ...CHIN.map((q) => bent(q, jaw))];
/** The belly's underside, swelling outward into a round lump where a swallowed bird lies (`swell` 0 none .. 1 a puffin's worth). */
const SWELL = { from: -720, to: -320, depth: 100 } as const;
export const SWELL_CENTER: Pt = p(-520, 60);
const underAt = (swell: number): Pt[] =>
  UNDER.map((q) => {
    const u = (q.x - SWELL.from) / (SWELL.to - SWELL.from);
    const bump = u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 1.4 : 0;
    return p(q.x, q.y + swell * SWELL.depth * bump);
  });
const bodyPoly = (swell = 0): Pt[] => [...TOP, ...underAt(swell), p(-335, 150), HINGE, ...MOUTH_LINE.slice().reverse()];

function trace(c: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  c.beginPath();
  pts.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
  c.closePath();
}

/** The whole silhouette (upper body and lower jaw), for hiding what is inside the head. */
export function silhouette(c: CanvasRenderingContext2D, jaw: number): void {
  c.beginPath();
  for (const poly of [bodyPoly(), jawPoly(jaw)]) {
    poly.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
    c.closePath();
  }
}

/** The inside of the open mouth (a path): between the upper lip and the lower jaw's edge. */
export function gapePath(c: CanvasRenderingContext2D, jaw: number): void {
  const upper = MOUTH_LINE.map((q) => p(q.x, q.y));
  const lower = MOUTH_LINE.map((q) => bent(p(q.x, q.y + 3), jaw));
  c.beginPath();
  [...upper, ...lower.slice().reverse()].forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
  c.closePath();
}

export function drawMouthInside(c: CanvasRenderingContext2D, jaw: number): void {
  if (jaw < 0.02) return;
  c.save();
  gapePath(c, jaw);
  const g = c.createLinearGradient(-340, 60, 0, 200 * jaw);
  g.addColorStop(0, '#12090b');
  g.addColorStop(1, PAL.inside);
  c.fillStyle = g;
  c.fill();
  c.clip();
  // The tongue's pale ridge along the lower jaw.
  c.strokeStyle = PAL.tongue;
  c.lineWidth = 16;
  c.globalAlpha = 0.6;
  c.beginPath();
  MOUTH_LINE.slice(2).forEach((q, i) => {
    const b = bent(p(q.x, q.y + 3 - 8), jaw);
    if (i) c.lineTo(b.x, b.y);
    else c.moveTo(b.x, b.y);
  });
  c.stroke();
  c.restore();
}

function teeth(c: CanvasRenderingContext2D, line: readonly Pt[], side: 1 | -1, boil: number, seed: number): void {
  const r = rng(seed);
  const n = 15;
  for (let i = 0; i < n; i++) {
    const idx = Math.min(line.length - 2, Math.floor(((i + 0.5) / n) * (line.length - 1)));
    const a = line[idx]!;
    const b = line[idx + 1]!;
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const l = Math.hypot(dx, dy) || 1;
    // Teeth lean back into the throat, a hook at the tip.
    const [nx, ny] = [(-dy / l) * side, (dx / l) * side];
    const len = 20 + 18 * r() + 10 * Math.sin((i / n) * Math.PI);
    const w = 8 + 5 * r();
    const tip = p(a.x + nx * len + (dx / l) * -10, a.y + ny * len + (dy / l) * -10);
    c.beginPath();
    c.moveTo(a.x - (dx / l) * w * 0.5, a.y - (dy / l) * w * 0.5);
    c.lineTo(tip.x, tip.y);
    c.lineTo(a.x + (dx / l) * w * 0.5, a.y + (dy / l) * w * 0.5);
    c.closePath();
    c.fillStyle = PAL.tooth;
    c.fill();
    inkLine(c, [p(a.x - (dx / l) * w * 0.5, a.y - (dy / l) * w * 0.5), tip, p(a.x + (dx / l) * w * 0.5, a.y + (dy / l) * w * 0.5)], 1.6, 0.9, boil + i);
  }
}

function mottles(c: CanvasRenderingContext2D, seed: number): void {
  const r = rng(seed);
  for (let i = 0; i < 46; i++) {
    const [x, y] = [-60 - r() * 880, -150 + r() * 260];
    const [rx, ry] = [14 + r() * 40, 8 + r() * 22];
    c.fillStyle = i % 3 ? PAL.backDark : PAL.mottle;
    c.globalAlpha = 0.28 + 0.3 * r();
    c.beginPath();
    c.ellipse(x, y, rx, ry, r() * 3, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
}

function shadedFill(c: CanvasRenderingContext2D, pts: readonly Pt[], top: string, bottom: string, y0: number, y1: number): void {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.save();
  trace(c, pts);
  c.fillStyle = g;
  c.fill();
  c.restore();
}

/** The lure rods on the snout and the glowing flap at the end, swinging by `swing`. */
function drawLure(c: CanvasRenderingContext2D, swing: number, boil: number): void {
  const root = p(-70, -96);
  const mid = p(-40 + 30 * swing, -230);
  const tip = p(30 + 110 * swing, -300 - 10 * Math.cos(swing * 2));
  const rod = curve([root, mid, tip], false, 8);
  inkLine(c, rod, 2.6, 1, boil);
  c.save();
  c.translate(tip.x, tip.y);
  c.rotate(swing * 0.6);
  c.fillStyle = PAL.lure;
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(16, 6, 30, 26, 14, 52);
  c.bezierCurveTo(4, 38, -14, 38, -22, 50);
  c.bezierCurveTo(-24, 24, -14, 6, 0, 0);
  c.fill();
  c.restore();
  inkLine(c, [tip, p(tip.x + 12, tip.y + 26), p(tip.x + 4, tip.y + 46)], 1.4, 0.9, boil);
  // The shorter second rod.
  inkLine(c, curve([p(-110, -120), p(-130 + 12 * swing, -190), p(-118 + 24 * swing, -232)], false, 6), 2, 1, boil);
}

function drawFin(c: CanvasRenderingContext2D, root: Pt, sway: number, boil: number): void {
  const tip = p(root.x - 70 - 26 * sway, root.y + 70 + 16 * sway);
  const edge = curve([root, p(root.x - 12, root.y + 56), tip, p(root.x - 112, root.y + 38), p(root.x - 112 + 10 * sway, root.y - 10)], false, 6);
  c.save();
  trace(c, edge);
  c.fillStyle = PAL.fin;
  c.globalAlpha = 0.94;
  c.fill();
  c.restore();
  for (let i = 1; i < 6; i++) inkLine(c, [root, p(edge[Math.floor((edge.length * i) / 6)]!.x, edge[Math.floor((edge.length * i) / 6)]!.y)], 1, 0.5, boil);
  inkLine(c, edge, 2, 1, boil, true);
}

function drawTail(c: CanvasRenderingContext2D, sway: number, boil: number): void {
  c.save();
  c.translate(-880, 0);
  c.rotate(0.12 * sway);
  c.translate(880, 0);
  trace(c, TAIL);
  c.fillStyle = PAL.fin;
  c.fill();
  for (let i = 0; i < 6; i++) {
    const y = -48 + i * 19;
    inkLine(c, [p(-885, y * 0.25), p(-975, y)], 1, 0.5, boil);
  }
  inkLine(c, TAIL, 2.2, 1, boil, true);
  c.restore();
}

function drawEye(c: CanvasRenderingContext2D, look: number, boil: number): void {
  const at = p(-188, -142);
  c.save();
  c.translate(at.x, at.y);
  c.fillStyle = '#e8dcae';
  c.beginPath();
  c.ellipse(0, 0, 22, 17, -0.25, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = INK;
  c.beginPath();
  c.ellipse(5 + 5 * look, -3 - 6 * look, 11, 11, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(8 + 5 * look, -7 - 6 * look, 3.2, 0, Math.PI * 2);
  c.fill();
  c.restore();
  inkLine(c, curve([p(at.x - 25, at.y + 2), p(at.x, at.y - 22), p(at.x + 25, at.y - 4)], false, 5), 2.2, 1, boil);
}

/** The ragged skin fringe along the jaw's underside. */
function drawFringe(c: CanvasRenderingContext2D, jaw: number, boil: number): void {
  const edge = CHIN.slice(4);
  edge.forEach((q, i) => {
    if (i % 3) return;
    const a = bent(q, jaw);
    inkLine(c, [a, p(a.x - 8, a.y + 18 + 8 * ((i * 7) % 3))], 1.4, 0.8, boil);
  });
}

export interface FishLook {
  readonly jaw: number;
  readonly sway: number;
  readonly bulge: number;
  readonly lure: number;
  readonly look: number;
}

/**
 * The swallowed bird under the stretched skin, inside the body's clip: a soft highlight on the round of the lump,
 * a darker shade low on it, and a faint bird shape (dark back, paler breast) pressing out, all in the fish's own colours.
 */
function drawBulge(c: CanvasRenderingContext2D, size: number, boil: number): void {
  if (size < 0.02) return;
  const s = Math.min(1.2, size);
  const [cx, cy] = [SWELL_CENTER.x, SWELL_CENTER.y + 38 * s];
  c.save();
  c.translate(cx, cy);
  c.rotate(0.05);
  c.globalAlpha = Math.min(1, s * 1.2);
  // The bird: back along the top of the lump, breast below, both only a little darker or paler than the skin.
  c.fillStyle = PAL.backDark;
  c.globalAlpha *= 0.28;
  c.beginPath();
  c.ellipse(-6, -34, 128, 36, 0.1, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = Math.min(1, s * 1.2) * 0.16;
  c.fillStyle = '#efe6cf';
  c.beginPath();
  c.ellipse(8, 34, 112, 34, 0.06, 0, Math.PI * 2);
  c.fill();
  c.restore();
  // The fish's own mottling, stretched wider over the lump.
  const r = rng(77);
  c.fillStyle = PAL.backDark;
  for (let i = 0; i < 9; i++) {
    c.globalAlpha = (0.12 + 0.12 * r()) * s;
    c.beginPath();
    c.ellipse(cx - 150 + r() * 300, cy - 20 + r() * 110, 14 + r() * 30, 8 + r() * 14, r() * 3, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  // The roundness: lit from above, shaded underneath.
  const g = c.createRadialGradient(cx - 40, cy - 55, 8, cx, cy + 10, 190);
  g.addColorStop(0, `rgba(255,248,226,${(0.3 * s).toFixed(3)})`);
  g.addColorStop(0.5, 'rgba(255,248,226,0)');
  g.addColorStop(0.82, `rgba(40,30,18,${(0.3 * s).toFixed(3)})`);
  g.addColorStop(1, 'rgba(40,30,18,0)');
  c.fillStyle = g;
  c.fillRect(cx - 230, cy - 160, 460, 320);
  // A few pen strokes following the stretch of the skin.
  for (let i = 0; i < 4; i++) inkLine(c, curve([p(cx - 120 + i * 70, cy + 70), p(cx - 100 + i * 70, cy + 8), p(cx - 118 + i * 70, cy - 50)], false, 5), 1, 0.16 * s, boil);
}

export function drawGoosefish(c: CanvasRenderingContext2D, look: FishLook, boil: number, part: 'all' | 'back' | 'front' = 'all'): void {
  const jaw = jawPoly(look.jaw);
  const body = bodyPoly(look.bulge);
  const under = underAt(look.bulge);
  if (part !== 'front') {
    drawTail(c, look.sway, boil);
    drawFin(c, p(-400, 118), look.sway, boil);
    // The lower jaw first; the upper body's edge hides where it joins.
    shadedFill(c, jaw, PAL.bellyShade, PAL.belly, 0, 150);
    inkLine(c, jaw.slice(0, -1), 2.4, 1, boil);
    drawFringe(c, look.jaw, boil);
  }
  if (part !== 'back') {
    shadedFill(c, body, PAL.backDark, PAL.back, -160, 120);
    c.save();
    trace(c, body);
    c.clip();
    mottles(c, 31);
    // The pale belly under the back.
    c.fillStyle = PAL.belly;
    c.globalAlpha = 0.9;
    c.beginPath();
    c.moveTo(-900, 40);
    under.forEach((q) => c.lineTo(q.x, q.y));
    c.lineTo(-335, 150);
    c.lineTo(-335, 100);
    curve([p(-335, 100), p(-480, 96), p(-640, 70), p(-780, 36), p(-900, 8)], false, 6).forEach((q) => c.lineTo(q.x, q.y));
    c.closePath();
    c.fill();
    c.globalAlpha = 1;
    // A few pen hatches along the back.
    for (let i = 0; i < 26; i++) inkLine(c, [p(-120 - i * 24, -150 + 0.02 * i * i * 0.2), p(-110 - i * 24, -128)], 1, 0.35, boil + i);
    drawBulge(c, look.bulge, boil);
    c.restore();
    inkLine(c, [...TOP, ...under, p(-335, 150)], 3, 1, boil);
    inkLine(c, MOUTH_LINE, 3.2, 1, boil);
    drawEye(c, look.look, boil);
    drawLure(c, look.lure, boil);
    teeth(c, MOUTH_LINE, -1, boil, 5);
  }
}

/** Teeth on the lower lip, drawn over the jaw (in front of the upper body's lip, but behind the puffin's feet and bill). */
export function drawLowerTeeth(c: CanvasRenderingContext2D, jaw: number, boil: number): void {
  const edge = MOUTH_LINE.map((q) => bent(p(q.x, q.y + 3), jaw));
  teeth(c, edge, 1, boil, 9);
}
