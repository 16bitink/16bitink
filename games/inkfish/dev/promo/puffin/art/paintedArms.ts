import type { Pt } from '../../../../src/art/pen';
import armLeft from './cut/arm-left.png?url';
import armRight from './cut/arm-right.png?url';

/**
 * The gag's two arms, painted: cut-outs (art/cut.py) from one generated sheet (art/raw/hands-b.png), each a
 * blue shirt sleeve and a hand carrying two full tumblers in a waiter's grip (back of the hand to us, four
 * fingers wrapped round the front of the pair, the thumb behind squeezing them together). Left: lemonade and a
 * pink berry drink; right: cola and orange juice. The drinks are painted still, so the arms only sway a little
 * from the elbow (off the frame's bottom), never enough to show a level drink tilting.
 */

export type Side = 'left' | 'right';

interface ArmSpec {
  readonly url: string;
  /** Cut-out px: the bottom centre of the pair of glasses (where the arm is placed). */
  readonly grip: Pt;
  /** Cut-out px: on the sleeve, far down the forearm; the arm sways about it. */
  readonly elbow: Pt;
}

const ARMS: Readonly<Record<Side, ArmSpec>> = {
  left: { url: armLeft, grip: { x: 490, y: 575 }, elbow: { x: 300, y: 1500 } },
  right: { url: armRight, grip: { x: 276, y: 575 }, elbow: { x: 460, y: 1500 } },
};

export type ArmArt = Readonly<Record<Side, HTMLImageElement>>;

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function loadArms(): Promise<ArmArt> {
  const [left, right] = await Promise.all([loadImage(ARMS.left.url), loadImage(ARMS.right.url)]);
  return { left: left!, right: right! };
}

export interface ArmPose {
  readonly side: Side;
  /** Screen point for the glasses' bottom centre. */
  readonly grip: Pt;
  /** Screen px per cut-out px. */
  readonly scale: number;
  /** Radians, swung about the elbow (positive: clockwise). */
  readonly sway: number;
}

export function drawPaintedArm(ctx: CanvasRenderingContext2D, art: ArmArt, p: ArmPose): void {
  const spec = ARMS[p.side];
  const img = art[p.side];
  const s = p.scale;
  const elbow = { x: p.grip.x + (spec.elbow.x - spec.grip.x) * s, y: p.grip.y + (spec.elbow.y - spec.grip.y) * s };
  ctx.save();
  ctx.translate(elbow.x, elbow.y);
  ctx.rotate(p.sway);
  ctx.translate(-elbow.x, -elbow.y);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, p.grip.x - spec.grip.x * s, p.grip.y - spec.grip.y * s, img.width * s, img.height * s);
  ctx.restore();
}
