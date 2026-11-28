import type { CityDef } from '../../sim/types';
import { BEACHES, GATES, LOTS, MAP, ROADS_DEF, saffronCell } from './saffronMap';
import { SAFFRON_ROUTINE } from './saffronRoutine';
import { SURVEY_YEARS } from './saffronYears';
import { SAFFRON_MONEY } from './saffronMoney';

/**
 * Saffron Bay as it was surveyed before it grew on the player's streets (November 28): fixed Council roads and blocks
 * that open on fixed years. Not played any more; the tests of the engine's mechanics (works, flow, parking, motion)
 * still run on it, and its blocks are the years' growth targets (defs/saffronGrowth.ts).
 */
export const SAFFRON_SURVEY: CityDef = {
  id: 'saffron',
  name: 'Saffron Bay',
  number: 1,
  blurb: 'A young port in the sand. Cheap land, wide hopes, and everyone drives.',
  map: MAP,
  style: 'gulf',
  startMoney: 960_000,
  money: SAFFRON_MONEY,
  startControl: 'yield',
  roads: ROADS_DEF,
  controls: [{ cell: saffronCell(22, 8), control: 'roundabout' }],
  lots: LOTS,
  gates: GATES,
  beaches: BEACHES,
  frontStreets: true,
  wideRoadGrid: true,
  years: SURVEY_YEARS,
  routine: SAFFRON_ROUTINE,
  rules: { carOwnership: 0.82, widen: true },
};
