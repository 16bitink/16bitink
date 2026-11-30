import { describe, expect, it } from 'vitest';
import { parseRemoteSave, accountBehind } from '../src/app/accountSync';
import { cleared, clearedGives, levelOpen, mergeSave, newSave, parseSave, recordClear, recordDesign, recordDna, recordReward, recordRing, recordSeen, replayRewards, serializeSave, START_UNLOCKED, ownedOf } from '../src/app/save';
import { newFromReward, NO_NEW, noneNew, unseenKeys, winNew } from '../src/app/unlocks';
import { levelByNumber } from '../src/level';
import { validate } from '../src/design/validate';
import { SPECK } from '../src/design/species';
import type { CellDesign } from '../src/design/types';

const JAWED: CellDesign = { ...SPECK, parts: [...SPECK.parts.filter((p) => p.kind !== 'filter'), { kind: 'jaws', tier: 1, angle: 0 }] };

describe('save', () => {
  it('starts fresh with Speck and its own parts', () => {
    const s = parseSave(null).save;
    expect(s.design).toEqual(SPECK);
    expect(s.unlocked).toEqual(START_UNLOCKED);
    expect(s.dna).toBe(0);
  });

  it('round-trips and reports unreadable saves', () => {
    const s = recordClear(recordDna(newSave(), 30, 5), 1);
    expect(parseSave(serializeSave(s)).save).toEqual(s);
    expect(parseSave('{oops').problem).toMatch(/JSON/);
    expect(parseSave(JSON.stringify({ v: 99 })).problem).toMatch(/version/);
  });

  it('drops a design that uses parts not unlocked', () => {
    const raw = { ...newSave(), design: JAWED };
    expect(parseSave(JSON.stringify(raw)).save.design).toEqual(SPECK);
    const ok = { ...raw, unlocked: { ...START_UNLOCKED, jaws: 1 } };
    expect(parseSave(JSON.stringify(ok)).save.design).toEqual(JAWED);
  });

  it('rings only raise tiers and ignore junk', () => {
    const s = recordRing(newSave(), 'jaws', 2);
    expect(s.unlocked.jaws).toBe(2);
    expect(recordRing(s, 'jaws', 1).unlocked.jaws).toBe(2);
    expect(recordRing(s, 'laser', 1)).toBe(s);
    expect(recordRing(s, 'spike', 7)).toBe(s);
  });

  it('opens a level after the one before is cleared', () => {
    const s = recordClear(newSave(), 1);
    expect(cleared(s, 1)).toBe(true);
    expect(levelOpen(s, 2)).toBe(true);
    expect(levelOpen(s, 3)).toBe(false);
    expect(levelOpen(s, 3, true)).toBe(true);
  });

  it('merges: union of unlocks and levels, bank and design from the newer copy', () => {
    const a = recordDesign(recordClear(recordRing(newSave(), 'jaws', 1), 2), JAWED, 40, 200);
    const b = recordDna(recordClear(recordRing(newSave(), 'spike', 2), 5), 99, 100);
    const m = mergeSave(a, b);
    expect(m.unlocked).toMatchObject({ jaws: 1, spike: 2, filter: 1 });
    expect(m.done).toEqual([2, 5]);
    expect(m.dna).toBe(40);
    expect(m.design).toEqual(JAWED);
    const m2 = mergeSave(b, a);
    expect(m2.dna).toBe(40);
    expect(m2.sound).toBe(b.sound);
  });

  it('account sync parses remote copies and spots a behind account', () => {
    const mine = recordClear(newSave(), 1);
    expect(parseRemoteSave(null)).toBeNull();
    expect(parseRemoteSave({ v: 2 })).toBeNull();
    expect(accountBehind(null, mine)).toBe(true);
    expect(accountBehind(mine, mine)).toBe(false);
    expect(accountBehind(newSave(), mine)).toBe(true);
  });
});

