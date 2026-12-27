/** A light that springs from fish to fish. Runs on the host's device, which says when a door is won, and on every screen, which draws it. No graphics here. */

/** From one to the next it reaches this far. */
export const SPRINGS = 13;
/** To and from a fish with Mirror scales. */
export const MIRRORED = 24;
/** Seconds the light has to hold before the door gives way. */
const FILLS = 1.4;
const STEP = 0.45;

export interface Spot { readonly x: number; readonly y: number }
export interface Shiner extends Spot { readonly id: number; readonly mirror?: boolean }
export interface LightWay {
  /** Every stretch of light, in the order it is reached. */
  readonly links: readonly { readonly a: Spot; readonly b: Spot }[];
  /** Who shines. */
  readonly ids: readonly number[];
  readonly done: boolean;
}

/** Whether nothing solid lies between two places. */
export function clearLine(solid: (x: number, y: number) => number, a: Spot, b: Spot): boolean {
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  for (let d = STEP; d < l; d += STEP) if (solid(a.x + ((b.x - a.x) * d) / l, a.y + ((b.y - a.y) * d) / l) < 0.05) return false;
  return true;
}
function sees(solid: (x: number, y: number) => number, a: Spot & { readonly mirror?: boolean }, b: Spot & { readonly mirror?: boolean }): boolean {
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  return l <= (a.mirror || b.mirror ? MIRRORED : SPRINGS) && clearLine(solid, a, b);
}
/** `hands`: so many have to shine before the light goes on to the end. Then it runs from one to the other wherever it can, so everybody sees that both are needed. */
export function lightWay(solid: (x: number, y: number) => number, from: Spot, to: Spot, fishes: readonly Shiner[], hands = 1): LightWay {
  let links: { a: Spot; b: Spot }[] = [];
  const reached: Shiner[] = [];
  const queue: Spot[] = [from];
  for (const at of queue) {
    for (const f of fishes) {
      if (reached.includes(f) || !sees(solid, at, f)) continue;
      reached.push(f);
      queue.push(f);
      links.push({ a: at, b: f });
    }
  }
  const ids = reached.map((f) => f.id);
  const ends = reached.length >= hands ? reached.filter((f) => sees(solid, f, to)) : [];
  const first = (f: Spot): boolean => links.some((l) => l.b === f && l.a === from);
  const last = (hands > 1 ? ends.find((f) => !first(f)) : undefined) ?? ends[0];
  if (!last) return { links, ids, done: false };
  const before = hands > 1 && first(last) ? reached.find((f) => f !== last && first(f) && sees(solid, f, last)) : undefined;
  if (before) links = links.map((l) => (l.b === last ? { a: before, b: last } : l));
  return { links: [...links, { a: last, b: to }], ids, done: true };
}
/** How full the far lamp is after `dt`, from 0 to 1. A short break costs little. */
export const fill = (was: number, dt: number, shines: boolean): number => Math.max(0, Math.min(1, was + (shines ? dt / FILLS : -dt / (FILLS * 2))));

/** Two lamps at once, and nobody may shine for both. The best that these fishes can do as they are now. */
export function twinWays(solid: (x: number, y: number) => number, [one, two]: readonly [Spot, Spot], to: Spot, fishes: readonly Shiner[]): LightWay {
  const pairs = [undefined, ...fishes].flatMap((q) => {
    const [mine, rest] = [q ? [q] : [], fishes.filter((f) => f !== q)];
    return [[lightWay(solid, one, to, rest), lightWay(solid, two, to, mine)], [lightWay(solid, one, to, mine), lightWay(solid, two, to, rest)]] as const;
  });
  const worth = (p: readonly LightWay[]): number => p.reduce((n, w) => n + (w.done ? 100 : 0) + w.links.length, 0);
  const best = pairs.reduce((a, b) => (worth(b) > worth(a) ? b : a));
  return { links: best.flatMap((w) => w.links), ids: [...new Set(best.flatMap((w) => w.ids))], done: best.every((w) => w.done) };
}
