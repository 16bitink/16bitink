/** How something huge steers while it hunts you. It is heavy: it cannot turn on the spot. Plain numbers, so a test can check them. */
export interface Chase {
  /** Where its mouth is. Changes halfway through a turn, when its body has come half round. */
  readonly dir: 1 | -1;
  /** Where it is turning to. The same as `dir` when it is not in a turn. */
  readonly facing: 1 | -1;
  readonly vx: number;
  /** Seconds left of a turn. It cannot bite meanwhile. */
  readonly turning: number;
  /** Seconds you have been behind it. */
  readonly behind: number;
}
export const SETTING_OUT: Chase = { dir: 1, facing: 1, vx: 0, turning: 0, behind: 0 };

/** A whole turn takes this long, after this long to notice that you are behind it. */
export const TURN = 1.4;
export const NOTICES = 0.45;
/** Nearer than this to its middle it does not turn at all. */
const BESIDE = 2;
/** How fast it gets going, and how fast it slows down before a turn. */
const GAINS = 1.8;
const BRAKES = 2.6;
const HITS = 9;
/** With you out of sight in a side cave, it waits this far back on the way it came. */
export const STANDS_BACK = 15;

/** `dx` is how far ahead (right) of it the target is, `pace` the speed it wants. */
export function steer(c: Chase, dt: number, dx: number, pace: number): Chase {
  const ease = (to: number, rate: number): number => c.vx + (to - c.vx) * Math.min(1, dt * rate);
  if (c.turning > 0) {
    const turning = Math.max(0, c.turning - dt);
    return { ...c, dir: turning < TURN / 2 ? c.facing : c.dir, vx: ease(0, BRAKES), turning };
  }
  const passed = dx * c.dir < -BESIDE;
  // Rock stops it at once: digging through a wall must cost it time.
  if (!passed) return { ...c, vx: ease(c.dir * pace, Math.abs(c.vx) > pace ? HITS : GAINS), behind: 0 };
  const behind = c.behind + dt;
  return behind < NOTICES ? { ...c, vx: ease(0, BRAKES), behind } : { dir: c.dir, facing: c.dir === 1 ? -1 : 1, vx: ease(0, BRAKES), turning: TURN, behind: 0 };
}
