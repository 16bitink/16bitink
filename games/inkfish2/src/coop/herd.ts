/** Shy little fish that swim away from everybody. Friends drive them home from two sides. Runs on the host's device. */
import type { Field } from '../levels/field';
import { pushOut } from '../levels/push';
import type { Point } from '../levels/types';
import { SHINES } from './buds';
import { clearLine, type Spot } from './light';

export interface HerdDef { readonly at: Point; readonly home: Point; readonly count: number; /** Glowflies: they are not afraid of friends but follow a lantern, and only fear hunters. */ readonly follows?: true }
export interface FryAt { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly home: boolean }
/** They mind you from this near. */
export const SHY = 5.5;
/** Units a second. You swim 6.6. */
const FLEES = 5;
const STROLLS = 0.7;
/** Home calls them from this near, and here they are in. */
const CALLS = 5;
export const HOME_WIDE = 1.7;
const PULL = 3.6;
const EASE = 5;
/** Seconds without anybody near before they drift back to where they lived. */
const CALM = 5;
const ROOM = 0.5;
/** Glowflies keep this far behind the light, and swim this fast at most. */
const BEHIND = 1.8;
const TRAILS = 5.6;
/** They draw back from this far. No tunnel is so high that they could pass over an eel. */
const SCARED = 7.4;
/** Mates from this near pull them, this strongly next to their fear. */
const SHOAL = 9;
const TOGETHER = 0.7;
const APART = 1.1;

