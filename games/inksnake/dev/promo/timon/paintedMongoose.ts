import { pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import type { Art } from './art';

/**
 * The banded mongoose, painted (art/cut, six poses from one generated sheet), side on, facing right: trotting,
 * standing alert, picking (snout down), chewing (mouth shut, and just open, swapped to chew), and the cheeky look
 * at us. Each is placed by its feet (FEET: between the paws, on the ground line) and may tip about them to stand
 * on a slope or nod as it nibbles.
 */

export type MonKey = 'mon-trot' | 'mon-stand' | 'mon-pick' | 'mon-chew' | 'mon-chew-open' | 'mon-look';

/** Between the hind and fore paws, at their soles (cut-out px). */
const FEET: Readonly<Record<MonKey, Pt>> = {
  'mon-trot': pt(330, 306), 'mon-stand': pt(362, 361), 'mon-pick': pt(380, 300),
  'mon-chew': pt(383, 391), 'mon-chew-open': pt(365, 391), 'mon-look': pt(380, 389),
};

/** The nose's tip (the picking pose's at its paws), and the middle of the head (cut-out px). */
const NOSE: Readonly<Record<MonKey, Pt>> = {
  'mon-trot': pt(704, 55), 'mon-stand': pt(636, 57), 'mon-pick': pt(588, 292),
  'mon-chew': pt(679, 37), 'mon-chew-open': pt(662, 37), 'mon-look': pt(612, 70),
};
const HEAD: Readonly<Record<MonKey, Pt>> = {
  'mon-trot': pt(650, 50), 'mon-stand': pt(590, 45), 'mon-pick': pt(560, 240),
  'mon-chew': pt(620, 50), 'mon-chew-open': pt(602, 50), 'mon-look': pt(585, 60),
};

export interface Mon {
  readonly key: MonKey;
  /** Where its feet are, and its size (screen px per cut-out px; negative faces left). */
  readonly feet: Pt;
  readonly s: number;
  /** Tipped about the feet (radians, + nose down, in its own facing). */
  readonly rot: number;
  /** Standing on the warthog (a small contact shadow on its skin) or on the ground. */
  readonly onHog: boolean;
}

/** A point of the cut-out (px) where it lands outside, for a mongoose placed as `m`. */
function placed(m: Pick<Mon, 'key' | 'feet' | 's' | 'rot'>, q: Pt): Pt {
  const f = FEET[m.key];
  const x = q.x - f.x;
  const y = q.y - f.y;
  const c = Math.cos(m.rot);
  const s = Math.sin(m.rot);
  return pt(m.feet.x + m.s * (x * c - y * s), m.feet.y + Math.abs(m.s) * (x * s + y * c));
}

export const noseOf = (m: Pick<Mon, 'key' | 'feet' | 's' | 'rot'>): Pt => placed(m, NOSE[m.key]);
export const headOf = (m: Pick<Mon, 'key' | 'feet' | 's' | 'rot'>): Pt => placed(m, HEAD[m.key]);

/** Where the feet go so the nose lands on `nose` (same frame as `nose`). */
export function feetForNose(key: MonKey, nose: Pt, s: number, rot: number): Pt {
  const at = noseOf({ key, feet: pt(0, 0), s, rot });
  return pt(nose.x - at.x, nose.y - at.y);
}

export function drawMon(ctx: CanvasRenderingContext2D, art: Art, m: Pick<Mon, 'key' | 'feet' | 's' | 'rot'>): void {
  const img = art[m.key];
  const f = FEET[m.key];
  ctx.save();
  ctx.translate(m.feet.x, m.feet.y);
  ctx.scale(m.s, Math.abs(m.s));
  ctx.rotate(m.rot);
  ctx.drawImage(img, -f.x, -f.y);
  ctx.restore();
}
