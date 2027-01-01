import { describe, expect, it, vi } from 'vitest';
import { makeAccount } from '../src/logic/account';
import { EMPTY, readSave, writeSave, type SaveData } from '../src/logic/save';
import { decide, give, mergeIdentity, NO_IDENTITY, readIdentity, writeIdentity } from '../src/party/me';

const given = give(NO_IDENTITY, { name: 'Bubbles', color: 3 });
const mine = decide(given, { name: 'Hayk', fish: 'spark', color: 1 }, 1000);

describe('who you are on every device', () => {
  it('a new device takes the name, fish and colour of the account', () => {
    expect(mergeIdentity(given, mine).me).toEqual({ name: 'Hayk', fish: 'spark', color: 1 });
    expect(mergeIdentity(NO_IDENTITY, mine)).toEqual(mine);
  });
  it('a name the game gave never wins over a chosen one, even when a fish was picked later', () => {
    const guest = decide(given, { fish: 'moss' }, 2000);
    expect(mergeIdentity(guest, mine).me).toEqual({ name: 'Hayk', fish: 'moss', color: 1 });
  });
  it('the last choice of each part wins, whichever side has it', () => {
    const later = decide(mine, { color: 5 }, 2000);
    expect(mergeIdentity(later, mine)).toEqual(later);
    expect(mergeIdentity(mine, later)).toEqual(later);
  });
  it('the fish somebody had in teams before counts when they chose no other', () => {
    expect(readIdentity({ name: '', fish: '', mate: 'skipper' }).me).toEqual({ fish: 'skipper' });
    expect(readIdentity({ fish: 'ribbonfin', mate: 'skipper' }).me).toEqual({ fish: 'ribbonfin' });
  });
  it('keeps what a device remembers from before, and gives it a time', () => {
    const old = readIdentity({ name: 'Ana', fish: '', color: 2 });
    expect(old.me).toEqual({ name: 'Ana', color: 2 });
    expect(mergeIdentity(given, old).me.name).toBe('Ana');
    expect(mergeIdentity(old, mine).me.name).toBe('Hayk');
    expect(give(old, { name: 'Coral', color: 4 })).toEqual(old);
  });
  it('drops what is malformed', () => {
    expect(readIdentity(null)).toEqual(NO_IDENTITY);
    expect(readIdentity({ name: 7, fish: 'x'.repeat(99), color: 999, at: 'no' })).toEqual(NO_IDENTITY);
  });
  it('survives the way through the account', () => {
    expect(readSave(JSON.parse(JSON.stringify(writeSave({ ...EMPTY, who: mine })))).who).toEqual(mine);
    expect(readIdentity(writeIdentity(given))).toEqual(given);
  });
  it('two devices: what one chooses, the next one signs in with', async () => {
    let kept: unknown = null;
    const store = { load: async () => kept, save: vi.fn(async (d: unknown) => void (kept = JSON.parse(JSON.stringify(d)))) };
    const device = (who: SaveData['who']) => {
      const box = { now: { ...EMPTY, who } as SaveData };
      return { box, account: makeAccount(store, { current: () => box.now, adopt: (s) => void (box.now = s) }) };
    };
    const first = device(mine);
    await first.account.pull();
    const second = device(NO_IDENTITY);
    await second.account.pull();
    expect(second.box.now.who).toEqual(mine);
    expect(store.save).toHaveBeenCalledOnce();
  });
});
