import type { CityView, ToolId } from '../../sim/types';
import type { Ahead } from './types';
import { money, worksOf } from '../../city/economy';

/** Nothing is wrong: what is coming, and what it will take. Pure. */
/** A typical one, in notes at base prices (a street of about 20 cells, a line of four stops); the city's works level scales it. */
const COST: Readonly<Partial<Record<ToolId, readonly [name: string, coins: number]>>> = {
  parking: ['a car park', 1_320_000], kerb: ['kerb bays', 60_000], avenue: ['a wider road', 1_200_000], bus: ['a bus line', 3_100_000], buslane: ['a bus lane', 120_000], flyover: ['a flyover', 22_000_000],
  toll: ['a toll gate', 1_500_000], boulevard: ['a boulevard', 2_400_000], underpass: ['an underpass', 32_000_000],
  metro: ['your share of a metro', 60_000_000], tram: ['your share of a tram', 17_000_000], boat: ['a ferry line', 18_000_000], square: ['a square', 800_000],
};
const CONTROL_COST: Readonly<Record<string, readonly [string, number]>> = { signal: ['signals', 500_000], smart: ['smart signals', 560_000] };

/** 'Year 2: the market doubles' without its year. */
export const planText = (line: string): string => line.replace(/^Years? \d+:\s*/i, '').replace(/^./, (c) => c.toUpperCase());

/** What next year opens, and what its dearest new thing costs. */
export function savingFor(city: Pick<CityView, 'def' | 'year'>): { readonly name: string; readonly coins: number } | null {
  const next = city.def.years[city.year];
  if (!next) return null;
  const list = [...next.tools.flatMap((t) => (COST[t] ? [COST[t]!] : [])), ...(next.controls ?? []).flatMap((c) => (CONTROL_COST[c] ? [CONTROL_COST[c]!] : [])), ...((next.parks ?? []).includes('multi') ? [['a multi-storey', 1_320_000] as const] : [])];
  const top = [...list].sort((a, b) => b[1] - a[1])[0];
  return top ? { name: top[0], coins: Math.round(worksOf(city, top[1])) } : null;
}

export function lookAhead(city: CityView): Ahead {
  const lines: string[] = [];
  const g = city.goal;
  lines.push(g.met ? `Goal met so far: ${g.text}.` : `Goal: ${g.text}. Now ${Math.round(g.value)}.`);
  const plan = city.masterPlan[0];
  if (plan) lines.push(`Next: ${planText(plan)}.`);
  const save = savingFor(city);
  if (save) lines.push(city.money >= save.coins ? `You can already pay for ${save.name}: about ${money(save.coins)}.` : `Save up for ${save.name}: about ${money(save.coins)}. You have ${money(city.money)}.`);
  return { title: 'All calm. Enjoy it while it lasts.', lines };
}
