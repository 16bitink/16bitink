import { createRng } from '../../../src/logic/rng';
import { ellipseAt, glaze } from '../../../src/art/critters/preyKit';
import { closed, cub, type Draw, pt, ribbon } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import { artX, drawShell, HIDE, PER_ART } from './armadilloShell';
import { armBottom, armTop, EYE_A } from './meal';

/**
 * The nine-banded armadillo from the side, facing +x: a long pointed face
 * under a paved head shield, a heavy brow over a small dark eye, tall bare
 * ears set close together, the armour (armadilloShell.ts), a bristly warm
 * belly, short scaly legs with big digging claws and a long tail in rings of
 * bone. The body is one sprite, origin on the axis at BODY_A; ears, legs and
 * tail are their own, hinged where they join.
 */
export type Face = 'grumpy' | 'alarm';

const EYE = pt(artX(EYE_A), -4.4);

function underBody(): Pt[] {
  const n = 60;
  const at = (i: number): number => 1 + (640 * i) / n;
  const top = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(i)), -Math.min(armTop(at(i)), 74) / PER_ART));
  const bottom = Array.from({ length: n + 1 }, (_, i) => pt(artX(at(n - i)), armBottom(at(n - i)) / PER_ART));
  return [...top, ...bottom];
}

function headShield(d: Draw): void {
  const rng = createRng(5201);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 17; c++) {
      const a = 34 + c * 8.6 + (r % 2) * 4.3;
      const y = -armTop(a) / PER_ART + 1.3 + r * 2;
      if (y > -4.6 + (a - 40) * 0.012 || Math.hypot(artX(a) - EYE.x, y - EYE.y) < 4.2) continue;
      const s = 0.72 + 0.42 * Math.min(1, a / 150);
      const shape = ellipseAt(artX(a), y, s * 1.25, s, 0.1, 8);
      d.pen.fill(shape.map((p) => pt(p.x, p.y + 0.2)), HIDE.dark, 0.4);
      d.pen.fill(shape, rng() > 0.5 ? HIDE.light : HIDE.base, 0.72);
    }
  }
  d.pen.hair(cub(pt(artX(30), -3.6), pt(artX(70), -5), pt(artX(140), -3), pt(artX(182), -6), 12), 0.36, HIDE.line, 0.6);
}

function eye(d: Draw, face: Face): void {
  const { pen } = d;
  const r = face === 'alarm' ? 3.7 : 3.4;
  glaze(d, EYE.x, EYE.y + 0.3, 6, 4.4, 0, HIDE.dark, 0.5);
  const ball = ellipseAt(EYE.x, EYE.y, r, r * 0.96, 0, 20);
  pen.fill(ball, '#120e12', 1);
  pen.clipped(ball, () => {
    glaze(d, EYE.x + 0.3, EYE.y + 1.2, 2.2, 1.6, 0, '#7a4a30', 0.85);
    if (face === 'grumpy') pen.fill([pt(EYE.x - 4, EYE.y - 5), pt(EYE.x + 4, EYE.y - 5), pt(EYE.x + 4.4, EYE.y + 0.2), pt(EYE.x - 4.4, EYE.y - 2.6)], '#8b827b', 1);
  });
  pen.stroke(closed(ball), 0.45, HIDE.line, 1, false);
  pen.dot(EYE.x + 1.1, EYE.y - (face === 'alarm' ? 1.3 : -0.3), face === 'alarm' ? 1.05 : 0.8, PAPER_FILL, 1);
  // The brow: down hard towards the snout when it's cross, thrown up when it's startled.
  if (face === 'grumpy') pen.stroke(cub(pt(EYE.x - 5.6, EYE.y - 4.4), pt(EYE.x - 1.8, EYE.y - 3.6), pt(EYE.x + 1.8, EYE.y - 1.6), pt(EYE.x + 5.6, EYE.y + 0.6), 10), 1.7, HIDE.line, 1, false);
  else pen.stroke(cub(pt(EYE.x - 4, EYE.y - 4), pt(EYE.x - 1.6, EYE.y - 6), pt(EYE.x + 1.4, EYE.y - 5.8), pt(EYE.x + 4, EYE.y - 3.6), 10), 0.7, HIDE.line, 0.95, false);
}

function snout(d: Draw, face: Face): void {
  const { pen } = d;
  const tip = artX(0);
  glaze(d, tip - 7, 1, 13, 5, 0, HIDE.pink, 0.72);
  const nose = ellipseAt(tip - 1.5, 0, 2.4, 2.7, 0, 16);
  pen.fill(nose, HIDE.pinkDeep, 0.95);
  pen.dot(tip - 0.7, -0.5, 0.6, HIDE.line, 1);
  pen.dot(tip - 2.4, -1.2, 0.45, PAPER_FILL, 0.6);
  if (face === 'alarm') {
    const mouth = ellipseAt(tip - 14, 4.4, 5, 1.9, 0.1, 18);
    pen.fill(mouth, '#5a2a30', 1);
    pen.stroke(closed(mouth), 0.45, HIDE.line, 1, false);
    return;
  }
  // The mouth, its corner pulled well down.
  pen.stroke(cub(pt(tip - 2.4, 2.6), pt(tip - 9, 3), pt(tip - 17, 3.4), pt(tip - 25, 7), 12), 0.6, HIDE.line, 0.95, false);
}

