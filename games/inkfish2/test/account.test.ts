import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAccount, PULL_WAIT, PUSH_DELAY } from '../src/logic/account';
import { EMPTY, finish, type SaveData } from '../src/logic/save';

const one = finish(EMPTY, 'one', [1]);
const two = finish(EMPTY, 'two', [2]);
const both = finish(one, 'two', [2]);

function setup(mine: SaveData, theirs: () => Promise<unknown>) {
  const box = { now: mine };
  const store = { load: vi.fn(theirs), save: vi.fn(async (_d: unknown, _m: (t: unknown) => unknown): Promise<void> => undefined) };
  return { box, store, account: makeAccount(store, { current: () => box.now, adopt: (s) => void (box.now = s) }) };
}
describe('the account save', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  it('puts both together at the start and sends what the account lacks', async () => {
    const { box, store, account } = setup(one, async () => two);
    await account.pull();
    expect(box.now.levels).toEqual(both.levels);
    expect(store.save).toHaveBeenCalledOnce();
  });
  it('sends nothing when the account has it all', async () => {
    const { store, account } = setup(one, async () => both);
    await account.pull();
    expect(store.save).not.toHaveBeenCalled();
  });
  it('saves once for several changes, a moment later, or at once when asked', async () => {
    const { store, account } = setup(EMPTY, async () => null);
    await account.pull();
    account.changed();
    account.changed();
    expect(store.save).not.toHaveBeenCalled();
    vi.advanceTimersByTime(PUSH_DELAY);
    expect(store.save).toHaveBeenCalledOnce();
    account.changed();
    account.flush();
    account.flush();
    expect(store.save).toHaveBeenCalledTimes(2);
  });
  it('merges when another device saved in between', async () => {
    const { box, store, account } = setup(one, async () => one);
    await account.pull();
    store.save.mockImplementation(async (_d, merge) => void merge(two));
    account.changed();
    account.flush();
    expect(box.now.levels).toEqual(both.levels);
  });
  it('never writes over an account it could not read, and does not hold up the game', async () => {
    const { store, account } = setup(one, () => new Promise(() => undefined));
    const pulled = account.pull();
    await vi.advanceTimersByTimeAsync(PULL_WAIT);
    await pulled;
    account.changed();
    account.flush();
    expect(store.save).not.toHaveBeenCalled();
    expect(store.load).toHaveBeenCalledTimes(2);
  });
  it('does nothing for somebody who is not signed in', async () => {
    const account = makeAccount(undefined, { current: () => one, adopt: () => { throw new Error('no'); } });
    await account.pull();
    account.changed();
    account.flush();
  });
});
