import type { Profile } from './profile';
import type { GoalId } from './progress';

export const GOALS: readonly { readonly id: GoalId; readonly title: string; readonly hint: string }[] = [
  { id: 'gnash', title: 'Beat Warden Gnash', hint: 'He waits below, past every room.' },
  { id: 'moss', title: 'Find Moss', hint: 'Someone keeps a kettle warm, off the main way.' },
  { id: 'call', title: 'Learn Call', hint: 'Words on a dark wall, for eyes that glow.' },
];

export function goalsDone(p: Profile): number {
  return GOALS.filter((g) => p.goals.ch1[g.id]).length;
}

export function chapterDone(p: Profile): boolean {
  return goalsDone(p) === GOALS.length;
}

/** "2 of 3", as the Journal shows it. */
export function goalLine(p: Profile): string {
  return `${goalsDone(p)} of ${GOALS.length}`;
}

/** Moss's advice after the first meeting: one line, by what Flint hasn't done yet. */
export function mossAdvice(p: Profile, visit: number): string {
  const lines: string[] = [];
  if (!p.spellsKnown.includes('call')) lines.push('There is writing in the dark rooms. Light it, then read it.');
  if (!p.goals.ch1.gnash) lines.push('Gnash charges in straight lines. Roll through him, not away.');
  if (!p.spellsKnown.includes('ward')) lines.push('Scrolls fade when you use them. Study one at a desk and it stays.');
  if (p.shadowSkill < 2) lines.push('Call the shadows of small things first. The big ones laugh at you.');
  if (p.loopCount >= 2 && p.shaping < 30) lines.push('Find the circle. Hands learn what books cannot.');
  lines.push('Drink your tea. The night is long, and it is always the same night.');
  return lines[visit % lines.length]!;
}
