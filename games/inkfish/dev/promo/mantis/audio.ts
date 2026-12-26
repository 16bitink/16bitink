import { ambience, foldLoop, offlineMix, RATE, rotatedWav } from '../audioKit';
import { limitLoop } from './limiter';
import { SOUNDS } from './script';
import { LOOP_S } from './story';

/**
 * The short's soundtrack: the narrator (voice.mp3, starting with the loop),
 * the game's effects quiet under it (script.ts lists them), and a soft breath
 * of water. The voice's last word ("because") ends 0.3 s before the loop
 * point, and the loop's first line finishes the sentence.
 */
const TAIL_S = 2;
const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const AIR_GAIN = 0.3;
/** The voice goes straight to the output, over the effects' quiet synth levels. */
const VOICE_GAIN = 0.68;
/** The master: about -17 LUFS, no peak over the ceiling (the AAC encode adds a little to it). */
const MASTER = { gain: 2.12, ceiling: 0.79, windowS: 0.006 } as const;

export async function renderMantisAudio(start = 0): Promise<Blob> {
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
  const mix = loop.map((ch, c) => ch.map((v, i) => v + AIR_GAIN * air[c]![i]!));
  return rotatedWav(limitLoop(mix, MASTER.gain, MASTER.ceiling, Math.round(MASTER.windowS * RATE)), LOOP_S, start);
}
