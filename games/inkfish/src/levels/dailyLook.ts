import type { EventId } from '@16bitink/game-sdk';
import type { LevelDef } from './types';
import { ZONE_SKY, zoneInfo } from './zones';

/**
 * How a daily looks above the water (docs/inkfish-daily.md, "Season pools"
 * and "Events"): the winter sky, the event's fairy lights, fireworks and
 * wrapped presents. All of it is above the surface or on the items, so the
 * water stays as it is; campaign levels (no `daily`) never get any.
 */
export interface DailyLook {
  /** Snow above the surface, a paler sky, snow on the shore. */
  readonly winterSky: boolean;
  /** Strings of lights along the shore (Christmas Eve and Day). */
  readonly fairyLights: boolean;
  /** Items fall as wrapped presents (Boxing Day). */
  readonly presents: boolean;
  /** Fireworks over the surface, lighting the water (New Year's Eve and Day). */
  readonly fireworks: boolean;
}

export const NO_LOOK: DailyLook = { winterSky: false, fairyLights: false, presents: false, fireworks: false };

const FAIRY_LIGHT_EVENTS: readonly EventId[] = ['christmasEve', 'christmas'];
const FIREWORK_EVENTS: readonly EventId[] = ['newYearsEve', 'newYear'];

/** The look of a level: nothing for a campaign level, and nothing above the water where there's no sky (the deep zones). */
export function lookOf(level: LevelDef): DailyLook {
  const daily = level.daily;
  if (!daily || !ZONE_SKY[zoneInfo(level.chapter).zone]) return daily ? { ...NO_LOOK, presents: daily.event === 'boxingDay' } : NO_LOOK;
  const event = daily.event;
  return {
    winterSky: daily.season === 'winter',
    fairyLights: event !== undefined && FAIRY_LIGHT_EVENTS.includes(event),
    presents: event === 'boxingDay',
    fireworks: event !== undefined && FIREWORK_EVENTS.includes(event),
  };
}
