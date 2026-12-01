import { createRng } from '../../../src/logic/rng';
import { ellipseAt, glaze, petalBlade } from '../../../src/art/critters/birdKit';
import { mapWing } from '../../../src/art/critters/birdWing';
import { EGRET, egretFeather, egretPlumage, openWing, paintOpenWing, plumes } from '../../../src/art/chapters/floodedCrittersEgretWing';
import { bezier, closed, cub, type Draw, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import { bodyBottom, bodyTop, EGRET_BODY } from './shape';

/**
 * The great egret from the side, facing +x (art y down): the game's egret
 * (src/art/chapters/floodedCrittersEgret*.ts) walked round to the camera
 * with its paint box: white plumage shaped by cool blue-grey shade, the
 * lacy breeding plumes over the tail, the dagger of a yellow bill (always
 * shut), golden eyes behind green-yellow lores. Its body follows shape.ts,
 * so the lump in the snake is its shape. The neck and the long black legs
 * are drawn live (egretDraw.ts), so they can stretch, fold and kick.
 */
export const E = EGRET;
/** World units per art unit for the body and head; the wing is drawn bigger. */
export const PER_ART = 6;
export const WING_PER = 8.5;
/** The body sprite's origin, along its axis (world units). */
export const BODY_A = EGRET_BODY / 2;

const artOf = (a: number, h: number): Pt => pt((a - BODY_A) / PER_ART, -h / PER_ART);

function bodyShape(): Pt[] {
  const n = 48;
  const at = (i: number): number => (EGRET_BODY * i) / n;
  const top = Array.from({ length: n + 1 }, (_, i) => artOf(at(i), bodyTop(at(i))));
  const bottom = Array.from({ length: n - 1 }, (_, i) => artOf(at(n - 1 - i), -bodyBottom(at(n - 1 - i))));
  return [...top, ...bottom];
}

/** The near wing folded along its side: a covert patch over long primaries lying back over the tail. */
function foldedWing(d: Draw, rng: () => number): void {
  for (let i = 0; i < 5; i++) {
    const f = petalBlade(pt(14 - i * 3, -8 + i * 1.6), Math.PI + 0.1 - i * 0.03, 34 - i * 3, 7.2, -0.04);
    egretFeather(d, f, 7.2, 0.5);
  }
  const coverts = [
    ...cub(pt(22, -11), pt(24, -2), pt(14, 5.5), pt(0, 5), 12),
    ...cub(pt(0, 5), pt(-12, 4.5), pt(-16, -4), pt(-10, -9.5), 10).slice(1),
    ...cub(pt(-10, -9.5), pt(-2, -13.5), pt(14, -14), pt(22, -11), 10).slice(1, -1),
  ];
  egretPlumage(d, coverts, rng, { n: 46, size: 3.4, line: 0.42 });
}

function drawBody(d: Draw): void {
  const rng = createRng(15911);
  const shape = bodyShape();
  // The plumes trail from the back past the tail, under the wing.
  plumes(d, pt(10, -12), 56, 3.6, 2);
  egretPlumage(d, shape, rng, { n: 160, size: 4.2, line: 0.75 });
  // Countershading: the belly in cool shade, the back lit warm.
  d.pen.clipped(shape, () => {
    glaze(d, 4, 13, 42, 7, 0, E.shade, 0.32);
    glaze(d, -6, -12, 34, 5, 0, PAPER_FILL, 0.5);
  });
  foldedWing(d, rng);
  plumes(d, pt(6, -14), 50, 2.4, -1.5);
}

export const EGRET_BODY_ART: SpriteArt<'body'> = { frame: 120, res: 7, poses: ['body'], draw: drawBody };

// ---------------------------------------------------------------- the head

/** The bill from the side, shut: a long dagger, the culmen ridged, the line where the mandibles meet. */
function bill(d: Draw, x0: number, len: number): void {
  const { pen } = d;
  const tip = pt(x0 + len, 0.2);
  const shape = [
    pt(x0, -2.5), ...bezier(pt(x0 + 2, -2.6), pt(x0 + len * 0.55, -1.9), tip, 10),
    ...bezier(tip, pt(x0 + len * 0.6, 1.5), pt(x0 + 2, 2.1), 10).slice(1), pt(x0, 2),
  ];
  pen.fill(shape.map((p) => pt(p.x + 0.6, p.y + 1.4)), d.ink, 0.12);
  pen.fill(shape, E.bill, 1);
  pen.clipped(shape, () => {
    pen.crescent(shape, pt(-0.3, -1.1), () => pen.fill(shape, E.billDeep, 0.55));
    glaze(d, x0 + len * 0.8, 0.2, len * 0.2, 1.4, 0, E.billDeep, 0.35);
    glaze(d, x0 + 4, -1.5, 5, 1, 0, '#f6e27a', 0.6);
  });
  pen.hair([pt(x0 + 2, -1.6), pt(x0 + len * 0.85, -0.5)], 0.45, PAPER_FILL, 0.6);
  // Shut: the gape line runs straight to the tip.
  pen.hair([pt(x0 - 1.2, 0.5), pt(x0 + len * 0.5, 0.45), pt(x0 + len * 0.97, 0.25)], 0.5, E.billDeep, 0.95);
  pen.hair([pt(x0 - 1.2, 0.5), pt(x0 + len * 0.6, 0.45)], 0.35, d.ink, 0.7);
  pen.stroke(closed(shape), 0.55, d.ink, 0.95, false);
}

/** The eye: golden, a catchlight; wide open in alarm, the bare yellow-green ring round it showing. */
function eye(d: Draw, c: Pt, alarm: boolean): void {
  const { pen } = d;
  const { ctx } = pen;
  const r = alarm ? 2.25 : 1.55;
  pen.fill(ellipseAt(c.x, c.y, r * 1.45, r * 1.35, 0, 20), E.lore, alarm ? 0.95 : 0.7);
  const ball = ellipseAt(c.x, c.y, r, r, 0, 22);
  pen.fill(ball, E.eye, 1);
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(c.x + 0.3, c.y + 0.4, r * 0.2, c.x, c.y, r * 1.05);
    g.addColorStop(0, '#f6dc58');
    g.addColorStop(0.7, E.eye);
    g.addColorStop(1, '#9c7a18');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - r, c.y - r, 2 * r, 2 * r);
    pen.fill(ball.map((p) => pt(p.x, p.y + r * 0.55)), '#7a5a10', 0.35);
  });
  pen.dot(c.x + (alarm ? 0.15 : 0.2), c.y, r * (alarm ? 0.36 : 0.5), '#0e0c0e', 1);
  pen.stroke(closed(ball), 0.42, d.ink, 1, false);
  pen.dot(c.x + r * 0.32, c.y - r * 0.36, r * 0.26, PAPER_FILL, 1);
  pen.dot(c.x - r * 0.4, c.y + r * 0.35, r * 0.1, PAPER_FILL, 0.7);
  if (alarm) pen.hair([pt(c.x - r * 1.6, c.y - r * 1.25), pt(c.x, c.y - r * 1.75), pt(c.x + r * 1.5, c.y - r * 1.4)], 0.5, d.ink, 0.85);
  else pen.hair([pt(c.x - r * 1.1, c.y - r * 0.55), pt(c.x + r * 1.1, c.y - r * 0.6)], 0.45, d.ink, 0.8);
}

