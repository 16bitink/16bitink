/** The ancient gates of the open sea and the rune stones that wake them. */
import { makeGate } from '../engine/things';
import type { World } from '../play/world';
import { makeFloating } from './floating';
import { makeLandmark } from './landmark';
import { gateMiddle, GATES, isAwake, RING, RUNES, runesOf } from './sights';

/** You are at a gate from this near its middle, beside your own size. */
const AT = 2.6;
const TAKE = 1.1;
const SHOWS = 58;
const RUNE = { tall: 1.7, aspect: 0.8 } as const;
/** A sleeping gate is nearly dark, and each rune stone gives some of its light back. */
const ASLEEP = 0.15;
const PER_RUNE = 0.15;

export interface Gates {
  /** The gate you are at now. */
  readonly at: number | undefined;
  step(dt: number, t: number): void;
}
export interface GateEvents {
  /** You came to a gate, asleep or awake. */
  reached(gate: number): void;
  /** You took a rune stone of this gate. It may be the last one it needed. */
  rune(gate: number): void;
}

export function makeGates(w: World, found: Set<number>, on: GateEvents): Gates {
  const { place, you } = w;
  const stands = GATES.map((g, i) => {
    const middle = gateMiddle(place.field, i);
    const swirl = makeGate(place.group, ...middle, g.tall * RING.half, g.light);
    swirl.mesh.position.z = -1.6;
    return { middle, swirl, open: isAwake(i, found) ? 1 : 0, view: makeLandmark(place, g, () => (isAwake(i, found) ? 1.15 : ASLEEP + PER_RUNE * runesOf(i, found))) };
  });
  const runes = GATES.flatMap((g, i) => g.runes.map((spot) => ({ gate: i, at: spot, view: makeFloating(place, `sight_${g.key.replace('gate', 'rune')}`, { ...RUNE, light: g.light }) })));
  let at: number | undefined;
  return {
    get at() {
      return at;
    },
    step(dt, t) {
      const p = you.root.position;
      stands.forEach((s, i) => {
        s.view.step(p.x, t);
        s.open += ((isAwake(i, found) ? 1 : 0) - s.open) * Math.min(1, dt * 1.2);
        s.swirl.open.value = s.open;
        s.swirl.mesh.visible = s.open > 0.02 && Math.abs(p.x - s.middle[0]) < SHOWS;
      });
      runes.forEach((r, i) => {
        r.view.step(r.at, !found.has(i) && Math.abs(p.x - r.at[0]) < SHOWS, t);
        if (found.has(i) || w.air > 0 || Math.hypot(p.x - r.at[0], p.y - r.at[1]) > TAKE + you.size) return;
        found.add(i);
        you.flash = 1;
        place.burst(...r.at, GATES[r.gate]!.light, 90, 7, 1.4);
        place.ring(...r.at, GATES[r.gate]!.light, 6);
        on.rune(r.gate);
      });
      const now = w.air > 0 ? -1 : stands.findIndex(({ middle: [x, y] }) => Math.hypot(p.x - x, p.y - y) < AT + you.size);
      const was = at;
      at = now < 0 ? undefined : now;
      if (at !== undefined && at !== was) on.reached(at);
    },
  };
}
