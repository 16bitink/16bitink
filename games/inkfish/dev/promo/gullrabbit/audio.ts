import { ambience, foldLoop, offlineMix, rotatedWav } from '../audioKit';
import { SOUNDS } from './script';
import { AT, CUTS, LOOP_S } from './story';

/**
 * The short's soundtrack: the narrator (voice.mp3, starting with the loop),
 * the game's effects quiet under it, one set a mood (script.ts lists them),
 * and a soft breath of sea air. The voice's last word ("because") runs up to
 * the loop point, so the loop finishes its sentence.
 *
 * Two lines came out quieter than the take (-22.8 LUFS): "Great black-backed
 * gulls hunt rabbits there." at -26.8 and the nervous "So the next time a
 * gull stares at you…" at -24.9; LIFTS raises them back towards the rest.
 */
const TAIL_S = 2;
const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const AIR_GAIN = 0.25;
/** The voice goes straight to the output; brought down so the whole mix, lifted by OUT_GAIN, peaks around -4 dB. */
const VOICE_GAIN = 0.7;
const OUT_GAIN = 1.2;
/** Voice lines lifted by a factor, from .. to (seconds in voice.mp3). */
export const LIFTS: readonly { readonly from: number; readonly to: number; readonly gain: number }[] = [
  { from: CUTS.rabbits - 0.02, to: AT.so - 0.15, gain: 1.4 },
  { from: AT.so - 0.08, to: AT.just - 0.12, gain: 1.15 },
];

export async function renderGullRabbitAudio(start = 0): Promise<Blob> {
  const { ctx, play } = offlineMix(LOOP_S + TAIL_S, 3);
  for (const cue of SOUNDS) play(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
  const response = await fetch(VOICE_URL);
  if (!response.ok) throw new Error(`voice.mp3: ${response.status}`);
  const voice = ctx.createBufferSource();
  voice.buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  const level = ctx.createGain();
  level.gain.setValueAtTime(VOICE_GAIN, 0);
  for (const lift of LIFTS) {
    level.gain.setValueAtTime(VOICE_GAIN, Math.max(0, lift.from - 0.03));
    level.gain.linearRampToValueAtTime(VOICE_GAIN * lift.gain, lift.from);
    level.gain.setValueAtTime(VOICE_GAIN * lift.gain, lift.to - 0.03);
    level.gain.linearRampToValueAtTime(VOICE_GAIN, lift.to);
  }
  voice.connect(level).connect(ctx.destination);
  voice.start(0);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const air = ambience(loop[0]!.length, 3);
  return rotatedWav(loop.map((ch, c) => ch.map((v, i) => OUT_GAIN * (v + AIR_GAIN * air[c]![i]!))), LOOP_S, start);
}
