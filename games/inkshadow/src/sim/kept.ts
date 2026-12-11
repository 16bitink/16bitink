import { RARITY_NAMES } from './constants';
import type { Profile, SpellId } from './profile';
import { masteryLevel, shapingLevel } from './progress';
import { isTellId, TELL_NAMES } from './tells';
import { GOALS } from './goals';

/** Shown only when a loop changed nothing at all (the bots must never need it). */
export const FALLBACK_LINE = 'The night remembers you';

const SPELL_NAMES: Readonly<Record<SpellId, string>> = { spark: 'Spark', shove: 'Shove', glow: 'Glow', ward: 'Ward', call: 'Call' };
const SIGN_NAMES: Readonly<Record<string, string>> = { 'hidden-door': 'Some walls are doors', 'dark-room': 'Dark rooms hide things' };

/** Every profile gain between two snapshots, written out for the end card. Never empty. */
export function keptLines(before: Profile, after: Profile): string[] {
  const lines = [
    ...spellLines(before, after),
    ...numberLines(before, after),
    ...journalLines(before, after),
    ...GOALS.filter((g) => after.goals.ch1[g.id] && !before.goals.ch1[g.id]).map((g) => `Goal: ${g.title}`),
  ];
  if (lines.length === 0) lines.push(FALLBACK_LINE);
  return lines;
}

function spellLines(a: Profile, b: Profile): string[] {
  const out = b.spellsKnown.filter((s) => !a.spellsKnown.includes(s)).map((s) => `New spell: ${SPELL_NAMES[s]}`);
  for (const s of b.spellsKnown) {
    const x0 = a.mastery[s] ?? 0;
    const x1 = b.mastery[s] ?? 0;
    const l0 = masteryLevel(x0);
    const l1 = masteryLevel(x1);
    if (l1 > l0) out.push(`${SPELL_NAMES[s]} mastery ${l0} → ${l1}`);
    else if (x1 > x0) out.push(`${SPELL_NAMES[s]} mastery +${Math.round(x1 - x0)} xp`);
  }
  return out;
}

function numberLines(a: Profile, b: Profile): string[] {
  const out: string[] = [];
  const s0 = shapingLevel(a.shaping);
  const s1 = shapingLevel(b.shaping);
  if (s1 > s0) out.push(`Shaping ${s0} → ${s1}`);
  else if (Math.floor(b.shaping) > Math.floor(a.shaping)) out.push(`Shaping +${Math.floor(b.shaping) - Math.floor(a.shaping)} xp`);
  if (b.shadowSkill - a.shadowSkill >= 0.05) out.push(`Shadow skill ${a.shadowSkill.toFixed(1)} → ${b.shadowSkill.toFixed(1)}`);
  if (b.manaMax > a.manaMax) out.push(`Mana ${a.manaMax} → ${b.manaMax}`);
  return out;
}

function journalLines(a: Profile, b: Profile): string[] {
  const out = b.journal.signs.filter((s) => !a.journal.signs.includes(s)).map((s) => `Journal: ${SIGN_NAMES[s] ?? s}`);
  for (const [id, note] of Object.entries(b.journal.foes)) {
    const old = a.journal.foes[id];
    if (!old) out.push(`Journal: met the ${id}`);
    else if (note.weakness && !old.weakness) out.push(`Journal: the ${id}'s weak spot`);
    else if (note.beaten > 0 && old.beaten === 0) out.push(`Journal: beat a ${id}`);
  }
  for (const [id, e] of Object.entries(b.shadowBook)) {
    const old = a.shadowBook[id];
    if (!old) out.push(`Shadow Book: ${id} (${RARITY_NAMES[e.bestRarity]})`);
    else if (e.bestRarity > old.bestRarity) out.push(`Shadow Book: a ${RARITY_NAMES[e.bestRarity]} ${id}`);
  }
  for (const t of b.journal.tells.filter((x) => !a.journal.tells.includes(x))) out.push(`Learned: Gnash's ${isTellId(t) ? TELL_NAMES[t] : t} tell`);
  if (b.prisoners.moss.lessons.length > a.prisoners.moss.lessons.length) out.push('Moss taught you something');
  return out;
}
