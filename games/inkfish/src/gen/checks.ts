/**
 * The cheap checks before the bot plays a candidate (docs/inkfish-daily.md,
 * "Generator" step 4): the validator, the small start, a giant bigger than
 * every other fish, something to eat at the start size, and no item, rule
 * or sea event the zone can't have. Pure.
 */
import { EDIBLE_RATIO } from '../logic/sizing';
import { ITEM_INFO } from '../levels/items';
import { START_SIZE } from '../levels/generate';
import type { LevelDef } from '../levels/types';
import { parseDailyLevel } from '../levels/validate';
import type { ZoneBook } from './book';
import { ruleFits, type GoalKind } from './dials';
import { dayEvents } from './compose';
import { RULE_EVENTS } from '../levels/daily';

export interface CheckResult {
  readonly ok: boolean;
  readonly reasons: readonly string[];
}

export function cheapCheck(level: LevelDef, zone: ZoneBook, goal: GoalKind): CheckResult {
  const reasons: string[] = [];
  try {
    parseDailyLevel(JSON.parse(JSON.stringify(level)));
  } catch (e) {
    reasons.push(e instanceof Error ? e.message : String(e));
  }
  if (level.playerSizes[0] !== START_SIZE) reasons.push('does not start small');
  const o = level.objective;
  if (o.kind === 'boss') {
    const biggest = Math.max(...level.spawns.map((s) => s.size[1]), ...level.bottom.map((s) => s.size[1]));
    if (o.size <= biggest) reasons.push(`the giant (${o.size}) is not the biggest fish (${biggest})`);
  }
  if (!level.spawns.some((s) => s.size[0] < START_SIZE * EDIBLE_RATIO)) reasons.push('nothing to eat at the start size');
  if (level.items.includes('chum')) reasons.push('chum');
  if (level.items.some((i) => ITEM_INFO[i].darkOnly) && !level.modifiers.dark) reasons.push('a glow stick in the light');
  const rule = level.daily?.rule;
  if (!rule) reasons.push('no rule');
  else {
    if (!ruleFits(rule, zone.zone, zone.traits, level.daily!.season, goal, new Date(`${level.daily!.date}T00:00:00Z`).getUTCDay()) && !level.daily!.event) {
      reasons.push(`${rule} does not fit ${zone.zone}`);
    }
    const ruled = (RULE_EVENTS as Readonly<Record<string, { readonly events: readonly string[] }>>)[rule]?.events ?? [];
    const allowed = new Set<string>([...dayEvents(level, zone), ...ruled]);
    for (const e of level.events ?? []) if (!allowed.has(e)) reasons.push(`sea event ${e} can't happen in ${zone.zone}`);
  }
  return { ok: reasons.length === 0, reasons };
}
