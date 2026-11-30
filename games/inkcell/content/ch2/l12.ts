import type { LevelDef } from '../../src/level/types';

/**
 * Level 12, The Tide Comes In: chapter 2's twist. A `current` twist in tide
 * mode: the whole pool flows towards `angle` at up to `strength` player
 * radii/s, slackens, then flows back, on a `period` s cycle (the HUD's tide
 * dial reads SimView.current). Food drifts at 0.6 of the flow, cells and you
 * at full flow; in the lee of a sand grain (up to 4 rock radii downstream)
 * the flow drops to ~12%. `brings`: each flood washes 8 diatoms (3 meals
 * each) in from upstream, just off screen: face the tide to meet them. Swim with it to fly across the pool, brace against
 * it, or hide behind a grain while you eat. Speck swims ~3.7 radii/s with the
 * chapter 2 design, so strength 1.5 is felt but never a wall. A Comb larva
 * carries the jet I mutation (step 2); the win card keeps only the sky ink.
 */
export const L12: LevelDef = {
  id: 'ch2-12',
  number: 12,
  chapter: 2,
  name: 'The Tide Comes In',
  intro: 'The tide pulls the pool one way, rests, then pulls it back. Ride it, or hide behind a sand grain while you eat.',
  goal: { kind: 'all', goals: [{ kind: 'ring', part: 'jet' }, { kind: 'grow', step: 3 }], text: 'Grow three steps, take the jet from a Comb larva' },
  reward: { inks: ['sky'] },
  startStep: 0,
  divide: { meals: 200 }, // only the dropped mutation lights it: divide and wear it at once (owner, 2026-11-30)
  expects: ['plates'],
  twists: [{ kind: 'current', mode: 'tide', angle: 0, strength: 1.8, period: 44, phase: 0.05, brings: 8 }],
  rocks: [
    { x: 110, y: 0, r: 20 }, { x: -120, y: 50, r: 24 }, { x: 30, y: -130, r: 18 }, { x: -40, y: 140, r: 22 },
    { x: 220, y: -150, r: 30 }, { x: -230, y: -110, r: 28 }, { x: 260, y: 140, r: 32 },
  ],
  steps: [
    {
      drop: 230,
      grow: 52,
      plants: 40,
      populations: [
        { species: 'bacterium', count: 10, flock: true },
        { species: 'dinoflagellate', count: 3 },
        { species: 'nipper', count: 1, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 330,
      grow: 64,
      plants: 40,
      populations: [
        { species: 'bacterium', count: 8, flock: true },
        { species: 'comb', count: 3, tier: 0, respawn: 10 },
        { species: 'foram', count: 1 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
      rings: [{ part: 'jet', tier: 1, carrier: 'comb', carrierTier: 0 }],
    },
    {
      drop: 460,
      grow: 78,
      plants: 40,
      populations: [
        { species: 'comb', count: 3, tier: 1, respawn: 10 },
        { species: 'foram', count: 2 },
        { species: 'nipper', count: 2, chase: 3, respawn: 14 },
      ],
    },
    {
      drop: 620,
      grow: 20,
      plants: 40,
      populations: [{ species: 'comb', count: 3 }, { species: 'nipper', count: 2 }],
    },
  ],
};
