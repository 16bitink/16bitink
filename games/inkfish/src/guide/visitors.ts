import type { EventFishId } from '../levels/dailyRules';
import { MILESTONE_DAYS } from '../daily/text';
import type { GuideEntry } from './types';

/**
 * The Visitors page of the Fish guide (docs/inkfish-daily.md, "Collection"):
 * the event fish, each with the stamp of the day it visits. Only the drawn
 * ones can be met, and have a fact card.
 */
export interface Visitor {
  readonly fish: EventFishId;
  /** The stamp's words, as an event's rubber stamp reads. */
  readonly stamp: string;
  /** When it visits, for the card that isn't met yet. */
  readonly when: string;
}

export const VISITORS: readonly Visitor[] = [
  { fish: 'xmaswrasse', stamp: 'Christmas', when: 'Dec 24 to 26' },
  { fish: 'valentinipuffer', stamp: 'Valentine’s Day', when: 'Feb 14' },
  { fish: 'spookfish', stamp: 'Halloween', when: 'Oct 30 and 31' },
];

/** Fact cards of the visitors that are drawn (Wikipedia, FishBase: Thalassoma trilobatum). */
export const VISITOR_GUIDE = {
  xmaswrasse: {
    latin: 'Thalassoma trilobatum',
    length: 'up to 30 cm',
    weight: 'not measured',
    lifespan: 'not measured',
    speed: 'rows with its pectoral fins; always on the move',
    depth: '0-10 m',
    range: 'Indo-Pacific, from East Africa to Pitcairn Island; shallow reefs',
    eats: 'crabs, snails, brittle stars, small invertebrates',
    fact: 'Males wear green bars on a salmon-orange head and body. Females and young fish look much plainer.',
  },
} as const satisfies Partial<Record<EventFishId, GuideEntry>>;

export type VisitorGuideId = keyof typeof VISITOR_GUIDE;

/** Whether this visitor has a drawing and a fact card yet. */
export const visitorDrawn = (fish: EventFishId): fish is VisitorGuideId => fish in VISITOR_GUIDE;

// ---------------------------------------------------------------- guide covers

/** The day milestones that each give the guide a new cover frame. */
export const COVER_DAYS: readonly number[] = MILESTONE_DAYS;

/**
 * Which cover frame the guide wears after `days` days played (any game): 0
 * for the plain cover, 1 after the first milestone (3 days), up to 6 at 100.
 */
export function coverFrame(days: number): number {
  const n = Number.isFinite(days) ? days : 0;
  return COVER_DAYS.filter((d) => n >= d).length;
}
