import type { ProgressStore } from '@16bitink/game-sdk';
import { mergeSaves, readSave, writeSave, type SaveData } from './save';

/** How long the game waits for the account's save before it starts without it, and how long a new save waits for the next one. */
export const PULL_WAIT = 4000;
export const PUSH_DELAY = 1500;

export interface SaveBox { current(): SaveData; adopt(save: SaveData): void }
export interface Account { pull(): Promise<void>; /** Something new is worth saving. */ changed(): void; /** Saves at once what still waits. */ flush(): void }

const same = (a: SaveData, b: SaveData): boolean => {
  const flat = (s: SaveData): string => JSON.stringify([Object.entries(s.levels).sort(([x], [y]) => (x < y ? -1 : 1)), s.sea, s.who]);
  return flat(a) === flat(b);
};
const within = <T>(work: Promise<T>, ms: number): Promise<T> => new Promise((yes, no) => {
  const timer = setTimeout(() => no(new Error('too slow')), ms);
  work.then(yes, no).finally(() => clearTimeout(timer));
});
const warn = (err: unknown): void => console.warn('[inkfish2] account save', err);

/** Keeps the player's account and this device in step. Progress only grows, so two copies are simply put together. */
export function makeAccount(store: ProgressStore | undefined, box: SaveBox): Account {
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** The account's copy was read, so it is safe to write over it. */
  let known = false;
  let pulling: Promise<void> | undefined;

  async function read(): Promise<void> {
    if (!store) return;
    try {
      const theirs = readSave(await within(store.load(), PULL_WAIT));
      const both = mergeSaves(box.current(), theirs);
      if (!same(both, box.current())) box.adopt(both);
      known = true;
      if (!same(both, theirs)) push();
    } catch (err) {
      warn(err);
    }
  }
  const pull = (): Promise<void> => (pulling ??= read().finally(() => (pulling = undefined)));
  function push(): void {
    if (!store) return;
    if (!known) return void pull();
    store.save(writeSave(box.current()), (theirs) => {
      const both = mergeSaves(box.current(), readSave(theirs));
      box.adopt(both);
      return writeSave(both);
    }).catch(warn);
  }
  function flush(): void {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    push();
  }
  return {
    pull, flush,
    changed() {
      if (!store) return;
      clearTimeout(timer);
      timer = setTimeout(flush, PUSH_DELAY);
    },
  };
}
