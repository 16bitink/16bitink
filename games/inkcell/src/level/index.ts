import { CH1_BUILT } from './ch1';
import type { LevelDef } from './types';

export * from './types';
export { validateLevel, type LevelResult } from './validate';
export { CH1_BUILT } from './ch1';

/**
 * Chapter 1 by position: CH1_LEVELS[n - 1] is level n. Levels not built yet
 * are holes (not undefined values), so src/app/levels.ts falls back to its
 * placeholder texts for them.
 */
function byPosition(levels: readonly LevelDef[]): readonly LevelDef[] {
  const out: LevelDef[] = [];
  out.length = 10;
  for (const l of levels) out[l.number - 1] = l;
  return out;
}
export const CH1_LEVELS: readonly LevelDef[] = byPosition(CH1_BUILT);

/** Bundled level by running number (1-10 for now). */
export function levelByNumber(n: number): LevelDef | undefined {
  return CH1_BUILT.find((l) => l.number === n);
}
