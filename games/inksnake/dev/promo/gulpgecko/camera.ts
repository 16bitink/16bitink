import { curveAt, type Key, lerp, ramp } from '../short';
import type { Pt } from '../sprites';
import { BRANCH_DIR, DRIFT } from './path';
import { BITE_AT, GULP_AT, HEAVES, LOOP_S, SPURT } from './story';

/**
 * The camera, as the series' (../gulpcapy/camera.ts): close on the swallow,
 * a wide shot down the branch over the crawl. The snake grows GROW times on
 * "Bigger!" and the camera pulls back as much over the crawl, so the next
 * tokay draws the same on screen as the first; the far forest behind
 * (backdrop.ts) doesn't grow, so only it shows the change.
 */
export const GROW = 1.25;
export const SCREEN_ANCHOR: Pt = { x: 540, y: 800 };

const spring = (s: number): number => 1 - Math.exp(-8 * s) * Math.cos(13 * s);

/** How far the camera has pulled back to make up for the growth, 0 .. 1, after you've seen it grow. */
const pull = (t: number): number => ramp(t, 6.4, 8.2);
/** The snake's growth: a springy spurt on "Bigger!". */
export const growth = (t: number): number => (t <= SPURT ? 1 : GROW ** spring(t - SPURT));
/** Screen px per world unit on frame 1. */
export const BASE_ZOOM = 0.94;
/** The wide shot over the crawl, 1 on frame 1. */
const wide = (t: number): number => BASE_ZOOM * lerp(1, 0.66, Math.min(ramp(t, 6.4, 8.4), 1 - ramp(t, 11.45, 11.95)));

export interface View {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

/** Frame 1's centre: the jaws and the whole tokay, the branch under them. */
export const C0: Pt = { x: -270, y: 90 };
const down = (u: number, lift = 0): Pt => ({ x: C0.x + BRANCH_DIR.x * u, y: C0.y + BRANCH_DIR.y * u - lift });
const camKeys = (pick: (p: Pt) => number): readonly Key[] => [
  { t: 0, at: pick(C0), rate: 0 },
  { t: BITE_AT, at: pick(C0) },
  { t: HEAVES[1], at: pick(down(70)) },
  { t: 3.9, at: pick(down(210)) },
  { t: GULP_AT + 0.2, at: pick(down(330)) },
  { t: 6.5, at: pick(down(360)), rate: 0 },
  { t: 8.6, at: pick(down(1300, 60)) },
  { t: 10.2, at: pick({ x: C0.x + DRIFT.x + 250, y: C0.y + DRIFT.y - 70 }) },
  { t: 11.25, at: pick({ x: C0.x + DRIFT.x + 220, y: C0.y + DRIFT.y - 60 }) },
  { t: 11.5, at: pick({ x: C0.x + DRIFT.x + 190, y: C0.y + DRIFT.y - 50 }) },
  { t: 11.92, at: pick({ x: C0.x + DRIFT.x, y: C0.y + DRIFT.y }), rate: 0 },
  { t: LOOP_S, at: pick({ x: C0.x + DRIFT.x, y: C0.y + DRIFT.y }), rate: 0 },
];
const CAM_X = camKeys((p) => p.x);
const CAM_Y = camKeys((p) => p.y);

export const camAt = (t: number): Pt => ({ x: curveAt(CAM_X, t).at, y: curveAt(CAM_Y, t).at });

export function viewAt(t: number): View {
  const c = camAt(t);
  return { x: c.x, y: c.y, zoom: (growth(t) * wide(t)) / GROW ** pull(t) };
}

/** World to screen, shake not included. */
export const toScreen = (v: View, p: Pt): Pt => ({ x: SCREEN_ANCHOR.x + (p.x - v.x) * v.zoom, y: SCREEN_ANCHOR.y + (p.y - v.y) * v.zoom });

/** Screen shake, px. */
export function shakeAt(t: number): Pt {
  const jolts = [
    { at: BITE_AT, amp: 9 }, { at: 1.4, amp: 5 }, ...HEAVES.map((h) => ({ at: h + 0.05, amp: 9 })), { at: GULP_AT, amp: 18 }, { at: SPURT, amp: 7 },
  ];
  return jolts.reduce<Pt>((sum, j) => {
    const s = t - j.at;
    if (s < 0 || s > 0.3) return sum;
    const amp = j.amp * (1 - s / 0.3) ** 2;
    return { x: sum.x + amp * Math.sin(s * 120), y: sum.y + amp * 0.7 * Math.cos(s * 150) };
  }, { x: 0, y: 0 });
}
