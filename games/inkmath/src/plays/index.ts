import type { PlayId } from '../core/types';
import { bondBalance } from './bondBalance';
import { columnWorkshop } from './columnWorkshop';
import { numberLineHop } from './numberLineHop';
import { pearlStrings } from './pearlStrings';
import { sortShells } from './sortShells';
import type { Play } from './types';

export const PLAYS: Readonly<Record<PlayId, Play>> = {
  'number-line-hop': numberLineHop,
  'pearl-strings': pearlStrings,
  'sort-shells': sortShells,
  'bond-balance': bondBalance,
  'column-workshop': columnWorkshop,
};
