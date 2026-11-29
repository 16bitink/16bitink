import type { CrewWalk, SandCarView } from '../../sim/types';
import { boardsAt, figuresOf, paceOf, STAGGER, walkSeconds } from '../../city/desert/crewStop';
import type { VehiclePart } from './vehicleKit';

/**
 * A works bus's crew on foot (docs/inkroad-build.md "Construction (round D)"): at the morning's stop by the yard gate
 * they step off its door one after another and walk in through the gate; at the shift's end they come out of the gate
 * one after another and board it at the same stop. One figure for five real workers. A figure appears only at the door
 * or the gate and goes only through the other, never in the open.
 */
export interface Walker { readonly id: string; readonly x: number; readonly y: number; readonly part: VehiclePart; readonly flip: boolean }

export { PER_FIGURE, WALK_PX_S } from '../../city/desert/crewStop';
/** Plan px of one walk frame (a step). */
const STRIDE = 1.6;

/** Every figure of a bus's crew on foot now (none while it drives with them aboard). */
export function crewWalkers(v: Pick<SandCarView, 'uid' | 'kind' | 'walk'>): Walker[] {
  const w = v.walk;
  if (v.kind !== 'bus' || !w || w.now === undefined) return [];
  const len = Math.hypot(w.gate.x - w.door.x, w.gate.y - w.door.y);
  if (len < 1) return [];
  const out: Walker[] = [];
  for (let k = 0; k < figuresOf(w.crew); k++) {
    const walked = (w.now - w.since - k * STAGGER) * paceOf(w);
    if (walked <= 0) continue;
    const id = `${v.uid}:${w.out ? 'o' : 'i'}${k}`;
    // Out: at the door before the bus, it waits in a short queue that moves up as those ahead board (at the door).
    const place = w.out ? queuedAhead(w, k) * QUEUE : 0;
    if (walked < len - place) out.push(figure(id, w, walked / len, walked));
    else if (w.out && w.now < boardsAt(w, k)) out.push(waiting(id, w, place, len));
  }
  return out;
}

/** Plan px between two figures waiting at a door, back along the way they came. */
const QUEUE = 2.2;

/** Figures before the k-th not yet aboard (its place in the queue at the door). */
function queuedAhead(w: CrewWalk, k: number): number {
  let n = 0;
  for (let i = 0; i < k; i++) if (w.now! < boardsAt(w, i)) n += 1;
  return n;
}

/** A figure standing `place` px back from the bus's door towards the gate, waiting to board. */
function waiting(id: string, w: CrewWalk, place: number, len: number): Walker {
  const f = Math.max(0, 1 - place / len);
  return { id, x: w.gate.x + (w.door.x - w.gate.x) * f, y: w.gate.y + (w.door.y - w.gate.y) * f, part: 'worker-stand', flip: w.door.x < w.gate.x };
}

/** A figure `f` of its walk (from the door in, from the gate out), its walk frame by the distance walked, facing its way. */
function figure(id: string, w: CrewWalk, f: number, walked: number): Walker {
  const part = `worker-walk-${Math.floor(walked / STRIDE) % 4}` as VehiclePart;
  const from = w.out ? w.gate : w.door, to = w.out ? w.door : w.gate;
  return { id, x: from.x + (to.x - from.x) * f, y: from.y + (to.y - from.y) * f, part, flip: to.x < from.x };
}

/** Clock seconds the crew is on foot for, all told (the last figure's walk). */
export const footSeconds = (w: CrewWalk): number => (figuresOf(w.crew) - 1) * STAGGER + walkSeconds(w);
