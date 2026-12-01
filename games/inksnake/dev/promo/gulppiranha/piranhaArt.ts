import { createRng } from '../../../src/logic/rng';
import { ellipseAt } from '../../../src/art/critters/preyKit';
import { closed, cub, type Draw, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import {
  ADIPOSE_FIN, type AH, ANAL_FIN, bodyBottom, bodyTop, DORSAL_FIN, EYE, EYE_R, GILL, LOWER_LIP, MOUTH_CORNER, PEDUNCLE_A, PELVIC_FIN, TAIL_FIN, UPPER_LIP,
} from './shape';

/**
 * The red-bellied piranha side on, facing −x (its snout to the left): the
 * game's piranha (chapters/floodedCrittersPiranha.ts) walked round to the
 * camera. A deep, blunt, bulldog-jawed body, its back slate-olive, its flanks
 * silver flecked with glitter, the throat and belly fiery orange-red, the
 * fins smoky, the tail's edge dark; the undershot lower jaw shows its teeth
 * only as a row of tips at the closed lips. 'open' drops the jaw to bite.
 *
 * Art units; PER_ART world units to one. The body's origin is BODY_AT.
 */
export const PER_ART = 6.6;
export const BODY_AT: AH = { a: 432, h: 20 };
export const PEC_AT: AH = { a: 588, h: -78 };

export const P = {
  back: '#2f3834', backMid: '#56605b', flank: '#a3ada7', sheen: '#dfe6e0', belly: '#d8502b', throat: '#e8743a', bellyDeep: '#8f2a1b',
  fin: '#6d7570', finDeep: '#252b28', anal: '#c0432a', pec: '#e09a6a', iris: '#c0482c', irisDeep: '#5e2014', mouth: '#4a1414', tooth: '#f6f1e4',
} as const;

const at = (p: AH): Pt => pt((BODY_AT.a - p.a) / PER_ART, -(p.h - BODY_AT.h) / PER_ART);
const run = (from: number, to: number, h: (a: number) => number, n = 40): Pt[] => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / n;
  return at({ a, h: h(a) });
});

/** The lower jaw dropped by `drop` radians about the mouth's corner; the throat behind it bends less. */
function jawPoint(p: AH, drop: number): AH {
  const w = Math.max(0, Math.min(1, (p.a - 646) / 34));
  const th = -drop * w;
  const [da, dh] = [p.a - MOUTH_CORNER.a, p.h - MOUTH_CORNER.h];
  return { a: MOUTH_CORNER.a + da * Math.cos(th) - dh * Math.sin(th), h: MOUTH_CORNER.h + da * Math.sin(th) + dh * Math.cos(th) };
}

const UPPER_EDGE: readonly AH[] = [UPPER_LIP, { a: 698, h: -20 }, { a: 686, h: -26 }, MOUTH_CORNER];
const LOWER_EDGE: readonly AH[] = [MOUTH_CORNER, { a: 696, h: -27 }, LOWER_LIP];
const CHIN: readonly AH[] = [{ a: 715, h: -34 }, { a: 708, h: -46 }, { a: 696, h: -60 }, { a: 680, h: -74 }, { a: 662, h: -88 }];

interface Outline {
  readonly shape: Pt[];
  readonly top: Pt[];
  readonly bottom: Pt[];
  readonly mouth: Pt[];
  readonly lower: Pt[];
}

function outline(drop: number): Outline {
  const top = [...run(142, 704, bodyTop, 60), at({ a: 708, h: 6 }), at(UPPER_LIP)];
  const lower = LOWER_EDGE.map((p) => at(jawPoint(p, drop)));
  const chin = CHIN.map((p) => at(jawPoint(p, drop)));
  const bottom = [...lower.slice(1), ...chin, ...run(650, 142, (a) => -bodyBottom(a), 50)];
  const mouth = UPPER_EDGE.map(at);
  return { shape: [...top, ...mouth.slice(1), ...bottom], top, bottom, mouth, lower };
}

function fin(d: Draw, shape: readonly AH[], fill: string, deep: string, alpha: number, rays: number, base: (i: number) => Pt, tip: (i: number) => Pt): void {
  const { pen } = d;
  const pts = shape.map(at);
  pen.fill(pts, fill, alpha);
  pen.clipped(pts, () => {
    for (let i = 0; i < rays; i++) pen.hair([base(i / (rays - 1)), tip(i / (rays - 1))], 0.32, deep, 0.55);
    pen.crescent(pts, pt(-0.6, -0.9), () => pen.fill(pts, deep, 0.35));
  });
  pen.stroke(closed(pts), 0.9, d.ink, 0.95, false);
}

