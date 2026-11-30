import { describe, expect, it } from 'vitest';
import { SPECIES, SPECK, type CellDesign } from '../src/design';
import { levelByNumber, type LevelDef, type NpcSpecies } from '../src/level';
import { botDesign } from '../src/sim/bot';
import { damage } from '../src/sim/combat';
import { FOOD_CHAIN, NPC, SHELL, radiusAtStep } from '../src/sim/constants';
import { preyOf } from '../src/sim/prey';
import { createSim } from '../src/sim/sim';
import { newCell, type Cell, type World } from '../src/sim/state';
import { IDLE_INPUT, STEP, type SimEvent } from '../src/sim/types';

/** The food chain (biting hunters eat smaller cells of other kinds) and shelled cells (plates turned to the threat). */

type TestSim = ReturnType<typeof createSim> & { world: World };
const sim = (level: LevelDef, design: CellDesign = SPECK): TestSim => createSim(level, design, 1) as TestSim;
const empty = (): LevelDef => ({
  id: 'test', number: 1, chapter: 1, name: 'Test', intro: 'test', goal: { kind: 'survive', seconds: 900 }, startStep: 0,
  steps: [{ drop: 600, grow: 99, plants: 0, populations: [] }, { drop: 700, grow: 3, plants: 0, populations: [] }],
});
function run(s: TestSim, seconds: number): SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) out.push(...s.step(IDLE_INPUT));
  return out;
}
const place = (s: TestSim, species: NpcSpecies, x: number, y: number, extra: Partial<Cell> = {}): Cell => {
  const c = newCell(s.world, {
    species, design: SPECIES[species].design, x, y, r: SPECIES[species].size * radiusAtStep(0), tier: 0,
    hp: NPC[species].hp, behaviour: NPC[species].behaviour, angle: 0, ...extra,
  });
  s.world.cells.push(c);
  return c;
};
/** A nipper one size step up (r 17.6 wu): a tier-0 grazer (10 wu) is a snack, one scaled to 0.88× it is bitten. */
const bigNipper = (s: TestSim, x: number, y: number): Cell => place(s, 'nipper', x, y, { r: SPECIES.nipper.size * radiusAtStep(1), tier: 1 });
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