type HeadPose = 'calm' | 'alarm';

/** The head, its origin at the nape where the neck joins, the bill along +x. */
function drawHead(d: Draw, pose: HeadPose): void {
  const { pen } = d;
  const alarm = pose === 'alarm';
  const skull = [
    ...cub(pt(-1.5, 2.9), pt(3, 4.4), pt(8.5, 4.2), pt(12.6, 2), 10),
    ...cub(pt(12.6, 2), pt(13.2, 0), pt(13, -2), pt(12.4, -2.6), 4).slice(1),
    ...cub(pt(12.4, -2.6), pt(10, -5.6), pt(4, -6.4), pt(0.5, -4.2), 10).slice(1),
    ...cub(pt(0.5, -4.2), pt(-1, -3), pt(-1.8, 0), pt(-1.5, 2.9), 6).slice(1, -1),
  ];
  pen.fill(skull, PAPER_FILL, 1);
  pen.fill(skull, E.white, 0.9);
  pen.clipped(skull, () => {
    pen.crescent(skull, pt(-0.6, -1.4), () => pen.fill(skull, E.cool, 0.7));
    pen.crescent(skull, pt(-0.3, -0.7), () => pen.fill(skull, E.shade, 0.25));
    glaze(d, 5, -3.5, 5, 1.6, 0, PAPER_FILL, 0.8);
    for (let i = 0; i < 9; i++) pen.hair([pt(1 + i * 1.2, 3.6 - (i % 3) * 0.3), pt(-0.5 + i * 1.2, 2.4)], 0.22, E.shade, 0.45);
  });
  // The lores: bare green-yellow skin from the eye to the bill.
  const lore = [pt(8, -2.4), pt(13.2, -1.8), pt(13.4, 0.6), pt(9.5, 0.2)];
  pen.fill(lore, E.lore, 0.9);
  pen.clipped(lore, () => glaze(d, 12, -1.2, 2, 1, 0, '#e6e690', 0.6));
  bill(d, 12.4, 27);
  pen.stroke(closed(skull), 0.6, d.ink, 0.95, false);
  eye(d, pt(8.6, -1.5), alarm);
}

export const EGRET_HEAD_ART: SpriteArt<HeadPose> = { frame: 92, res: 8, poses: ['calm', 'alarm'], draw: drawHead };

// ---------------------------------------------------------------- the wings

type WingPose = 'near' | 'far';

/** A spread wing from the shoulder (the origin), its span up (−y), its feathers trailing back (−x). */
function drawWing(d: Draw, pose: WingPose): void {
  const rng = createRng(pose === 'near' ? 15921 : 15931);
  const w = mapWing(openWing(false), (p) => pt(p.x - 4, -(p.y - 5)));
  paintOpenWing(d, w, rng);
  // The far wing lies in the body's shade.
  if (pose === 'far') {
    const { ctx } = d.pen;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = E.shade;
    ctx.globalAlpha = 0.38;
    ctx.fillRect(-60, -60, 120, 120);
    ctx.restore();
  }
}

export const EGRET_WING_ART: SpriteArt<WingPose> = { frame: 84, res: 6, poses: ['near', 'far'], draw: drawWing };

/** A wisp of down: a few soft white barbs from one point, along +x. */
function drawTuft(d: Draw): void {
  const { pen } = d;
  for (let i = 0; i < 9; i++) {
    const a = -0.7 + i * 0.17;
    const end = pt(Math.cos(a) * (8 + (i % 3) * 1.5), Math.sin(a) * (8 + (i % 3) * 1.5));
    const line = bezier(pt(0, 0), pt(end.x * 0.5, end.y * 0.5 - 1), end, 6);
    pen.stroke(line, 1.3, PAPER_FILL, 0.95, false);
    pen.hair(line, 0.35, E.shade, 0.7);
  }
  pen.dot(0, 0, 0.9, E.cool, 1);
}

export const EGRET_TUFT_ART: SpriteArt<'tuft'> = { frame: 26, res: 8, poses: ['tuft'], draw: drawTuft };
