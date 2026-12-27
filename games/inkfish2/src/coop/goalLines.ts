/** What a team still has to do, in a few words. Plain data in, words out. */
import { stepFor } from '../party/rules';
import { ROUNDS, trialOf, type BossAt } from './boss';
import type { CoopGate, CoopLevel } from './levels';
import { PASS } from './locks';
import type { TeamView } from './team';

function doorLine(gate: CoopGate, at: number, springs: boolean): string {
  if (gate.light) return 'Bring the light to the far lamp';
  if (gate.wall) return `Shells in the right order: ${at} of ${gate.wall.shells.length}`;
  if (gate.herd) return `Little ones at home: ${at} of ${gate.herd.count}`;
  if (gate.seed) return 'Carry the great seed to its nest, two of you together';
  if (gate.buds) return `Night buds awake: ${at} of ${gate.buds.length}`;
  if (gate.key && springs) return 'Help each other over the roots, and bring the door its pearl';
  if (gate.key) return 'Bring the door its pearl';
  if (gate.boss) return 'Set the Moonback free';
  if (gate.hold) return 'Hold the doors open for each other';
  return 'Open the door with its two plates';
}
function bossLine({ mood, round, hits }: BossAt): string {
  const { lamps, crashes, sides } = trialOf(round);
  if (mood === 'cracked') return lamps.length > 1 ? 'Light from both lamps at once, one of you for each' : 'Pass the light to its crust, over two friends';
  if (mood === 'loose') return sides ? 'Push from the left and the right together!' : 'Push the loose piece together!';
  return crashes > 1 ? `Make it crash into crystals: ${hits} of ${crashes}` : 'Make it crash into a crystal';
}
export function goalLines(level: Pick<CoopLevel, 'full' | 'gates' | 'keys' | 'shell' | 'boss' | 'breaths' | 'eels'>, now: TeamView, players: number): readonly string[] {
  // The doors come one after the other, so only the next one matters. One that has to be held is never done with.
  const gates = level.gates ?? [];
  const lasting = gates.findIndex((g, i) => !g.hold && now.gates[i]! < PASS);
  const next = lasting >= 0 ? lasting : gates.findIndex((g) => g.hold);
  const door = next >= 0 ? [doorLine(gates[next]!, now.puzzles[next]?.at ?? 0, level.breaths !== undefined)] : [];
  // While you fight it, only the next step matters.
  if (now.boss && next >= 0 && gates[next]!.boss) {
    return [`Moonback: ${now.boss.round} of ${ROUNDS} pieces off`, bossLine(now.boss), ...(stepFor(now.food) < level.full ? [`Grow to size ${level.full}`] : [])];
  }
  if (now.open) return [...door, ...(lasting >= 0 ? [] : [`In the light: ${now.inside} of ${players}`])];
  const wanted = level.keys?.length ?? 0;
  const keys = now.keys.slice(0, wanted).filter(Boolean).length;
  return [
    ...door,
    ...(stepFor(now.food) < level.full ? [`Grow to size ${level.full}`] : []),
    ...(keys < wanted ? [`${level.shell ? 'Pearls in the shell' : 'Shining pearls'}: ${keys} of ${wanted}`] : []),
  ];
}
