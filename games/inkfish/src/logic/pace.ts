import type { LevelDef } from '../levels/types';

/**
 * A level's pace (`modifiers.speed`): every fish, crawler and the player
 * move at this multiple of their usual speed, dash included (Cold Water
 * 0.8, Warm Water 1.2). A level without the field runs at 1.
 */
export const paceOf = (level: LevelDef): number => level.modifiers.speed ?? 1;

/** A frame's time as the swimmers feel it: scaled by the level's pace. */
export const paced = (dt: number, level: LevelDef): number => dt * paceOf(level);
