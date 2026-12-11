import { px } from './constants';
import { centerX, centerY } from './physics';
import type { Shot, World } from './state';
import { tellKnown } from './tells';

/**
 * Gnash's thrown things a player who knows the tell would roll out of: a crate right overhead (stomp), a key
 * flying at Flint or a stuck key about to burst under him. Null when the tell is unknown or nothing is close.
 */
export function shotToRollFrom(w: World): { readonly shot: Shot; readonly what: 'crate' | 'key' } | null {
  const b = w.flint.body;
  if (tellKnown(w.profile, 'stomp')) {
    const c = w.shots.find((s) => s.owner === 'foe' && s.kind === 'crate' && Math.abs(s.x - centerX(b)) < px(26) && s.y < b.y && b.y - s.y < px(90));
    if (c) return { shot: c, what: 'crate' };
  }
  if (!tellKnown(w.profile, 'keys')) return null;
  const k = w.shots.find((s) => {
    if (s.owner !== 'foe' || s.kind !== 'key') return false;
    const near = Math.abs(s.x - centerX(b)) < px(s.stuck ? 40 : 56) && Math.abs(s.y - centerY(b)) < px(s.stuck ? 50 : 40);
    return near && (!s.stuck || s.fuse < 0.3);
  });
  return k ? { shot: k, what: 'key' } : null;
}
