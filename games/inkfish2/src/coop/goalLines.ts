/** What a team still has to do, in a few words. Plain data in, words out. */
import { stepFor } from '../party/rules';
import { ROUNDS } from './boss';
import type { CoopGate, CoopLevel } from './levels';
import { PASS } from './locks';
import type { TeamView } from './team';

function doorLine(gate: CoopGate, at: number): string {
  if (gate.light) return 'Bring the light to the far lamp';
  if (gate.wall) return `Shells in the right order: ${at} of ${gate.wall.shells.length}`;
  if (gate.herd) return `Little ones at home: ${at} of ${gate.herd.count}`;
  if (gate.key) return 'Bring the door its pearl';
  if (gate.boss) return 'Set the Moonback free';
  if (gate.hold) return 'Hold the doors open for each other';
  return 'Open the door with its two plates';
}
export function goalLines(level: Pick<CoopLevel, 'full' | 'gates' | 'keys' | 'shell' | 'boss'>, now: TeamView, players: number): readonly string[] {
  // The doors come one after the other, so only the next one matters. One that has to be held is never done with.
  const gates = level.gates ?? [];
  const lasting = gates.findIndex((g, i) => !g.hold && now.gates[i]! < PASS);
  const next = lasting >= 0 ? lasting : gates.findIndex((g) => g.hold);
  const door = next >= 0 ? [doorLine(gates[next]!, now.puzzles[next]?.at ?? 0)] : [];
  // While you fight it, only the next step matters.
  if (now.boss && next >= 0 && gates[next]!.boss) {
    const { mood, round } = now.boss;
    const step = mood === 'cracked' ? 'Pass the light to its crust, over two friends' : mood === 'loose' ? 'Push the loose piece together!' : 'Make it crash into a crystal';
    return [`Moonback: ${round} of ${ROUNDS} pieces off`, step, ...(stepFor(now.food) < level.full ? [`Grow to size ${level.full}`] : [])];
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
