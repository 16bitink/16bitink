import { createRng } from '../../../src/logic/rng';
import { blob } from '../../../src/art/groundKit';
import { capsule, closed, cub, type Draw, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze, skinWash } from '../../../src/art/critters/preyKit';
import type { SpriteArt } from '../../../src/art/types';
import { mix } from '../../../src/art/wash';
import { FROG_YELLOW } from './frogArt';

/**
 * The bullfrog's legs, in segments so they fold, paddle, kick and stretch:
 * the slim arm with four blunt, unwebbed fingers, and the LONG hind leg (a
 * frog's reach is longer than its body): a muscular thigh, a long shin with
 * its calf, and a long foot whose five toes are webbed right out to their
 * tips. Painted as the body: a yellow-green wash paling to cream under it,
 * broken olive bars, soft shade, thin ink. Each lies along +x from the joint
 * at its origin; art units as frogArt.ts.
 */
const F = FROG_YELLOW;
const OUTLINE = 0.55;
const INNER = 0.24;

/** Each segment's length, joint to joint (the foot to its longest toe's tip). */
export const LIMB = { thigh: 26, shank: 25, foot: 25, arm: 11, forearm: 9 } as const;

/** Skin over a limb's shape: the wash, cream underneath, broken bars, the shade side, a wet sheen; thin ink. */
function limbSkin(d: Draw, shape: readonly Pt[], len: number, half: number, bars: readonly number[], seed: number): void {
  const { pen } = d;
  const { ctx } = pen;
  skinWash(d, shape, F.back, F.deep, { at: pt(len * 0.4, -half * 0.5), r: Math.max(3, len * 0.35) }, 0.3);
  pen.clipped(shape, () => {
    const g = ctx.createLinearGradient(0, -half, 0, half);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(0,0,0,0)');
    g.addColorStop(0.72, F.belly);
    g.addColorStop(1, F.bellyCool);
    ctx.fillStyle = g;
    ctx.fillRect(-half - 4, -half - 4, len + half * 2 + 8, half * 2 + 8);
    glaze(d, len * 0.5, -half * 0.1, len * 0.6, half * 0.5, 0, F.lime, 0.3);
    const rng = createRng(seed);
    for (const x of bars) {
      const b = blob(pt(x, -half * 0.25), 1.3 + rng() * 0.5, half * 0.75, rng, 0.4, 12, (rng() - 0.5) * 0.4);
      pen.fill(b, F.blotch, 0.5);
      pen.hair(closed(b).slice(2, 8), INNER * 0.8, d.ink, 0.3);
    }
    pen.crescent(shape, pt(-0.6, -half * 0.4), () => pen.hatch(shape, 1.3, 0.9, 0.2, { color: d.ink, alpha: 0.14 }));
    glaze(d, len * 0.45, -half * 0.55, len * 0.32, half * 0.16, 0, PAPER_FILL, 0.45);
  });
  pen.stroke(closed(shape), OUTLINE, d.ink, 0.92);
}

/** A tapering segment from x = −r0 round its joint to x = len, its widths r0 there and r1 at the end; `belly` swells it below. */
function segment(len: number, r0: number, r1: number, belly = 0): Pt[] {
  return [
    ...cub(pt(-r0 * 0.9, 0), pt(-r0, -r0 * 1.05), pt(len * 0.3, -r0 * 1.02), pt(len - 1, -r1), 12),
    ...cub(pt(len - 1, -r1), pt(len + r1 * 0.8, -r1 * 0.7), pt(len + r1 * 0.8, r1 * 0.7), pt(len - 1, r1), 6).slice(1),
    ...cub(pt(len - 1, r1), pt(len * 0.45, r0 * 1.02 + belly), pt(-r0, r0 * 1.05), pt(-r0 * 0.9, 0), 12).slice(1, -1),
  ];
}

