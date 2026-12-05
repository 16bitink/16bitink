import type { KeyValueStore } from '@16bitink/game-sdk';
import { MusicPlayer } from './music';
import { musicLevelFor, trackFor, type MusicScreen } from './musicPlan';
import { canPlay, parseSoundSettings, SOUND_KEY, spatial, type SfxId, type View } from './recipes';
import { synthesize } from './synth';

/** Overall loudness: effects sit under whatever else the player is listening to. */
const MASTER = 0.5;

export interface PlayOpts {
  /** Pitch multiplier (see pitchForSize). */
  readonly pitch?: number;
  /** Where it happened, to pan it and fade it with distance from the view. */
  readonly at?: { readonly x: number; readonly y: number };
  readonly view?: View;
  /** Extra loudness factor. */
  readonly gain?: number;
}

/** Where the music is wanted: the screen, and the chapter of a level in play. */
interface MusicWish {
  readonly screen: MusicScreen;
  readonly chapter: number;
}

/**
 * The game's sound: one audio context per mounted game, created on the first
 * click or key press (browsers block audio before that), quiet while the tab
 * is hidden, muted when the player says so (remembered in storage). The one
 * switch mutes the effects and the background music together; music that is
 * muted isn't even downloaded.
 */
export class SoundBoard {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private player: MusicPlayer | null = null;
  private musicWish: MusicWish | null = null;
  private readonly last = new Map<string, number>();
  private mutedNow: boolean;
  private readonly unlock = (): void => this.start();
  private readonly onVisibility = (): void => {
    if (!this.ctx) return;
    void (document.hidden ? this.ctx.suspend() : this.ctx.resume()).catch(() => undefined);
  };

  constructor(private readonly store: KeyValueStore | undefined) {
    this.mutedNow = parseSoundSettings(safeGet(store)).muted;
    window.addEventListener('pointerdown', this.unlock, { capture: true });
    window.addEventListener('keydown', this.unlock, { capture: true });
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  get muted(): boolean {
    return this.mutedNow;
  }

  setMuted(muted: boolean): void {
    this.mutedNow = muted;
    this.master?.gain.setTargetAtTime(muted ? 0 : MASTER, this.ctx?.currentTime ?? 0, 0.02);
    try {
      this.store?.setItem(SOUND_KEY, JSON.stringify({ muted }));
    } catch {
      // Storage full or blocked: the setting just won't survive a reload.
    }
    this.applyMusic();
  }

  /** Sets the background music for a screen (and a level's chapter); it loops until another screen asks for something else. */
  music(screen: MusicScreen, chapter = 1): void {
    this.musicWish = { screen, chapter };
    this.applyMusic();
  }

  private applyMusic(): void {
    const wish = this.musicWish;
    if (!this.player) return;
    if (!wish || this.mutedNow) {
      this.player.stop();
      return;
    }
    this.player.play(trackFor(wish.screen, wish.chapter), musicLevelFor(wish.screen));
  }

  play(id: SfxId, opts: PlayOpts = {}): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.mutedNow || ctx.state !== 'running') return;
    const place = opts.at && opts.view ? spatial(opts.at, opts.view) : { pan: 0, gain: 1 };
    const gain = place.gain * (opts.gain ?? 1);
    if (gain <= 0.02 || !canPlay(id, performance.now(), this.last)) return;
    const level = ctx.createGain();
    level.gain.value = gain;
    const panner = ctx.createStereoPanner();
    panner.pan.value = place.pan;
    level.connect(panner).connect(this.master);
    synthesize(id, { ctx, out: level, t: ctx.currentTime + 0.005, pitch: opts.pitch ?? 1 });
    // Let the graph go once the sound has surely finished.
    setTimeout(() => panner.disconnect(), 2000);
  }

  destroy(): void {
    window.removeEventListener('pointerdown', this.unlock, { capture: true });
    window.removeEventListener('keydown', this.unlock, { capture: true });
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.player?.stop();
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.master = null;
    this.player = null;
  }

  private start(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume().catch(() => undefined);
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.mutedNow ? 0 : MASTER;
    this.master.connect(this.ctx.destination);
    // The music has its own way out: its level isn't the effects' master.
    this.player = new MusicPlayer(this.ctx, this.ctx.destination);
    this.applyMusic();
  }
}

function safeGet(store: KeyValueStore | undefined): string | null {
  try {
    return store?.getItem(SOUND_KEY) ?? null;
  } catch {
    return null;
  }
}
