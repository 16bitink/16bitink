/** Keeps the fish of the shared sea from swimming through each other. Runs on the host's device; every player moves their own fish. */
import { apart, bodyOf, JAWS, yields, type Body } from '../logic/bodies';

interface Swims { x: number; y: number; readonly vx: number; readonly vy: number; dir: number }
/** How a fish leans when it swims this way, like on the screen. */
export const lean = (f: { readonly vx: number; readonly vy: number }): number => Math.atan2(f.vy, Math.abs(f.vx) + 1.4) * 0.75;
const body = (f: Swims, size: number, front?: number): Body => bodyOf(f, f.dir, lean(f), size, front);

/** Two bodies farther apart than this along the sea never touch. */
const CLEAR = 6;
const far = (a: Swims, b: Swims): boolean => Math.abs(a.x - b.x) > CLEAR || Math.abs(a.y - b.y) > CLEAR;

export interface Crowd {
  readonly prey: readonly (Swims & { readonly size: number })[];
  readonly hunters: readonly (Swims & { readonly size: number })[];
  /** Those that others bump into. They are not moved here. */
  readonly players: readonly (Swims & { readonly size: number })[];
  /** Puts a fish that was pushed back into open water. */
  settle(f: Swims, size: number): void;
}
export function spread({ prey, hunters, players, settle }: Crowd): void {
  const move = (f: Swims, by: { x: number; y: number }, share: number): void => {
    f.x += by.x * share;
    f.y += by.y * share;
  };
  prey.forEach((f, i) => {
    let touched = false;
    const from = (b: Body, share: number, other?: Swims): void => {
      const by = apart(body(f, f.size), b);
      if (!by) return;
      touched = true;
      move(f, by, share);
      if (other) move(other, by, share - 1);
    };
    for (let k = i + 1; k < prey.length; k++) if (!far(f, prey[k]!)) from(body(prey[k]!, prey[k]!.size), yields(f.size, prey[k]!.size), prey[k]);
    for (const h of hunters) if (!far(f, h)) from(body(h, h.size, JAWS), 1);
    for (const p of players) if (!far(f, p)) from(body(p, p.size), 1);
    if (touched) settle(f, f.size);
  });
  hunters.forEach((h, i) => {
    let touched = false;
    const from = (b: Body, share: number, other?: Swims): void => {
      const by = apart(body(h, h.size, JAWS), b);
      if (!by) return;
      touched = true;
      move(h, by, share);
      if (other) move(other, by, share - 1);
    };
    for (let k = i + 1; k < hunters.length; k++) from(body(hunters[k]!, hunters[k]!.size), yields(h.size, hunters[k]!.size), hunters[k]);
    for (const p of players) from(body(p, p.size), yields(h.size, p.size));
    if (touched) settle(h, h.size);
  });
}
