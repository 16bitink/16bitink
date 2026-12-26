import { PYTHON_ART } from '../../../src/art/chapters/jungleRivalsPython';
import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import { makeCanvas } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import { PYTHON_LOWER, PYTHON_UPPER } from '../gulpopossum/pythonJaws';
import { bakeSprite, bakeStrip, type Sprite, type Strip } from '../sprites';
import type { SnakeEye } from './story';

/**
 * The Burmese python's art: the opossum short's painted side head and the
 * game's rock python body, with a bigger, acting eye (it looks up at the fan,
 * half shuts, squeezes, smiles). pythonDraw.ts melts its back into the skin.
 */
const EYE = pt(28.4, -7);
const R = 5.1;
const C = { lid: '#cfb98c', lidDeep: '#a88b5e', line: '#3a2a1c', iris: '#d9952f', lit: '#f6cf6e', deep: '#5e3514', pupil: '#0b0806', shadow: '#4a3424' } as const;
/** Where each look points the pupil, and how far the lid is down. */
const LOOKS: Readonly<Record<'look' | 'up' | 'half', { x: number; y: number; lid: number }>> = {
  look: { x: 1.3, y: 0.5, lid: 0.3 }, up: { x: 0.9, y: -1.9, lid: 0.02 }, half: { x: 0.9, y: -0.4, lid: 1.05 },
};

function shutEye(d: Draw, happy: boolean): void {
  const { pen } = d;
  const c = EYE;
  pen.fill(oval(c.x, c.y, R, R * 0.95, 26), C.lid, 1);
  pen.fill(oval(c.x, c.y - 1.6, R * 0.8, R * 0.5, 20), '#e6d8b6', 0.6);
  const line = happy
    ? cub(pt(c.x - R, c.y + 1.4), pt(c.x - 2.4, c.y - 4), pt(c.x + 2.4, c.y - 4), pt(c.x + R, c.y + 1.4), 12)
    : cub(pt(c.x - R, c.y - 0.6), pt(c.x - 2, c.y + 2.4), pt(c.x + 2, c.y + 2.4), pt(c.x + R, c.y - 0.6), 12);
  pen.stroke(line, 1.5, C.line, 1, false);
}

function openEye(d: Draw, look: 'look' | 'up' | 'half'): void {
  const { pen } = d;
  const { ctx } = pen;
  const { x, y, lid } = LOOKS[look];
  const ball = oval(EYE.x, EYE.y, R, R * 0.96, 30);
  pen.fill(oval(EYE.x, EYE.y + 0.3, R + 1.1, R + 1, 28), C.shadow, 0.4);
  pen.clipped(ball, () => {
    const g = ctx.createRadialGradient(EYE.x + x * 0.4, EYE.y + y * 0.4, 0.4, EYE.x, EYE.y, R * 1.05);
    g.addColorStop(0, C.lit);
    g.addColorStop(0.6, C.iris);
    g.addColorStop(1, C.deep);
    ctx.fillStyle = g;
    ctx.fillRect(EYE.x - R, EYE.y - R, 2 * R, 2 * R);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      pen.hair([pt(EYE.x + x + Math.cos(a) * 1.8, EYE.y + y + Math.sin(a) * 2.6), pt(EYE.x + x * 0.4 + Math.cos(a) * 4.4, EYE.y + y * 0.4 + Math.sin(a) * 4.4)], 0.2, C.deep, 0.45);
    }
    pen.fill(oval(EYE.x + x, EYE.y + y, 1.35, look === 'up' ? 3 : 3.5, 22), C.pupil, 1);
    const edge = EYE.y - R + 2 * R * lid;
    pen.fill([pt(EYE.x - R, EYE.y - R - 1), pt(EYE.x + R, EYE.y - R - 1), pt(EYE.x + R, edge - 0.6), pt(EYE.x, edge + 0.7), pt(EYE.x - R, edge - 0.2)], C.lid, 1);
    if (lid > 0.1) pen.stroke([pt(EYE.x - R, edge - 0.2), pt(EYE.x, edge + 0.7), pt(EYE.x + R, edge - 0.6)], 0.8, C.line, 1, false);
  });
  pen.stroke(closed(ball), 0.8, C.line, 1, false);
  if (lid < 0.6) {
    pen.dot(EYE.x - 1.7, EYE.y - 1.5 + lid * 4, 1, PAPER_FILL, 1);
    pen.dot(EYE.x + 2, EYE.y + 2, 0.45, PAPER_FILL, 0.7);
  }
}

/** Trims a jaw's outline from outside, so it's as fine as the rest of the drawing; `up` for the skull's top, -1 for the chin's underside. */
function thinOutline(ctx: CanvasRenderingContext2D, up: 1 | -1): void {
  const { canvas } = ctx;
  const copy = makeCanvas(canvas.width, canvas.height);
  copy.ctx.drawImage(canvas, 0, 0);
  const px = canvas.width / PYTHON_UPPER.frame;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, -0.45 * px, 0.62 * px * up);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(copy.canvas, 0, 0);
  ctx.restore();
}

/** The pale lip scales end in a square back edge in the opossum's art: carried on back, so the lip fades into the cheek. */
function softenLipEnd(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(9, 0, -16, 0);
  g.addColorStop(0, 'rgba(240,230,196,0.92)');
  g.addColorStop(0.4, 'rgba(236,224,188,0.5)');
  g.addColorStop(1, 'rgba(230,214,176,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-16, -1.65, 24.6, 4);
  ctx.restore();
}

const upperArt: SpriteArt<SnakeEye> = {
  ...PYTHON_UPPER,
  poses: ['look', 'up', 'half', 'squeeze', 'happy'],
  draw: (d, pose) => {
    PYTHON_UPPER.draw(d, 'open');
    softenLipEnd(d.pen.ctx);
    if (pose === 'squeeze' || pose === 'happy') shutEye(d, pose === 'happy');
    else openEye(d, pose);
    thinOutline(d.pen.ctx, 1);
  },
};
const lowerArt: SpriteArt<'jaw'> = {
  ...PYTHON_LOWER,
  draw: (d, pose) => {
    PYTHON_LOWER.draw(d, pose);
    thinOutline(d.pen.ctx, -1);
  },
};

type Eyes = Readonly<Record<SnakeEye, Sprite>>;
export interface PythonCast {
  readonly strip: Strip;
  readonly upper: Eyes;
  readonly lower: Sprite;
}

export function bakePython(): PythonCast {
  if (!PYTHON_ART) throw new Error('gulppeacock: the python art is missing');
  const eye = (e: SnakeEye): Sprite => bakeSprite(upperArt, e, 8, 300);
  return {
    strip: bakeStrip(PYTHON_ART, 9),
    upper: { look: eye('look'), up: eye('up'), half: eye('half'), squeeze: eye('squeeze'), happy: eye('happy') },
    lower: bakeSprite(lowerArt, 'jaw', 8, 340),
  };
}
