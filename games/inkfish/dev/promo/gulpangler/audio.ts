import { ambience, foldLoop, offlineMix, rotatedWav } from '../audioKit';
import { SOUNDS } from './sounds';
import { LOOP_S } from './story';

/** The short's soundtrack from the game's own effects (sounds.ts lists the cues), over a faint hum, looping like the picture. */
const TAIL_S = 1.5;
/** Master gain: the mix peaks around -4 dB, like the other shorts (gulplobster/'s 2.26 peaked at -5 dB here). */
const OUT_GAIN = 2.55;

export async function renderGulpAnglerAudio(start = 0): Promise<Blob> {
  const { ctx, play } = offlineMix(LOOP_S + TAIL_S, OUT_GAIN);
  for (const cue of SOUNDS) play(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const hum = ambience(loop[0]!.length, 4);
  return rotatedWav(loop.map((ch, c) => ch.map((v, i) => v + hum[c]![i]!)), LOOP_S, start);
}
