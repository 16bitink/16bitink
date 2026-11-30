/**
 * The sim surface the scenes use (docs/inkcell-sim-contract.md), re-exported
 * from src/sim so scenes and UI import one place. WeedView is the levels
 * agent's coming addition (algae strands); the scene draws it when present.
 */
export { STEP, IDLE_INPUT } from '../sim/types';
export type { BossView, CellView, CloudView, Focus, FoodView, RingView, RainView, Sim, SimEvent, SimInput, SimView } from '../sim/types';

export interface WeedView {
  readonly id: number;
  readonly points: readonly { readonly x: number; readonly y: number }[];
  /** Thickness (world radius) of the strand. */
  readonly r: number;
}

/** The algae strands of a view, if the sim provides them. */
export function weedsOf(view: object): readonly WeedView[] {
  const w = (view as { weeds?: unknown }).weeds;
  return Array.isArray(w) ? (w as WeedView[]) : [];
}
