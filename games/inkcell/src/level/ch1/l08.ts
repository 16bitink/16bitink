import type { LevelDef } from '../types';

/**
 * Level 8, Crowded: everything chapter 1 has taught, in one busy drop.
 * Nippers hunt, Puffballs sting, a Blob roams, rain crests push it all
 * around, and every step brings the next size of all of them. Plenty of
 * food: the challenge is the traffic, not hunger. Grow four steps.
 */
export const L08: LevelDef = {
  id: 'ch1-8',
  number: 8,
  chapter: 1,
  name: 'Crowded',
  intro: 'Busy water: hunters, spikes, a Blob and rain. Weave through the crowd and keep growing.',
  goal: { kind: 'grow', step: 4, text: 'Grow four steps in the crowd' },
  reward: { parts: [{ kind: 'spike', tier: 2 }], inks: ['ochre'] },
  startStep: 0,
  expects: ['jaws', 'spike', 'whip'],
  twists: [{ kind: 'rain', every: 18, strength: 3, pollen: 1 }],
  steps: [
    {
      drop: 230,
      grow: 34,
      plants: 46,
      populations: [
        { species: 'bacterium', count: 12, flock: true },
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 2, chase: 3, respawn: 12 },
        { species: 'puffball', count: 2 },
      ],
    },
    {
      drop: 340,
      grow: 36,
      plants: 48,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 2, chase: 3, respawn: 12 },
        { species: 'puffball', count: 1 },
        { species: 'blob', tier: 0, count: 1, respawn: 25 }, // 30 wu: hunts you until step 2
      ],
    },
    {
      drop: 470,
      grow: 38,
      plants: 40,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 2, chase: 3, respawn: 12 },
        { species: 'puffball', count: 2 },
      ],
    },
    {
      drop: 640,
      grow: 37,
      plants: 38,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 2, chase: 3, respawn: 12 },
        { species: 'blob', tier: 2, count: 1, respawn: 25 },
      ],
    },
    {
      drop: 860,
      grow: 16,
      plants: 40,
      populations: [
        { species: 'grazer', count: 4 },
        { species: 'nipper', count: 3 },
        { species: 'puffball', count: 2 },
      ],
    },
  ],
};
