import type { SfxId } from '../../../src/audio/recipes';
import { ambience, offlineMix, wavOf } from '../audioKit';
import { EXTRA, type Extra } from '../swallowyou/audio';
import { CUES } from './cues';
import { VIDEO_S } from './timeline';

/**
 * The soundtrack (orcahunt's): the narrator straight through; under him,
 * quiet: a power-up on every LEVEL UP!, a thump on every stamp, a whoosh on
 * every card, splashes and blows at the surface, a chime when something
 * unlocks and when the crown lands, and the sea's hum as the bed (cues.ts).
 */

export interface Cue {
  readonly id: SfxId | Extra;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan?: number;
}

const isExtra = (id: Cue['id']): id is Extra => id in EXTRA;

const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const MASTER = 3;
const VOICE_GAIN = 0.8;

export async function renderOrcapodAudio(start = 0): Promise<Blob> {
  if (start !== 0) throw new Error('The long-form soundtrack starts at 0: it doesn’t loop');
  const { ctx, master, play } = offlineMix(VIDEO_S, MASTER);
  for (const c of CUES) {
    if (c.t < 0 || c.t >= VIDEO_S) continue;
    if (!isExtra(c.id)) {
      play(c.id, c.t, c.pitch, c.gain, c.pan ?? 0);
      continue;
    }
    const level = ctx.createGain();
    level.gain.value = c.gain;
    const pan = ctx.createStereoPanner();
    pan.pan.value = c.pan ?? 0;
    level.connect(pan).connect(master);
    EXTRA[c.id](ctx, level, c.t, c.pitch);
  }
  const response = await fetch(VOICE_URL);
  if (!response.ok) throw new Error(`voice.mp3: ${response.status}`);
  const voice = ctx.createBufferSource();
  voice.buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  const gain = ctx.createGain();
  gain.gain.value = VOICE_GAIN;
  voice.connect(gain).connect(ctx.destination);
  voice.start(0);
  const mix = await ctx.startRendering();
  const frames = mix.length;
  const hum = ambience(frames, Math.round(VIDEO_S / 12));
  const channels = [0, 1].map((c) => {
    const out = mix.getChannelData(c).slice();
    const h = hum[c]!;
    for (let i = 0; i < frames; i++) out[i] = out[i]! + 0.1 * h[i]!;
    return out;
  });
  return wavOf(channels);
}
