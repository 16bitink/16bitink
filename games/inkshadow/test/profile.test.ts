import { describe, expect, it } from 'vitest';
import { freshProfile, parseProfile, PROFILE_VERSION, serializeProfile } from '../src/sim/profile';
import { withManaSpent, withMastery, masteryLevel, shapingLevel } from '../src/sim/progress';

describe('profile save/load', () => {
  it('round-trips through JSON', () => {
    const p = withMastery(withManaSpent(freshProfile(), 85), 'spark', 50);
    const back = parseProfile(JSON.parse(serializeProfile(p)));
    expect(back).toEqual({ ok: true, profile: p });
  });

  it('is versioned and refuses other versions', () => {
    expect(freshProfile().v).toBe(PROFILE_VERSION);
    const r = parseProfile({ ...freshProfile(), v: 99 });
    expect(r.ok).toBe(false);
  });

  it('rejects bad data', () => {
    const bad: unknown[] = [
      null, 42, 'x', [],
      { ...freshProfile(), loopCount: -1 },
      { ...freshProfile(), loopCount: 1.5 },
      { ...freshProfile(), spellsKnown: ['spark', 'fireball'] },
      { ...freshProfile(), shadowSkill: 25 },
      { ...freshProfile(), manaMax: 10 },
      { ...freshProfile(), prepared: ['spark'] },
      { ...freshProfile(), prepared: ['call', null, null, null] },
      { ...freshProfile(), goals: { ch1: { gnash: 'yes', moss: false, call: false } } },
      { ...freshProfile(), journal: { signs: [], foes: { rat: { seen: 1 } }, pages: [] } },
    ];
    for (const b of bad) expect(parseProfile(b).ok, JSON.stringify(b)?.slice(0, 80)).toBe(false);
  });

  it('drops prepared spells that are not known', () => {
    const r = parseProfile({ ...freshProfile(), prepared: ['spark', 'ward', null, null] });
    expect(r.ok && r.profile.prepared).toEqual(['spark', null, null, null]);
  });

  it('mastery, Shaping and mana follow the contract numbers', () => {
    expect([0, 14, 15, 45, 100, 200].map(masteryLevel)).toEqual([1, 1, 2, 3, 4, 5]);
    expect([0, 29, 30, 90, 200].map(shapingLevel)).toEqual([0, 0, 1, 2, 3]);
    expect(withManaSpent(freshProfile(), 80).manaMax).toBe(32);
    expect(withManaSpent(freshProfile(), 1e6).manaMax).toBe(150);
    expect(withManaSpent(freshProfile(), 100).shaping).toBe(10);
  });
});
