/** Makes other fishes swim smoothly although news of them comes only some times a second, and not always on time. */
export interface Spot { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number }
interface Mark extends Spot { readonly t: number }

/** Everything is shown this long after it happened, in milliseconds, so there is nearly always a next spot to swim to. */
export const BEHIND = 130;
/** With no news it swims on for this long, then stops. */
const GUESS = 250;
const KEEP = 12;
/** A longer way than this between two spots is a jump to somewhere else. */
const JUMP = 7;

export interface Track {
  push(t: number, s: Spot): void;
  at(t: number): Spot | undefined;
  clear(): void;
}
export function makeTrack(): Track {
  let marks: readonly Mark[] = [];
  return {
    push(t, s) {
      const last = marks[marks.length - 1];
      if (last && t <= last.t) return;
      const jumped = last && Math.hypot(s.x - last.x, s.y - last.y) > JUMP;
      marks = [...(jumped ? [] : marks), { ...s, t }].slice(-KEEP);
    },
    at(t) {
      const next = marks.findIndex((m) => m.t >= t);
      if (next > 0) {
        const a = marks[next - 1]!;
        const b = marks[next]!;
        const k = (t - a.t) / (b.t - a.t);
        return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, vx: a.vx + (b.vx - a.vx) * k, vy: a.vy + (b.vy - a.vy) * k };
      }
      if (next === 0) return marks[0];
      const last = marks[marks.length - 1];
      if (!last) return undefined;
      const on = Math.min(GUESS, t - last.t) / 1000;
      return { ...last, x: last.x + last.vx * on, y: last.y + last.vy * on };
    },
    clear: () => void (marks = []),
  };
}

export interface Clock {
  /** News stamped `theirs` arrived at `mine`. */
  hear(theirs: number, mine: number): void;
  /** The host's time to show now. */
  show(mine: number): number;
}
/** Follows the host's clock. The quickest message is the best guess; slow ones only move it a little, so one late message changes nothing. */
export function makeClock(): Clock {
  let gap: number | undefined;
  return {
    hear(theirs, mine) {
      const now = mine - theirs;
      gap = gap === undefined || Math.abs(now - gap) > 3000 || now < gap ? now : gap + (now - gap) * 0.01;
    },
    show: (mine) => mine - (gap ?? 0) - BEHIND,
  };
}
