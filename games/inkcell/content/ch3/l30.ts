import type { LevelDef } from '../../src/level/types';

/**
 * Level 30, Mossy (boss). Grow one step while Mossy sleeps 'below', then the
 * tardigrade wakes in the arena. Cycle: walking (along `path`, stamping every
 * `cycle.stomp` s: a ring wave pushes everything out, a heart if you are
 * under its feet) → slurping (stops, turns its mouth tube to you; a cone
 * pull ahead of the tube drags cells and food in; the tube's tip hurts)
 * → walking … A Shock that reaches Mossy (shock power × your radius from its
 * skin) during a slurp makes it cough (pose 'coughing'); `coughs` coughs and
 * it curls into a tun and drops Shock III: take it to win. Bites do nothing: it is the shock lesson.
 */
export const L30: LevelDef = {
  id: 'ch3-30',
  number: 30,
  chapter: 3,
  name: 'Mossy',
  intro: 'Mossy the water bear slurps up everything with its mouth tube. Shock it mid-slurp to make it cough. Three coughs and it curls up asleep.',
  goal: { kind: 'all', goals: [{ kind: 'boss' }, { kind: 'ring', part: 'shock' }, { kind: 'ring', part: 'body' }], text: 'Shock Mossy while it slurps: three coughs, then take both mutations it drops' },
  // two mutations burst out: shock III and body size III
  bossDrop: [{ part: 'shock', tier: 3 }, { part: 'body', tier: 3 }],
  startStep: 0,
  expects: ['shock'],
  hazards: [{ x: 210, y: -150, r: 30, damage: 0.35 }, { x: -220, y: 140, r: 30, damage: 0.35 }],
  weeds: [{ kind: 'crust', points: [{ x: -270, y: -120 }, { x: -200, y: -230 }], r: 12 }],
  steps: [
    {
      drop: 240,
      grow: 26,
      plants: 48,
      nearHeat: 0.25,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'bell', count: 2, tier: 0 },
        { species: 'nipper', count: 1, chase: 3, respawn: 15 },
      ],
    },
    {
      drop: 340,
      grow: 99,
      plants: 56,
      plantRespawn: 2,
      nearHeat: 0.25,
      populations: [
        { species: 'bacterium', count: 12, flock: true },
        { species: 'sulfur', count: 1, tier: 0, respawn: 12 },
      ],
    },
  ],
  boss: {
    kind: 'mossy',
    step: 1,
    scale: 3.4, // 3.4 x 16 = 54 wu
    x: 0,
    y: 0,
    path: [{ x: 120, y: 0 }, { x: 0, y: 120 }, { x: -120, y: 0 }, { x: 0, y: -120 }],
    speed: 1.1,
    coughs: 3,
    pull: { reach: 2.4, strength: 1.3 },
    cycle: { walk: 7, slurp: 4.5, cough: 2, stomp: 3.5 },
  },
};