const lerpPt = (a: Pt, b: Pt, u: number): Pt => pt(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u);
const alongLine = (line: readonly AH[]) => (u: number): Pt => {
  const f = u * (line.length - 1);
  const i = Math.min(line.length - 2, Math.floor(f));
  return lerpPt(at(line[i]!), at(line[i + 1]!), f - i);
};

function finsBehind(d: Draw): void {
  const dorsalBase = (u: number): Pt => at({ a: 486 - 112 * u, h: bodyTop(486 - 112 * u) - 4 });
  fin(d, DORSAL_FIN, P.backMid, P.finDeep, 0.95, 9, dorsalBase, alongLine(DORSAL_FIN.slice(1, 7)));
  fin(d, ADIPOSE_FIN, P.back, P.finDeep, 0.95, 0, dorsalBase, dorsalBase);
  const analBase = (u: number): Pt => at({ a: 362 - 150 * u, h: -bodyBottom(362 - 150 * u) + 4 });
  fin(d, ANAL_FIN, P.anal, P.bellyDeep, 0.92, 10, analBase, alongLine(ANAL_FIN.slice(1, 7)));
}

/** Silver flanks over a dark back and a red belly, the red fading out towards the tail. */
function paintFlank(d: Draw, shape: readonly Pt[]): void {
  const { pen } = d;
  const { ctx } = pen;
  const [y0, y1] = [at({ a: 0, h: 176 }).y, at({ a: 0, h: -156 }).y];
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  [[0, P.back], [0.16, P.backMid], [0.36, P.flank], [0.5, P.sheen], [0.6, '#c9c4b6'], [0.7, P.throat], [0.84, P.belly], [1, P.bellyDeep]].forEach(([s, c]) => g.addColorStop(s as number, c as string));
  ctx.fillStyle = g;
  ctx.fillRect(-60, -60, 120, 120);
  // Behind the anal fin's front the belly is silver again.
  const [xr, xt] = [at({ a: 360, h: 0 }).x, at({ a: 230, h: 0 }).x];
  const rear = ctx.createLinearGradient(xr, 0, xt, 0);
  rear.addColorStop(0, 'rgba(168,176,170,0)');
  rear.addColorStop(1, 'rgba(160,168,162,0.92)');
  ctx.fillStyle = rear;
  ctx.fillRect(xr, at({ a: 0, h: -10 }).y, 60, 40);
  // The head a little darker and warmer: the gill cover's bronze sheen.
  const c = at({ a: 630, h: 10 });
  glaze(ctx, c.x, c.y, 9, 7, 0, '#8a7a52', 0.35);
  glaze(ctx, c.x + 3, c.y + 5, 6, 4, 0, '#f08a50', 0.4);
}

function texture(d: Draw, shape: readonly Pt[]): void {
  const { pen } = d;
  const rng = createRng(4421);
  // Fine scales in rows, lit along their tops.
  for (let a = 236; a < 590; a += 15) {
    for (let h = -120, row = 0; h < 156; h += 13, row++) {
      if (h > bodyTop(a) - 10 || -h > bodyBottom(a) - 10) continue;
      const c = at({ a: a + (row % 2) * 7.5, h });
      pen.hair([pt(c.x - 0.9, c.y - 0.6), pt(c.x, c.y + 0.5), pt(c.x + 0.9, c.y - 0.6)], 0.22, h > 40 ? '#1e2522' : '#5b5048', 0.28);
    }
  }
  // Glitter: tiny silver spangles all over the flank, and a few dark flecks up the back.
  for (let i = 0; i < 110; i++) {
    const a = 230 + rng() * 380;
    const h = -90 + rng() * 230;
    if (h > bodyTop(a) - 12 || -h > bodyBottom(a) - 12) continue;
    const p = at({ a, h });
    const r = 0.22 + rng() * 0.38;
    pen.dot(p.x, p.y, r, PAPER_FILL, 0.55 + rng() * 0.4);
    if (i % 9 === 0) {
      pen.hair([pt(p.x - r * 2.6, p.y), pt(p.x + r * 2.6, p.y)], 0.16, PAPER_FILL, 0.7);
      pen.hair([pt(p.x, p.y - r * 2.6), pt(p.x, p.y + r * 2.6)], 0.16, PAPER_FILL, 0.7);
    }
  }
  for (let i = 0; i < 26; i++) {
    const a = 260 + rng() * 300;
    const h = 40 + rng() * 100;
    if (h > bodyTop(a) - 14) continue;
    const p = at({ a, h });
    pen.dot(p.x, p.y, 0.3 + rng() * 0.3, '#1a201d', 0.32);
  }
  // The lateral line.
  pen.hair(run(170, 590, (a) => bodyTop(a) * 0.5 + 8, 30), 0.3, PAPER_FILL, 0.45);
  pen.crescent(shape, pt(-1.3, -1.9), () => pen.fill(shape, '#1d2220', 0.45));
  pen.crescent(shape, pt(1, 1.4), () => pen.fill(shape, PAPER_FILL, 0.28));
  const lit = at({ a: 520, h: 70 });
  glaze(pen.ctx, lit.x, lit.y, 22, 8, -0.15, '#ffffff', 0.32);
}

