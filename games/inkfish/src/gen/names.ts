/**
 * A day's name for its cards (at most 48 letters): the event's name on
 * event days, else the rule and the zone ("Hook Storm in the Kelp"), with
 * the guest in front on a guest day ("The Goby on the Reef: Plenty").
 */
import { EVENTS } from '@16bitink/game-sdk';
import { RULE_INFO } from '../levels/dailyRules';
import type { ZoneId } from '../levels/types';
import { PLAYER_FISH_NAMES } from '../levels/zones';
import type { DayPlan } from './plan';

const PLACE: Readonly<Record<ZoneId, string>> = {
  tidepool: 'in the Tide Pool', seagrass: 'in the Seagrass', kelp: 'in the Kelp', reef: 'on the Reef', wreck: 'at the Wreck',
  dropoff: 'off the Edge', twilight: 'in the Twilight', midnight: 'at Midnight', abyss: 'on the Plain', trench: 'in the Trench',
};

const title = (s: string): string => s.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

export const MAX_NAME = 48;

export function dayName(plan: Pick<DayPlan, 'event' | 'rule' | 'zone' | 'guest' | 'player'>): string {
  if (plan.event) return EVENTS[plan.event].name.replace(/'/g, '’');
  const rule = RULE_INFO[plan.rule].name;
  const name = plan.guest ? `The ${title(PLAYER_FISH_NAMES[plan.player])} ${PLACE[plan.zone]}` : `${rule} ${PLACE[plan.zone]}`;
  return name.length <= MAX_NAME ? name : name.slice(0, MAX_NAME);
}
