import { BIOMES, type BiomeName } from '../engine/biomes';
import { LONG } from './chapters';
import type { Goal, LevelDef } from './types';

const GOALS: ReadonlySet<string> = new Set<Goal['kind']>(['grow', 'crystals', 'hunt', 'fry', 'lanterns', 'relics', 'rays', 'cave', 'escape', 'giant']);
const LISTS = ['ground', 'masses', 'caves', 'crystals', 'currents', 'pearls', 'predators'] as const;
const WORDS = ['id', 'name', 'brief', 'tip'] as const;
type Loose = Readonly<Record<string, unknown>>;
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** What is wrong with a level, or nothing. */
function fault(l: unknown, number: number): string | undefined {
  if (!isObject(l)) return 'not a level';
  if (l['number'] !== number) return 'out of order';
  if (WORDS.some((k) => typeof l[k] !== 'string' || !l[k])) return 'no words';
  if (typeof l['biome'] !== 'string' || !Object.hasOwn(BIOMES, l['biome'] as BiomeName)) return 'unknown biome';
  const { world, goal, start } = l;
  if (!isObject(world) || !['left', 'right', 'bottom', 'top'].every((k) => isNumber(world[k]))) return 'no edges';
  if (!isObject(goal) || !GOALS.has(goal['kind'] as string)) return 'unknown goal';
  if (!Array.isArray(start) || start.length !== 2 || !start.every(isNumber)) return 'no start';
  if (![3, 4, 5].includes(l['full'] as number) || !isNumber(l['surface'])) return 'bad numbers';
  return LISTS.some((k) => !Array.isArray(l[k])) ? 'a list is missing' : undefined;
}

/** Checks what the site sent. Throws when it is not whole chapters of levels, in order. */
export function readPaid(raw: unknown): readonly LevelDef[] {
  if (!Array.isArray(raw) || !raw.length || raw.length % LONG) throw new Error('The paid levels did not come as whole chapters');
  raw.forEach((l, i) => {
    const wrong = fault(l, LONG + 1 + i);
    if (wrong) throw new Error(`Paid level ${LONG + 1 + i}: ${wrong}`);
  });
  return raw as LevelDef[];
}
