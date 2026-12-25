import type { Goal, LevelDef, Terrain } from './types';

const flowersIn = (t: Terrain & { readonly goal?: Goal }): number => (t.goal?.kind === 'lanterns' ? t.goal.at.length : 0);
/** Where the water stands once this many flowers are awake. */
export const waterAt = (t: Terrain, woken: number): number => t.surface + (t.rise ?? 0) * woken;
/** Where it stands in the end. In most levels it never moves. */
export const highestWater = (t: Terrain & { readonly goal?: Goal }): number => waterAt(t, flowersIn(t));
/** The level as it is with this many flowers awake: the water has risen, and some of the ice is gone. */
export const flooded = (level: LevelDef, woken = flowersIn(level)): LevelDef => ({ ...level, surface: waterAt(level, woken), ...(level.ice ? { ice: level.ice.filter((s) => !s.thaw || s.thaw > woken) } : {}) });
