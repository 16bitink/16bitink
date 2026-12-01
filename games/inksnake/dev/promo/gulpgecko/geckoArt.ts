import { createRng } from '../../../src/logic/rng';
import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { G, type Map } from './geckoFrame';
import { EAR, EYE, GECKO_LEN, geckoBottom, geckoTop, HEAD_LEN, MOUTH, outline, TAIL_FROM } from './shape';

/**
 * The tokay gecko from the side, painted in the game's tokay colours
 * (chapters/rainforestCrittersTokay.ts): a blue-grey back washed lighter
 * where the light falls, a pale belly, bright orange-red spots all over
 * with pale bluish ones between them, rows of small tubercles, a deep
 * head with a huge golden eye (a vertical slit pupil, its scaly lid rim
 * and a catchlight), the long shut lip line, and a tail ringed pale and
 * dark. Drawn in its own frame (geckoFrame.ts); the legs are geckoLimbs.ts.
 */
export const TOKAY = {
  base: '#7d8db0',
  light: '#aab6d0',
  deep: '#2c3350',
  flank: '#5b6889',
  orange: '#f0642c',
  orangeLit: '#ff9a52',
  orangeDeep: '#a33a18',
  pale: '#dbe4f4',
  belly: '#e4e6ec',
  ring: '#46507a',
  band: '#d3ddef',
  pad: '#c3cad9',
  lamella: '#7f879c',
  iris: '#e9a93a',
  irisLit: '#ffd77a',
  irisDeep: '#8e5418',
  lip: '#cdd5e6',
} as const;
const T = TOKAY;

/** A strip along the gecko between two heights given as shares of its top (+) and bottom (−) edges. */
function band(m: Map, from: number, to: number, hi: number, lo: number, step = 8): Pt[] {
  const h = (a: number, s: number): number => (s >= 0 ? s * geckoTop(a) : s * geckoBottom(a));
  const top: Pt[] = [];
  const bottom: Pt[] = [];
  for (let a = from; a <= to; a += step) {
    top.push(m(a, h(a, hi)));
    bottom.push(m(a, h(a, lo)));
  }
  return [...top, ...bottom.reverse()];
}

/** Spots: (a, share of the side's height, radius in world units, orange or pale). */
function spotList(): readonly (readonly [number, number, number, 'o' | 'p'])[] {
  const rng = createRng(17211);
  const out: [number, number, number, 'o' | 'p'][] = [];
  const rows = [
    { h: 0.72, from: 160, to: 450, gap: 44, r: 13, k: 'o' as const, off: 0 },
    { h: 0.28, from: 170, to: 440, gap: 46, r: 14, k: 'o' as const, off: 22 },
    { h: -0.22, from: 185, to: 420, gap: 48, r: 12, k: 'o' as const, off: 6 },
    { h: 0.5, from: 175, to: 440, gap: 46, r: 7.5, k: 'p' as const, off: 18 },
    { h: 0.04, from: 190, to: 425, gap: 48, r: 7, k: 'p' as const, off: 40 },
  ];
  for (const row of rows) {
    for (let a = row.from + row.off; a <= row.to; a += row.gap) {
      out.push([a + (rng() - 0.5) * 14, row.h + (rng() - 0.5) * 0.12, row.r * (0.8 + rng() * 0.4), row.k]);
    }
  }
  // The head's own: small orange spots over the crown and temple, and along the tail's base.
  for (const [a, h, r] of [[20, 0.55, 6], [38, 0.72, 7], [96, 0.66, 8], [112, 0.3, 7], [138, 0.68, 7], [100, -0.08, 6], [140, -0.12, 6], [478, 0.42, 9], [492, -0.2, 7], [530, 0.4, 7]] as const) {
    out.push([a, h, r, 'o']);
  }
  return out;
}
const SPOTS = spotList();

function spotAt(m: Map, a: number, s: number): Pt {
  return m(a, s >= 0 ? s * geckoTop(a) : s * geckoBottom(a));
}

function paintSpots(d: Draw, m: Map): void {
  const { pen } = d;
  const rng = createRng(17233);
  for (const [a, s, r, k] of SPOTS) {
    const c = spotAt(m, a, s);
    const rr = r / G;
    const shape = oval(c.x, c.y, rr * (1 + rng() * 0.15), rr * (0.82 + rng() * 0.15), 14).map((p) => pt(p.x + (rng() - 0.5) * rr * 0.18, p.y + (rng() - 0.5) * rr * 0.18));
    if (k === 'o') {
      pen.fill(shape, T.orange, 0.95);
      pen.clipped(shape, () => {
        pen.crescent(shape, pt(rr * 0.35, -rr * 0.45), () => pen.fill(shape, T.orangeDeep, 0.45));
        glaze(pen.ctx, c.x + rr * 0.25, c.y - rr * 0.3, rr * 0.55, rr * 0.4, 0, T.orangeLit, 0.7);
      });
      pen.hair(closed(shape).slice(6, 14), 0.16, d.ink, 0.45);
    } else {
      pen.fill(shape, T.pale, 0.85);
      pen.clipped(shape, () => pen.crescent(shape, pt(rr * 0.3, -rr * 0.4), () => pen.fill(shape, T.base, 0.35)));
    }
  }
}

