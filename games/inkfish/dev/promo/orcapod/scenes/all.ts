import { ALONE, BULL, MAMA } from './bull';
import { CLOSE, GAME_END, GRANNY, LEAD, MATRIARCH } from './end';
import { DIALECT, RULE } from './learner';
import { FORK, HOPE, MOTHER, TAHLEQUAH } from './middle';
import { NEWBORN, SURVIVE } from './newborn';
import { OPEN } from './open';
import type { Scene } from './scene';

/** Every scene in time order (one or two per block of script.md): when two overlap, the later one fades in over the earlier. */
export const SCENES: readonly Scene[] = [OPEN, NEWBORN, SURVIVE, DIALECT, RULE, FORK, MOTHER, TAHLEQUAH, HOPE, BULL, MAMA, ALONE, MATRIARCH, LEAD, GRANNY, CLOSE, GAME_END];
