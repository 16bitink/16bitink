/**
 * Mixes the voices of a room on the host's device. Every friend sends one voice to the host and gets one back: all the others
 * together, never their own. So friends need no connection to each other, and do not learn each other's address.
 */
import { makeEar } from '../party/talk';
import { closeDesk, wakeDesk } from './desk';
import { onGesture } from './gesture';

/** Somebody in the room. */
export interface Mouth {
  readonly id: number;
  /** Their voice, once there is one. */
  readonly voice: MediaStream | undefined;
  /** Where to send what they hear. Absent for the host, who hears it here. */
  readonly speak?: (track: MediaStreamTrack | null) => void;
}
export interface Mixer {
  /** Brings the mix up to date. Returns who is talking. Call a few times a second. */
  tune(mouths: readonly Mouth[], hears: (listener: number, speaker: number) => boolean, now: number): number[];
  /** How loud the host wants to hear the others, 0 to 1. */
  listen(level: number): void;
  close(): void;
}

interface Channel { readonly voice: MediaStream; readonly source: MediaStreamAudioSourceNode; readonly meter: AnalyserNode; readonly ear: ReturnType<typeof makeEar>; readonly player: HTMLAudioElement; readonly to: Map<number, GainNode> }
interface Listener { readonly mix: AudioNode; readonly track: MediaStreamTrack | undefined }
const WINDOW = 1024;
/** Seconds a voice takes to come or go, so it does not click. */
const SOFT = 0.03;

export function makeMixer(desk: AudioContext | undefined): Mixer {
  let here: GainNode | undefined;
  if (desk) {
    // Six voices at once must not distort.
    const limit = desk.createDynamicsCompressor();
    limit.connect(desk.destination);
    here = desk.createGain();
    here.connect(limit);
  }
  const channels = new Map<number, Channel>();
  const listeners = new Map<number, Listener>();
  /** Voices this browser could not take in. Not tried again. */
  const broken = new WeakSet<MediaStream>();
  const samples = new Float32Array(WINDOW);
  const stop = onGesture(() => wakeDesk(desk));

  function silence(id: number): void {
    const c = channels.get(id);
    if (!c) return;
    c.source.disconnect();
    c.to.forEach((g) => g.disconnect());
    c.player.srcObject = null;
    channels.delete(id);
  }
  function channelOf(desk: AudioContext, id: number, voice: MediaStream): Channel {
    const had = channels.get(id);
    if (had?.voice === voice) return had;
    silence(id);
    const source = desk.createMediaStreamSource(voice);
    const meter = desk.createAnalyser();
    meter.fftSize = WINDOW;
    source.connect(meter);
    // Chrome lets a voice from a connection into the mix only while something plays it, even without sound.
    const player = new Audio();
    player.muted = true;
    player.srcObject = voice;
    player.play().catch(() => undefined);
    const made = { voice, source, meter, ear: makeEar(), player, to: new Map<number, GainNode>() };
    channels.set(id, made);
    return made;
  }
  function listenerOf(desk: AudioContext, m: Mouth): Listener {
    const had = listeners.get(m.id);
    if (had) return had;
    const out = m.speak ? desk.createMediaStreamDestination() : undefined;
    const made = { mix: out ?? here!, track: out?.stream.getAudioTracks()[0] };
    listeners.set(m.id, made);
    return made;
  }
  function loudness({ meter }: Channel): number {
    meter.getFloatTimeDomainData(samples);
    return Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / WINDOW);
  }
  function forget(ids: ReadonlySet<number>): void {
    for (const id of [...channels.keys()]) if (!ids.has(id)) silence(id);
    for (const [id, l] of [...listeners]) {
      if (ids.has(id)) continue;
      l.track?.stop();
      channels.forEach((c) => {
        c.to.get(id)?.disconnect();
        c.to.delete(id);
      });
      listeners.delete(id);
    }
  }

  return {
    tune(mouths, hears, now) {
      if (!desk) return [];
      forget(new Set(mouths.map((m) => m.id)));
      const heard = new Set<number>();
      for (const speaker of mouths) {
        // Nothing is opened before the first microphone goes on.
        const wanted = speaker.voice !== undefined && mouths.some((m) => hears(m.id, speaker.id));
        if (!wanted && !channels.has(speaker.id)) continue;
        if (!speaker.voice || broken.has(speaker.voice)) {
          silence(speaker.id);
          continue;
        }
        let channel: Channel;
        try {
          channel = channelOf(desk, speaker.id, speaker.voice);
        } catch (err) {
          // One voice less, and the room goes on.
          console.warn('[inkfish2] a voice cannot be heard', err);
          broken.add(speaker.voice);
          continue;
        }
        for (const m of mouths) {
          const on = hears(m.id, speaker.id);
          let gate = channel.to.get(m.id);
          if (on) heard.add(m.id);
          if (!gate) {
            if (!on) continue;
            gate = desk.createGain();
            gate.gain.value = 0;
            channel.source.connect(gate).connect(listenerOf(desk, m).mix);
            channel.to.set(m.id, gate);
          }
          gate.gain.setTargetAtTime(on ? 1 : 0, desk.currentTime, SOFT);
        }
      }
      for (const m of mouths) m.speak?.(heard.has(m.id) ? (listeners.get(m.id)?.track ?? null) : null);
      return [...channels].flatMap(([id, c]) => (c.ear.talks(loudness(c), now) ? [id] : []));
    },
    listen(level) {
      if (desk) here!.gain.setTargetAtTime(level, desk.currentTime, SOFT);
    },
    close() {
      stop();
      forget(new Set());
      closeDesk(desk);
    },
  };
}
