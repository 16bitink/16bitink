import { afterAll, describe, expect, it } from 'vitest';
import { INKFISH2_PAID_LEVELS } from '../content/paid';
import { CHAPTERS, installPaid, LEVELS } from '../src/levels/chapters';
import { readPaid } from '../src/levels/paid';
import { EMPTY, finish, mergeSaves, readSave } from '../src/logic/save';
import { openFishes } from '../src/party/rules';

const sent = (): unknown => JSON.parse(JSON.stringify(INKFISH2_PAID_LEVELS));

describe('the paid chapters', () => {
  afterAll(() => installPaid(INKFISH2_PAID_LEVELS));
  it('arrive unharmed from the site', () => expect(readPaid(sent())).toEqual(INKFISH2_PAID_LEVELS));
  it('are 30 levels in three chapters', () => {
    installPaid(readPaid(sent()));
    expect(CHAPTERS.map((c) => c.levels.length)).toEqual([10, 10, 10, 10]);
    expect(LEVELS.map((l) => l.number)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
  });
  it('are not there for somebody without the game', () => {
    installPaid([]);
    expect(CHAPTERS.map((c) => c.levels.length)).toEqual([10, 0, 0, 0]);
    expect(LEVELS).toHaveLength(10);
  });
  it('are refused when something is wrong with them', () => {
    const bad = (change: (all: Record<string, unknown>[]) => unknown): void => {
      const all = sent() as Record<string, unknown>[];
      expect(() => readPaid(change(all) ?? all)).toThrow();
    };
    for (const v of [null, 5, {}, []]) bad(() => v ?? 'x');
    bad((all) => all.slice(1));
    bad((all) => all.reverse());
    bad((all) => void (all[3]!['goal'] = { kind: 'fly' }));
    bad((all) => void (all[3]!['biome'] = 'toString'));
    bad((all) => void delete all[19]!['pearls']);
    bad((all) => void (all[0]!['start'] = [1, null]));
  });
});

describe('progress on two devices', () => {
  const a = finish(finish(EMPTY, 'c1-first-light', [0, 2]), 'only-a', []);
  const b = finish(finish(EMPTY, 'c1-first-light', [1, 2]), 'only-b', [3]);
  it('is put together, and nothing is lost', () => {
    const both = mergeSaves(a, b);
    expect(both.levels).toEqual({ 'c1-first-light': { pearls: [0, 1, 2] }, 'only-a': { pearls: [] }, 'only-b': { pearls: [3] } });
    expect(mergeSaves(b, a).levels).toEqual(both.levels);
    expect(mergeSaves(a, EMPTY)).toEqual(a);
  });
  it('survives nonsense from the account', () => {
    for (const v of [null, undefined, 5, 'x', [], { levels: 5 }, { levels: { a: 5, b: { pearls: 'x' } } }]) expect(readSave(v)).toEqual(EMPTY);
    expect(readSave(JSON.parse(JSON.stringify(a)))).toEqual(a);
  });
});

it('the fishes of the paid chapters are for owners', () => {
  expect(openFishes(() => true, false)).toEqual(['ribbonfin']);
  expect(openFishes((n) => n === 10, true)).toEqual(['ribbonfin', 'skipper']);
});
