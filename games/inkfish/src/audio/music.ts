import { MUSIC_FADE_S, MUSIC_KEPT, type TrackId } from './musicPlan';
import { MUSIC_TRACKS } from './tracks';

interface Playing {
  readonly id: TrackId;
  readonly source: AudioBufferSourceNode;
  readonly level: GainNode;
}

/**
 * The background music on the game's audio context (ported from InkHeroes).
 * A decoded track loops by itself with no gap; its files carry half a second
 * of the loop on either side of the loop points, so what an MP3 encoder adds
 * at the ends is never heard. Tracks are fetched only when first wanted.
 */
export class MusicPlayer {
  private wanted: TrackId | null = null;
  private wantedLevel = 0;
  private now: Playing | null = null;
  private readonly decoded = new Map<TrackId, Promise<AudioBuffer>>();

  constructor(private readonly ctx: AudioContext, private readonly out: AudioNode) {}

  /** Plays `id` at `level`, fading out whatever played before; the same track carries on, moving to the new level. */
  play(id: TrackId | null, level: number): void {
    this.wanted = id;
    this.wantedLevel = level;
    if (this.now && this.now.id === id) {
      this.ramp(this.now.level, level);
      return;
    }
    this.fadeOut();
    if (!id) return;
    this.buffer(id)
      .then((buffer) => {
        if (this.wanted === id && this.now?.id !== id) this.begin(id, buffer);
      })
      .catch(() => {
        // A track that won't load (offline, blocked) just stays silent; the next request tries again.
        this.decoded.delete(id);
      });
  }

  stop(): void {
    this.wanted = null;
    this.fadeOut();
  }

  private buffer(id: TrackId): Promise<AudioBuffer> {
    const known = this.decoded.get(id);
    if (known) {
      // Most recently heard goes last, so the oldest is the one let go.
      this.decoded.delete(id);
      this.decoded.set(id, known);
      return known;
    }
    const loading = fetch(MUSIC_TRACKS[id].url)
      .then((r) => {
        if (!r.ok) throw new Error(`Music ${id}: HTTP ${r.status}`);
        return r.arrayBuffer();
      })
      .then((data) => this.ctx.decodeAudioData(data));
    this.decoded.set(id, loading);
    for (const old of [...this.decoded.keys()].slice(0, -MUSIC_KEPT)) this.decoded.delete(old);
    return loading;
  }

  private begin(id: TrackId, buffer: AudioBuffer): void {
    const { loopStart, loopEnd } = MUSIC_TRACKS[id];
    const t = this.ctx.currentTime;
    const level = this.ctx.createGain();
    level.gain.setValueAtTime(0, t);
    level.gain.linearRampToValueAtTime(this.wantedLevel, t + MUSIC_FADE_S);
    level.connect(this.out);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = loopStart;
    source.loopEnd = loopEnd;
    source.connect(level);
    source.start(t, loopStart);
    this.now = { id, source, level };
  }

  private ramp(gain: GainNode, to: number): void {
    const t = this.ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(to, t + MUSIC_FADE_S);
  }

  private fadeOut(): void {
    const last = this.now;
    if (!last) return;
    this.now = null;
    this.ramp(last.level, 0);
    last.source.stop(this.ctx.currentTime + MUSIC_FADE_S);
    last.source.onended = () => last.level.disconnect();
  }
}
