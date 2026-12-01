import { curveAt, type Key, lerp, ramp, window01 } from '../short';
import type { Pt } from '../sprites';
import { DRIFT, pathAt } from '../gulphen/path';
import { BITE_AT, GULP_AT, HEAVES, LOOP_S, MEAL_U, REAR_AT, SPURT, STRIKE_AT } from './story';

/**
 * The camera, as the hen short's: close on the swallow, a wide shot over the
 * crawl. Over the loop the snake grows GROW times and the camera pulls back
 * as much, so the snake and the next rat draw the same on screen as they
 * did and only the ground shows the change: it zooms out for good and
 * crossfades into itself (groundAt).
 */
export const GROW = 1.25;
export const SCREEN_ANCHOR: Pt = { x: 540, y: 800 };
/**
 * The world is turned on screen by this much (radians, clockwise): the path's
 * row, which runs left in the world, runs up and a little left on screen, so
 * the bat's spread wings lie across the tall frame and the snake's neck
 * trails away down to the lower right.
 */
export const SCREEN_TURN = (74 * Math.PI) / 180;
const [TURN_C, TURN_S] = [Math.cos(SCREEN_TURN), Math.sin(SCREEN_TURN)];
/** A world offset turned onto the screen, and back. */
export const turn = (p: Pt): Pt => ({ x: p.x * TURN_C - p.y * TURN_S, y: p.x * TURN_S + p.y * TURN_C });
export const unturn = (p: Pt): Pt => ({ x: p.x * TURN_C + p.y * TURN_S, y: -p.x * TURN_S + p.y * TURN_C });

const spring = (s: number): number => 1 - Math.exp(-8 * s) * Math.cos(13 * s);

/** How far the camera has pulled back to make up for the growth, 0 .. 1, after you've seen it grow. */
const pull = (t: number): number => ramp(t, 6.4, 8.2);
/** The snake's growth: a springy spurt on "Bigger!". */
export const growth = (t: number): number => (t <= SPURT ? 1 : GROW ** spring(t - SPURT));
/** Screen px per world unit on frame 1. */
const BASE_ZOOM = 1.0;
/**
 * The wide shot over the crawl, 1 on frame 1. It stays wide while the cobra
 * rears and waits, so the reared head, its neck and the coil behind it stay
 * on screen with the whole rat; the push in rides the strike itself.
 */
const STRIKE_IN = 11.9;
/** A little wider again while it rears: the reared neck and the coil take more room than the crawl. */
const REAR_WIDER = 0.03;
const wide = (t: number): number =>
  BASE_ZOOM * lerp(1, 0.74, Math.min(ramp(t, 4.95, 6.8), 1 - ramp(t, STRIKE_AT, STRIKE_IN))) * (1 - REAR_WIDER * window01(t, REAR_AT, STRIKE_IN, STRIKE_IN - STRIKE_AT));

export interface View {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

const C0 = { x: -146, y: 36 };
/** Every key is about the bat's nose. */
const M = pathAt(MEAL_U);
const camKeys = (pick0: (p: Pt) => number): readonly Key[] => {
  const pick = (p: Pt): number => pick0({ x: p.x + M.x, y: p.y + M.y });
  return [
    { t: 0, at: pick(C0), rate: 0 },
    { t: BITE_AT, at: pick(C0) },
    { t: 3.9, at: pick({ x: C0.x - 190, y: C0.y + 47 }) },
    { t: 5.1, at: pick({ x: C0.x - 440, y: C0.y + 110 }) },
    { t: 6.5, at: pick({ x: C0.x - 500, y: C0.y + 125 }), rate: 0 },
    { t: 8.6, at: pick({ x: -966, y: -457 }) },
    { t: 10.2, at: pick({ x: DRIFT.x - 55, y: DRIFT.y - 70 }) },
    // Held over the coil while it waits, so the neck joins the head on screen; it follows the strike in.
    { t: STRIKE_AT, at: pick({ x: DRIFT.x - 30, y: DRIFT.y - 40 }), rate: 0 },
    { t: STRIKE_IN, at: pick({ x: C0.x + DRIFT.x, y: C0.y + DRIFT.y }), rate: 0 },
    { t: LOOP_S, at: pick({ x: C0.x + DRIFT.x, y: C0.y + DRIFT.y }), rate: 0 },
  ];
};
const CAM_X = camKeys((p) => p.x);
const CAM_Y = camKeys((p) => p.y);

/** Pushed in on the swallow once the wings fold, so the narrowing meal still fills the frame; back out for "Bigger!". */
const CLOSE = 0.32;
const close = (t: number): number => 1 + CLOSE * window01(t, 1.7, 5.45, 0.9);

export function viewAt(t: number): View {
  return { x: curveAt(CAM_X, t).at, y: curveAt(CAM_Y, t).at, zoom: (growth(t) * wide(t) * close(t)) / GROW ** pull(t) };
}

/** World to screen, shake not included. */
export const toScreen = (v: View, p: Pt): Pt => {
  const q = turn({ x: (p.x - v.x) * v.zoom, y: (p.y - v.y) * v.zoom });
  return { x: SCREEN_ANCHOR.x + q.x, y: SCREEN_ANCHOR.y + q.y };
};

export interface GroundLayer {
  /** Screen px per ground unit, and where the ground's origin lands. */
  readonly zoom: number;
  readonly x: number;
  readonly y: number;
  readonly alpha: number;
}

/**
 * The ground: the jungle floor crawling under the snake, zooming out for good by
 * GROW a loop. Two copies, the second GROW times bigger and placed so it is
 * at the end of the loop just what the first is at its start; the second
 * fades in over the wide shot, so the end flows into frame 1.
 */
export function groundAt(t: number): readonly [GroundLayer, GroundLayer] {
  const v = viewAt(t);
  const zoom = v.zoom / growth(t) / BASE_ZOOM;
  const trackOf = (u: number): Pt => {
    const c = { x: curveAt(CAM_X, u).at, y: curveAt(CAM_Y, u).at };
    if (u <= SPURT) return c;
    const s = { x: curveAt(CAM_X, SPURT).at, y: curveAt(CAM_Y, SPURT).at };
    return { x: s.x + GROW * (c.x - s.x), y: s.y + GROW * (c.y - s.y) };
  };
  const c = trackOf(t);
  const [c0, c1] = [trackOf(0), trackOf(LOOP_S)];
  const first = { zoom, x: SCREEN_ANCHOR.x - c.x * zoom, y: SCREEN_ANCHOR.y - c.y * zoom, alpha: 1 };
  const second = {
    zoom: zoom * GROW,
    x: SCREEN_ANCHOR.x + (c1.x - c.x) * zoom - c0.x * zoom * GROW,
    y: SCREEN_ANCHOR.y + (c1.y - c.y) * zoom - c0.y * zoom * GROW,
    alpha: ramp(t, 6.8, 10),
  };
  return [first, second];
}

/** Screen shake, px. */
export function shakeAt(t: number): Pt {
  const jolts = [{ at: BITE_AT, amp: 10 }, ...HEAVES.map((h) => ({ at: h + 0.1, amp: 9 })), { at: GULP_AT, amp: 20 }, { at: SPURT, amp: 7 }];
  return jolts.reduce<Pt>((sum, j) => {
    const s = t - j.at;
    if (s < 0 || s > 0.3) return sum;
    const amp = j.amp * (1 - s / 0.3) ** 2;
    return { x: sum.x + amp * Math.sin(s * 120), y: sum.y + amp * 0.7 * Math.cos(s * 150) };
  }, { x: 0, y: 0 });
}
