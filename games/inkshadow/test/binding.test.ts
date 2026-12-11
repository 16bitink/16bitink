import { describe, expect, it } from 'vitest';
import { foePower } from '../src/sim/foes';
import { bindChance, chanceParts, resolveCall } from '../src/sim/shadows';
import { freshProfile } from '../src/sim/profile';
import { testLoop } from './helpers';

const ROOM = ['##########', '#........#', '#........#', '#..S.....#', '##########'];

describe('the binding formula', () => {
  it('is 50 + 10·(floor(skill) − power) + bonuses, clamped 5–95', () => {
    expect(bindChance(0, 1, false, 0)).toBe(40);
    expect(bindChance(1.9, 1, false, 0)).toBe(50);
    expect(bindChance(3, 2, true, 0)).toBe(75);
    expect(bindChance(0, 1, false, 2)).toBe(50);
    expect(bindChance(0, 1, false, 9)).toBe(55);
    expect(bindChance(20, 1, true, 3)).toBe(95);
    expect(bindChance(0, 12, false, 0)).toBe(5);
  });

  it('foe power adds elite +3, boss +7 and rarity', () => {
    expect(foePower('rat', false, false, 0)).toBe(1);
    expect(foePower('newt', true, false, 2)).toBe(8);
    expect(foePower('gnash', false, true, 4)).toBe(12);
  });

  it('a typical first Gnash win gives about a 5% chance at his shadow', () => {
    expect(bindChance(2, foePower('gnash', false, true, 4), false, 0)).toBe(5);
  });

  it('shows its parts for the debug overlay', () => {
    expect(chanceParts(2.5, 3, true, 1)).toEqual({ base: 50, skill: 2, power: 3, shadowKill: 15, book: 5, total: 60 });
  });

  it('a Call raises shadow skill (+0.2, +0.4 more on success) and fills the Shadow Book', () => {
    const p = { ...freshProfile(), loopCount: 1, shadowSkill: 20, spellsKnown: ['spark', 'shove', 'call'] as const };
    const loop = testLoop(ROOM, { ...p, spellsKnown: [...p.spellsKnown] });
    const w = loop.w;
    w.pools.push({ id: 900, x: 0, y: 0, species: 'rat', elite: false, boss: false, rarity: 1, traits: ['Swift'], power: 2, shadowKill: false, t: 6, tried: true, splash: 0 });
    resolveCall(w, 900);
    expect(w.profile.shadowSkill).toBe(20);
    expect(w.profile.shadowBook.rat).toEqual({ binds: 1, bestRarity: 1 });
    expect(w.ally?.info.species).toBe('rat');
    expect(w.ally?.foe?.ally).toBe(true);
  });

  it('a second bind while the slot is full opens the swap card at 25% time', () => {
    const p = { ...freshProfile(), loopCount: 1, shadowSkill: 20, spellsKnown: ['spark', 'shove', 'call'] as ('spark' | 'shove' | 'call')[] };
    const loop = testLoop(ROOM, p);
    const w = loop.w;
    for (const id of [901, 902]) {
      w.pools.push({ id, x: 0, y: 0, species: 'toad', elite: false, boss: false, rarity: 0, traits: [], power: 2, shadowKill: false, t: 6, tried: true, splash: 0 });
      resolveCall(w, id);
    }
    expect(w.compare).not.toBeNull();
    loop.step({ ...loop.w.prev });
    expect(w.timeScale).toBe(0.25);
  });

  it('a shadow at 0 HP fades and returns after 15 s', () => {
    const p = { ...freshProfile(), loopCount: 1, shadowSkill: 20, spellsKnown: ['spark', 'shove', 'call'] as ('spark' | 'shove' | 'call')[] };
    const loop = testLoop(ROOM, p);
    const w = loop.w;
    w.pools.push({ id: 903, x: 0, y: 0, species: 'rat', elite: false, boss: false, rarity: 0, traits: [], power: 1, shadowKill: false, t: 6, tried: true, splash: 0 });
    resolveCall(w, 903);
    w.ally!.foe!.hp = 0.0001;
    w.ally!.foe!.burn = { t: 1, dps: 100, spell: null };
    loop.step(loop.w.prev);
    expect(w.ally!.foe).toBeNull();
    for (let i = 0; i < 60 * 15 + 5; i++) loop.step(loop.w.prev);
    expect(w.ally!.foe).not.toBeNull();
  });
});