function bristles(d: Draw): void {
  const rng = createRng(5231);
  for (let i = 0; i < 130; i++) {
    const a = 60 + rng() * 560;
    const y = armBottom(a) / PER_ART - rng() * 4;
    d.pen.hair([pt(artX(a), y), pt(artX(a) - 1.6 - rng(), y + 1.8 + rng() * 1.6)], 0.2, rng() > 0.4 ? HIDE.claw : HIDE.dark, 0.7);
  }
}

function drawBody(d: Draw, face: Face): void {
  const { pen } = d;
  const under = underBody();
  pen.fill(under, PAPER_FILL, 1);
  pen.clipped(under, () => {
    pen.fill(under, HIDE.belly, 0.95);
    glaze(d, artX(95), -8, 32, 10, 0.12, HIDE.mid, 0.95);
    glaze(d, artX(195), 0, 10, 18, 0, HIDE.pinkDeep, 0.75);
    glaze(d, artX(390), 16, 70, 9, 0, HIDE.deep, 0.55);
    glaze(d, artX(110), 11, 26, 5, -0.15, HIDE.deep, 0.42);
    headShield(d);
    // The loose skin of the neck, in folds.
    for (let i = 0; i < 4; i++) pen.hair(cub(pt(artX(178 + i * 8), -13), pt(artX(186 + i * 8), -4), pt(artX(186 + i * 8), 5), pt(artX(176 + i * 8), 13), 9), 0.4, HIDE.line, 0.5);
    pen.crescent(under, pt(-1, -4), () => pen.hatch(under, 1.7, 0.9, 0.24, { color: HIDE.line, alpha: 0.5 }));
  });
  pen.stroke(closed(under), 1, d.ink, 1);
  bristles(d);
  snout(d, face);
  eye(d, face);
  drawShell(d);
}
export const ARMADILLO_BODY: SpriteArt<Face> = { frame: 180, res: 6, poses: ['grumpy', 'alarm'], draw: drawBody };

/** A tall bare ear standing up (-y) from its root. */
function drawEar(d: Draw, pose: 'near' | 'far'): void {
  const { pen } = d;
  const shape = [...cub(pt(-3, 2), pt(-9, -10), pt(-7.5, -25), pt(-1, -29), 14), ...cub(pt(-1, -29), pt(6.4, -25), pt(7.4, -10), pt(3.2, 2), 14).slice(1)];
  pen.fill(shape, PAPER_FILL, 1);
  pen.clipped(shape, () => {
    pen.fill(shape, pose === 'near' ? '#a58d84' : '#76686a', 0.96);
    glaze(d, 1.2, -13, 4.6, 12, 0.03, HIDE.pink, pose === 'near' ? 0.95 : 0.5);
    glaze(d, 1.6, -7, 2.4, 8, 0, HIDE.pinkDeep, 0.75);
    for (const x of [-3.4, -1, 1.6, 4]) pen.hair(cub(pt(x * 0.5, 0), pt(x, -8), pt(x * 1.1, -16), pt(x * 0.8, -23), 9), 0.22, HIDE.line, 0.35);
    pen.crescent(shape, pt(1.6, 0), () => pen.fill(shape, HIDE.dark, 0.35));
  });
  pen.stroke(closed(shape), 0.85, d.ink, 1);
}
export const ARMADILLO_EAR: SpriteArt<'near' | 'far'> = { frame: 70, res: 6, poses: ['near', 'far'], draw: drawEar };

function scales(d: Draw, shape: readonly Pt[], y0: number, y1: number): void {
  const rng = createRng(5251);
  d.pen.clipped(shape, () => {
    for (let y = y0; y < y1; y += 2.3) {
      for (let x = -9; x < 10; x += 2.7) {
        const p = pt(x + (Math.round((y - y0) / 2.3) % 2) * 1.35 + (rng() - 0.5) * 0.3, y);
        d.pen.fill(ellipseAt(p.x, p.y, 1.15, 0.95, 0, 8), HIDE.light, 0.5);
        d.pen.hair(cub(pt(p.x - 1.2, p.y), pt(p.x - 0.8, p.y + 1.2), pt(p.x + 0.8, p.y + 1.2), pt(p.x + 1.2, p.y), 6), 0.2, HIDE.line, 0.5);
      }
    }
  });
}