function gillCover(d: Draw): void {
  const { pen } = d;
  const line = GILL.map(at);
  for (const p of line.slice(1, -1)) glaze(pen.ctx, p.x + 1.2, p.y, 2.2, 3.4, 0, '#1d2220', 0.32);
  pen.hair(line, 0.7, d.ink, 0.85);
  pen.hair(line.map((p) => pt(p.x - 0.5, p.y)), 0.35, PAPER_FILL, 0.5);
  // The cheek under the eye, a curve of its bone.
  pen.hair(cub(at({ a: 664, h: 6 }), at({ a: 648, h: -20 }), at({ a: 620, h: -36 }), at({ a: 600, h: -30 }), 10), 0.4, d.ink, 0.5);
}

/** A big round eye: a red-bronze iris, a black pupil, a catchlight; wide awake, a worried brow over it. */
function eye(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const c = at(EYE);
  const r = EYE_R / PER_ART;
  pen.fill(ellipseAt(c.x, c.y, r * 1.32, r * 1.28, 0, 26), '#3b3a30', 0.85);
  const ball = ellipseAt(c.x, c.y, r, r, 0, 28);
  pen.fill(ball, P.irisDeep, 1);
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x - 0.3, c.y - 0.4, r * 0.2, c.x, c.y, r);
    g.addColorStop(0, '#f0a060');
    g.addColorStop(0.45, P.iris);
    g.addColorStop(0.85, P.irisDeep);
    g.addColorStop(1, '#2a0d08');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, 2 * r, 2 * r);
    pen.fill(ellipseAt(c.x - 0.1, c.y + 0.05, r * 0.56, r * 0.58, 0, 20), '#0b0705', 1);
    glaze(ctx, c.x, c.y + r * 0.7, r * 0.8, r * 0.3, 0, '#f6b070', 0.45);
  });
  pen.stroke(closed(ball), 0.75, d.ink, 1, false);
  pen.dot(c.x - r * 0.32, c.y - r * 0.34, r * 0.24, PAPER_FILL, 1);
  pen.dot(c.x + r * 0.36, c.y + r * 0.3, r * 0.1, PAPER_FILL, 0.7);
  pen.stroke(cub(pt(c.x - r * 1.5, c.y - r * 1.15), pt(c.x - r * 0.7, c.y - r * 1.9), pt(c.x + r * 0.6, c.y - r * 1.85), pt(c.x + r * 1.4, c.y - r * 1.3), 8), 0.6, d.ink, 0.85, false);
}

function teeth(d: Draw, edge: readonly Pt[], n: number, len: number, from: number, to: number, side: 1 | -1): void {
  const { pen } = d;
  const along = (u: number): Pt => {
    const f = u * (edge.length - 1);
    const i = Math.min(edge.length - 2, Math.floor(f));
    return lerpPt(edge[i]!, edge[i + 1]!, f - i);
  };
  for (let i = 0; i < n; i++) {
    const [u0, u1] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
    const [p0, p1] = [along(u0), along(u1)];
    const m = lerpPt(p0, p1, 0.5);
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const l = Math.hypot(dx, dy) || 1;
    const tip = pt(m.x + (-dy / l) * len * side, m.y + (dx / l) * len * side);
    const tri = [p0, tip, p1];
    pen.fill(tri, P.tooth, 1);
    pen.hair([p0, tip, p1], 0.22, d.ink, 0.7);
  }
}

