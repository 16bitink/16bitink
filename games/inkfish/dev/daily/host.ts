import type { DailyDay, DailyHost, DailyPlay, DailyStanding, KeyValueStore } from '@16bitink/game-sdk';
import { inkfishDaily } from '../../content/daily';
import { FIRST_DIVE } from '../../src/daily/dates';
import { isDailyRule, type DailyRule } from '../../src/levels/dailyRules';
import { SAMPLES, sampleOn } from './samples';

/**
 * The dev harness's DailyHost (InkSnake's, for InkFish): the frozen dives
 * (content/daily, from `npm run gen`), or the hand-written samples
 * (dev/daily/samples.ts) with `?dive=` or on a day nothing is frozen for;
 * plays kept in localStorage; a made-up standing.
 * `?date=2026-12-24` pretends that is today (default: the real local date,
 * or the first dive's day while that's still ahead). `?dive=winter|deep|guest|paid|giant|xmas`
 * picks today's sample (earlier days take the next ones round the list).
 * `?rule=coldWater` (any rule id) plays every sample under that rule of the day.
 * `?beat=75` opens today's dive as a challenge with 75 s to beat; `?days=6`
 * adds six days played elsewhere (to see a milestone).
 */
const KEY = 'inkfish.dev.daily.v1';

const localDate = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function readDays(store: KeyValueStore): DailyDay[] {
  try {
    return JSON.parse(store.getItem(KEY) ?? '[]') as DailyDay[];
  } catch {
    return [];
  }
}

export function devDailyHost(store: KeyValueStore, search: string, owned: boolean): DailyHost {
  const params = new URLSearchParams(search);
  const dive = params.get('dive');
  const first = Math.max(0, SAMPLES.findIndex((s) => s.key === dive));
  const pretend = params.get('date');
  const real = localDate(new Date());
  const now = pretend && /^\d{4}-\d{2}-\d{2}$/.test(pretend) ? pretend : real < FIRST_DIVE ? FIRST_DIVE : real;
  const today = (): string => now;
  const rule = isDailyRule(params.get('rule')) ? (params.get('rule') as DailyRule) : undefined;
  const beat = Number(params.get('beat'));
  return {
    today,
    async load(date) {
      if (date > today()) throw new Error('future days are never served');
      if (date !== today() && !owned) throw new Error('past days are for owners');
      // Frozen days first; a sample with ?dive= or ?rule=, or on a day nothing is frozen for.
      const level = (dive || rule ? null : inkfishDaily(date)) ?? sampleOn(date, today(), first, rule);
      if (!level) throw new Error(`no dive for ${date}`);
      return JSON.parse(JSON.stringify(level)) as unknown;
    },
    async record(play: DailyPlay): Promise<DailyStanding> {
      const days = readDays(store).filter((d) => d.date !== play.date);
      store.setItem(KEY, JSON.stringify([...days, { date: play.date, result: play.result, late: play.date !== today(), seconds: play.seconds }].sort((a, b) => a.date.localeCompare(b.date))));
      return { players: 37, ...(play.result === 'win' ? { clearBetterThan: Math.max(5, Math.min(95, Math.round(100 - play.seconds / 2))) } : {}) };
    },
    history: async () => readDays(store),
    totalDays: async () => readDays(store).length + (Number(params.get('days')) || 0),
    challengeLink: (date, seconds) => `${location.origin}${location.pathname}?${pretend ? `date=${pretend}&` : ''}beat=${seconds}#${date}`,
    ...(beat > 0 ? { challenge: { date: today(), seconds: beat } } : {}),
  };
}
