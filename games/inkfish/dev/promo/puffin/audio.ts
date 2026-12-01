import { ambience, foldLoop, offlineMix, rotatedWav } from '../audioKit';
import { SOUNDS } from './script';
import { endOf, LOOP_S, said } from './story';

/**
 * The short's soundtrack: the narrator (voice.mp3, starting with the loop),
 * the game's effects quiet under it, one set a mood (script.ts lists them),
 * and a soft breath of sea wind. The voice's last words ("this puffin
 * carried") end 0.3 s before the loop point, and the loop's first line
 * finishes the sentence.
 */
const TAIL_S = 2;
const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const AIR_GAIN = 0.3;
/** The voice goes straight to the output; brought down so the whole mix, lifted by OUT_GAIN, peaks around -4 dB. */
export const VOICE_GAIN = 0.68;
const OUT_GAIN = 1.17;
/**
 * Lines brought nearer the take's level (dB over VOICE_GAIN). The whole take
 * measures -23.4 LUFS; "A puffin usually carries about ten." measures -26.6
 * and "It pins each fish … in its mouth," -26.7 (ebur128 on voice.mp3), so
 * both get a lift; "Meanwhile, this puffin carried" (-25.1) a little.
 */
export const LEVELS: readonly { readonly from: number; readonly to: number; readonly db: number }[] = [
  { from: said('A'), to: endOf('10.'), db: 2 },
  { from: said('It'), to: endOf('mouth,'), db: 2 },
  { from: said('Meanwhile,'), to: endOf('carried'), db: 1 },
];

export async function renderPuffinAudio(start = 0): Promise<Blob> {
  const { ctx, play } = offlineMix(LOOP_S + TAIL_S, 3);
  for (const cue of SOUNDS) play(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
  const response = await fetch(VOICE_URL);
  if (!response.ok) throw new Error(`voice.mp3: ${response.status}`);
  const voice = ctx.createBufferSource();
  voice.buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  const level = ctx.createGain();
  level.gain.setValueAtTime(VOICE_GAIN, 0);
  for (const l of LEVELS) {
    const g = VOICE_GAIN * 10 ** (l.db / 20);
    level.gain.setValueAtTime(VOICE_GAIN, Math.max(0, l.from - 0.14));
    level.gain.linearRampToValueAtTime(g, Math.max(0.01, l.from - 0.04));
    level.gain.setValueAtTime(g, l.to + 0.04);
    level.gain.linearRampToValueAtTime(VOICE_GAIN, Math.min(LOOP_S, l.to + 0.16));
  }
  voice.connect(level).connect(ctx.destination);
  voice.start(0);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const air = ambience(loop[0]!.length, 3);
  return rotatedWav(loop.map((ch, c) => ch.map((v, i) => OUT_GAIN * (v + AIR_GAIN * air[c]![i]!))), LOOP_S, start);
}
