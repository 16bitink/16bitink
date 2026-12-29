/** What a team still has to do, in a few words. Plain data in, words out. */
import { stepFor } from '../party/rules';
import { ROUNDS, trialOf, type BossAt } from './boss';
import { BACK_BUDS } from './dusk';
import type { CoopGate, CoopLevel } from './levels';
import { PASS } from './locks';
import type { TeamView } from './team';

function doorLine(gate: CoopGate, at: number, springs: boolean, boss: string): string {
  if (gate.light) return 'Bring the light to the far lamp';
  if (gate.wall) return `Shells in the right order: ${at} of ${gate.wall.shells.length}`;
  if (gate.herd?.follows) return `Glowflies at home: ${at} of ${gate.herd.count}`;
  if (gate.herd) return `Little ones at home: ${at} of ${gate.herd.count}`;
  if (gate.seed) return 'Carry the great seed to its nest, two of you together';
  if (gate.buds) return `Night buds awake: ${at} of ${gate.buds.length}`;
  if (gate.key && springs) return 'Help each other over the roots, and bring the door its pearl';
  if (gate.key) return 'Bring the door its pearl';
  if (gate.boss) return `Set the ${boss} free`;
  if (gate.hold) return 'Hold the doors open for each other';
  return 'Open the door with its two plates';
}
function bossLine({ mood, round }: BossAt): string {
  const { lamps, sides } = trialOf(round);
  if (mood === 'cracked') return lamps > 1 ? 'Two lamps shine: one of you in the light of each' : 'Stand between the lamp and the Moonback';
  if (mood === 'loose') return sides ? 'Push it from both sides together' : 'Push it, two of you together';
  return 'Hide behind a crystal, so it crashes';
}
function duskLine({ mood, round, hits }: BossAt): string {
  if (mood === 'free') return 'It shines again, and opens the way';
  if (mood === 'cracked') return 'Carry the great seed to it, two of you together';
  if (mood === 'loose') return 'Push its old roots off, from the left and the right!';
  return round === 0 ? `Wake the buds on its back in lantern light: ${hits} of ${BACK_BUDS}` : 'Lead it over a spring, with a friend at the plate';
}
/** Great seeds that still have to stop a spring. */
const toLay = ({ stoppers = [], gates = [] }: Pick<CoopLevel, 'gates' | 'stoppers'>, now: TeamView): number => {
  const first = gates.filter((g) => g.seed).length;
  return stoppers.filter(({ seed: { nest: [x, y] } }, i) => !isLaid(now.seeds[first + i], x, y)).length;
};
export const isLaid = (at: { readonly x: number; readonly y: number } | undefined, x: number, y: number): boolean => at !== undefined && Math.hypot(at.x - x, at.y - y) < 0.03;
export function goalLines(level: Pick<CoopLevel, 'full' | 'gates' | 'keys' | 'shell' | 'boss' | 'breaths' | 'eels' | 'stoppers'>, now: TeamView, players: number): readonly string[] {
  // The doors come one after the other, so only the next one matters. One that has to be held is never done with.
  const gates = level.gates ?? [];
  const lasting = gates.findIndex((g, i) => !g.hold && now.gates[i]! < PASS);
  const next = lasting >= 0 ? lasting : gates.findIndex((g) => g.hold);
  const door = next >= 0 ? [doorLine(gates[next]!, now.puzzles[next]?.at ?? 0, level.breaths !== undefined || level.stoppers !== undefined, level.boss?.name ?? '')] : [];
  const lay = lasting >= 0 ? toLay(level, now) : 0;
  // While you fight it, only the next step matters.
  if (now.boss && next >= 0 && gates[next]!.boss) {
    const dusk = level.boss?.name === 'Duskmane';
    return [dusk ? `Duskmane: part ${Math.min(ROUNDS, now.boss.round + 1)} of ${ROUNDS}` : `Moonback: ${now.boss.round} of ${ROUNDS} pieces off`, dusk ? duskLine(now.boss) : bossLine(now.boss), ...(stepFor(now.food) < level.full ? [`Grow to size ${level.full}`] : [])];
  }
  const seeds = lay > 0 ? [`Great seeds to lay on springs: ${lay}`] : [];
  if (now.open) return [...seeds, ...door, ...(lasting >= 0 ? [] : [`In the light: ${now.inside} of ${players}`])];
  const wanted = level.keys?.length ?? 0;
  const keys = now.keys.slice(0, wanted).filter(Boolean).length;
  return [
    ...seeds,
    ...door,
    ...(stepFor(now.food) < level.full ? [`Grow to size ${level.full}`] : []),
    ...(keys < wanted ? [`${level.shell ? 'Pearls in the shell' : 'Shining pearls'}: ${keys} of ${wanted}`] : []),
  ];
}
