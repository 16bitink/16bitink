import type { NpcSpecies } from '../level/types';
import { NPC } from '../sim/constants';

/** What a stop on the chapter map shows: a cell of the level's own species, or the chapter's boss. */
export type LevelFace =
  | { readonly kind: 'cell'; readonly species: NpcSpecies }
  | { readonly kind: 'boss'; readonly boss: string };

/** Each chapter's boss and signature species (used when a level's data is not loaded). */
const BOSS_BY_CHAPTER: readonly string[] = ['whirly', 'zoe', 'mossy', 'hydra', 'daff'];
const SIGNATURE: readonly NpcSpecies[] = ['nipper', 'stalker', 'sparker', 'euglena', 'copepod'];

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** The species a level's data names, in the order the rule wants them (carriers, new ones, then by hp). */
interface Facts {
  readonly carriers: readonly NpcSpecies[];
  readonly present: readonly NpcSpecies[];
  readonly boss?: string;
}

function factsOf(def: unknown): Facts | null {
  if (!isObj(def) || !Array.isArray(def.steps)) return null;
  const carriers: NpcSpecies[] = [];
  const present: NpcSpecies[] = [];
  const add = (list: NpcSpecies[], s: unknown): void => {
    if (typeof s === 'string' && s in NPC && !list.includes(s as NpcSpecies)) list.push(s as NpcSpecies);
  };
  for (const step of def.steps) {
    if (!isObj(step)) continue;
    if (Array.isArray(step.populations)) for (const p of step.populations) if (isObj(p)) add(present, p.species);
    if (Array.isArray(step.rings)) for (const r of step.rings) if (isObj(r)) { add(carriers, r.carrier); add(present, r.carrier); }
  }
  const boss = isObj(def.boss) && typeof def.boss.kind === 'string' ? def.boss.kind : undefined;
  return { carriers, present, ...(boss ? { boss } : {}) };
}

/** Most dangerous first (highest hp); bacterium last, so it only shows when it is all there is. */
const byDanger = (list: readonly NpcSpecies[]): NpcSpecies[] =>
  [...list].sort((a, b) => (b === 'bacterium' ? -1 : a === 'bacterium' ? 1 : 0) || NPC[b].hp - NPC[a].hp);

/**
 * The face of each of a chapter's ten stops (defs in level order, null while a level is not loaded).
 * Rule: a boss level shows its boss. Any other level shows, in order of preference:
 *  1) the species carrying the level's mutation, 2) the species this level brings that no earlier
 *  level of the chapter had, 3) the most dangerous species present (bacterium only if alone).
 * Then no stop repeats its left-hand neighbour: it takes its next candidate. Unloaded levels fall
 * back to the chapter's signature species.
 */
export function levelFaces(defs: readonly unknown[], chapter: number): readonly LevelFace[] {
  const seen = new Set<NpcSpecies>();
  const faces: LevelFace[] = [];
  let prev: NpcSpecies | null = null;
  defs.forEach((def, i) => {
    const facts = factsOf(def);
    const lastOfChapter = i === defs.length - 1;
    if (facts?.boss || (!facts && lastOfChapter)) {
      faces.push({ kind: 'boss', boss: facts?.boss ?? BOSS_BY_CHAPTER[chapter - 1] ?? 'whirly' });
      prev = null;
      return;
    }
    const sig = SIGNATURE[chapter - 1] ?? 'nipper';
    const fresh = facts ? facts.present.filter((s) => !seen.has(s)) : [];
    const candidates = facts
      ? [...new Set<NpcSpecies>([...facts.carriers, ...byDanger(fresh), ...byDanger(facts.present)])]
      : [sig];
    if (facts) facts.present.forEach((s) => seen.add(s));
    const pick = candidates.find((s) => s !== prev) ?? candidates[0] ?? sig;
    faces.push({ kind: 'cell', species: pick });
    prev = pick;
  });
  return faces;
}