/** Tubercles: small raised bumps in rows down the flank, lit on top, a hair of shade under each. */
function tubercles(d: Draw, m: Map): void {
  const { pen } = d;
  const rng = createRng(17251);
  for (const s of [0.85, 0.58, 0.34, 0.08, -0.16]) {
    for (let a = 170 + rng() * 20; a < 445; a += 22 + rng() * 10) {
      const c = spotAt(m, a, s + (rng() - 0.5) * 0.08);
      const r = 0.55 + rng() * 0.25;
      pen.fill(oval(c.x, c.y + r * 0.35, r, r * 0.55, 8), T.deep, 0.28);
      pen.fill(oval(c.x, c.y, r * 0.8, r * 0.55, 8), T.light, 0.55);
    }
  }
  // Fine granular scales: a stipple of hairlines over the whole side.
  for (let i = 0; i < 260; i++) {
    const a = 140 + rng() * 680;
    const s = (rng() - 0.5) * 1.6;
    if (a > GECKO_LEN - 20) continue;
    const c = spotAt(m, a, s);
    pen.hair([pt(c.x - 0.35, c.y), pt(c.x + 0.35, c.y + 0.12)], 0.12, T.deep, 0.35);
  }
}

/** The tail's rings: pale bands between the blue-grey ones, curved a little round it. */
function tailRings(d: Draw, m: Map): void {
  const { pen } = d;
  for (let a = TAIL_FROM + 34; a < GECKO_LEN - 24; a += 50) {
    const w = 22 * (1 - (a - TAIL_FROM) / 520);
    const edge = (x: number): Pt[] => Array.from({ length: 9 }, (_, i) => {
      const s = -1 + (i / 8) * 2;
      const h = s >= 0 ? s * geckoTop(x) : s * geckoBottom(x);
      return m(x + 6 * s * s, h);
    });
    const front = edge(a);
    const back = edge(a + w);
    const ring = [...front, ...[...back].reverse()];
    pen.fill(ring, T.band, 0.9);
    pen.clipped(ring, () => pen.fill(ring.map((p) => pt(p.x, p.y + 0.9)), T.lamella, 0.25));
    pen.hair(front, 0.32, T.ring, 0.85);
    pen.hair(back, 0.32, T.ring, 0.85);
  }
}

/** The big golden eye: a scaly rim (its lid), a vertical slit pupil, a catchlight. */
function eye(d: Draw, m: Map, alarm: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  const c = m(EYE.a, EYE.h);
  const r = EYE.r / G;
  const rim = oval(c.x, c.y, r * 1.32, r * 1.22, 24);
  pen.fill(rim.map((p) => pt(p.x - 0.15, p.y + 0.35)), d.ink, 0.35);
  pen.fill(rim, T.base, 1);
  pen.clipped(rim, () => {
    glaze(ctx, c.x, c.y - r * 0.9, r * 1.2, r * 0.5, 0, T.light, 0.7);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      pen.dot(c.x + Math.cos(a) * r * 1.16, c.y + Math.sin(a) * r * 1.08, r * 0.13, T.deep, 0.4);
    }
  });
  const ball = oval(c.x, c.y, r, r * 0.94, 26);
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x - r * 0.2, c.y - r * 0.25, r * 0.1, c.x, c.y, r * 1.05);
    g.addColorStop(0, T.irisLit);
    g.addColorStop(0.5, T.iris);
    g.addColorStop(0.88, T.irisDeep);
    g.addColorStop(1, '#3a2008');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      pen.hair([pt(c.x + Math.cos(a) * r * 0.3, c.y + Math.sin(a) * r * 0.3), pt(c.x + Math.cos(a) * r * 0.9, c.y + Math.sin(a) * r * 0.86)], 0.08, T.irisDeep, 0.5);
    }
    // The slit, its edges wavy as a tokay's, a little wider in alarm.
    const w = r * (alarm ? 0.2 : 0.12);
    const slit: Pt[] = [];
    for (let i = 0; i <= 10; i++) {
      const y = c.y - r * 0.96 + (i / 10) * r * 1.92;
      const wave = 1 + 0.12 * Math.sin(i * 1.9);
      slit.push(pt(c.x + w * wave * Math.cos(((y - c.y) / r) * 1.2), y));
    }
    for (let i = 10; i >= 0; i--) {
      const y = c.y - r * 0.96 + (i / 10) * r * 1.92;
      const wave = 1 + 0.12 * Math.sin(i * 1.9 + 1);
      slit.push(pt(c.x - w * wave * Math.cos(((y - c.y) / r) * 1.2), y));
    }
    pen.fill(slit, '#0c0a08', 1);
    // The lid's shade over the top of the eye.
    pen.fill(ball.map((p) => pt(p.x, p.y - r * 1.45)), T.deep, 0.45);
  });
  pen.stroke(closed(ball), 0.32, d.ink, 1, false);
  // The lid line: the fold of the brow over it, and a lighter one under.
  pen.hair(cub(pt(c.x + r * 1.25, c.y - r * 0.2), pt(c.x + r * 0.9, c.y - r * 1.35), pt(c.x - r * 0.9, c.y - r * 1.4), pt(c.x - r * 1.3, c.y - r * 0.35), 12), 0.36, d.ink, 0.9);
  pen.hair(cub(pt(c.x + r * 1.1, c.y + r * 0.45), pt(c.x + r * 0.6, c.y + r * 1.2), pt(c.x - r * 0.6, c.y + r * 1.2), pt(c.x - r * 1.1, c.y + r * 0.5), 10), 0.22, d.ink, 0.55);
  pen.dot(c.x + r * 0.38, c.y - r * 0.42, r * 0.2, PAPER_FILL, 1);
  pen.dot(c.x - r * 0.35, c.y + r * 0.45, r * 0.08, PAPER_FILL, 0.7);
}

