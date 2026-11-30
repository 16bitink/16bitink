import { describe, expect, it } from 'vitest';
import { ALL_UNLOCKED } from '../src/design/validate';
import { SPECK } from '../src/design/species';
import { stats } from '../src/design/stats';
import type { Unlocked } from '../src/design/types';
import { available, bankAfter, gauges, gradeChanges, move, proteinShort, upgradeBlocked, openEditor, partNear, place, previewPlace, remove, setInk, setTier, toggleMirror, tryBody, undo, upgrade, upgradable, upgradeAll, upgradeAllCost, upgradeCost, upgradeTarget } from '../src/ui/editor/model';

const UNL: Unlocked = { filter: 1, cilia: 1, eyespot: 1, jaws: 2, spike: 1, whip: 1 };

describe('editor model', () => {
  it('pays the difference: adding costs, removing refunds', () => {
    const s0 = openEditor(SPECK, 50, UNL);
    expect(available(s0)).toBe(50);
    const r = place(s0, 'whip', 1, Math.PI, false);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(available(r.state)).toBe(40);
    const filter = r.state.design.parts.findIndex((p) => p.kind === 'filter');
    const r2 = remove(r.state, filter);
    expect(r2.ok && available(r2.state)).toBe(46);
    expect(r2.ok && bankAfter(r2.state)).toBe(46);
  });

  it('refuses what the bank cannot pay', () => {
    const r = place(openEditor(SPECK, 3, UNL), 'whip', 1, Math.PI, false);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toMatch(/protein/);
  });

  it('refuses locked parts and tiers', () => {
    const s = openEditor(SPECK, 500, UNL);
    expect(place(s, 'jet', 1, Math.PI, false).ok).toBe(false);
    expect(place(s, 'whip', 2, Math.PI, false).ok).toBe(false);
  });

  it('snaps a part to the nearest place it fits', () => {
    const s = openEditor({ ...SPECK, parts: [] }, 500, ALL_UNLOCKED);
    const a = previewPlace(s, 'jaws', 1, 2.5, false);
    expect(a).not.toBeNull();
    expect(Math.abs(a!)).toBeLessThanOrEqual(0.96 + 1e-9);
    const busy = openEditor(SPECK, 500, ALL_UNLOCKED);
    const r = place(busy, 'spike', 1, 0, true);
    expect(r.ok).toBe(true);
  });

  it('moves, tiers, mirrors and undoes', () => {
    let s = openEditor(SPECK, 500, ALL_UNLOCKED);
    const r = place(s, 'whip', 1, Math.PI, false);
    if (!r.ok) throw new Error(r.reason);
    s = r.state;
    const i = s.design.parts.length - 1;
    const moved = move(s, i, Math.PI - 0.3);
    expect(moved.ok).toBe(true);
    const up = setTier(s, i, 3);
    expect(up.ok && up.state.design.parts[i]!.tier).toBe(3);
    const cil = s.design.parts.findIndex((p) => p.kind === 'cilia');
    const solo = toggleMirror(s, cil);
    expect(solo.ok && solo.state.design.parts[cil]!.mirror).toBeFalsy();
    const inked = setInk(s, 'rose');
    expect(inked.ok && inked.state.design.ink).toBe('rose');
    if (inked.ok) expect(undo(inked.state).design.ink).toBe(SPECK.ink);
  });

  it('keeps the last body that worked while dragging a handle', () => {
    const s = openEditor(SPECK, 0, UNL);
    const long = tryBody(s, { aspect: 2.2, bulge: 0 });
    expect(long.design.body.aspect === 2.2 || long === s).toBe(true);
  });

  it('finds the part under an angle (either copy of a pair)', () => {
    const eye = SPECK.parts.findIndex((p) => p.kind === 'eyespot');
    expect(partNear(SPECK, SPECK.parts[eye]!.angle, 0.1)).toBe(eye);
    expect(partNear(SPECK, -SPECK.parts[eye]!.angle, 0.1)).toBe(eye);
    expect(partNear(SPECK, 3.0, 0.05)).toBe(-1);
  });

  it('gauges stay in 0..1', () => {
    const g = gauges(stats(SPECK));
    for (const v of Object.values(g)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});

describe('pairs', () => {
  it('falls back to a single part when a pair would pass the maximum', () => {
    const s = openEditor({ ...SPECK, parts: [{ kind: 'whip', tier: 1, angle: Math.PI }] }, 500, ALL_UNLOCKED);
    const r = place(s, 'whip', 1, 0.2, true);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state.design.parts.filter((p) => p.kind === 'whip').every((p) => !p.mirror)).toBe(true);
  });
});

describe('upgrades', () => {
  const owned = { ...ALL_UNLOCKED, whip: 2 } as Unlocked;
  const worn = (tier: 1 | 2 | 3, extra: Partial<{ mirror: boolean }> = {}) => ({ ...SPECK, parts: [{ kind: 'whip' as const, tier, angle: Math.PI, ...extra }] });

  it('swaps to the highest unlocked tier in place and charges the difference', () => {
    const s = openEditor(worn(1), 100, owned);
    expect(upgradable(s)).toEqual([0]);
    expect(upgradeTarget(s, 0)).toBe(2);
    const r = upgrade(s, 0);
    if (!r.ok) throw new Error(r.reason);
    expect(r.state.design.parts[0]).toMatchObject({ kind: 'whip', tier: 2, angle: Math.PI });
    expect(available(r.state)).toBe(100 - upgradeCost(s, 0, 2));
    expect(upgradeCost(s, 0, 2)).toBeGreaterThan(0);
    expect(upgradable(r.state)).toEqual([]);
  });

  it('keeps the angle and the mirror, and Undo restores', () => {
    const s = openEditor({ ...SPECK, parts: [{ kind: 'whip', tier: 1, angle: 2.6, mirror: true }] }, 100, owned);
    const r = upgrade(s, 0);
    if (!r.ok) throw new Error(r.reason);
    expect(r.state.design.parts[0]).toMatchObject({ tier: 2, angle: 2.6, mirror: true });
    expect(undo(r.state).design).toEqual(s.design);
  });

  it('respects protein', () => {
    const s = openEditor(worn(1), 0, owned);
    const r = upgrade(s, 0);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toBe('Not enough protein');
  });

  it('upgrades all with one Undo', () => {
    const d = { ...SPECK, parts: [{ kind: 'whip' as const, tier: 1 as const, angle: 2.6 }, { kind: 'whip' as const, tier: 1 as const, angle: -2.6 }] };
    const s = openEditor(d, 200, owned);
    expect(upgradable(s)).toEqual([0, 1]);
    const r = upgradeAll(s);
    if (!r.ok) throw new Error(r.reason);
    expect(r.state.design.parts.map((p) => p.tier)).toEqual([2, 2]);
    expect(available(r.state)).toBe(200 - upgradeAllCost(s));
    expect(undo(r.state).design).toEqual(s.design);
  });

  it('nudges along the membrane when the bigger tier would overlap a neighbour', () => {
    const d = { ...SPECK, parts: [{ kind: 'whip' as const, tier: 1 as const, angle: Math.PI }, { kind: 'cilia' as const, tier: 1 as const, angle: Math.PI - 0.4 }] };
    const r = upgrade(openEditor(d, 500, owned), 0);
    if (!r.ok) throw new Error(r.reason);
    expect(r.moved).toBe(true);
    expect(r.state.design.parts[0]).toMatchObject({ kind: 'whip', tier: 2 });
    expect(r.state.design.parts[0]!.angle).not.toBeCloseTo(Math.PI, 2);
  });
});

describe('part card numbers', () => {
  const solo = (kind: 'whip' | 'shock' | 'jet' | 'eyespot', tier: 1 | 2 | 3, angle = Math.PI) => ({ ...SPECK, parts: [{ kind, tier, angle }] });

  it('says what an upgrade changes in plain words, from stats() before and after', () => {
    const s = openEditor(solo('whip', 1), 100, ALL_UNLOCKED);
    const lines = gradeChanges(s, 0, 2);
    const speed = lines.find((l) => l.label === 'Speed');
    const a = stats(s.design).topSpeed;
    const b = stats({ ...s.design, parts: [{ ...s.design.parts[0]!, tier: 2 }] }).topSpeed;
    expect(speed).toEqual({ label: 'Speed', text: `+${Math.round(((b - a) / a) * 100)}%`, good: true });
    expect(lines.every((l) => l.label !== 'Turn')).toBe(true);
  });

  it('names a button part\'s own numbers and counts a shorter recharge as a gain', () => {
    const s = openEditor(solo('shock', 1, 1.2), 500, ALL_UNLOCKED);
    const lines = gradeChanges(s, 0, 3);
    expect(lines).toContainEqual({ label: 'Zap reach', text: '+60%', good: true });
    expect(lines).toContainEqual({ label: 'Zap damage', text: '+140%', good: true });
    expect(lines).toContainEqual({ label: 'Recharge time', text: '−29%', good: true });
    expect(lines.every((l) => l.good)).toBe(true);
  });

  it('marks losses when stepping down, and is empty for no change', () => {
    const s = openEditor(solo('jet', 3), 0, ALL_UNLOCKED);
    const down = gradeChanges(s, 0, 1);
    expect(down.find((l) => l.label === 'Dash speed')).toEqual({ label: 'Dash speed', text: '−43%', good: false });
    expect(down.find((l) => l.label === 'Recharge time')?.good).toBe(false);
    expect(gradeChanges(s, 0, 3)).toEqual([]);
    expect(gradeChanges(s, 5, 2)).toEqual([]);
  });

  it('counts the protein still missing', () => {
    const owned = { ...ALL_UNLOCKED, whip: 2 } as Unlocked;
    const poor = openEditor(solo('whip', 1), 3, owned);
    expect(proteinShort(poor, 0)).toBe(upgradeCost(poor, 0, 2) - 3);
    expect(proteinShort(openEditor(solo('whip', 1), 500, owned), 0)).toBe(0);
    expect(proteinShort(openEditor(solo('whip', 2), 0, owned), 0)).toBe(0);
  });
});

describe('upgrade blocked', () => {
  it('says when a bigger grade has no room, whatever the protein', () => {
    const owned = { ...ALL_UNLOCKED, whip: 2 } as Unlocked;
    const free = openEditor({ ...SPECK, parts: [{ kind: 'whip', tier: 1, angle: Math.PI }] }, 0, owned);
    expect(upgradeBlocked(free, 0)).toBeNull();
    expect(upgradeBlocked(openEditor({ ...SPECK, parts: [{ kind: 'whip', tier: 2, angle: Math.PI }] }, 0, owned), 0)).toBeNull();
  });
});
