import type { LevelDef } from '../../src/level/types';

/**
 * Level 20, Captain Zoe (boss). Grow one step while Zoe waits 'below', then
 * the crab larva rises in the arena. Cycle: idle (turns to aim at you, 1.6
 * rad/s; BossView.aim is its line) → charging (a straight run at `speed`
 * player radii/s, plus the tide along its track: it is faster with the tide
 * behind it) → ramming a sand grain makes it dizzy (`cycle.dizzy` s): bite
 * its tail (BossView.weak). Hitting the pool's edge only stops it. Its helmet
 * hurts while it charges. Lesson: put a sand grain between you and Zoe.
 * Jaws bite (jaws III: 2.2), other mouths nibble 0.5, spikes sting; one hit per 0.6 s.
 */
export const L20: LevelDef = {
  id: 'ch2-20',
  number: 20,
  chapter: 2,
  name: 'Captain Zoe',
  intro: 'Captain Zoe salutes, then charges! Duck behind a sand grain so Zoe rams it, and bite its tail while it is dizzy.',
  goal: { kind: 'all', goals: [{ kind: 'boss' }, { kind: 'ring', part: 'plates' }, { kind: 'ring', part: 'body' }], text: 'Make Captain Zoe ram the sand grains, bite its tail, take both mutations it drops' },
  // two mutations burst out: shell plates III and body size II (room for more parts)
  bossDrop: [{ part: 'plates', tier: 3 }, { part: 'body', tier: 2 }],
  startStep: 0,
  expects: ['plates', 'jet'],
  twists: [{ kind: 'current', mode: 'tide', angle: Math.PI / 2, strength: 0.9, period: 50 }],
  rocks: [
    { x: 130, y: 0, r: 24 }, { x: -130, y: 0, r: 24 }, { x: 0, y: 140, r: 24 }, { x: 0, y: -140, r: 24 },
    { x: 200, y: 200, r: 28 }, { x: -200, y: -200, r: 28 }, { x: 200, y: -200, r: 28 }, { x: -200, y: 200, r: 28 },
  ],
  steps: [
    {
      drop: 230,
      grow: 26,
      plants: 48,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'comb', count: 2, tier: 0 },
        { species: 'nipper', count: 1, chase: 3, respawn: 15 },
      ],
    },
    {
      // the arena: the last step, so growth stops here
      drop: 330,
      grow: 99,
      plants: 56,
      plantRespawn: 2,
      populations: [
        { species: 'bacterium', count: 12, flock: true },
        { species: 'comb', count: 2, tier: 0, respawn: 12 },
      ],
    },
  ],
  boss: {
    kind: 'zoe',
    step: 1,
    hp: 12,
    scale: 2.6, // 2.6 x 16 = 42 wu
    x: 0,
    y: -220,
    speed: 4.6, // 74 wu/s vs your ~61
    cycle: { idle: 2.6, dizzy: 4.5, charge: 4 },
  },
};
