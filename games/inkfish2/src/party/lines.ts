/** The short lines about power-ups and team bites, as each player reads them. Plain data in, words out. */
import type { ToPlayer } from './messages';
import { TEAM_WORTH } from './boosts';

type Zap = Extract<ToPlayer, { k: 'zap' }>;
type Nip = Extract<ToPlayer, { k: 'nip' }>;
type NameOf = (id: number) => string;

export function zapLine({ by, boost, hit }: Zap, me: number, name: NameOf): string | undefined {
  if (boost === 'shock') {
    if (by === me) return 'Your Shock skin saved you!';
    return hit.includes(me) ? `Zap! ${name(by)} has Shock skin.` : undefined;
  }
  if (hit.includes(me)) return `${name(by)} froze you!`;
  if (by !== me) return undefined;
  return hit.length ? `You froze ${hit.length > 1 ? `${hit.length} friends` : name(hit[0]!)}!` : 'Cold burst!';
}
export function nipLine({ id, by, helper }: Nip, me: number, name: NameOf): string | undefined {
  if (helper === null) {
    if (id === me) return `${name(by)} bit your tail! One more bite costs you a size.`;
    if (by === me) return `You bit ${name(id)}'s tail! Now a friend has to bite it too.`;
    return `${name(by)} bit ${name(id)}'s tail. Bite it too!`;
  }
  if (id === me) return 'Team bite! You are a size smaller.';
  if (by === me || helper === me) return `Team bite on ${name(id)}! +${TEAM_WORTH}`;
  return `${name(helper)} and ${name(by)} bit ${name(id)} together!`;
}
