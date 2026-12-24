/** Your own fish does not swim through the others. Each device moves only its own; where the rest are is what the host says. */
import { apart, JAWS } from '../logic/bodies';
import type { Fish } from '../engine/fish';
import { bodyFor, shove } from '../play/apart';
import type { World } from '../play/world';

/** Fish this much smaller than you give way to you. */
const LIGHT = 0.75;
const seen = (f: Fish): boolean => f.root.visible && f.caught === null;

export function keepSolid(w: World, friends: Iterable<{ readonly fish: Fish; readonly safe: boolean; readonly inAir: boolean }>, hunters: readonly { readonly fish: Fish }[], small: readonly { readonly fish: Fish }[]): void {
  if (w.air > 0) return;
  const { you } = w;
  const heavy = [
    // A blinking friend has only just come back and is no obstacle.
    ...[...friends].filter((f) => seen(f.fish) && !f.safe && !f.inAir).map((f) => bodyFor(f.fish)),
    ...hunters.filter((h) => seen(h.fish)).map((h) => bodyFor(h.fish, JAWS)),
    ...small.filter((s) => seen(s.fish) && s.fish.size > you.size * LIGHT).map((s) => bodyFor(s.fish)),
  ];
  for (const b of heavy) {
    const by = apart(bodyFor(you), b);
    if (by) shove(w, by);
  }
  // The host moves small fish out of your way too, but news of it comes late.
  const mine = bodyFor(you);
  for (const { fish } of small) {
    if (!seen(fish) || fish.size > you.size * LIGHT) continue;
    const by = apart(bodyFor(fish), mine);
    if (!by) continue;
    fish.root.position.x += by.x;
    fish.root.position.y += by.y;
  }
}