describe('save: inks, patterns and the "new" marks', () => {
  const mossy: CellDesign = { ...SPECK, ink: 'moss' };
  const spotted: CellDesign = { ...SPECK, pattern: 'stipple' };

  it('starts with teal, plain and the start parts seen', () => {
    const s = newSave();
    expect(s.inks).toEqual(['teal']);
    expect(s.patterns).toEqual(['plain']);
    expect(unseenKeys(s, s.seen)).toEqual([]);
  });

  it('a won level pays its reward once and marks it new until seen', () => {
    const reward = clearedGives(levelByNumber(1)); // the moss ink on the win card, and the whip tail that dropped in play
    expect(newFromReward(newSave(), reward)).toMatchObject({ parts: [{ kind: 'whip', tier: 1 }], inks: ['moss'] });
    const s = recordReward(newSave(), reward);
    expect(s.unlocked.whip).toBe(1);
    expect(s.inks).toEqual(['moss', 'teal']);
    expect(newFromReward(s, reward)).toEqual(NO_NEW);
    expect(recordReward(s, reward)).toBe(s);
    expect(unseenKeys(s, s.seen)).toEqual(['part:whip:1', 'ink:moss']);
    expect(unseenKeys(s, recordSeen(s, ['part:whip:1', 'ink:moss']).seen)).toEqual([]);
  });

  it('a reward never lowers a tier the player already has', () => {
    const s = recordReward(recordRing(newSave(), 'cilia', 3), { parts: [{ kind: 'cilia', tier: 2 }] });
    expect(s.unlocked.cilia).toBe(3);
  });

  it('migrates an old save: gives what its cleared levels earned, marks the rest new', () => {
    const old = { v: 1, unlocked: { filter: 1, cilia: 1, eyespot: 1, jaws: 1 }, dna: 12, design: SPECK, at: 5, done: [1, 2, 3], sound: true };
    const s = parseSave(JSON.stringify(old)).save;
    expect(s.unlocked).toMatchObject({ whip: 1, cilia: 2, jaws: 1 });
    expect(s.inks).toEqual(['moss', 'teal']);
    expect(s.patterns).toEqual(['plain', 'stipple']);
    expect(unseenKeys(s, s.seen)).toEqual(expect.arrayContaining(['part:whip:1', 'part:cilia:2', 'ink:moss', 'pattern:stipple']));
    expect(s.done).toEqual([1, 2, 3]);
  });

  it('migration keeps a design in an ink it owns and falls back to teal/plain for locked cosmetics', () => {
    const base = { v: 1, unlocked: START_UNLOCKED, dna: 0, at: 0, done: [1], sound: true };
    expect(parseSave(JSON.stringify({ ...base, design: mossy })).save.design).toEqual(mossy);
    const sky = parseSave(JSON.stringify({ ...base, design: { ...SPECK, ink: 'sky', pattern: 'rings' } })).save.design;
    expect(sky).toEqual(SPECK);
  });

  it('merge is a union of inks, patterns and seen keys, and the design stays valid', () => {
    const a = recordSeen(recordReward(newSave(), clearedGives(levelByNumber(1))), ['ink:moss']);
    const b = recordSeen(recordReward(newSave(), clearedGives(levelByNumber(2))), ['pattern:stipple']);
    const m = mergeSave(a, b);
    expect(m.inks).toEqual(['moss', 'teal']);
    expect(m.patterns).toEqual(['plain', 'stipple']);
    expect(m.unlocked).toMatchObject({ whip: 1, cilia: 2 });
    expect(m.seen).toEqual(expect.arrayContaining(['ink:moss', 'pattern:stipple']));
    expect(mergeSave(b, a).inks).toEqual(m.inks);
  });

  it('rejects a locked ink or pattern for the player but not for NPCs', () => {
    const s = newSave();
    expect(validate(mossy, s.unlocked, { inks: s.inks, patterns: s.patterns }).ok).toBe(false);
    expect(validate(spotted, s.unlocked, { inks: s.inks, patterns: s.patterns }).ok).toBe(false);
    expect(validate(mossy, s.unlocked).ok).toBe(true); // NPC species: no cosmetic limit
    const owned = recordReward(s, { inks: ['moss'], patterns: ['stipple'] });
    expect(validate({ ...mossy, pattern: 'stipple' }, owned.unlocked, { inks: owned.inks, patterns: owned.patterns }).ok).toBe(true);
  });

  it('a saved design in a locked ink is not kept as it was', () => {
    const raw = { ...newSave(), design: mossy };
    expect(parseSave(JSON.stringify(raw)).save.design.ink).toBe('teal');
  });
});

