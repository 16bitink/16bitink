import { GAME_PACE, PX_PER_M } from '../../sim/kinematics';
import type { CrewWalk, Pt } from '../../sim/types';
import { sizeOf } from '../../sim/vehicleSize';

/**
 * A works bus's crew stop at its yard gate (docs/inkroad-build.md "Construction (round D)"): in the morning it pulls up
 * beside the gate, its crew steps off one by one and walks in, and it drives on to park in the bus line; at the shift's
 * end it drives round to the gate first, its crew walks out and boards, and then it goes home. One figure is five
 * workers. The sim times the stop by the walk; the view draws the figures (src/render/site/crewWalk.ts).
 */

/** Plan px a walker makes per second of the clock: 1.3 m/s, played at the cars' pace. */
export const WALK_PX_S = 1.3 * PX_PER_M * GAME_PACE;
/** Real workers one figure stands for. */
export const PER_FIGURE = 5;
/** Clock seconds between two figures stepping off (or boarding). */
export const STAGGER = 0.25;
/** Clock seconds the bus stands after the last figure is off or aboard (the doors close). */
const DOORS = 0.4;

/** Figures a crew is drawn as. */
export const figuresOf = (crew: number): number => Math.ceil(Math.max(0, crew) / PER_FIGURE);

/** The bus's door on the gate's side, at its middle, a step out (the crew never walks round the bus). */
export function doorToward(x: number, y: number, a: number, gate: Pt): Pt {
  const out = sizeOf('bus').wid / 2 + 1.5;
  const nx = -Math.sin(a), ny = Math.cos(a);
  const side = (gate.x - x) * nx + (gate.y - y) * ny >= 0 ? 1 : -1;
  return { x: x + nx * out * side, y: y + ny * out * side };
}

/** The briskest a crew is drawn walking: twice a walker's pace. */
export const BRISK = 2;

/** Plan px a crew walks per clock second. */
export const paceOf = (w: Pick<CrewWalk, 'pace'>): number => WALK_PX_S * (w.pace ?? 1);

/** Clock seconds a walk takes from the door to the gate. */
export const walkSeconds = (w: Pick<CrewWalk, 'door' | 'gate' | 'pace'>): number => Math.hypot(w.gate.x - w.door.x, w.gate.y - w.door.y) / paceOf(w);

/** In: how long the bus stands at the drop, until the last figure is off. */
export const dropSeconds = (w: CrewWalk): number => figuresOf(w.crew) * STAGGER + DOORS;

/** Out: the clock figure k boards: at the door once both it and the bus are there, one after another. */
export const boardsAt = (w: CrewWalk, k: number): number =>
  Math.max(w.since + k * STAGGER + walkSeconds(w), (w.boardAt ?? Infinity) + k * STAGGER);

/** Out: the clock the bus may go, its last figure aboard and its doors shut (Infinity until it has pulled up). */
export const boardedAt = (w: CrewWalk): number => boardsAt(w, figuresOf(w.crew) - 1) + DOORS;

/** Is the crew still on foot (the view draws figures): in, until the last is through the gate; out, until the last boards. */
export const onFoot = (w: CrewWalk, now: number): boolean =>
  w.out ? now < boardedAt(w) : now - w.since < figuresOf(w.crew) * STAGGER + walkSeconds(w);