/** Toes fanned from `base` round +x, each with a small round tip; `web` the share of each toe the webbing reaches (0: none). */
function toes(d: Draw, base: Pt, list: readonly (readonly [number, number])[], w: number, web: number): void {
  const { pen } = d;
  const tipOf = ([a, l]: readonly [number, number], k = 1): Pt => pt(base.x + Math.cos(a) * l * k, base.y + Math.sin(a) * l * k);
  if (web > 0) {
    const membrane: Pt[] = [base];
    list.forEach((toe, i) => {
      membrane.push(tipOf(toe, web));
      const next = list[i + 1];
      if (next) {
        const [p, q] = [tipOf(toe, web), tipOf(next, web)];
        membrane.push(pt(base.x + ((p.x + q.x) / 2 - base.x) * 0.84, base.y + ((p.y + q.y) / 2 - base.y) * 0.84));
      }
    });
    pen.fill(membrane, PAPER_FILL, 1);
    pen.fill(membrane, mix(F.back, F.web, 0.5), 0.9);
    pen.clipped(membrane, () => {
      glaze(d, base.x, base.y, 6, 4, 0, F.deep, 0.35);
      glaze(d, base.x + 7, base.y - 1, 5, 3, 0, F.backLit, 0.35);
    });
    pen.stroke(closed(membrane), INNER * 1.2, d.ink, 0.75, false);
  }
  for (const toe of list) {
    const tip = tipOf(toe);
    const s = capsule(base, tip, w, w * 0.55);
    skinWash(d, s, F.back, F.deep, undefined, 0.3);
    pen.hair([pt(base.x + (tip.x - base.x) * 0.15, base.y + (tip.y - base.y) * 0.15 - w * 0.3), pt(tip.x, tip.y - w * 0.25)], w * 0.25, F.backLit, 0.45);
    pen.stroke(closed(s), INNER * 1.3, d.ink, 0.85, false);
    pen.dot(tip.x, tip.y, w * 0.5, F.shade, 0.85);
  }
}

function drawThigh(d: Draw): void {
  limbSkin(d, segment(LIMB.thigh, 5.2, 2.5, 1.6), LIMB.thigh, 5.6, [9, 17], 18201);
}

function drawShank(d: Draw): void {
  limbSkin(d, segment(LIMB.shank, 3.8, 2.2, 1.2), LIMB.shank, 4.2, [6, 13, 19], 18211);
}

/** The long foot: the tarsus, then five long toes webbed nearly to their tips, the fourth the longest. */
function drawFoot(d: Draw): void {
  const T = 9;
  toes(d, pt(T, 0.2), [[-0.66, 9.5], [-0.33, 12.5], [0, 15.5], [0.31, 13.5], [0.62, 9.5]], 2.1, 0.9);
  limbSkin(d, segment(T, 2.6, 2), T, 3, [4.5], 18221);
}

/** The arm: upper arm out along +x, the hand at its end, four slim fingers, no webs. */
function drawArm(d: Draw): void {
  const L = LIMB.arm;
  toes(d, pt(L + LIMB.forearm - 1, 0), [[-0.75, 4.4], [-0.25, 5.8], [0.25, 5.4], [0.75, 4]], 1.6, 0);
  const fore = segment(LIMB.forearm, 2.6, 1.9).map((p) => pt(p.x + L - 1, p.y));
  limbSkin(d, fore, L + LIMB.forearm, 3, [L + 3, L + 6.5], 18231);
  limbSkin(d, segment(L, 3.4, 2.6), L, 3.8, [5], 18241);
}

export type LimbPart = 'thigh' | 'shank' | 'foot' | 'arm';
const DRAW: Readonly<Record<LimbPart, (d: Draw) => void>> = { thigh: drawThigh, shank: drawShank, foot: drawFoot, arm: drawArm };
export const FROG_LIMB: SpriteArt<LimbPart> = { frame: 64, res: 9, poses: ['thigh', 'shank', 'foot', 'arm'], draw: (d, pose) => DRAW[pose](d) };
