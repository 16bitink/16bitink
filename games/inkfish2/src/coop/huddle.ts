/** Friends who stay close keep each other warm. Alone the deep water freezes them. Runs on the host's device. No graphics here. */
import { stepChill } from '../logic/cold';
import type { Point } from '../levels/types';
import type { Mate } from './team';

/** So near a friend you are a huddle, and so far apart you may drift before you are none any more. */
export const CLOSE = 5;
export const LOOSE = 6.5;
/** How far the ember warms, and how much farther with each catch. */
const WARMS = 6;
const WARMS_MORE = 12;
/** An ember that warms the water round it. */
export interface HeartDef { readonly at: Point }
export interface HuddlerAt { readonly id: number; /** 0 warm, 1 frozen. */ readonly chill: number; readonly close: boolean }
export interface HuddleAt { readonly mates: readonly HuddlerAt[] }
export interface Huddle {
  readonly at: HuddleAt;
  /** `done`: how much of the hunt is done, 0 to 1. `froze` is told about whoever the cold got. */
  step(dt: number, all: readonly Mate[], free: (p: Mate) => boolean, alone: boolean, done: number, froze: (p: Mate) => void): void;
}
/** How far the ember warms. It burns brighter the fewer predators are left. */
export const warmth = (done: number): number => WARMS + done * WARMS_MORE;

export function makeHuddle({ at: [ex, ey] }: HeartDef, cold: number): Huddle {
  let mates: readonly HuddlerAt[] = [];
  return {
    get at() {
      return { mates };
    },
    step(dt, all, free, alone, done, froze) {
      const had = new Map(mates.map((m) => [m.id, m]));
      const next = all.map((p) => {
        const was = had.get(p.id);
        const reach = was?.close ? LOOSE : CLOSE;
        // With nobody left to help you, you manage by yourself.
        const close = free(p) && (alone || all.some((q) => q !== p && free(q) && Math.hypot(p.x - q.x, p.y - q.y) < reach));
        const deep = p.y < cold && done < 1 && free(p) && p.rest <= 0;
        const byEmber = Math.hypot(p.x - ex, p.y - ey) < warmth(done);
        return { p, close, chill: free(p) ? stepChill(was?.chill ?? 0, dt, deep && !close, byEmber, 0) : 0 };
      });
      mates = next.map(({ p, close, chill }) => ({ id: p.id, close, chill: chill >= 1 ? 0 : chill }));
      for (const { p, chill } of next) if (chill >= 1) froze(p);
    },
  };
}
