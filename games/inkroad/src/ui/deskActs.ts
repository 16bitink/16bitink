import type { Command, Policies, Prices } from '../sim/types';
import type { UiEnv } from './types';

const NUMBER_POLICIES = ['inspectors', 'taxis'] as const;
type Apply = (cmd: Command) => void;

function price(env: UiEnv, v: string, apply: Apply): void {
  const [key, dir] = v.split(':') as [keyof Prices, string];
  const { city } = env;
  const lim = city.priceLimits[key];
  apply({ t: 'prices', prices: { [key]: Math.min(lim.max, Math.max(lim.min, city.prices[key] + Number(dir) * lim.step)) } });
}

function policy(env: UiEnv, v: string, apply: Apply): void {
  const [key, d] = v.split(':') as [keyof Policies, string];
  const cur = env.city.policies;
  if ((NUMBER_POLICIES as readonly string[]).includes(key)) {
    const k = key as (typeof NUMBER_POLICIES)[number];
    apply({ t: 'policies', policies: { [k]: Math.max(0, cur[k] + Number(d)) } });
  } else apply({ t: 'policies', policies: { [key]: !cur[key] } });
}

/** The Office's controls as click actions: one set, used by the Office panel wherever it opens. */
export function deskActs(env: () => UiEnv, apply: Apply): Record<string, (v: string) => void> {
  return {
    price: (v) => price(env(), v, apply),
    pol: (v) => policy(env(), v, apply),
    tollmax: (v) => {
      const t = env().city.special?.speedTolls;
      if (t) apply({ t: 'tollLimit', max: Math.min(t.maxRange.max, Math.max(t.maxRange.min, t.max + Number(v))) });
    },
    commission: (v) => {
      const [id, take] = v.split(':');
      apply({ t: 'commission', id: id!, take: take === '1' });
    },
    vote: () => apply({ t: 'vote', keep: true }),
    float: (v) => apply({ t: 'float', stream: v as 'parking' | 'tolls' }),
  };
}
