import { NPC, VIEW_RADII, radiusAtStep } from './constants';
import type { NpcSpecies } from '../level/types';
import { SPECIES } from '../design/species';
import { newCell, type Cell, type World } from './state';

/**
 * The first levels' mutation event (owner, 2026-11-30): while the player cannot kill anything yet, something
 * kills the glowing carrier for them. A carrier whose RingDef names a `killer` is marked once it comes on
 * screen (or after `fallback` s anyway); `delay` s later a hunter of that species darts in from beyond it,
 * pops it (the mutation drops, as from any kill) and swims away off screen. The killer never touches the
 * player: no bites, no being eaten.
 */
export const ERRAND = {
  /** On screen: within this many view radii of the player (the desktop screen's short half is ~0.6). */
  trigger: 0.5,
  delay: 1.0,
  fallback: 25,
  /** Spawn distance beyond the carrier (view radii) and swim speed (× top speed). */
  from: 0.7,
  speed: 1.5,
  /** Gone once this many view radii from the player. */
  leave: 1.25,
} as const;

interface ErrandIntent {
  readonly heading: number | null;
  readonly speed: number;
  readonly mood: Cell['mood'];
}

const viewR = (w: World): number => VIEW_RADII * w.player.r;

/** Marks carriers with a killer once seen and sends the killer when due. */
export function triggerErrands(w: World): void {
  const p = w.player;
  for (const c of w.cells) {
    const killer = c.ring?.killer;
    if (!killer || c.dead || c.focus !== 'in') continue;
    const e = w.errands.find((x) => x.carrier === c.id);
    if (!e) {
      const seen = Math.hypot(c.x - p.x, c.y - p.y) < viewR(w) * ERRAND.trigger;
      if (seen || w.t > ERRAND.fallback) w.errands.push({ carrier: c.id, at: w.t + ERRAND.delay, sent: false });
    } else if (!e.sent && w.t >= e.at) {
      sendKiller(w, c, killer);
      e.sent = true;
    }
  }
}

function sendKiller(w: World, carrier: Cell, species: NpcSpecies): void {
  const p = w.player;
  const d = Math.hypot(carrier.x - p.x, carrier.y - p.y) || 1;
  const ux = (carrier.x - p.x) / d;
  const uy = (carrier.y - p.y) / d;
  const far = viewR(w) * ERRAND.from;
  // beyond the carrier as seen from the player, else to either side, else from behind: always inside the drop
  const dirs: [number, number][] = [[ux, uy], [-uy, ux], [uy, -ux], [-ux, -uy]];
  const spots = dirs.map(([x, y]) => ({ x: carrier.x + x * far, y: carrier.y + y * far }));
  const at = spots.find((s) => Math.hypot(s.x, s.y) < w.dropR * 0.92 && Math.hypot(s.x - p.x, s.y - p.y) > far * 0.8)
    ?? spots.reduce((a, b) => (Math.hypot(a.x, a.y) < Math.hypot(b.x, b.y) ? a : b));
  const tier = w.sizeStep;
  w.cells.push(newCell(w, {
    species, design: SPECIES[species].design, x: at.x, y: at.y, r: SPECIES[species].size * radiusAtStep(tier), tier,
    hp: NPC[species].hp, behaviour: 'errand', focus: 'in', prey: carrier.id,
    angle: Math.atan2(carrier.y - at.y, carrier.x - at.x),
  }));
}

/** The killer's steering: straight at its carrier, then away from the player. */
export function errandIntent(w: World, c: Cell): ErrandIntent {
  const target = w.cells.find((t) => t.id === c.prey && !t.dead);
  const p = w.player;
  if (target) return { heading: Math.atan2(target.y - c.y, target.x - c.x), speed: ERRAND.speed, mood: 'chase' };
  const dx = c.x - p.x;
  const dy = c.y - p.y;
  if (Math.hypot(dx, dy) > viewR(w) * ERRAND.leave) c.dead = true;
  return { heading: Math.atan2(dy, dx), speed: ERRAND.speed, mood: 'swim' };
}

/** A killer touching its carrier pops it (pop passed in: combat imports the AI, so no import back). */
export function errandKills(w: World, pop: (w: World, c: Cell) => void): void {
  for (const k of w.cells) {
    if (k.behaviour !== 'errand' || k.dead || k.prey < 0) continue;
    const t = w.cells.find((x) => x.id === k.prey && !x.dead);
    if (!t) {
      k.prey = -1;
      continue;
    }
    if (Math.hypot(t.x - k.x, t.y - k.y) > (t.r + k.r) * 1.05) continue;
    pop(w, t);
    w.events.push({ type: 'bite', by: k.id, target: t.id, x: t.x, y: t.y });
    k.prey = -1;
    k.mood = 'bite';
    k.moodT = 0.4;
  }
}
