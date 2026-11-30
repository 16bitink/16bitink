import { SPECIES } from '../design';
import { bossDrops, type GoalDef } from '../level/types';
import type { World } from './state';
import { bossBeaten } from './boss';

/** Goal progress, target and text. Composite 'all' goals sum their parts. */

export interface GoalState {
  readonly progress: number;
  readonly target: number;
}

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

const PART_NAMES: Record<string, string> = {
  whip: 'whip tail', cilia: 'cilia', jet: 'jet', filter: 'filter mouth', jaws: 'jaws', sucker: 'sucker', spike: 'spike',
  toxin: 'toxin', shock: 'shock', plates: 'shell plates', eyespot: 'eyespot', feelers: 'feelers', body: 'body size',
};

export function goalText(g: GoalDef): string {
  if (g.text) return g.text;
  switch (g.kind) {
    case 'eat': return `Eat ${plural(g.count, g.food === 'plant' ? 'green bead' : g.food === 'pollen' ? 'pollen grain' : g.food === 'diatom' ? 'diatom' : g.food === 'mat' ? 'mat bead' : g.food === 'snow' ? 'snow alga' : 'meal')}`;
    case 'grow': return g.step === 1 ? 'Grow one step' : `Grow ${g.step} steps`;
    case 'ring': return `Take the ${PART_NAMES[g.part] ?? g.part} mutation`;
    case 'pop': return `Pop ${plural(g.count, SPECIES[g.species].name)}`;
    case 'divide': return g.count === 1 ? 'Divide once' : `Divide ${g.count} times`;
    case 'hasPart': return `Add ${PART_NAMES[g.part] ?? g.part}${g.tier && g.tier > 1 ? ` ${'I'.repeat(g.tier)}` : ''}`;
    case 'survive': return g.in === 'dark' ? `Survive ${g.seconds} seconds of night` : `Survive ${g.seconds} seconds`;
    case 'crack': return `Crack ${plural(g.count, 'diatom')}`;
    case 'reach': return g.count ? `Reach ${plural(g.count, 'marker')} in order` : 'Reach the markers in order';
    case 'ride': return `Ride ${plural(g.count, 'bubble column')}`;
    case 'hold': return `Feed by the vents for ${g.seconds} seconds`;
    case 'drain': return `Drain ${plural(g.count, 'cell')} with the sucker`;
    case 'boss': return 'Beat the boss';
    case 'light': return `Stay in the light for ${g.seconds} seconds`;
    case 'escort': return g.count && g.count > 1 ? `Lead ${g.count} lost Euglenas to the light` : 'Lead the lost Euglena to the light';
    case 'poison': return `Poison ${plural(g.count, g.species ? SPECIES[g.species].name : 'hunter')}`;
    case 'colony': return `Grow a colony of ${g.count}`;
    case 'protect': return `Keep your colony safe for ${g.seconds} seconds`;
    case 'herd': return `Herd ${plural(g.count, 'Volvox', 'Volvox')} into the light`;
    case 'all': return g.goals.map(goalText).join(', ');
  }
}

/** The tier of the level's ring for `part` (the goal names only the part); Infinity when the level has no such ring. */
function ringTier(w: World, part: string): number {
  let t = Infinity;
  for (const st of w.level.steps) for (const r of st.rings ?? []) if (r.part === part) t = Math.min(t, r.tier);
  for (const drop of bossDrops(w.level)) if (drop.part === part) t = Math.min(t, drop.tier);
  return t;
}

export function goalState(g: GoalDef, w: World): GoalState {
  const c = w.counters;
  switch (g.kind) {
    case 'eat': {
      const n = { plant: c.plants, pollen: c.pollen, diatom: c.diatoms, mat: c.mats, snow: c.snow, any: c.eaten }[g.food];
      return { progress: Math.min(g.count, n), target: g.count };
    }
    case 'grow': return { progress: Math.min(g.step, w.sizeStep), target: g.step };
    case 'ring': return { progress: c.rings.includes(g.part) || (w.unlocked[g.part] ?? 0) >= ringTier(w, g.part) ? 1 : 0, target: 1 };
    case 'pop': return { progress: Math.min(g.count, c.pops[g.species] ?? 0), target: g.count };
    case 'divide': return { progress: Math.min(g.count, c.divides), target: g.count };
    case 'hasPart': return { progress: w.player.design.parts.some((p) => p.kind === g.part && p.tier >= (g.tier ?? 1)) ? 1 : 0, target: 1 };
    case 'survive': return { progress: Math.min(g.seconds, Math.floor(g.in === 'dark' ? c.darkT : w.t)), target: g.seconds };
    case 'boss': return { progress: bossBeaten(w.boss) ? 1 : 0, target: 1 };
    case 'crack': return { progress: Math.min(g.count, c.diatoms), target: g.count };
    case 'reach': {
      const n = g.count ?? w.level.markers?.length ?? 0;
      return { progress: Math.min(n, w.markerNext), target: n };
    }
    case 'ride': return { progress: Math.min(g.count, c.rides), target: g.count };
    case 'hold': return { progress: Math.min(g.seconds, Math.floor(c.hold)), target: g.seconds };
    case 'drain': return { progress: Math.min(g.count, c.drains), target: g.count };
    case 'light': return { progress: Math.min(g.seconds, Math.floor(c.light)), target: g.seconds };
    case 'escort': {
      const n = g.count ?? w.level.escorts?.length ?? 1;
      return { progress: Math.min(n, c.escorted), target: n };
    }
    case 'poison': return { progress: Math.min(g.count, c.poisoned[g.species ?? '*hunter'] ?? 0), target: g.count };
    case 'colony': return { progress: Math.min(g.count, w.cells.filter((x) => x.ally && !x.dead).length), target: g.count };
    case 'protect': return { progress: Math.min(g.seconds, Math.floor(c.protect)), target: g.seconds };
    case 'herd': return { progress: Math.min(g.count, c.herded), target: g.count };
    case 'all': {
      const parts = g.goals.map((sub) => goalState(sub, w));
      return { progress: parts.reduce((s, p) => s + p.progress, 0), target: parts.reduce((s, p) => s + p.target, 0) };
    }
  }
}

/**
 * What the HUD counts. An 'all' goal with one eat/pop count in it (L1's "eat 25
 * beads and grow one step") shows that count (0/25), not the sum of its parts
 * (0/26): the other parts have their own signs (growth bar, ring toast).
 */
export function goalShown(g: GoalDef, w: World): GoalState {
  if (g.kind !== 'all') return goalState(g, w);
  const counted = g.goals.filter((sub) => (sub.kind === 'eat' || sub.kind === 'pop' || sub.kind === 'crack' || sub.kind === 'ride' || sub.kind === 'drain' || sub.kind === 'poison' || sub.kind === 'herd') && sub.count > 1);
  return counted.length === 1 ? goalState(counted[0]!, w) : goalState(g, w);
}

export function goalDone(g: GoalDef, w: World): boolean {
  if (g.kind === 'all') return g.goals.every((sub) => goalDone(sub, w));
  const s = goalState(g, w);
  return s.progress >= s.target;
}
