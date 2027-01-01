/** How much of a boss for friends is left to do, as health: 1 at the start, 0 once it is over. */
import { ROUNDS, type BossAt } from './boss';
import { BACK_BUDS } from './dusk';
import type { BossDef } from './levels';

/** Part of a round that is done. A piece of the Moonback that has come loose counts as half. */
const partOf = ({ mood, round, hits }: BossAt, name: BossDef['name']): number => (name === 'Duskmane' ? (round === 0 ? hits / BACK_BUDS : mood === 'hunts' ? 0 : 0.5) : hits > 0 ? 0.5 : 0);
export const bossLeft = (at: BossAt, name: BossDef['name']): number => (at.mood === 'free' ? 0 : Math.max(0.02, 1 - (at.round + partOf(at, name)) / ROUNDS));
