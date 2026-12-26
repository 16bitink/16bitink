/** The game's own sounds and music, mixed offline into a loop. */
import { EFFECTS } from '../../src/audio/effects';
import type { SfxId, TrackId } from '../../src/logic/soundbook';

export const RATE = 48000;
const MUSIC = import.meta.glob<string>('../../src/audio/music/*.mp3', { query: '?url', import: 'default' });
/** The end of a bed is blended into its start over this long. */
const SEAM_S = 1.2;
/** What rings on past the end of the loop is added to its start. */
const TAIL_S = 5;

export interface Cue { readonly id: SfxId; readonly at: number; readonly gain: number; readonly pitch?: number; readonly pan?: number }
export interface Bed { readonly track: TrackId | 'water' | 'air'; /** Where in the music it begins. */ readonly from: number; /** Loudness at a loop time. */ readonly gain: (t: number) => number }

const fetched = async (ctx: BaseAudioContext, url: string): Promise<AudioBuffer> => ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());

async function effects(loop: number, cues: readonly Cue[]): Promise<Float32Array[]> {
  const ctx = new OfflineAudioContext(2, Math.round((loop + TAIL_S) * RATE), RATE);
  const buffers = new Map(await Promise.all([...new Set(cues.map((c) => c.id))].map(async (id) => {
    const url = Object.entries(EFFECTS).find(([name]) => name === id)?.[1];
    if (!url) throw new Error(`No sound called ${id}`);
    return [id, await fetched(ctx, url)] as const;
  })));
  for (const { id, at, gain, pitch = 1, pan = 0 } of cues) {
    const source = new AudioBufferSourceNode(ctx, { buffer: buffers.get(id)!, playbackRate: pitch });
    source.connect(new GainNode(ctx, { gain })).connect(new StereoPannerNode(ctx, { pan })).connect(ctx.destination);
    source.start(at);
  }
  const mix = await ctx.startRendering();
  const frames = Math.round(loop * RATE);
  return [0, 1].map((c) => {
    const all = mix.getChannelData(c);
    return Float32Array.from({ length: frames }, (_, i) => all[i]! + (all[i + frames] ?? 0));
  });
}

async function bed(loop: number, { track, from, gain }: Bed): Promise<Float32Array[]> {
  const load = MUSIC[`../../src/audio/music/${track}.mp3`];
  if (!load) throw new Error(`No music called ${track}`);
  const music = await fetched(new OfflineAudioContext(2, 1, RATE), await load());
  const [start, frames, seam] = [from, loop, SEAM_S].map((s) => Math.round(s * RATE)) as [number, number, number];
  return [0, 1].map((c) => {
    const all = music.getChannelData(Math.min(c, music.numberOfChannels - 1));
    const at = (i: number): number => all[(start + i) % all.length]!;
    return Float32Array.from({ length: frames }, (_, i) => {
      const k = Math.min(1, i / seam);
      const v = k < 1 ? at(i) * Math.sqrt(k) + at(i + frames) * Math.sqrt(1 - k) : at(i);
      return v * gain(i / RATE);
    });
  });
}

/** How hard the mix is pushed into the soft limiter: the bites stay the loudest, the rest comes up to a phone's level. */
const DRIVE = 2.4;
/** Mixes everything and sets the loudest moment to `peak` (0 to 1), rounding off what would clip. */
export async function soundtrack(loop: number, cues: readonly Cue[], beds: readonly Bed[], peak: number): Promise<Blob> {
  const parts = await Promise.all([effects(loop, cues), ...beds.map((b) => bed(loop, b))]);
  const mix = [0, 1].map((c) => parts[0]![c]!.map((_, i) => Math.tanh(DRIVE * parts.reduce((sum, p) => sum + p[c]![i]!, 0))));
  const top = mix.reduce((m, ch) => ch.reduce((a, v) => Math.max(a, Math.abs(v)), m), 0.001);
  return wav(mix.map((ch) => ch.map((v) => (v / top) * peak)));
}

/** 16-bit WAV. */
function wav(channels: readonly Float32Array[]): Blob {
  const frames = channels[0]!.length;
  const size = frames * channels.length * 2;
  const v = new DataView(new ArrayBuffer(44 + size));
  const text = (at: number, s: string): void => [...s].forEach((ch, i) => v.setUint8(at + i, ch.charCodeAt(0)));
  text(0, 'RIFF');
  v.setUint32(4, 36 + size, true);
  text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, channels.length, true);
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * channels.length * 2, true);
  v.setUint16(32, channels.length * 2, true);
  v.setUint16(34, 16, true);
  text(36, 'data');
  v.setUint32(40, size, true);
  for (let i = 0; i < frames; i++) channels.forEach((ch, c) => v.setInt16(44 + (i * channels.length + c) * 2, Math.round(Math.max(-1, Math.min(1, ch[i]!)) * 32767), true));
  return new Blob([v.buffer], { type: 'audio/wav' });
}
