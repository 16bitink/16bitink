import { addVoice, foldLoop, offlineMix, rotatedWav, surf, RATE } from '../audioKit';
import { SOUNDS } from './script';
import { LOOP_S } from './words';

/**
 * The narrator (voice.mp3, starting with the loop) on top, InkSnake's own
 * effects and a faint wash of leaves quiet under him, folded into a loop and
 * set to peak at −3 dB. `&bed` leaves the voice out, to measure the bed.
 */
const TAIL_S = 2;
const SFX_GAIN = 0.9;
const LEAVES = 0.1;
const PEAK = 10 ** (-3 / 20);
const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;

export async function renderSnakeCaterpillarAudio(start = 0): Promise<Blob> {
  const { ctx, play } = offlineMix(LOOP_S + TAIL_S, SFX_GAIN);
  for (const c of SOUNDS) play(c.id, c.t, c.pitch, c.gain, c.pan);
  const bedOnly = new URLSearchParams(location.search).has('bed');
  if (!bedOnly) await addVoice(ctx, VOICE_URL);
  const leaves = surf(Math.round(LOOP_S * RATE), 5);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S).map((ch, c) => ch.map((v, i) => v + leaves[c]![i]! * LEAVES));
  const peak = loop.reduce((m, ch) => ch.reduce((k, v) => Math.max(k, Math.abs(v)), m), 0);
  if (peak <= 0) throw new Error('snakecaterpillar: silent soundtrack');
  const scale = bedOnly ? 1 : PEAK / peak;
  return rotatedWav(loop.map((ch) => ch.map((v) => v * scale)), LOOP_S, start);
}
