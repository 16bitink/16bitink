import { evict, MUSIC_FADE_S } from './musicPlan';
import type { Loop } from './tracks';

/** Loops kept decoded: the theme and a level's track, back and forth, needn't load each time. */
const KEPT = 2;

/**
 * Plays one of a set of looping sounds on the game's audio context (the music
 * tracks, or the chapters' ambient beds): a loop repeats between its loop
 * points on Web Audio with no gap; one without (the ending) plays once.
 * Sounds decode lazily and crossfade; `level` is the bed everything sits on.
 */
export class LoopPlayer<Id extends string> {
  private wanted: Id | null = null;
  private now: { id: Id; source: AudioBufferSourceNode; fade: GainNode } | null = null;
  private readonly decoded = new Map<Id, Promise<AudioBuffer>>();
  private readonly level: GainNode;

  constructor(private readonly ctx: AudioContext, out: AudioNode, level: number, private readonly set: Readonly<Record<Id, Loop>>, private readonly name: string, private readonly onStart?: (id: Id) => void) {
    this.level = ctx.createGain();
    this.level.gain.value = level;
    this.level.connect(out);
  }

  /** What is playing or about to (for tests and the dev page). */
  get playing(): Id | null {
    return this.now?.id ?? null;
  }

  /** Moves the bed to `to`, easing over `seconds`. */
  setLevel(to: number, seconds = 0.4): void {
    this.level.gain.setTargetAtTime(to, this.ctx.currentTime, seconds / 3);
  }

  /** Plays `id` (fading out what played before); the same one carries on; null fades to silence. */
  play(id: Id | null): void {
    this.wanted = id;
    if (this.now?.id === id) return;
    this.fadeOut();
    if (!id) return;
    void this.buffer(id).then((buffer) => {
      if (this.wanted === id && this.now?.id !== id) this.begin(id, buffer);
    }).catch((e) => {
      console.warn(`[inkcell] could not load the ${id} ${this.name}`, e);
      this.decoded.delete(id);
    });
  }

  destroy(): void {
    this.wanted = null;
    this.now?.source.stop();
    this.now = null;
    this.level.disconnect();
  }

  private buffer(id: Id): Promise<AudioBuffer> {
    const known = this.decoded.get(id);
    if (known) {
      this.decoded.delete(id);
      this.decoded.set(id, known);
      return known;
    }
    const loading = fetch(this.set[id].url).then((r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      return r.arrayBuffer();
    }).then((data) => this.ctx.decodeAudioData(data));
    this.decoded.set(id, loading);
    for (const old of evict([...this.decoded.keys()], KEPT)) this.decoded.delete(old);
    return loading;
  }

  private begin(id: Id, buffer: AudioBuffer): void {
    const { loopStart, loopEnd } = this.set[id];
    const t = this.ctx.currentTime;
    const fade = this.ctx.createGain();
    fade.gain.setValueAtTime(0, t);
    fade.gain.linearRampToValueAtTime(1, t + MUSIC_FADE_S);
    fade.connect(this.level);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    if (loopEnd !== null) {
      source.loop = true;
      source.loopStart = loopStart;
      source.loopEnd = loopEnd;
    }
    source.connect(fade);
    source.start(t, loopEnd !== null ? loopStart : 0);
    source.onended = () => {
      fade.disconnect();
      if (this.now?.source === source) this.now = null;
    };
    this.now = { id, source, fade };
    this.onStart?.(id);
  }

  private fadeOut(): void {
    const last = this.now;
    if (!last) return;
    this.now = null;
    const t = this.ctx.currentTime;
    last.fade.gain.cancelScheduledValues(t);
    last.fade.gain.setValueAtTime(last.fade.gain.value, t);
    last.fade.gain.linearRampToValueAtTime(0, t + MUSIC_FADE_S);
    last.source.stop(t + MUSIC_FADE_S);
  }
}
