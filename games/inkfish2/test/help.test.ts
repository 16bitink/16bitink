import { describe, expect, it } from 'vitest';
import { helpFor } from '../src/coop/help';
import { COOP_LEVELS, type CoopLevel } from '../src/coop/levels';
import { makeField } from '../src/levels/field';
import { modeOf } from '../src/party/modes';
import { makeSea } from '../src/party/sea';

const viewOf = (level: CoopLevel) => {
  const sea = makeSea(level, () => 0.5, 0, modeOf('together'));
  [0, 1].forEach((id) => sea.join(id));
  sea.step(0.05);
  return sea.team!.view;
};
describe('signs for a team that is stuck', () => {
  it.each(COOP_LEVELS.map((l) => [l.name, l] as const))('%s: every door but that of a boss shows where to go', (_n, level) => {
    const view = viewOf(level);
    const field = makeField(level);
    const skills = level.gifts.map((g, id) => ({ id, skill: g.id }));
    (level.gates ?? []).forEach((gate, i) => {
      if (gate.boss) return;
      const at = { ...view, skills, gates: view.gates.map((_, k) => (k < i ? 1 : 0)) };
      const hints = helpFor(level, at);
      expect(hints.length, `door ${i}`).toBeGreaterThan(0);
      for (const h of hints) expect(field.solid(h.x, h.y), `door ${i}: ${h.text}`).toBeGreaterThan(-1.5);
    });
  });
  it('first sends somebody to a skill nobody has', () => {
    const level = COOP_LEVELS[3]!;
    const view = { ...viewOf(level), gates: [1, 0], skills: [] };
    expect(helpFor(level, view)[0]!.text).toBe('Somebody take this skill');
  });
  it('leads to the next shell while a friend looks at the picture', () => {
    const level = COOP_LEVELS[5]!;
    const { shells } = level.gates![0]!.wall!;
    const view = viewOf(level);
    const order = [2, 0, 1];
    const at = { ...view, skills: level.gifts.map((g, id) => ({ id, skill: g.id })), puzzles: view.puzzles.map((p, k) => (k ? p : { ...p, order, at: 1 })) };
    expect(helpFor(level, at)).toEqual([{ x: shells[0]![0], y: shells[0]![1], text: 'Touch this shell' }]);
  });
});
