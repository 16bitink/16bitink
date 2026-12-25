import { browserStore } from '../logic/save';
import { RECIPES, SOUND_KEY, soundIsOn, type SfxId, type TrackId } from '../logic/soundbook';

type LoopId = TrackId | 'water' | 'air';
const LOOPS = import.meta.glob('./music/*.mp3', { query: '?url&inline', import: 'default' }) as Record<string, () => Promise<string>>;
/** Extra sound on both sides of a loop, seconds. Must match PAD in dev/audio/prep.py. */
const PAD = 0.2;
const MASTER = 0.8;
const MUSIC = 0.3;
const BED = 0.12;
/** Music while the game is paused. */
const HUSHED = 0.35;
/** Music and water while a friend talks. */
const YIELD = 0.3;
const FADE = 1.4;
const STALL_MS = 1500;
/** Under water the high notes are softened; in the air everything opens up. */
const UNDER_HZ = 5200;
const OPEN_HZ = 19000;
const MUFFLED_HZ = 700;
/** Browsers allow audio only after one of these, and Safari not after all of them. */
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;

export interface PlayOptions { readonly pitch?: number; readonly gain?: number; readonly delay?: number; readonly muffled?: boolean }
interface Loop { readonly id: TrackId; readonly level: GainNode; readonly source: AudioBufferSourceNode }
interface Desk { readonly ctx: AudioContext; readonly master: GainNode; readonly music: GainNode; readonly tone: BiquadFilterNode; readonly water: GainNode; readonly air: GainNode }

let desk: Desk | undefined;
let on = soundIsOn(readSetting());
let above = false;
let hushed = false;
let yielding = false;
let wanted: TrackId = 'open';
let playing: Loop | undefined;
const effects = new Map<string, AudioBuffer>();
const last = new Map<SfxId, number>();

function readSetting(): string | null | undefined {
  try {
    return browserStore()?.getItem(SOUND_KEY);
  } catch {
    return undefined;
  }
}
const warn = (err: unknown): void => console.warn('[inkfish2] sound', err);

function decode(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  return ctx.decodeAudioData(bytes.buffer);
}
async function loadLoop(ctx: AudioContext, id: LoopId): Promise<AudioBuffer> {
  return decode(ctx, await LOOPS[`./music/${id}.mp3`]!());
}
function startLoop(ctx: AudioContext, buffer: AudioBuffer, out: AudioNode): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.loopStart = PAD;
  source.loopEnd = buffer.duration - PAD;
  source.connect(out);
  source.start(0, PAD);
  return source;
}
/** Moves a value there softly. */
const ease = (d: Desk, p: AudioParam, to: number, time = 0.25): void => void p.setTargetAtTime(to, d.ctx.currentTime, time);

function mix(): void {
  if (!desk) return;
  ease(desk, desk.master.gain, on ? MASTER : 0, 0.03);
  ease(desk, desk.music.gain, MUSIC * Math.min(hushed ? HUSHED : 1, yielding ? YIELD : 1));
  ease(desk, desk.tone.frequency, above ? OPEN_HZ : UNDER_HZ, 0.12);
  ease(desk, desk.water.gain, hushed || above ? 0 : BED * (yielding ? YIELD : 1), 0.12);
  ease(desk, desk.air.gain, !hushed && above ? BED * 1.3 * (yielding ? YIELD : 1) : 0, 0.12);
}

function switchTrack(d: Desk): void {
  const id = wanted;
  if (playing?.id === id) return;
  loadLoop(d.ctx, id).then((buffer) => {
    if (desk !== d || wanted !== id || playing?.id === id) return;
    const t = d.ctx.currentTime;
    const old = playing;
    if (old) {
      old.level.gain.cancelScheduledValues(t);
      old.level.gain.setTargetAtTime(0, t, FADE / 4);
      old.source.stop(t + FADE * 1.5);
      old.source.onended = () => old.level.disconnect();
    }
    const level = d.ctx.createGain();
    level.gain.setValueAtTime(0, t);
    level.gain.linearRampToValueAtTime(1, t + FADE);
    level.connect(d.music);
    playing = { id, level, source: startLoop(d.ctx, buffer, level) };
  }).catch(warn);
}

function open(): Desk {
  const ctx = new AudioContext();
  const gain = (to: AudioNode, value: number): GainNode => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  // Keeps many sounds at once from distorting.
  const limit = ctx.createDynamicsCompressor();
  limit.connect(ctx.destination);
  const master = gain(limit, 0);
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = UNDER_HZ;
  tone.connect(master);
  return { ctx, master, tone, music: gain(tone, MUSIC), water: gain(master, 0), air: gain(master, 0) };
}

