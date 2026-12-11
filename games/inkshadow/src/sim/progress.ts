import { MANA, MASTERY_LEVELS, SHADOW, SHAPING_LEVELS } from './constants';
import type { Profile, SlotSpell, SpellId } from './profile';

/** Profile changes, each returning a new Profile. Counters only go up. */

export function masteryLevel(xp: number): number {
  return 1 + MASTERY_LEVELS.filter((t) => xp >= t).length;
}

export function shapingLevel(xp: number): number {
  return SHAPING_LEVELS.filter((t) => xp >= t).length;
}

export function manaMaxFor(spentTotal: number): number {
  return Math.min(MANA.cap, MANA.start + Math.floor(spentTotal / MANA.perSpent));
}

export function masteryOf(p: Profile, spell: SpellId): number {
  return masteryLevel(p.mastery[spell] ?? 0);
}

export function withMastery(p: Profile, spell: SpellId, xp: number): Profile {
  return { ...p, mastery: { ...p.mastery, [spell]: (p.mastery[spell] ?? 0) + xp } };
}

/** Spent mana grows the pool (+1 per 40) and Shaping (+1 xp per 10). */
export function withManaSpent(p: Profile, mana: number): Profile {
  const manaSpentTotal = p.manaSpentTotal + mana;
  return { ...p, manaSpentTotal, manaMax: Math.max(p.manaMax, manaMaxFor(manaSpentTotal)), shaping: p.shaping + mana / 10 };
}

export function withShaping(p: Profile, xp: number): Profile {
  return { ...p, shaping: p.shaping + xp };
}

export function withShadowSkill(p: Profile, delta: number): Profile {
  return { ...p, shadowSkill: Math.min(SHADOW.skillMax, p.shadowSkill + delta) };
}

export function withSpell(p: Profile, spell: SpellId): Profile {
  if (p.spellsKnown.includes(spell)) return p;
  const prepared = [...p.prepared];
  const free = prepared.indexOf(null);
  if (spell !== 'call' && free >= 0) prepared[free] = spell;
  return { ...p, spellsKnown: [...p.spellsKnown, spell], prepared };
}

export function withPrepared(p: Profile, slots: readonly (SlotSpell | null)[]): Profile {
  const prepared = [0, 1, 2, 3].map((i) => {
    const s = slots[i] ?? null;
    return s !== null && p.spellsKnown.includes(s) ? s : null;
  });
  return { ...p, prepared };
}

export function withSign(p: Profile, sign: string): Profile {
  if (p.journal.signs.includes(sign)) return p;
  return { ...p, journal: { ...p.journal, signs: [...p.journal.signs, sign] } };
}

export function withFoeNote(p: Profile, species: string, what: 'seen' | 'beaten' | 'weakness'): Profile {
  const note = p.journal.foes[species] ?? { seen: 0, beaten: 0, weakness: false };
  if (what === 'weakness' && note.weakness) return p;
  const next = what === 'weakness' ? { ...note, weakness: true } : { ...note, [what]: note[what] + 1 };
  return { ...p, journal: { ...p.journal, foes: { ...p.journal.foes, [species]: next } } };
}

export function withBind(p: Profile, species: string, rarity: number): Profile {
  const e = p.shadowBook[species] ?? { binds: 0, bestRarity: 0 };
  return { ...p, shadowBook: { ...p.shadowBook, [species]: { binds: e.binds + 1, bestRarity: Math.max(e.bestRarity, rarity) } } };
}

export function withMossMet(p: Profile): Profile {
  return { ...p, prisoners: { moss: { ...p.prisoners.moss, met: true } } };
}

export function withMossLesson(p: Profile, lesson: string): Profile {
  const { lessons } = p.prisoners.moss;
  if (lessons.includes(lesson)) return p;
  return { ...p, prisoners: { moss: { ...p.prisoners.moss, lessons: [...lessons, lesson] } } };
}

export type GoalId = 'gnash' | 'moss' | 'call';

export function withGoal(p: Profile, goal: GoalId): Profile {
  if (p.goals.ch1[goal]) return p;
  return { ...p, goals: { ch1: { ...p.goals.ch1, [goal]: true } } };
}

export function withScene(p: Profile, id: string): Profile {
  if (p.scenesSeen.includes(id)) return p;
  return { ...p, scenesSeen: [...p.scenesSeen, id] };
}

export function withLoopDone(p: Profile): Profile {
  return { ...p, loopCount: p.loopCount + 1 };
}
