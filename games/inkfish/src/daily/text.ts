import { addDays, EVENTS, nextEvent, type DailyStanding, type EventId } from '@16bitink/game-sdk';
import { EVENT_FISH_NAMES, type EventFishId } from '../levels/dailyRules';
import { goalText } from '../levels/twists';
import type { LevelDef, PlayerFishId, ZoneId } from '../levels/types';
import { PLAYER_FISH_NAMES, ZONE_INFO } from '../levels/zones';

/** The words on the daily dive's cards. No streak words, ever: only days played. */

/** Day milestones (days played across every game's dailies, never a streak): each gives the guide a new cover. */
export const MILESTONE_DAYS = [3, 7, 14, 30, 50, 100] as const;

const zoneOf = (zone: ZoneId): (typeof ZONE_INFO)[number] => ZONE_INFO.find((z) => z.zone === zone) ?? ZONE_INFO[0]!;

/** "Kelp Forest", "The Drop-off". */
export const zoneName = (zone: ZoneId): string => zoneOf(zone).name;

/** "The Kelp Forest", for the start of a sentence. */
export const theZone = (zone: ZoneId): string => {
  const name = zoneName(zone);
  return name.startsWith('The ') ? name : `The ${name}`;
};

/** The zone's chapter number, 1-based. */
export const chapterNumber = (zone: ZoneId): number => zoneOf(zone).id;

/** The zone of a daily (its chapter's). */
export const zoneOfLevel = (level: LevelDef): ZoneId => (ZONE_INFO.find((z) => z.id === level.chapter) ?? ZONE_INFO[0]!).zone;

/** "the Christmas wrasse", "the perch fry". */
export function fishName(player: PlayerFishId, skin?: EventFishId): string {
  return `the ${skin ? EVENT_FISH_NAMES[skin] : PLAYER_FISH_NAMES[player]}`;
}

/** Whether the zone's chapter is a paid one (only the tide pool is free). */
export const isPaidZone = (zone: ZoneId): boolean => chapterNumber(zone) > 1;

/** "The Kelp Forest is chapter 3 of the full game", or null on the free zone. */
export function paidLine(zone: ZoneId): string | null {
  return isPaidZone(zone) ? `${theZone(zone)} is chapter ${chapterNumber(zone)} of the full game` : null;
}

/** What the day asks, in a line. */
export const goalLine = (level: LevelDef): string => goalText(level);

/** Each event's fish, for the teaser a week ahead (docs/inkfish-daily.md, "Events"). */
const EVENT_FISH: Partial<Readonly<Record<EventId, { readonly player: PlayerFishId; readonly skin?: EventFishId }>>> = {
  christmasEve: { player: 'butterfly', skin: 'xmaswrasse' },
  christmas: { player: 'butterfly', skin: 'xmaswrasse' },
  boxingDay: { player: 'butterfly', skin: 'xmaswrasse' },
  newYearsEve: { player: 'lanternfish' },
  newYear: { player: 'lanternfish' },
  valentines: { player: 'perchfry', skin: 'valentinipuffer' },
  halloween: { player: 'lanternfish', skin: 'spookfish' },
  diwali: { player: 'lanternfish' },
};

/** From a week before an event: "Christmas Eve Dive in 6 days: the Christmas wrasse". Null when none is near. */
export function eventTeaser(date: string): string | null {
  const next = nextEvent(addDays(date, 1), 6);
  if (!next) return null;
  const fish = EVENT_FISH[next.id];
  const when = next.inDays === 0 ? 'tomorrow' : `in ${next.inDays + 1} days`;
  return `${EVENTS[next.id].name} Dive ${when}${fish ? `: ${fishName(fish.player, fish.skin)}` : ''}`;
}

/** "Faster than 72% of today's divers" on a win, "N divers today" on a loss, from the host's untrusted numbers. */
export function standingLine(s: DailyStanding | null | undefined, won: boolean, isToday: boolean): string {
  if (s === undefined) return 'Comparing with today’s divers…';
  if (s === null) return 'Saved on this device. Standings need a connection.';
  const n = Number.isFinite(s.players) ? Math.max(0, Math.round(s.players)) : 0;
  const divers = `${n} ${n === 1 ? 'diver' : 'divers'} ${isToday ? 'today' : 'that day'}`;
  const pct = s.clearBetterThan;
  if (!won || pct === undefined || !Number.isFinite(pct)) return divers;
  return `Faster than ${Math.min(100, Math.max(0, Math.round(pct)))}% of ${isToday ? 'today’s' : 'that day’s'} divers`;
}

/** "12 days played", and at a milestone just reached "7 days played: a new guide cover!". */
export function daysLine(n: number, before: number): string {
  const days = `${n} ${n === 1 ? 'day' : 'days'} played`;
  return n > before && (MILESTONE_DAYS as readonly number[]).includes(n) ? `${days}: a new guide cover!` : days;
}

/** "1:24". */
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** The friend's challenge after a win: "You beat your friend's time by 9 s!" (null without a challenge, or on a loss). */
export function challengeLine(beat: number | null, won: boolean, seconds: number): string | null {
  if (beat === null || !won) return null;
  const diff = Math.round(beat - seconds);
  return diff >= 0 ? `You beat your friend’s time by ${diff} s!` : `${-diff} s slower than your friend. Again?`;
}

/** "7 h 12 min" (or "12 min" in the last hour). */
export function hoursLeft(ms: number): string {
  const min = Math.max(0, Math.ceil(ms / 60_000));
  const h = Math.floor(min / 60);
  return h > 0 ? `${h} h ${min % 60} min` : `${min} min`;
}
