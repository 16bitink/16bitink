import { ambience, foldLoop, offlineMix, rotatedWav } from '../audioKit';
import { SOUNDS } from './script';
import { LOOP_S } from './story';

const TAIL_S = 2;
const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const AIR_GAIN = 0.3;
/** The voice goes straight to the output; voice.mp3 is already compressed and limited, and the whole mix lifted by OUT_GAIN lands near -17 LUFS. */
export const VOICE_GAIN = 0.53;
export const OUT_GAIN = 1.31;

export async function renderBubbleNetAudio(start = 0): Promise<Blob> {
  const { ctx, play } = offlineMix(LOOP_S + TAIL_S, 3);
  for (const cue of SOUNDS) play(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
  const response = await fetch(VOICE_URL);
  if (!response.ok) throw new Error(`voice.mp3: ${response.status}`);
  const voice = ctx.createBufferSource();
  voice.buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  const level = ctx.createGain();
  level.gain.value = VOICE_GAIN;
  voice.connect(level).connect(ctx.destination);
  voice.start(0);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const air = ambience(loop[0]!.length, 3);
  return rotatedWav(loop.map((ch, c) => ch.map((v, i) => OUT_GAIN * (v + AIR_GAIN * air[c]![i]!))), LOOP_S, start);
}
