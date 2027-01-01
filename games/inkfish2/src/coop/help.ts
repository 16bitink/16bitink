/** Signs for a team that gets nowhere: where somebody should be for the next door. Nobody has to explain anything, and a friend who was only chatting sees what to do. No graphics here. */
import type { Hint } from './hint';
import type { CoopGate, CoopLevel } from './levels';
import type { Point } from '../levels/types';
import { PASS } from './locks';
import type { TeamView } from './team';
import { pictureOf } from './wall';

/** Seconds without any progress before the signs come. Finding out is the fun of it. */
export const HELP_AFTER = 25;
const at = ([x, y]: Point, text: string): Hint => ({ x, y, text });

/** Changes with everything that brings a team closer to the way out. */
export const progressOf = (v: TeamView): string => JSON.stringify([v.puzzles.map((p) => Math.floor(p.at * 4)), v.gates.map((k) => k >= PASS), v.keys, v.loads.map((l) => l.by), v.broken, v.skills, v.seeds.map((s) => s.hands), v.boss && [v.boss.mood, v.boss.round, v.boss.hits], v.open]);

function gateHelp(level: CoopLevel, gate: CoopGate, i: number, v: TeamView): readonly Hint[] {
  const gates = level.gates!;
  const before = (has: (g: CoopGate) => unknown): number => gates.slice(0, i).filter(has).length;
  // A skill nobody has, on this side of the door, comes first.
  const gift = level.gifts.find((g) => g.at[0] < gate.x && !v.skills.some((s) => s.skill === g.id));
  if (gift) return [at(gift.at, 'Somebody take this skill')];
  if (gate.light) return gate.light.stand ? gate.light.stand.map((p) => at(p, 'Stand here')) : [at(gate.light.from, 'Swim near this lamp'), at(gate.light.to, 'Bring the light here')];
  if (gate.wall) {
    const { order, at: sung } = v.puzzles[i]!;
    // Somebody looks: the next shell, for a friend who does not see it glow from where they are.
    const shell = gate.wall.shells[order[sung] ?? -1];
    if (shell) return [at(shell, 'Touch this shell')];
    const pictures = gate.wall.also ? [gate.wall.at, gate.wall.also] : [gate.wall.at];
    return pictures.filter((_, k) => pictures.length < 2 || k === pictureOf(sung)).map((p) => at(p, 'Look at this picture'));
  }
  if (gate.herd) return [at(gate.herd.home, gate.herd.follows ? 'Lead the glowflies here' : 'Drive the little ones here')];
  if (gate.seed) {
    const s = v.seeds[before((g) => g.seed)];
    return [...(s ? [{ x: s.x, y: s.y, text: 'Lift it, two of you' }] : []), at(gate.seed.nest, 'The seed belongs here')];
  }
  if (gate.buds) {
    const next = gate.buds.find((_, k) => !v.puzzles[i]!.order.includes(k));
    return next ? [at(next, 'Lantern and a friend, here')] : [];
  }
  if (gate.key) {
    const load = v.loads[(level.keys?.length ?? 0) + before((g) => g.key)];
    return load?.by == null ? [load ? { x: load.x, y: load.y, text: 'Fetch this pearl' } : at(gate.key, 'Fetch this pearl')] : [at([gate.x, gate.y], 'Bring the pearl here')];
  }
  return gate.plates.map((p) => at(p, 'Stay at this plate'));
}
/** What to do next, without the boss, who has signs of its own. */
export function helpFor(level: CoopLevel, v: TeamView): readonly Hint[] {
  const gates = level.gates ?? [];
  const i = gates.findIndex((_, k) => v.gates[k]! < PASS);
  if (i >= 0) return gates[i]!.boss ? [] : gateHelp(level, gates[i]!, i, v);
  const pair = level.crystals.findIndex((c, k) => c.pair && !v.broken[k]);
  if (pair >= 0) return [{ ...level.crystals[pair]!, text: 'Push together' }];
  const k = (level.keys ?? []).findIndex((_, n) => !v.keys[n]);
  if (k < 0) return [];
  const load = v.loads[k];
  if (load?.by != null && level.shell) return [at(level.shell, 'Bring the pearl here')];
  return [load ? { x: load.x, y: load.y, text: 'Take this pearl' } : at(level.keys![k]!, 'Take this pearl')];
}
