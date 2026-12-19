import { ambience, offlineMix, wavOf } from '../../audioKit';
import { EXTRA, type Extra } from '../../swallowyou/audio';
import { CUES } from '../audio';
import { T } from '../timeline';
import { C, cutAt, reaches, VIDEO_S } from './timeline';

/**
 * The cut's soundtrack: #12's cues (audio.ts) moved onto the cut's clock,
 * only those whose beat the cut says (the twelve dings of the open become
 * six, on "Six real hunts"), under the cut's narration (cut5/voice.mp3) and
 * the same room hum.
 */

type Cue = (typeof CUES)[number];

const isOpenDing = (c: Cue): boolean => c.id === 'ding' && c.t >= T.twelve0 - 0.01 && c.t < T.twelve0 + 12 * 0.12;

/** Every cue the cut keeps, at its time in the cut. */
export const CUES_5: readonly Cue[] = [
  ...CUES.filter((c) => !isOpenDing(c) && reaches(c.t)).flatMap((c) => cutAt(c.t).slice(0, 1).map((t): Cue => ({ ...c, t }))),
  ...Array.from({ length: 6 }, (_, k): Cue => ({ id: 'ding', t: C.six + k * 0.12, pitch: 0.8, gain: 0.05, pan: (k % 2) - 0.5 })),
].sort((a, b) => a.t - b.t);

const isExtra = (id: Cue['id']): id is Extra => id in EXTRA;

const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const MASTER = 3;
const VOICE_GAIN = 0.8;

export async function renderOrcahunt5Audio(start = 0): Promise<Blob> {
  if (start !== 0) throw new Error('The long-form soundtrack starts at 0: it doesn’t loop');
  const { ctx, master, play } = offlineMix(VIDEO_S, MASTER);
  for (const c of CUES_5) {
    if (c.t < 0 || c.t >= VIDEO_S) continue;
    if (!isExtra(c.id)) {
      play(c.id, c.t, c.pitch, c.gain, c.pan);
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
  if (!response.ok) throw new Error(`cut5/voice.mp3: ${response.status}`);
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
