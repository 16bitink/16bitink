import type { KeyValueStore, ProgressStore } from '@16bitink/game-sdk';
import { mergeSave, parseSave, parseSaveObject, SAVE_KEY, serializeSave, type SaveData } from '../core/save';

const PULL_TIMEOUT_MS = 4000;
const PUSH_DELAY_MS = 1500;

/**
 * The save on this device, plus the signed-in grown-up's account copy (the
 * existing /api/progress path through the host). Pull once on boot, push soon
 * after each save, merge when another device saved first. Never blocks play.
 */
export class Store {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private synced = false;
  save: SaveData;

  constructor(
    private readonly local: KeyValueStore | undefined,
    private readonly account: ProgressStore | undefined,
    private readonly onRemote: (s: SaveData) => void,
  ) {
    const { save, problem } = parseSave(this.readLocal());
    if (problem && problem !== 'empty') console.warn('[inkmath] save could not be read, starting fresh:', problem);
    this.save = save;
  }

  private readLocal(): string | null {
    try {
      return this.local?.getItem(SAVE_KEY) ?? null;
    } catch (err) {
      console.warn('[inkmath] local storage is blocked', err);
      return null;
    }
  }

  write(next: SaveData): void {
    this.save = next;
    try {
      this.local?.setItem(SAVE_KEY, serializeSave(next));
    } catch (err) {
      console.warn('[inkmath] could not save on this device', err);
    }
    if (!this.account) return;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.push(), PUSH_DELAY_MS);
  }

  async pull(): Promise<void> {
    if (!this.account) return;
    try {
      const remote = await Promise.race([this.account.load(), new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timed out')), PULL_TIMEOUT_MS))]);
      this.synced = true;
      if (remote === null || remote === undefined) return this.push();
      const parsed = parseSaveObject(remote);
      if (parsed.problem) return;
      const merged = mergeSave(this.save, parsed.save);
      this.write(merged);
      this.onRemote(merged);
    } catch (err) {
      console.warn("[inkmath] could not load the account's save; playing on this device's", err);
    }
  }

  flush(): void {
    if (this.timer === null) return;
    clearTimeout(this.timer);
    this.timer = null;
    this.push();
  }

  private push(): void {
    if (!this.account || !this.synced) return;
    this.account
      .save(this.save, (theirs) => {
        const remote = parseSaveObject(theirs);
        return remote.problem ? this.save : mergeSave(this.save, remote.save);
      })
      .catch((err: unknown) => console.warn('[inkmath] could not save to the account', err));
  }
}
