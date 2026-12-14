import { ambience, foldLoop, offlineMix, rotatedWav } from '../audioKit';
import { SOUNDS } from './script';
import { LOOP_S } from './story';

/**
 * The short's soundtrack: the narrator (voice.mp3, starting with the loop), the game's effects quiet under it
 * (script.ts lists them, one set per mood) and a low hum of river water. The voice's last words ("Turns out")
 * end just before the loop point, so the loop finishes the sentence.
 */
const TAIL_S = 2;
const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const HUM_GAIN = 0.42;
const VOICE_GAIN = 0.9;
/** The shouted "SNAP!" peaks ~3 dB over the rest of the take: ridden down 3 dB for it. [time s, × VOICE_GAIN] */
const VOICE_RIDE: readonly (readonly [number, number])[] = [[0, 1], [11.95, 1], [12.03, 0.7], [12.45, 0.7], [12.6, 1], [LOOP_S + TAIL_S, 1]];
/** The whole mix, set so the recorded video peaks around -4 dB. */
export const OUT_GAIN = 1.1;

export async function renderSnapperAudio(start = 0): Promise<Blob> {
  const { ctx, play } = offlineMix(LOOP_S + TAIL_S, 3);
  for (const cue of SOUNDS) play(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
  const response = await fetch(VOICE_URL);
  if (!response.ok) throw new Error(`voice.mp3: ${response.status}`);
  const voice = ctx.createBufferSource();
  voice.buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  // Straight to the output (through its own gain): the effects' master gain is for their quiet synth levels.
  const level = ctx.createGain();
  level.gain.setValueAtTime(VOICE_GAIN, 0);
  for (const [at, k] of VOICE_RIDE) level.gain.linearRampToValueAtTime(VOICE_GAIN * k, at);
  voice.connect(level).connect(ctx.destination);
  voice.start(0);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const hum = ambience(loop[0]!.length, 3);
  return rotatedWav(loop.map((ch, c) => ch.map((v, i) => OUT_GAIN * (v + HUM_GAIN * hum[c]![i]!))), LOOP_S, start);
}
