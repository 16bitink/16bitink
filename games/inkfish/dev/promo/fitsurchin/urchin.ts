import { PAPER_FILL } from '../../../src/art/fish/kit';
import { INK, Pen, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';

/**
 * The sea urchin, after the game's (urchin in src/art/critterArt.ts: the
 * purple test, the five rows of pores, needle spines with a pale streak, a
 * back row darker than the front), drawn big: a round dark-purple ball
 * bristling with long spines all round. The game's drawing stands it on the
 * sand on tube feet; in Fang's jaws it is the ball of spines alone.
 *
 * Units: the game's texture px (the test 52 across, the spines up to 34
 * long); the render scales them to Fang's drawing. Centred on the test.
 */

export const TEST_R = 26;
export const SPINE_MAX = 34;
const TEST = '#5d3369';
const TEST_DARK = '#2d1736';
const SPINE = '#3a1f47';
const SPINE_FAR = '#6a4a78';
/** The light catching each spine's upper edge, so they read on the dark water. */
const SHEEN = '#d9bde6';

const TAU = Math.PI * 2;

interface Spine {
  readonly a: number;
  readonly r: number;
  readonly len: number;
  readonly w: number;
  readonly phase: number;
}

const BACK: readonly Spine[] = (() => {
  const rng = createRng(61);
  return Array.from({ length: 46 }, (_, i) => ({ a: (i / 46) * TAU + rng() * 0.08, r: 0.9, len: 27 + rng() * 7, w: 2.9, phase: rng() * TAU }));
})();
const FRONT: readonly Spine[] = (() => {
  const rng = createRng(62);
  return Array.from({ length: 30 }, (_, i) => {
    const r = 0.25 + ((i * 0.37) % 0.62);
    return { a: (i * 2.39996) % TAU, r, len: (16 + rng() * 10) * (0.55 + 0.6 * r), w: 3.2, phase: rng() * TAU };
  });
})();

export interface UrchinLook {
  /** Turn of the whole ball, radians (it rolls as it drifts). */
  readonly spin: number;
  /** Squeezed by the jaws: height multiplier (1 round). */
  readonly squash: number;
  /** Spines swaying, 0 .. 1. */
  readonly sway: number;
  readonly t: number;
}

/** Which spines to paint: everything, or only the near ones pointing within `cone` of `towards` (for drawing over Fang's jaws). */
export interface UrchinParts {
  readonly back: boolean;
  readonly test: boolean;
  readonly front: 'all' | 'none' | { readonly towards: number; readonly cone: number; readonly outside?: boolean };
}

export const ALL_URCHIN: UrchinParts = { back: true, test: true, front: 'all' };

function needle(pen: Pen, base: Pt, a: number, len: number, w: number, far: boolean): void {
  const dir = { x: Math.cos(a), y: Math.sin(a) };
  const n = { x: -dir.y * w * 0.5, y: dir.x * w * 0.5 };
  const tip = { x: base.x + dir.x * len, y: base.y + dir.y * len };
  const shape = [{ x: base.x + n.x, y: base.y + n.y }, tip, { x: base.x - n.x, y: base.y - n.y }];
  pen.fill(shape, far ? SPINE_FAR : SPINE, 1);
  // The light along the edge that faces up.
  const lit = n.y < 0 ? 1 : -1;
  pen.hair([{ x: base.x + n.x * 0.55 * lit, y: base.y + n.y * 0.55 * lit }, { x: base.x + dir.x * len * 0.85, y: base.y + dir.y * len * 0.85 }], 0.55, SHEEN, far ? 0.45 : 0.8);
  pen.hair([...shape, shape[0]!], 0.4, INK, far ? 0.5 : 0.85);
}

const angleIn = (a: number, towards: number, cone: number): boolean => Math.abs(Math.atan2(Math.sin(a - towards), Math.cos(a - towards))) <= cone;

/** Paints the urchin (or some of it) at the origin, facing nowhere in particular. */
export function paintUrchin(ctx: CanvasRenderingContext2D, look: UrchinLook, seed: number, parts: UrchinParts = ALL_URCHIN): void {
  const pen = new Pen(ctx, seed, 0.3);
  const sway = (s: Spine): number => look.sway * 0.09 * Math.sin(2 * Math.PI * 0.9 * look.t + s.phase);
  const rim = (a: number, k: number): Pt => ({ x: Math.cos(a) * TEST_R * k, y: Math.sin(a) * TEST_R * k * look.squash });
  if (parts.back) for (const s of BACK) needle(pen, rim(s.a + look.spin, s.r), s.a + look.spin + sway(s), s.len, s.w, true);
  if (parts.test) {
    const test = Array.from({ length: 48 }, (_, i) => rim((i / 48) * TAU, 1));
    pen.fill(test, PAPER_FILL, 1);
    pen.fill(test, TEST, 0.92);
    pen.clipped(test, () => {
      // Darker underneath, a soft light on top.
      pen.fill(test.map((p) => ({ x: p.x * 1.1 + 3, y: p.y * 1.1 + 8 })), TEST_DARK, 0.45);
      pen.fill(test.map((p) => ({ x: p.x * 0.45 - 7, y: p.y * 0.35 - 11 * look.squash })), SHEEN, 0.28);
      // Five rows of pores on meridians, turning with the ball.
      for (let m = 0; m < 5; m++) {
        const lon = look.spin + (m / 5) * TAU;
        if (Math.cos(lon) < -0.2) continue;
        for (let k = -0.85; k <= 0.86; k += 0.17) {
          const x = Math.sin(lon) * TEST_R * Math.cos(k * 1.4) * 0.9;
          const y = Math.sin(k * 1.4) * TEST_R * 0.9 * look.squash;
          pen.dot(x, y, 0.8, PAPER_FILL, 0.55 * Math.max(0, Math.cos(lon)) + 0.15);
        }
      }
    });
    pen.stroke([...test, test[0]!], 1.3, INK, 1, false);
  }
  if (parts.front === 'none') return;
  const want = parts.front;
  for (const s of FRONT) {
    const a = s.a + look.spin * 0.6 + sway(s);
    if (want !== 'all' && angleIn(a, want.towards, want.cone) === (want.outside ?? false)) continue;
    const base = rim(a, s.r);
    pen.dot(base.x, base.y, 1.3, PAPER_FILL, 0.8);
    needle(pen, base, a, s.len, s.w, false);
  }
}

/** The urchin's reach from its centre to its longest spine's tip, units. */
export const URCHIN_REACH = TEST_R + SPINE_MAX;
