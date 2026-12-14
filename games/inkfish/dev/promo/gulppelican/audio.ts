import { ambience, foldLoop, offlineMix, rotatedWav } from '../audioKit';
import { SOUNDS } from './sounds';
import { LOOP_S } from './story';

/** The short's soundtrack from the game's own effects (sounds.ts lists the cues), over a faint sea hum, looping like the picture. */
const TAIL_S = 1.5;
/** Master gain: the mix peaks around -4 dB, like the other shorts (gulplobster/ has the same). */
const OUT_GAIN = 2.66;

export async function renderGulpPelicanAudio(start = 0): Promise<Blob> {
  const { ctx, play } = offlineMix(LOOP_S + TAIL_S, OUT_GAIN);
  for (const cue of SOUNDS) play(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const hum = ambience(loop[0]!.length, 4);
  return rotatedWav(loop.map((ch, c) => ch.map((v, i) => v + hum[c]![i]!)), LOOP_S, start);
}
