import type { CityDef } from '../../sim/types';
import { BEACHES, CAPITAL_GATE, CAPITAL_HIGHWAY, LATER_GATES, LATER_HIGHWAYS, MAP, PORT_WORKS, PORT_ROADS, BUS_LINE, DELIVERY_SPOT } from './saffronMap';
import { SAFFRON_GROWTH } from './saffronGrowth';
import { SAFFRON_ROUTINE } from './saffronRoutine';
import { SAFFRON_YEARS } from './saffronYears';
import { SAFFRON_MONEY } from './saffronMoney';

/**
 * City 1 (free): a young desert port where everyone drives. It grows on the player's streets (the owner, November
 * 28): the desert, the sea, the creek and the beaches; the new port under construction and the highway from the
 * capital, nothing joining them. The fixed survey it used to be is defs/saffronSurvey.ts.
 */
export const SAFFRON: CityDef = {
  id: 'saffron',
  name: 'Saffron Bay',
  number: 1,
  blurb: 'A young port in the sand. Cheap land, wide hopes, and everyone drives.',
  map: MAP,
  style: 'gulf',
  startMoney: 960_000,
  money: SAFFRON_MONEY,
  startControl: 'yield',
  roads: [CAPITAL_HIGHWAY, ...PORT_ROADS, ...LATER_HIGHWAYS],
  lots: [PORT_WORKS, BUS_LINE, DELIVERY_SPOT],
  gates: [CAPITAL_GATE, ...LATER_GATES],
  beaches: BEACHES,
  growth: SAFFRON_GROWTH,
  years: SAFFRON_YEARS,
  routine: SAFFRON_ROUTINE,
  rules: { carOwnership: 0.82, widen: true },
};
