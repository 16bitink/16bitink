import type { LevelDef } from '../../src/level/types';

/**
 * Level 26, Darters: a pack of three fast, cowardly hunters (jaws 1 heart).
 * A Darter chases only while a mate is within 9 radii and scatters when you
 * swim at it or a mate is hurt: shock the pack (or catch one alone), then
 * bite. 'pop' counts Darters popped or swallowed; one of them carries the
 * shock II ring. Respawn is slow so the pack stays three.
 */
export const L26: LevelDef = {
  id: 'ch3-26',
  number: 26,
  chapter: 3,
  name: 'Darters',
  intro: 'Darters hunt in threes and lose their nerve alone. Zap the pack, then pop all three. One carries a better shock mutation.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'shock' }, { kind: 'pop', species: 'darter', count: 3 }], text: 'Pop three Darters and take the shock mutation' },
  startStep: 0,
  divide: { meals: 200 }, // only the dropped mutation lights it: divide and wear it at once (owner, 2026-11-30)
  expects: ['shock'],
  hazards: [{ x: 150, y: 110, r: 28, damage: 0.35 }, { x: -170, y: -90, r: 28, damage: 0.35 }],
  weeds: [
    { kind: 'crust', points: [{ x: -60, y: 190 }, { x: 70, y: 200 }], r: 10 },
    { kind: 'crust', points: [{ x: -230, y: 60 }, { x: -200, y: 150 }], r: 10 },
  ],
  steps: [
    {
      drop: 240,
      grow: 40,
      plants: 44,
      nearHeat: 0.35,
      mats: 6,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 340,
      grow: 44,
      plants: 46,
      nearHeat: 0.35,
      mats: 8,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'sulfur', count: 1, tier: 0 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 400,
      grow: 20,
      plants: 44,
      nearHeat: 0.3,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'darter', count: 3, respawn: 25 },
      ],
      rings: [{ part: 'shock', tier: 2, carrier: 'darter' }],
    },
  ],
};