/** All effects are there. They outlive the desk they were made on. */
let loaded = false;
/** What the clock of the audio said at the last touch. */
let mark: { readonly at: number; readonly time: number } | undefined;
/** Safari can go silent while it says all is well, most of all when a call or a microphone starts. Then the clock of the audio stands still. */
function stalled({ ctx }: Desk): boolean {
  const now = { at: performance.now(), time: ctx.currentTime };
  const was = ctx.state === 'running' ? mark : undefined;
  if (!was || now.at - was.at > STALL_MS) mark = ctx.state === 'running' ? now : undefined;
  return was !== undefined && now.at - was.at > STALL_MS && now.time - was.time < STALL_MS / 10_000;
}
/** Starts the audio on the player's first touch, click or key. */
function unlock(): void {
  if (document.hidden) return;
  if (desk && (desk.ctx.state === 'closed' || stalled(desk))) {
    desk.ctx.close().catch(() => undefined);
    desk = playing = mark = undefined;
    last.clear();
  }
  if (desk) {
    if (desk.ctx.state !== 'running') desk.ctx.resume().catch(warn);
    return;
  }
  try {
    const d = (desk = open());
    d.ctx.resume().catch(warn);
    if (!loaded) import('./effects').then(({ EFFECTS }) => Promise.all(Object.entries(EFFECTS).map(async ([id, url]) => effects.set(id, await decode(d.ctx, url))))).then(() => void (loaded = true)).catch(warn);
    for (const id of ['water', 'air'] as const) loadLoop(d.ctx, id).then((b) => desk === d && startLoop(d.ctx, b, d[id])).catch(warn);
    switchTrack(d);
    mix();
  } catch (err) {
    // No audio on this device: the game plays on in silence.
    warn(err);
  }
}

/** The game's one sound desk. Everything here is safe to call before audio is allowed, and does nothing then. */
export const sound = {
  /** Waits for the player's first touch. Returns what ends all sound. */
  listen(): () => void {
    const hidden = (): void => {
      mark = undefined;
      if (desk) (document.hidden ? desk.ctx.suspend() : desk.ctx.resume()).catch(warn);
    };
    for (const g of GESTURES) window.addEventListener(g, unlock, { capture: true, passive: true });
    document.addEventListener('visibilitychange', hidden);
    return () => {
      for (const g of GESTURES) window.removeEventListener(g, unlock, { capture: true });
      document.removeEventListener('visibilitychange', hidden);
      desk?.ctx.close().catch(warn);
      desk = playing = mark = undefined;
      effects.clear();
      loaded = false;
      last.clear();
    };
  },
  /** The setting may lie in another storage than when the page loaded. */
  reread(): void {
    on = soundIsOn(readSetting());
    mix();
  },
  get on(): boolean {
    return on;
  },
  toggle(): boolean {
    on = !on;
    mix();
    try {
      browserStore()?.setItem(SOUND_KEY, on ? 'on' : 'off');
    } catch (err) {
      warn(err);
    }
    return on;
  },
  play(id: SfxId, { pitch = 1, gain = 1, delay = 0, muffled = false }: PlayOptions = {}): void {
    const buffer = effects.get(id);
    if (!desk || !buffer || !on || desk.ctx.state !== 'running') return;
    const { ctx, master } = desk;
    const recipe = RECIPES[id];
    if (ctx.currentTime - (last.get(id) ?? -9) < recipe.gap) return;
    last.set(id, ctx.currentTime);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = pitch * (1 + (Math.random() * 2 - 1) * recipe.vary);
    const level = ctx.createGain();
    level.gain.value = recipe.gain * gain;
    level.connect(master);
    if (muffled) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = MUFFLED_HZ;
      source.connect(f).connect(level);
    } else source.connect(level);
    source.onended = () => level.disconnect();
    source.start(ctx.currentTime + delay);
  },
  track(id: TrackId): void {
    if (wanted === id) return;
    wanted = id;
    if (desk) switchTrack(desk);
  },
  /** True while the fish is out of the water. */
  surface(out: boolean): void {
    if (above === out) return;
    above = out;
    mix();
  },
  get above(): boolean {
    return above;
  },
  /** Quieter behind a menu. */
  hush(quiet: boolean): void {
    if (hushed === quiet) return;
    hushed = quiet;
    mix();
  },
  /** Makes room for a voice. */
  yield(quiet: boolean): void {
    if (yielding === quiet) return;
    yielding = quiet;
    mix();
  },
  /** For the bots in dev/. */
  state: () => ({ on, above, hushed, wanted, playing: playing?.id, effects: effects.size, ctx: desk?.ctx.state, desk }),
};
