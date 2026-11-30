import type { LevelDef } from '../../src/level/types';

/**
 * Level 50, Big Daff (boss) and the ending. Boss `daff`: it watches one colony member (BossView.target: the
 * nearest in front of its head, re-picked every `cycle.watch` s), turns to it, sweeps a huge current towards its
 * head (`pull`, a cone like Whirly's; the head hurts) for `cycle.sweep` s, rests `cycle.idle` s, and after
 * `cycle.jumpEvery` sweeps jumps (`cycle.jump` s in the air) to land beside its target (a ring wave, a heart if
 * under it). While it sweeps, its back (BossView.weak) takes bites, only from a colony member it is NOT watching: one draws it,
 * the others bite. Sisters do this on their own; the bot draws it when watched and bites when it is not.
 * `ending: 'fry'`: winning sets SimView.ending so the scene plays the colony becoming a fish fry.
 */
export const L50: LevelDef = {
  id: 'ch5-50',
  number: 50,
  chapter: 5,
  name: 'Big Daff',
  intro: 'Big Daff the water flea rules the old lake. Alone you are no match: one of you draws its eye, the others bite.',
  goal: { kind: 'boss', text: 'Draw Big Daff’s eye while your sisters bite its back (or the other way round)' },
  startStep: 0,
  divide: { meals: 22 },
  colony: { start: 3 },
  ending: 'fry',
  steps: [
    {
      drop: 250,
      grow: 34,
      plants: 46,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'flea', count: 2, tier: 0, scale: 0.8, respawn: 12 },
      ],
    },
    {
      drop: 340,
      grow: 99,
      plants: 50,
      plantRespawn: 2,
      populations: [{ species: 'bacterium', count: 12, flock: true }, { species: 'flea', count: 2, tier: 0, respawn: 12 }],
    },
  ],
  boss: {
    kind: 'daff',
    step: 1,
    hp: 45,
    scale: 3.6, // 3.6 x 16 = 58 wu
    x: 0,
    y: -40,
    pull: { reach: 2.6, strength: 2 }, // reach 150 wu: Whirly's pull three times over
    turn: 0.8,
    cycle: { idle: 2.5, sweep: 4, jump: 1.2, watch: 3, jumpEvery: 3 },
  },
  reward: {},
};