describe('save: eyes, trims and the colony (chapters 2-5 rewards)', () => {
  const crowned: CellDesign = { ...SPECK, eyes: 'crown', trim: 'frost' };

  it('starts with no earned eye looks, trims or colony', () => {
    const s = newSave();
    expect(s.eyes).toEqual([]);
    expect(s.trims).toEqual([]);
    expect(s.colony).toEqual({ size: 0, look: false, parts: 'none' });
  });

  it('a reward grants eyes, trims and colony once, and marks them new until seen', () => {
    const reward = { eyes: ['starry' as const], trims: ['frost' as const], colony: { size: 2, look: true } };
    expect(newFromReward(newSave(), reward)).toMatchObject({ eyes: ['starry'], trims: ['frost'], colony: { size: 2, look: true } });
    const s = recordReward(newSave(), reward);
    expect(s.eyes).toEqual(['starry']);
    expect(s.trims).toEqual(['frost']);
    expect(s.colony).toEqual({ size: 2, look: true, parts: 'none' });
    expect(newFromReward(s, reward).colony).toBeNull();
    expect(recordReward(s, reward)).toBe(s);
    expect(unseenKeys(s, s.seen)).toEqual(expect.arrayContaining(['eye:starry', 'trim:frost', 'colony:size:2', 'colony:look']));
    expect(recordReward(s, { colony: { size: 1 } }).colony.size).toBe(2); // never smaller
    expect(recordReward(s, { colony: { size: 3, parts: 'full' } }).colony).toEqual({ size: 3, look: true, parts: 'full' });
  });

  it('free eye looks need no reward, earned ones are locked until granted', () => {
    const s = newSave();
    const cos = { inks: s.inks, patterns: s.patterns, eyes: s.eyes, trims: s.trims };
    expect(validate({ ...SPECK, eyes: 'grumpy' }, s.unlocked, cos).ok).toBe(true);
    expect(validate({ ...SPECK, eyes: 'crown' }, s.unlocked, cos).ok).toBe(false);
    expect(validate({ ...SPECK, trim: 'frost' }, s.unlocked, cos).ok).toBe(false);
    const g = recordReward(s, { eyes: ['crown'], trims: ['frost'] });
    expect(validate(crowned, g.unlocked, { inks: g.inks, patterns: g.patterns, eyes: g.eyes, trims: g.trims }).ok).toBe(true);
  });

  it('round-trips and keeps a design that wears earned cosmetics; drops them when locked', () => {
    const owned = recordReward(newSave(), { eyes: ['crown'], trims: ['frost'], colony: { size: 1 } });
    const s = recordDesign(owned, crowned, 0, 9);
    expect(parseSave(serializeSave(s)).save).toEqual(s);
    const locked = parseSave(JSON.stringify({ ...newSave(), design: crowned })).save.design;
    expect(locked.eyes).toBeUndefined();
    expect(locked.trim).toBeUndefined();
  });

  it('merge: union of eyes and trims, the bigger colony wins on every part', () => {
    const a = recordReward(newSave(), { eyes: ['starry'], colony: { size: 3 } });
    const b = recordReward(newSave(), { eyes: ['crown'], trims: ['frost'], colony: { size: 1, look: true, parts: 'tier1' } });
    const m = mergeSave(a, b);
    expect(m.eyes).toEqual(['starry', 'crown']);
    expect(m.trims).toEqual(['frost']);
    expect(m.colony).toEqual({ size: 3, look: true, parts: 'tier1' });
    expect(mergeSave(b, a).colony).toEqual(m.colony);
  });

  it('migrates saves without the new fields, and junk in them is ignored', () => {
    const old = { ...newSave(), eyes: undefined, trims: undefined, colony: undefined };
    const s = parseSave(JSON.stringify(old)).save;
    expect(s.eyes).toEqual([]);
    expect(s.colony).toEqual({ size: 0, look: false, parts: 'none' });
    const junk = parseSave(JSON.stringify({ ...newSave(), eyes: ['bright', 'nope', 'starry'], trims: ['none', 'frost', 7], colony: { size: 99, look: 'yes', parts: 'huge' } })).save;
    expect(junk.eyes).toEqual(['starry']);
    expect(junk.trims).toEqual(['frost']);
    expect(junk.colony).toEqual({ size: 3, look: false, parts: 'none' });
  });

  it('replays the rewards of cleared paid levels, only the cleared ones, idempotently', () => {
    const levels = [
      { number: 11, reward: { eyes: ['starry' as const] } },
      { number: 12, reward: { trims: ['frost' as const] } },
      { number: 13, reward: { eyes: ['crown' as const] } },
    ];
    const s = replayRewards(recordClear(recordClear(newSave(), 11), 12), levels);
    expect(s.eyes).toEqual(['starry']);
    expect(s.trims).toEqual(['frost']);
    expect(replayRewards(s, levels)).toBe(s);
  });
});

describe('win card: only what was not owned before the level', () => {
  const before = ownedOf(newSave());
  it('lists a part the level gave, once, including a ring taken in play', () => {
    const n = winNew(before, { parts: [{ kind: 'jaws', tier: 1 }] }, [{ kind: 'jaws', tier: 1 }]);
    expect(n.parts).toEqual([{ kind: 'jaws', tier: 1 }]);
  });
  it('lists nothing when everything was owned already', () => {
    const owned = { ...before, unlocked: { ...before.unlocked, jaws: 2 as const } };
    const n = winNew(owned, { parts: [{ kind: 'jaws', tier: 1 }] }, []);
    expect(noneNew(n)).toBe(true);
  });
});
