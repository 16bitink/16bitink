import type { Pt } from '../sprites';

/**
 * Where the flying snake crawls, world units (1 unit = 1 screen px at
 * frame 1): along the top of one long mossy branch seen side on, sloping
 * down to the left by TILT. The tokay's nose is at u = 0, its body along
 * u > 0. Between one tokay's place and the next the snake's body lifts off
 * the bark in one low arch (a loop held up off the branch, as tree snakes
 * bridge), then lies flat again. One period on, everything is the same,
 * moved by DRIFT, so the head crawls forward for the whole loop and comes
 * round to frame 1. u is arc length, the way the snake travels: the head
 * at h, the body at h − d.
 */
export const TILT = (10 * Math.PI) / 180;
const ROW = Math.PI - TILT;
export const PERIOD = 2600;
/** The arch: where along a period it rises and falls, and how far it turns up at its steepest. */
const ARCH = { from: 1320, len: 900, turn: 0.42 } as const;
const STEP = 4;
/** The straight before the nose. */
const LEAD = 120;

/** How far the heading turns up off the branch at `s` along a period. */
function bend(s: number): number {
  const x = (s - ARCH.from) / ARCH.len;
  return x <= 0 || x >= 1 ? 0 : ARCH.turn * Math.sin(2 * Math.PI * x) * Math.sin(Math.PI * x);
}

const headingOf = (s: number): number => ROW + bend(s);

interface Table {
  readonly x: readonly number[];
  readonly y: readonly number[];
}

function build(): Table {
  const n = Math.ceil(PERIOD / STEP);
  const x = [0];
  const y = [0];
  for (let i = 0; i < n; i++) {
    const h = headingOf((i + 0.5) * STEP);
    x.push(x[i]! + Math.cos(h) * STEP);
    y.push(y[i]! + Math.sin(h) * STEP);
  }
  const dx = Math.cos(ROW) * LEAD;
  const dy = Math.sin(ROW) * LEAD;
  return { x: x.map((v) => v - dx), y: y.map((v) => v - dy) };
}

const TABLE = build();
const LAST = Math.ceil(PERIOD / STEP);
const STRETCH = PERIOD / (LAST * STEP);

/** What one period moves the path by. */
export const DRIFT: Pt = { x: TABLE.x[LAST]! - TABLE.x[0]!, y: TABLE.y[LAST]! - TABLE.y[0]! };

export interface PathPoint extends Pt {
  readonly heading: number;
}

/** The path at u (any u: it repeats, moved by DRIFT each period). */
export function pathAt(u: number): PathPoint {
  const s = u + LEAD;
  const n = Math.floor(s / PERIOD);
  const local = s - n * PERIOD;
  const f = local / (STEP * STRETCH);
  const i = Math.min(LAST - 1, Math.floor(f));
  const k = f - i;
  return {
    x: TABLE.x[i]! + (TABLE.x[i + 1]! - TABLE.x[i]!) * k + n * DRIFT.x,
    y: TABLE.y[i]! + (TABLE.y[i + 1]! - TABLE.y[i]!) * k + n * DRIFT.y,
    heading: headingOf(local),
  };
}

/** The branch's own line (no arch): the point `u` along it and its unit way along, the snake's way. */
export const BRANCH_DIR: Pt = { x: Math.cos(ROW), y: Math.sin(ROW) };
/** Screen-up off the branch, perpendicular to it. */
export const BRANCH_UP: Pt = { x: -BRANCH_DIR.y, y: BRANCH_DIR.x };
/** Where the arch-free line passes: through the nose at u = 0. */
export const BRANCH_ORIGIN: Pt = pathAt(0);