/** The head's own marks: the pale lip scales and the long shut lip line, the nostril, the ear. */
function headMarks(d: Draw, m: Map): void {
  const { pen } = d;
  const lip = MOUTH.map((p) => m(p.a, p.h));
  const upperLip = MOUTH.map((p) => m(p.a, p.h + 7));
  const lowerLip = MOUTH.map((p) => m(p.a, p.h - 7));
  pen.fill([...upperLip, ...[...lowerLip].reverse()], T.lip, 0.75);
  for (let i = 0; i < 9; i++) {
    const a = 6 + i * 10;
    pen.hair([m(a, -2 - a * 0.1 + 6), m(a + 1, -2 - a * 0.1)], 0.14, T.deep, 0.5);
  }
  pen.stroke(lip, 0.55, d.ink, 1, false);
  pen.hair(cub(lip[3]!, m(110, -16), m(114, -11), m(112, -6), 6), 0.3, d.ink, 0.7);
  const n = m(6, 3);
  pen.fill(oval(n.x, n.y, 0.55, 0.42, 10), d.ink, 0.9);
  const e = m(EAR.a, EAR.h);
  pen.fill(oval(e.x, e.y, 0.9, 1.3, 12), T.deep, 0.85);
  pen.hair(closed(oval(e.x, e.y, 0.9, 1.3, 12)), 0.15, d.ink, 0.7);
  const crown = m(80, 48);
  glaze(pen.ctx, crown.x, crown.y, 6, 2.2, 0, T.light, 0.7);
}

/** The body: head, trunk and tail, everything but the legs. */
export function paintBody(d: Draw, m: Map, alarm: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  const shape = outline(6).map((p) => m(p.a, p.h));
  pen.fill(shape, PAPER_FILL, 1);
  pen.fill(shape, T.base, 0.95);
  pen.clipped(shape, () => {
    // The back lit, the lower flank deepening, the belly pale: countershaded.
    for (let a = 10; a < GECKO_LEN; a += 30) {
      const c = m(a, 0.62 * geckoTop(a));
      glaze(ctx, c.x, c.y, 7, Math.max(1, geckoTop(a) / G) * 0.55, 0, T.light, 0.55);
    }
    pen.fill(band(m, 0, GECKO_LEN, -0.05, -0.75), T.flank, 0.4);
    pen.fill(band(m, 140, 445, -0.55, -1.2), T.belly, 0.75);
    pen.fill(band(m, 150, 435, -0.75, -1.2), T.belly, 0.6);
    pen.fill(band(m, 445, GECKO_LEN, -0.5, -1.2), T.belly, 0.35);
    pen.fill(band(m, 20, HEAD_LEN + 20, -0.45, -1.2), T.belly, 0.55);
    tailRings(d, m);
    paintSpots(d, m);
    tubercles(d, m);
    // The core shadow along the lower flank, above the pale belly, hatched thin.
    const core = band(m, 160, 435, -0.18, -0.55);
    pen.fill(core, T.deep, 0.22);
    for (let a = 165; a < 430; a += 9) pen.hair([m(a, -0.22 * geckoBottom(a)), m(a + 6, -0.5 * geckoBottom(a))], 0.12, d.ink, 0.35);
    headMarks(d, m);
  });
  eye(d, m, alarm);
  // The belly's line and the throat's fold, thin.
  pen.hair(Array.from({ length: 27 }, (_, i) => m(150 + i * 11, -0.58 * geckoBottom(150 + i * 11))), 0.18, d.ink, 0.35);
  pen.hair([m(146, -36), m(156, -16), m(162, 8)], 0.2, d.ink, 0.5);
  pen.stroke(closed(shape), 1.05, d.ink, 1);
}
