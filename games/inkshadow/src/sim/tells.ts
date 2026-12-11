import { GNASH, TELL } from './constants';
import type { Profile } from './profile';
import type { LoopStats, World } from './state';

/** Gnash's four readable attacks; each has a tell Flint learns from fighting him. */
export const TELL_IDS = ['swing', 'charge', 'stomp', 'keys'] as const;
export type TellId = (typeof TELL_IDS)[number];

export const TELL_NAMES: Readonly<Record<TellId, string>> = { swing: 'swing', charge: 'charge', stomp: 'crate stomp', keys: 'key throw' };

export const isTellId = (s: string): s is TellId => (TELL_IDS as readonly string[]).includes(s);

export const tellKnown = (p: Profile, move: string): boolean => isTellId(move) && p.journal.tells.includes(move);

/** The wind-up of a move with its tell known is a little longer, so it can be read. */
export const windupFor = (p: Profile, move: string, base: number): number => (tellKnown(p, move) ? base + TELL.extra : base);

/** Which tell a fight teaches (the key throw only if the fight reached his second phase): the swing in the scripted loop, else the unknown attack that hurt most, else the next one. */
export function nextTell(known: readonly string[], hurt: LoopStats['gnashHurt'], scripted: boolean, phase2 = true): TellId | null {
  // The key throw only comes out in his second phase, so it can only be learned in a fight that got there.
  const unknown = TELL_IDS.filter((t) => !known.includes(t) && (phase2 || t !== 'keys'));
  if (unknown.length === 0) return null;
  if (scripted) return unknown.includes('swing') ? 'swing' : unknown[0]!;
  const worst = unknown.filter((t) => (hurt[t] ?? 0) > 0).sort((a, b) => (hurt[b] ?? 0) - (hurt[a] ?? 0))[0];
  return worst ?? unknown[0]!;
}

/** A fight is any visit to Gnash's hall long enough to see him move. */
export const foughtGnash = (w: World): boolean => w.stats.gnashSeconds >= TELL.minFight || (w.scripted && w.stats.gnashSeconds > 0);

/** The profile after this loop's Gnash fight (won or lost) has taught one tell. */
export function withGnashLesson(w: World): Profile {
  if (!foughtGnash(w)) return w.profile;
  const gnash = w.foes.find((f) => f.boss && !f.ally);
  const phase2 = !gnash || gnash.hp < gnash.maxHp * GNASH.phase2 || (w.stats.gnashHurt.keys ?? 0) > 0;
  const t = nextTell(w.profile.journal.tells, w.stats.gnashHurt, w.scripted, phase2);
  if (!t) return w.profile;
  return { ...w.profile, journal: { ...w.profile.journal, tells: [...w.profile.journal.tells, t] } };
}
