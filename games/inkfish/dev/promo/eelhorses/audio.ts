import { ambience, foldLoop, offlineMix, rotatedWav } from '../audioKit';
import { SOUNDS } from './script';
import { endOf, FOR_AT, IN_AT, LOOP_S, SO_AT, TWO_AT } from './story';

/**
 * The short's soundtrack: the narrator (voice.mp3, starting with the loop),
 * the game's effects quiet under it, one set a mood (script.ts lists them),
 * and a low hum. The voice's last words ("it really was") end 0.3 s before
 * the loop point, and the loop's first line finishes the sentence.
 */
const TAIL_S = 2;
const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const HUM_GAIN = 0.4;
/** The voice goes straight to the output; brought down so the whole mix, lifted by OUT_GAIN, peaks around -4 dB. */
export const VOICE_GAIN = 0.72;
const OUT_GAIN = 1.12;
/**
 * Lines brought nearer the take's level (-22.9 LUFS), in dB over VOICE_GAIN:
 * the nervous 1800 line measures -26.2, the sad "Two horses drowned." -29.6,
 * the sarcastic tall tale -24.3 and the closing "So yes, it really was" -24.5.
 */
export const LEVELS: readonly { readonly from: number; readonly to: number; readonly db: number }[] = [
  { from: IN_AT, to: endOf('pool.'), db: 1.5 },
  { from: TWO_AT, to: endOf('drowned.'), db: 4 },
  { from: FOR_AT, to: endOf('tale.'), db: 1 },
  { from: SO_AT, to: endOf('was'), db: 1.5 },
];

export async function renderEelHorsesAudio(start = 0): Promise<Blob> {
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
    level.gain.setValueAtTime(VOICE_GAIN, l.from - 0.14);
    level.gain.linearRampToValueAtTime(g, l.from - 0.04);
    level.gain.setValueAtTime(g, l.to + 0.04);
    level.gain.linearRampToValueAtTime(VOICE_GAIN, Math.min(LOOP_S, l.to + 0.16));
  }
  voice.connect(level).connect(ctx.destination);
  voice.start(0);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const hum = ambience(loop[0]!.length, 5);
  return rotatedWav(loop.map((ch, c) => ch.map((v, i) => OUT_GAIN * (v + HUM_GAIN * hum[c]![i]!))), LOOP_S, start);
}