/** The mouth: shut, a firm lip line with the lower teeth's tips just showing; open, both rows of blades. */
function mouth(d: Draw, o: Outline, pose: BodyPose): void {
  const { pen } = d;
  if (pose === 'open') {
    teeth(d, o.mouth, 5, 2.1, 0.04, 0.92, 1);
    teeth(d, o.lower, 5, 2.3, 0.12, 0.98, 1);
    return;
  }
  if (pose === 'bite') {
    // Clenched: both rows of blades bared and locked together.
    teeth(d, o.mouth, 6, 1.5, 0.02, 0.95, 1);
    teeth(d, o.lower, 6, 1.7, 0.08, 1, 1);
    return;
  }
  teeth(d, o.lower.slice(1), 3, 1.05, 0.25, 1, 1);
  pen.stroke(o.mouth, 0.85, d.ink, 1, false);
  const n = at({ a: 698, h: 28 });
  pen.dot(n.x, n.y, 0.42, d.ink, 0.8);
}

/** How far the lower jaw drops in each pose (radians). */
const DROP: Readonly<Record<BodyPose, number>> = { shut: 0, bite: 0.16, open: 0.6 };

function drawBody(d: Draw, pose: BodyPose): void {
  const { pen } = d;
  const open = pose !== 'shut';
  const o = outline(DROP[pose]);
  finsBehind(d);
  if (open) {
    const gap = [at(MOUTH_CORNER), at(UPPER_LIP), o.lower[o.lower.length - 1]!];
    pen.fill(gap, P.mouth, 1);
    pen.stroke(closed(gap), 0.6, d.ink, 0.9, false);
  }
  pen.fill(o.shape, PAPER_FILL, 1);
  pen.clipped(o.shape, () => {
    paintFlank(d, o.shape);
    texture(d, o.shape);
    gillCover(d);
  });
  const pelvicBase = (u: number): Pt => at({ a: 486 - 36 * u, h: -150 });
  fin(d, PELVIC_FIN, P.anal, P.bellyDeep, 0.95, 5, pelvicBase, alongLine(PELVIC_FIN.slice(1, 4)));
  eye(d);
  mouth(d, o, pose);
  pen.stroke(o.top, 1.7, d.ink, 1, false);
  pen.stroke(o.bottom, 1.7, d.ink, 1, false);
  if (open) pen.stroke(o.mouth, 0.9, d.ink, 1, false);
}

/** The tail fin from the tail stock back (+x), its edge a dark band with a pale rim. */
function drawTail(d: Draw): void {
  const { pen } = d;
  const { ctx } = pen;
  const local = (p: AH): Pt => pt((PEDUNCLE_A - p.a) / PER_ART, -p.h / PER_ART);
  const shape = TAIL_FIN.map(local);
  pen.fill(shape, PAPER_FILL, 0.9);
  pen.clipped(shape, () => {
    const g = ctx.createLinearGradient(0, 0, 24, 0);
    g.addColorStop(0, '#9aa49e');
    g.addColorStop(0.45, P.fin);
    g.addColorStop(0.78, '#3c433f');
    g.addColorStop(0.9, P.finDeep);
    g.addColorStop(1, '#4b524e');
    ctx.fillStyle = g;
    ctx.fillRect(-2, -24, 28, 48);
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const edge = shape[Math.round(2 + u * (shape.length - 5))]!;
      pen.hair([pt(0, (u - 0.5) * 9), edge], 0.3, P.finDeep, 0.6);
    }
    pen.crescent(shape, pt(0, -1.2), () => pen.fill(shape, P.finDeep, 0.3));
  });
  pen.stroke(closed(shape.slice(1, -1)), 1.1, d.ink, 1, false);
}

/** The pectoral fin, a small orange paddle swept back from behind the gill cover. */
function drawPec(d: Draw): void {
  const { pen } = d;
  const shape = [pt(0, -1.1), pt(4, -1.4), pt(9, 0.4), pt(11.5, 3.1), pt(8.5, 3.6), pt(3.5, 2.2), pt(0, 1.1)];
  pen.fill(shape, P.pec, 0.85);
  pen.clipped(shape, () => {
    for (let i = 0; i < 6; i++) pen.hair([pt(0.4, -0.8 + i * 0.36), pt(9 + i * 0.4, 0.2 + i * 0.6)], 0.25, '#9a4a2a', 0.6);
  });
  pen.stroke(closed(shape), 0.8, d.ink, 0.95, false);
}

export type BodyPose = 'shut' | 'bite' | 'open';
export const PIRANHA_BODY: SpriteArt<BodyPose> = { frame: 100, res: 7, poses: ['shut', 'bite', 'open'], draw: (d, pose) => drawBody(d, pose) };
export const PIRANHA_TAIL: SpriteArt<'tail'> = { frame: 60, res: 7, poses: ['tail'], draw: (d) => drawTail(d) };
export const PIRANHA_PEC: SpriteArt<'pec'> = { frame: 30, res: 8, poses: ['pec'], draw: (d) => drawPec(d) };
