import type { LevelDef, Point } from '../levels/types';

/** A sea to play in with friends: a level without a goal, and places to come back to after a bite. */
export interface PartyMap extends LevelDef {
  readonly size: 'small' | 'medium';
  /** Only for hosts who own the game. */
  readonly paid?: true;
  readonly homes: readonly Point[];
}

export const MAPS: readonly PartyMap[] = [
  {
    id: 'p-coral-bowl', number: 1, name: 'Coral Bowl', size: 'small', goal: { kind: 'grow' }, full: 5,
    brief: 'Eat, grow, and mind your bigger friends.', tip: 'The crack through the middle is too narrow for big fish.',
    world: { left: -30, right: 30, bottom: -20, top: 9 }, surface: 6.5, sky: 16, weather: 'morning', start: [-20, 1],
    ground: [[-30, -3], [-21, -8], [-8, -11], [8, -11.5], [21, -8.5], [30, -2.5]],
    masses: [[0, -1.6, 6, 2.6], [-15.5, -1.6, 2.6, 1.4], [16, 0.4, 3, 1.5]],
    caves: [{ path: [[-13, -10], [-9, -15.8], [7, -16], [13, -10]], r: 1.95 }],
    cracks: [{ path: [[-8, -1.4], [8, -1.8]], r: 0.62 }],
    vents: [[0, -16]], crystals: [], currents: [], pearls: [], predators: [{ x: 9, y: -7.5, size: 0.95 }, { x: -9, y: -7, size: 0.95 }],
    homes: [[-24, 1], [24, 2.5], [-8, 4], [9, 4], [-22, -4], [23, -4]],
  },
];
/** Later: hosts who do not own the game choose from the free ones. */
export const mapsFor = (owns: boolean): readonly PartyMap[] => MAPS.filter((m) => owns || !m.paid);
export const mapOf = (id: string): PartyMap | undefined => MAPS.find((m) => m.id === id);
