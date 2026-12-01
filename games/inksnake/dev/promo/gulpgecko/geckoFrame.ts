import { pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import type { AH } from './shape';

/**
 * The tokay's own drawing frame: art units are G world units, x runs back
 * along the gecko from its snout (x = a / G) and y down (y = −h / G). Its
 * spine can bend: the head lifts about the neck, the tail curls up, and
 * every point painted on it is mapped through the bend, so they stay one
 * animal.
 */
export const G = 6;

export interface Bend {
  /** Head lift about the neck, radians, nose up. */
  readonly head: number;
  /** The tail's curl up at its tip, radians. */
  readonly tail: number;
}

export type Map = (a: number, h: number) => Pt;

const STEP = 4;
const FROM = -40;
const TO = 860;
const NECK = 150;
const TAIL = 470;

/** How much the spine turns at `a` (radians, + turning up towards the tail). */
function turnAt(a: number, b: Bend): number {
  if (a < NECK) return -b.head * Math.min(1, (NECK - a) / 45);
  if (a > TAIL) return b.tail * ((a - TAIL) / (TO - 40 - TAIL)) ** 1.15;
  return 0;
}

/** The spine for a bend, sampled every STEP from FROM; the trunk's middle stays put. */
export function frameOf(b: Bend): Map {
  const n = Math.round((TO - FROM) / STEP);
  const mid = Math.round((300 - FROM) / STEP);
  const xs = new Array<number>(n + 1).fill(0);
  const ys = new Array<number>(n + 1).fill(0);
  const th = new Array<number>(n + 1).fill(0);
  xs[mid] = 300;
  for (let i = 0; i <= n; i++) th[i] = turnAt(FROM + i * STEP, b);
  for (let i = mid + 1; i <= n; i++) {
    const t = (th[i - 1]! + th[i]!) / 2;
    xs[i] = xs[i - 1]! + Math.cos(t) * STEP;
    ys[i] = ys[i - 1]! + Math.sin(t) * STEP;
  }
  for (let i = mid - 1; i >= 0; i--) {
    const t = (th[i + 1]! + th[i]!) / 2;
    xs[i] = xs[i + 1]! - Math.cos(t) * STEP;
    ys[i] = ys[i + 1]! - Math.sin(t) * STEP;
  }
  return (a, h) => {
    const f = Math.max(0, Math.min(n - 1e-6, (a - FROM) / STEP));
    const i = Math.floor(f);
    const k = f - i;
    const x = xs[i]! + (xs[i + 1]! - xs[i]!) * k;
    const y = ys[i]! + (ys[i + 1]! - ys[i]!) * k;
    const t = th[i]! + (th[i + 1]! - th[i]!) * k;
    // Up off a spine that runs along +a and has turned by t towards +h.
    const wa = x - Math.sin(t) * h;
    const wh = y + Math.cos(t) * h;
    return pt(wa / G, -wh / G);
  };
}

/** A place (a, h) through the map. */
export const at = (m: Map, p: AH): Pt => m(p.a, p.h);