export interface Herd {
  readonly fry: readonly FryAt[];
  readonly in: number;
  readonly done: boolean;
  /** `near`: what they flee from. `lanterns`: what glowflies follow. */
  step(dt: number, time: number, near: readonly Spot[], lanterns?: readonly Spot[]): void;
}
export function makeHerd({ at: [ax, ay], home: [hx, hy], count, follows }: HerdDef, field: Pick<Field, 'solid'>, surface: number): Herd {
  const fry = Array.from({ length: count }, (_, i) => ({ x: ax + Math.cos(i * 2.4) * 1.5, y: ay + Math.sin(i * 2.4) * 1.1, vx: 0, vy: 0, home: false, calm: 0, goal: undefined as Spot | undefined, bob: i * 1.7 }));
  /** Driven against rock they swim along it, on the side of their home, instead of pressing their noses to it. */
  function along(f: { readonly x: number; readonly y: number }, x: number, y: number): Point {
    // The same under the surface, which they do not leave.
    if (f.y > surface - 1.1 && y > 0) return [(Math.abs(x) > FLEES * 0.5 ? Math.sign(x) : Math.sign(hx - f.x) || 1) * FLEES, 0];
    if (field.solid(f.x, f.y) > ROOM + 0.5) return [x, y];
    const [gx, gy] = [field.solid(f.x + 0.2, f.y) - field.solid(f.x - 0.2, f.y), field.solid(f.x, f.y + 0.2) - field.solid(f.x, f.y - 0.2)];
    const l = Math.hypot(gx, gy);
    if (l < 0.01 || x * gx + y * gy >= 0) return [x, y];
    const [tx, ty] = [-gy / l, gx / l];
    const slides = x * tx + y * ty;
    const side = Math.abs(slides) > FLEES * 0.5 ? Math.sign(slides) : Math.sign((hx - f.x) * tx + (hy - f.y) * ty) || 1;
    return [tx * side * FLEES, ty * side * FLEES];
  }
  /** To the lantern it sees, or to where it last saw one, so they come round corners too. */
  function trail(f: (typeof fry)[number], lanterns: readonly Spot[]): Point | undefined {
    const seen = lanterns.filter((p) => Math.hypot(p.x - f.x, p.y - f.y) < SHINES && clearLine(field.solid, p, f)).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
    if (seen) f.goal = { x: seen.x, y: seen.y };
    if (!f.goal) return undefined;
    const d = Math.hypot(f.goal.x - f.x, f.goal.y - f.y);
    const gap = d - (seen ? BEHIND : 0.4);
    if (gap <= 0) {
      if (!seen) f.goal = undefined;
      return [0, 0];
    }
    const k = Math.min(TRAILS, gap * 3) / d;
    return [(f.goal.x - f.x) * k, (f.goal.y - f.y) * k];
  }
  function wish(f: (typeof fry)[number], dt: number, time: number, near: readonly Spot[], lanterns: readonly Spot[]): Point {
    let [x, y] = [0, 0];
    const minds = follows ? SCARED : SHY;
    for (const p of near) {
      const d = Math.hypot(f.x - p.x, f.y - p.y) || 0.01;
      if (d > minds) continue;
      const k = 1.3 - d / minds;
      x += ((f.x - p.x) / d) * k;
      y += ((f.y - p.y) / d) * k;
    }
    const fear = Math.hypot(x, y);
    f.calm = fear > 0.01 ? 0 : f.calm + dt;
    if (fear > 0.01) {
      [x, y] = [x / fear, y / fear];
      // Glowflies only draw back. They never slip past what they fear, not even towards their home.
      if (follows) {
        f.goal = undefined;
        return [x * FLEES, y * FLEES];
      }
      // In a fright they keep together, so one careless move does not scatter them.
      const mates = fry.filter((o) => !o.home && Math.hypot(o.x - f.x, o.y - f.y) < SHOAL);
      const [gx, gy] = [mates.reduce((s, o) => s + o.x, 0) / mates.length - f.x, mates.reduce((s, o) => s + o.y, 0) / mates.length - f.y];
      const l = Math.hypot(gx, gy);
      if (l > 0.8) [x, y] = [x + (gx / l) * TOGETHER, y + (gy / l) * TOGETHER];
      const k = FLEES / Math.max(1, Math.hypot(x, y));
      [x, y] = along(f, x * k, y * k * 0.8);
    }
    const toHome = Math.hypot(hx - f.x, hy - f.y);
    if (toHome < CALLS) return [x * 0.6 + ((hx - f.x) / toHome) * PULL, y * 0.6 + ((hy - f.y) / toHome) * PULL];
    if (fear > 0.01) return [x, y];
    const led = follows && trail(f, lanterns);
    if (led) return led;
    const mates = fry.filter((o) => !o.home);
    const back = f.calm > CALM && !follows ? 1 : 0;
    const to = back ? [ax, ay] : [mates.reduce((s, o) => s + o.x, 0) / mates.length, mates.reduce((s, o) => s + o.y, 0) / mates.length];
    const d = Math.hypot(to[0]! - f.x, to[1]! - f.y);
    const pull = d > 1.6 ? STROLLS / d : 0;
    return [(to[0]! - f.x) * pull + Math.sin(time * 1.1 + f.bob) * 0.5, (to[1]! - f.y) * pull + Math.cos(time * 1.4 + f.bob) * 0.35];
  }
  return {
    get fry() {
      return fry;
    },
    get in() {
      return fry.filter((f) => f.home).length;
    },
    get done() {
      return fry.every((f) => f.home);
    },
    step(dt, time, near, lanterns = []) {
      for (const [i, f] of fry.entries()) {
        let [wx, wy] = f.home ? [(hx + Math.cos(time * 0.8 + i * 2) * 0.9 - f.x) * 2, (hy + Math.sin(time * 1.1 + i * 2) * 0.6 - f.y) * 2] : wish(f, dt, time, near, lanterns);
        // Never two in one place.
        for (const o of fry) {
          if (o === f || o.home) continue;
          const [dx, dy] = [f.x - o.x || (i - 1) * 0.01, f.y - o.y || 0.01];
          const d = Math.hypot(dx, dy);
          if (d < APART) [wx, wy] = [wx + (dx / d) * (APART - d) * 5, wy + (dy / d) * (APART - d) * 5];
        }
        f.vx += (wx - f.vx) * Math.min(1, dt * EASE);
        f.vy += (wy - f.vy) * Math.min(1, dt * EASE);
        f.x += f.vx * dt;
        f.y = Math.min(surface - 0.9, f.y + f.vy * dt);
        pushOut(field.solid, f, 0, 0, ROOM);
        f.home ||= Math.hypot(f.x - hx, f.y - hy) < HOME_WIDE;
      }
    },
  };
}
