import { LoopPlayer } from './music';
import { AMBIENT_LEVEL, DUCK, MUSIC_LEVEL } from './musicPlan';
import type { SoundSettings } from './soundSettings';
import { AMBIENT_BEDS, MUSIC_TRACKS, type AmbientId, type TrackId } from './tracks';
import { synthesize, type SfxId } from './synth';

/**
 * The game's sounds: synth SFX (synth.ts) and a soft ambient hum of water
 * under the microscope while a level plays (only until the chapter's recorded
 * bed has loaded). Music and the ambient beds are one switch, the effects
 * another; one AudioContext, made on the first user gesture (browsers block
 * audio before it); the app saves the switches. Music that is off is not fetched.
 */
const MASTER = 0.55;
const HUM_LEVEL = 0.05;
/** The same sound again within this many seconds is skipped (a burst of meals is one gulp). */
const REPEAT_GAP = 0.045;

export class SoundBoard {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private hum: { gain: GainNode; stop: () => void } | null = null;
  private humWanted = false;
  private readonly last = new Map<SfxId, number>();
  private duck: GainNode | null = null;
  private music: LoopPlayer<TrackId> | null = null;
  private ambient: LoopPlayer<AmbientId> | null = null;
  private musicWanted: TrackId | null = null;
  private ambientWanted: AmbientId | null = null;
  private musicLevel: number = MUSIC_LEVEL.screens;
  private musicOn: boolean;
  private bedPlaying = false;
  private muted: boolean;

  constructor(settings: SoundSettings) {
    this.muted = !settings.effects;
    this.musicOn = settings.music;
    const unlock = (): void => {
      this.ensure();
      if (!document.hidden) void this.ctx?.resume().catch(() => undefined);
    };
    for (const type of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(type, unlock, { passive: true });
    // Minimised, another tab or the phone locked: everything goes quiet, and comes back where it was.
    document.addEventListener('visibilitychange', () => this.onVisibility());
    window.addEventListener('pagehide', () => void this.ctx?.suspend().catch(() => undefined));
    window.addEventListener('pageshow', () => this.onVisibility());
  }

  private onVisibility(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    void (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => undefined);
  }

  get isMuted(): boolean {
    return this.muted;
  }

  /** The player's switches: effects (and the hum) on this master, music and ambient beds by what they fetch and play. */
  setSettings(s: SoundSettings): void {
    this.muted = !s.effects;
    this.musicOn = s.music;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : MASTER, this.ctx.currentTime, 0.05);
    this.syncMusic();
  }

  /** The music to play (null: none): waits for the first gesture and for the music to be on, and isn't fetched while it is off. */
  setMusic(id: TrackId | null): void {
    this.musicWanted = id;
    this.syncMusic();
  }

  /** The chapter's ambient bed (null: none), same rules as the music. */
  setAmbient(id: AmbientId | null): void {
    this.ambientWanted = id;
    this.syncMusic();
  }

  /** How loud the music sits (see MUSIC_LEVEL). */
  setMusicLevel(level: number): void {
    this.musicLevel = level;
    this.music?.setLevel(level);
  }

  /** The playing track now (for tests and the dev page). */
  get musicPlaying(): TrackId | null {
    return this.music?.playing ?? null;
  }

  private syncMusic(): void {
    this.music?.play(this.musicOn ? this.musicWanted : null);
    const bed = this.musicOn ? this.ambientWanted : null;
    this.ambient?.play(bed);
    if (!bed && this.bedPlaying) {
      this.bedPlaying = false;
      if (this.humWanted) this.startHum();
    }
  }

  /** A moment under the zoom-out: the music dips, then comes back. */
  private dip(): void {
    const ctx = this.ctx;
    if (!ctx || !this.duck) return;
    const t = ctx.currentTime;
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setTargetAtTime(DUCK.to, t, 0.12);
    this.duck.gain.setTargetAtTime(1, t + DUCK.hold, 0.5);
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.ctx = new Ctor();
    } catch (e) {
      console.warn('[inkcell] no audio', e);
      return null;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : MASTER;
    this.master.connect(this.ctx.destination);
    this.duck = this.ctx.createGain();
    this.duck.connect(this.ctx.destination);
    this.music = new LoopPlayer(this.ctx, this.duck, this.musicLevel, MUSIC_TRACKS, 'music');
    this.ambient = new LoopPlayer(this.ctx, this.duck, AMBIENT_LEVEL, AMBIENT_BEDS, 'ambient bed', () => {
      this.bedPlaying = true;
      this.stopHum();
    });
    this.syncMusic();
    if (this.humWanted && !this.bedPlaying) this.startHum();
    return this.ctx;
  }

  play(id: SfxId, pitch = 1, pan = 0): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - (this.last.get(id) ?? -1) < REPEAT_GAP) return;
    this.last.set(id, now);
    if (id === 'grow') this.dip();
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    panner.connect(this.master);
    try {
      synthesize(id, { ctx, out: panner, t: now + 0.005, pitch });
    } catch (e) {
      console.warn('[inkcell] sound failed', id, e);
    }
  }

  click(): void {
    this.play('click');
  }

  /** The water hum: low filtered noise with a slow swell, plus a faint glassy drone. */
  setHum(on: boolean): void {
    this.humWanted = on;
    if (on) this.startHum();
    else this.stopHum();
  }

  private startHum(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.hum || this.bedPlaying) return;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(HUM_LEVEL, ctx.currentTime, 1.2);
    gain.connect(this.master);
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) {
      b = 0.985 * b + 0.015 * (Math.random() * 2 - 1);
      data[i] = b * 6;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 0.09;
    depth.gain.value = 160;
    lfo.connect(depth).connect(lp.frequency);
    const drone = ctx.createOscillator();
    drone.type = 'sine';
    drone.frequency.value = 196;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.05;
    src.connect(lp).connect(gain);
    drone.connect(droneGain).connect(gain);
    src.start();
    lfo.start();
    drone.start();
    this.hum = {
      gain,
      stop: () => {
        const t = ctx.currentTime;
        gain.gain.setTargetAtTime(0, t, 0.3);
        for (const n of [src, lfo, drone]) n.stop(t + 1.5);
      },
    };
  }

  private stopHum(): void {
    this.hum?.stop();
    this.hum = null;
  }
}
