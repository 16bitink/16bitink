import { foldLoop, offlineMix, RATE, rotatedWav } from '../audioKit';
import { window01 } from '../short';
import { SOUNDS } from './script';
import { CUTS, LOOP_S } from './story';

/**
 * The short's soundtrack: the narrator (voice.mp3, starting with the loop), the game's effects quiet under it,
 * one set a mood (script.ts lists them), and wind under the sky shots, stronger in the chase and dropping away
 * indoors (Franklin's study). The voice's last word ("but") ends just before the loop point, so the loop's
 * first line finishes its sentence.
 */
const TAIL_S = 2;
const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
/** The voice goes straight to the output; brought down so the whole mix, lifted by OUT_GAIN, peaks around -4 dB. */
const VOICE_GAIN = 0.72;
const OUT_GAIN = 1.07;
const WIND_GAIN = 0.1;

/** Wind: noise through a soft band-pass that gusts, built at the loop's length and run round twice so its end flows into its start. */
function wind(frames: number): Float32Array[] {
  return [0, 1].map((c) => {
    let seed = 7150 + c * 91;
    const white = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 2 ** 31 - 1;
    };
    const noise = Float32Array.from({ length: frames }, white);
    const out = new Float32Array(frames);
    let lo = 0;
    let lo2 = 0;
    let hi = 0;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < frames; i++) {
        lo += (noise[i]! - lo) * 0.06;
        lo2 += (lo - lo2) * 0.08;
        hi += (lo2 - hi) * 0.004;
        out[i] = lo2 - hi;
      }
    }
    const twoPi = (2 * Math.PI) / frames;
    return out.map((v, i) => {
      const t = i / RATE;
      const indoors = window01(t, CUTS.franklin - 0.1, CUTS.official + 0.1, 0.25) + window01(t, CUTS.palm - 0.1, LOOP_S - 0.35, 0.25);
      const chase = 1 + 0.6 * window01(t, CUTS.chase, CUTS.franklin, 0.3);
      const gust = 0.65 + 0.35 * Math.sin(i * twoPi * 5 + c) * Math.sin(i * twoPi * 3 + 1.3);
      return v * gust * chase * (1 - 0.85 * Math.min(1, indoors));
    });
  });
}

export async function renderEagleThiefAudio(start = 0): Promise<Blob> {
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
  const air = wind(loop[0]!.length);
  return rotatedWav(loop.map((ch, c) => ch.map((v, i) => OUT_GAIN * (v + WIND_GAIN * air[c]![i]!))), LOOP_S, start);
}
