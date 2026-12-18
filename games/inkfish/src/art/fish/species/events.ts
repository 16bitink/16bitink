import type { EventFishId } from '../../../levels/dailyRules';
import type { Pt } from '../../pen';
import { bands, bezier, C, type Anatomy } from '../kit';
import { SHALLOWS } from './shallows';

/**
 * Event fish (docs/inkfish-daily.md, "Events"): recolours of drawings we
 * already have. Only the drawn ones are here; a skin joins DRAWN_SKINS
 * (levels/daily.ts) once its anatomy does.
 */

const wrasse = SHALLOWS.wrasse!;
const GREEN = '#3f9a5a';
const RED = '#c9402e';
const ORANGE = '#e8803a';

/** The eye's spot on the body, as the wrasse's own detail finds it. */
const eyeOf = (a: Anatomy, k: { x(t: number): number; h(t: number): number }): Pt => ({ x: k.x(a.eye.t), y: C - k.h(a.eye.t) * 0.3 });

/**
 * Christmas wrasse (Thalassoma trilobatum): a green fish with red-orange
 * ladder bars across its back and flanks, and an orange head laced with
 * green lines. The wrasse's body, fins and gait, new colours.
 */
const xmaswrasse: Anatomy = {
  ...wrasse,
  wash: GREEN,
  finWash: ORANGE,
  extras: (k) => {
    const e = eyeOf(k.a, k);
    // The head and gill cover are warm orange; the body behind it green.
    k.pen.clipped(k.body, () => {
      k.pen.fill([{ x: 0, y: 0 }, { x: k.x(0.28), y: 0 }, { x: k.x(0.3), y: 256 }, { x: 0, y: 256 }], ORANGE, 0.34);
      k.pen.fill([{ x: k.x(0.28), y: 0 }, { x: 256, y: 0 }, { x: 256, y: 256 }, { x: k.x(0.3), y: 256 }], GREEN, 0.3);
    });
    // The red ladder: five bars across the flank, each leaning a little back.
    bands(k, [0.34, 0.46, 0.58, 0.7, 0.82], 0.055, { fill: RED, alpha: 0.5, color: '#7a1f16' });
    // Green lines fanning back from the eye across the cheek.
    k.pen.clipped(k.body, () => {
      for (const v of [-0.7, -0.15, 0.4, 0.8]) {
        const end = { x: k.x(0.27), y: C + k.h(0.27) * v };
        k.pen.stroke(bezier({ x: e.x - k.a.eye.r * 0.6, y: e.y + v * k.a.eye.r * 1.4 }, { x: (e.x + end.x) / 2, y: end.y - 3 }, end, 8), 1.4, '#2f7a46', 0.85, false);
      }
    });
    // Thick lips.
    const nx = k.x(0);
    k.pen.hair(bezier({ x: nx - 1, y: C - 1.5 }, { x: nx - 4, y: C + 3 }, { x: k.x(0.05), y: C + 3.5 }, 5), 0.9, k.ink, 0.8);
  },
};

/** The drawn event fish, by skin id. */
export const EVENT_ANATOMY: Readonly<Partial<Record<EventFishId, Anatomy>>> = { xmaswrasse };
