/** How big your body can get: the same everywhere. Only the light of a giant you wake changes it, so you can grow on. */
import { LAIRS, type BossId, type Lair } from './lairs';

/** The biggest size with no giant awake, with one, and so on. */
export const LIMITS = [3, 5, 7, 9, 12] as const;

export interface Limit {
  readonly most: number;
  /** The giant whose light helps you on. None when you can grow all the way. */
  readonly wake?: Lair;
}
export function limitFor(awake: ReadonlySet<BossId>): Limit {
  const most = LIMITS[Math.min(awake.size, LIMITS.length - 1)]!;
  const wake = LAIRS.find((l) => !awake.has(l.id));
  return wake ? { most, wake } : { most };
}
/** Why, said when you get there. What to do is in the goal line, so not here too. */
export const limitNews = ({ wake }: Limit): string => (wake ? 'Your body cannot get any bigger. The light of a giant could change it!' : 'You are fully grown: the biggest fish in the whole sea!');
/** Beside your size. */
export const limitTag = ({ wake }: Limit): string => (wake ? 'Max for now' : 'Max');
/** What to do, once you are that big. */
export const limitGoal = ({ wake }: Limit): string | undefined => wake && `Wake ${wake.the} ${wake.where} to grow again`;
/** Said when the light has reached you. */
export const limitOpens = ({ wake, most }: Limit): string => (wake ? `The giant's light changes your body: now you can grow to size ${most}!` : "The giant's light changes your body: now you can grow to full size!");