function claws(d: Draw, at: Pt, sizes: readonly number[]): void {
  sizes.forEach((len, i) => {
    const y = at.y - 2.6 + i * 1.35;
    const claw = [...cub(pt(at.x, y - 1.1), pt(at.x + len * 0.5, y - 1.7), pt(at.x + len * 0.9, y - 0.4), pt(at.x + len, y + 1.5), 8), ...cub(pt(at.x + len, y + 1.5), pt(at.x + len * 0.6, y + 0.8), pt(at.x + len * 0.3, y + 1), pt(at.x, y + 1.1), 8).slice(1)];
    d.pen.fill(claw, HIDE.claw, 1);
    d.pen.fill(claw.map((p) => pt(p.x, p.y + 0.5)), HIDE.warm, 0.3);
    d.pen.stroke(closed(claw), 0.45, d.ink, 1, false);
  });
}

/** A leg hanging +y from its joint; the foot points +x, its sole 24 units down. */
function drawLeg(d: Draw, pose: 'fore' | 'hind'): void {
  const { pen } = d;
  const hind = pose === 'hind';
  const spine = hind ? cub(pt(-1, -8), pt(3, 2), pt(-5, 12), pt(-3, 23), 14) : cub(pt(0, -8), pt(-1.5, 2), pt(1.5, 12), pt(0, 23), 14);
  const limb = ribbon(spine, (u) => (hind ? 23 - 14 * u ** 0.7 : 16.5 - 7.5 * Math.sin((Math.PI / 2) * u) ** 1.2)).shape;
  const foot = ellipseAt(spine[14]!.x + 3.6, 24.2, hind ? 8 : 6.4, 3.3, 0.02, 20);
  for (const shape of [foot, limb]) {
    pen.fill(shape, PAPER_FILL, 1);
    pen.fill(shape, '#9c8d84', 0.95);
    scales(d, shape, shape === limb ? 2 : 21, 30);
    pen.crescent(shape, pt(3, -1), () => pen.fill(shape, HIDE.dark, 0.32));
    pen.crescent(shape, pt(1.4, -1), () => pen.fill(shape, HIDE.dark, 0.4));
    pen.crescent(shape, pt(4, -2), () => pen.hatch(shape, 1.5, 0.8, 0.22, { color: HIDE.line, alpha: 0.5 }));
    pen.stroke(shape === limb ? limb : closed(shape), 0.9, d.ink, 1);
  }
  pen.fill(ellipseAt(spine[13]!.x + 0.8, 22.4, 3.6, 2.2, 0, 12), '#a3948a', 1);
  claws(d, pt(spine[14]!.x + (hind ? 9 : 7.4), 24.6), hind ? [5.6, 7, 6] : [6.6, 9.4, 8.6]);
  fadeRoot(pen.ctx);
}
/** The leg grows out of the belly: its root fades away. */
function fadeRoot(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const g = ctx.createLinearGradient(0, -3, 0, 3);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-30, -30, 60, 33);
  ctx.restore();
}
export const ARMADILLO_LEG: SpriteArt<'fore' | 'hind'> = { frame: 80, res: 6, poses: ['fore', 'hind'], draw: drawLeg };

/** The tail, growing -x from the rump and down to trail along the ground: bone rings, each lapping the next. */
function drawTail(d: Draw): void {
  const { pen } = d;
  const spine = cub(pt(6, -1), pt(-14, 5), pt(-19, 24), pt(-36, 34), 60);
  const width = (u: number): number => 13 * (1 - u) ** 0.85 + 1.1;
  const { shape, top, bot } = ribbon(spine, width);
  pen.fill(shape, PAPER_FILL, 1);
  pen.clipped(shape, () => {
    pen.fill(shape, HIDE.base, 0.95);
    for (let i = 3; i < 59; i += 4) {
      const [a, b, c, e] = [top[i]!, bot[i]!, top[Math.min(60, i + 2)]!, bot[Math.min(60, i + 2)]!];
      pen.fill([a, c, e, b], HIDE.light, 0.55);
      const mid = pt((a.x + b.x) / 2 - 0.9, (a.y + b.y) / 2 + 0.6);
      pen.hair(cub(a, mid, mid, b, 8), 0.55, HIDE.line, 0.9);
      for (const v of [0.25, 0.5, 0.75]) {
        const p = pt(a.x + (b.x - a.x) * v, a.y + (b.y - a.y) * v);
        const q = pt(c.x + (e.x - c.x) * v, c.y + (e.y - c.y) * v);
        pen.hair([p, q], 0.22, HIDE.line, 0.6);
      }
    }
    pen.fill([...bot, ...spine.map((p, i) => pt((p.x + bot[i]!.x) / 2, (p.y + bot[i]!.y) / 2)).reverse()], HIDE.dark, 0.42);
  });
  pen.stroke(closed(shape), 0.95, d.ink, 1);
}
export const ARMADILLO_TAIL: SpriteArt<'tail'> = { frame: 110, res: 6, poses: ['tail'], draw: drawTail };
