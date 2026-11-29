import { MONTHS } from '../../sim/constants';
import { monthAt, SEASON_END } from '../clock';
import type { City } from '../state';
import { reachable, stockLine, todayOf } from './deliveries';
import { stageAt, expectedOpen, type SiteState } from './site';
import { hasCrane, partSlots, yardOf, type PartSlot, type Yard } from './yard';

/** What the view and the panel know of a site: its recipe, stage, progress, stock, today's deliveries, its opening, its layout. */
export interface SiteView {
  readonly lot: number;
  readonly name: string;
  readonly recipe: string;
  readonly stage: string;
  readonly progress: number;
  readonly stock: readonly { readonly m: string; readonly have: number; readonly brought: number; readonly need: number }[];
  readonly today: { readonly planned: number; readonly done: number; readonly late: number };
  readonly late: number;
  readonly starved: number;
  /** The expected opening as "Month, year N" and whether it is behind its recipe's date. */
  readonly opens: string;
  readonly behind: boolean;
  /** A level on an open block (its picture stays). */
  readonly grows: boolean;
  /** A way reaches it from the gate (else the panel says no road does). */
  readonly reached: boolean;
  /** The yard and the part slots (drawn from the kit), sand lots too; none for the port, whose yard is the works' lines. */
  readonly yard?: Yard;
  readonly slots: readonly PartSlot[];
}

const YEAR = SEASON_END * 4;
/** "January, year 1" for a moment of city time. */
export const whenText = (t: number): string => `${MONTHS[monthAt(t) % 12]}, year ${Math.floor(t / YEAR) + 1}`;

/** One site as the view sees it. */
function viewOf(c: City, s: SiteState): SiteView | null {
  const l = c.lots.find((x) => x.id === s.lot);
  if (!l) return null;
  const at = expectedOpen(c, s);
  // Every site is drawn from its slots, on a street or on the sand; the port's yard is the works' lines.
  const laid = l.look !== 'portworks';
  return {
    lot: s.lot, name: l.name, recipe: s.recipe.name, stage: stageAt(s), progress: s.progress, stock: stockLine(s), today: todayOf(c, s.lot),
    late: s.late, starved: s.starved, opens: whenText(at), behind: at > s.target + SEASON_END / 3, grows: !!s.grows, reached: reachable(c, s),
    ...(laid ? { yard: yardOf(l, hasCrane(s)) } : {}), slots: laid ? partSlots(l, s) : [],
  };
}

/** Every site under way. */
export const sitesView = (c: City): readonly SiteView[] =>
  (c.build?.sites ?? []).filter((s) => s.done === undefined).flatMap((s) => { const v = viewOf(c, s); return v ? [v] : []; });