describe('food chain', () => {
  it('a hunter chases and swallows a smaller grazer (nothing counts for you)', () => {
    const s = sim(empty());
    s.world.player.x = -400;
    const n = bigNipper(s, 200, 0);
    const g = place(s, 'grazer', 260, 0, { speedMul: 0 });
    const ev = run(s, 8);
    expect(g.dead).toBe(true);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'bite', by: n.id, target: g.id }));
    expect(s.world.counters.pops).toEqual({});
    expect(s.world.counters.eaten).toBe(0);
  });

  it('bites a bigger (but still smaller than itself) cell until it pops into protein beads you can eat', () => {
    const s = sim(empty());
    s.world.player.x = -400;
    const n = bigNipper(s, 200, 0);
    const g = place(s, 'grazer', 250, 0, { r: n.r * 0.88, speedMul: 0 });
    expect(g.r / n.r).toBeLessThan(FOOD_CHAIN.ratio);
    const ev = run(s, 20);
    expect(g.dead).toBe(true);
    expect(ev.filter((e) => e.type === 'bite' && e.by === n.id).length).toBeGreaterThanOrEqual(2);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'pop', target: g.id }));
    expect(s.world.food.some((f) => f.kind === 'protein')).toBe(true);
    expect(s.world.counters.pops).toEqual({});
  });

  it('hunters leave a glowing mutation carrier alone: it is for the player to beat (owner 2026-11-30)', () => {
    const s = sim(empty());
    s.world.player.x = -400;
    bigNipper(s, 200, 0);
    const g = place(s, 'grazer', 250, 0, { speedMul: 0, ring: { part: 'whip', tier: 1, carrier: 'grazer' } });
    const ev = run(s, 8);
    expect(g.dead).toBe(false);
    expect(ev.some((e) => e.type === 'ringDrop')).toBe(false);
  });

  it('never targets its own kind, a first-level killer, a cell too big, or one below or fading', () => {
    const s = sim(empty());
    s.world.player.x = -400;
    const n = bigNipper(s, 200, 0);
    place(s, 'nipper', 240, 0, { speedMul: 0 }); // own kind
    place(s, 'grazer', 200, 40, { speedMul: 0, behaviour: 'errand' }); // a first-level killer
    place(s, 'puffball', 160, 0, { r: n.r * 0.95, speedMul: 0 }); // too big
    place(s, 'grazer', 200, -40, { speedMul: 0, focus: 'below' });
    place(s, 'grazer', 150, 40, { speedMul: 0, focus: 'fading' }); // out of reach: contacts only pair 'in' cells
    expect(preyOf(s.world, n)).toBeNull();
    const ev = run(s, 4);
    expect(ev.some((e) => e.type === 'bite' || e.type === 'pop')).toBe(false);
  });

  it('never goes for the boss', () => {
    const l10 = levelByNumber(10)!;
    const s = sim({ ...l10, steps: l10.steps.map((st) => ({ ...st, populations: [] })) }, botDesign(SPECK, ['jaws']));
    const b = s.world.boss!;
    s.world.player.x = b.x + 600;
    const n = place(s, 'nipper', b.x + b.r + 20, b.y, { r: b.r * 2, tier: 3 });
    const hp = b.hp;
    expect([null, s.world.player]).toContain(preyOf(s.world, n)); // the boss is never a candidate
    run(s, 3);
    expect(s.world.boss!.hp).toBe(hp);
  });

  it('you are still its first choice when about as near (your distance counts × FOOD_CHAIN.player)', () => {
    const s = sim(empty());
    const n = bigNipper(s, 0, 0);
    s.world.player.x = 60;
    s.world.player.y = 0;
    const g = place(s, 'grazer', 0, 55, { speedMul: 0 });
    expect(preyOf(s.world, n)).toBe(s.world.player);
    s.world.player.x = 80; // 80 × 0.8 = 64 > 55: the grazer is nearer
    expect(preyOf(s.world, n)).toBe(g);
    const n2 = bigNipper(s, 0, -300);
    s.world.player.x = 0;
    s.world.player.y = -250;
    run(s, 0.1);
    expect(n2.ai).toBe('chase');
  });
});

describe('shelled cells', () => {
  it('a threatened Foram turns its shell to you (no faster than SHELL.turn) and backs off when close', () => {
    const s = sim(empty(), botDesign(SPECK, ['jaws']));
    const f = place(s, 'foram', 45, 0, { angle: 0 }); // shell facing away from you, close
    run(s, 0.5);
    expect(Math.abs(f.angle)).toBeLessThanOrEqual(SHELL.turn * 0.5 + 0.05);
    run(s, 4);
    const toYou = Math.atan2(s.world.player.y - f.y, s.world.player.x - f.x);
    expect(Math.abs(wrap(f.angle - toYou))).toBeLessThan(0.2);
    expect(f.x).toBeGreaterThan(50); // it backed off
  });

  it('a bite from straight ahead is cut by the plates; from behind it is not', () => {
    const s = sim(empty());
    s.world.player.x = -400;
    const f = place(s, 'foram', 0, 0, { angle: 0 });
    damage(s.world, f, 1, 30, 0, 'test', false);
    const front = NPC.foram.hp - f.hp;
    f.invuln = 0;
    const before = f.hp;
    damage(s.world, f, 1, -30, 0, 'test', false);
    const back = before - f.hp;
    expect(front).toBeCloseTo(0.4, 5);
    expect(back).toBeCloseTo(1, 5);
  });

  it('a Foram also turns its shell to a hunter coming to eat it', () => {
    const s = sim(empty());
    s.world.player.x = -500;
    const f = place(s, 'foram', 200, 0, { angle: 0 });
    place(s, 'stalker', 200, 70, { r: 16, tier: 1, speedMul: 0 }); // the Foram is 0.875× it: bitten, not swallowed
    run(s, 3);
    expect(Math.abs(wrap(f.angle - Math.PI / 2))).toBeLessThan(0.3);
  });
});
