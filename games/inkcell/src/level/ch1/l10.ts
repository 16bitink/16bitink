import type { LevelDef } from '../types';

/**
 * Level 10, Whirly (boss). Grow one step while Whirly waits 'below', then
 * it rises in the middle of the drop. Cycle: idle (turns its crown towards
 * you) → pulling (drags everything within reach x its radius towards the
 * crown; touching the crown costs a heart and throws you off) → tired (it
 * stops turning; bite or nibble its foot, the back end). Jaws bite 1,
 * other mouths nibble 0.5, one hit per 0.6 s. Beads keep coming so the
 * waits are never empty.
 */
export const L10: LevelDef = {
  id: 'ch1-10',
  number: 10,
  chapter: 1,
  name: 'Whirly',
  intro: 'Whirly the rotifer spins its crown and pulls the whole drop in. Wait for it to tire.',
  goal: { kind: 'all', text: 'Beat Whirly: bite its foot when it tires, take its cilia', goals: [{ kind: 'boss' }, { kind: 'ring', part: 'cilia' }] },
  bossDrop: { part: 'cilia', tier: 3 }, // Whirly's gift bursts out of it when beaten
  reward: { inks: ['violet'], patterns: ['rings'] }, // the part drops from Whirly itself
  startStep: 0,
  expects: ['jaws'],
  steps: [
    {
      drop: 230,
      grow: 22,
      plants: 48,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 1, chase: 3, respawn: 15 },
      ],
    },
    {
      // the arena: the last step, so growth stops here
      drop: 320,
      grow: 99,
      plants: 56,
      plantRespawn: 2,
      populations: [
        { species: 'bacterium', count: 12, flock: true },
        { species: 'grazer', count: 3 },
        { species: 'nipper', count: 1, chase: 3, respawn: 20 }, // your size again: keep an eye out between pulls
      ],
    },
  ],
  boss: {
    kind: 'whirly',
    step: 1,
    hp: 14,
    scale: 3.2, // 3.2 x 16 = 51 wu
    x: 0,
    y: 0,
    pull: { reach: 2.6, strength: 1.3 }, // reach 133 wu in a cone ahead of the crown; 1.3 x 16 = 21 wu/s at the crown vs your ~37
    cycle: { idle: 4, pull: 3.5, tired: 6 },
  },
};
