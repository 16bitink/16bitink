import { foldLoop, offlineMix, RATE, rotatedWav } from '../audioKit';
import { LOOP_S, SOUNDS, type SynthCue, SYNTHS } from './story';

/**
 * The soundtrack: the narrator (voice.mp3, starting with the loop) on top,
 * InkSnake's own effects quiet under him (story.ts SOUNDS), plus the two the
 * game hasn't got, synthesized here: the wind over the canopy and the whoosh
 * of a cut or a fast pass. Folded into a loop and set to peak at −4 dB. His
 * last word ("because") ends about 0.3 s before the loop point and the
 * loop's first line finishes the sentence. `&bed` leaves the voice out, to
 * measure the effects against it.
 */
const TAIL_S = 2;
const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const SFX_GAIN = 0.9;
const PEAK = 10 ** (-4 / 20);

function noise(ctx: OfflineAudioContext, seconds: number, seed: number): AudioBufferSourceNode {
  const frames = Math.max(1, Math.ceil(seconds * RATE));
  const buffer = ctx.createBuffer(1, frames, RATE);
  const data = buffer.getChannelData(0);
  let s = seed;
  for (let i = 0; i < frames; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    data[i] = s / 2 ** 31 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  return src;
}

function play(ctx: OfflineAudioContext, out: AudioNode, c: SynthCue, i: number): void {
  const src = noise(ctx, c.len, 5101 + i * 29);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = c.id === 'wind' ? 0.8 : 1.4;
  const g = ctx.createGain();
  if (c.id === 'wind') {
    f.frequency.setValueAtTime(420, c.t);
    f.frequency.linearRampToValueAtTime(900, c.t + c.len * 0.5);
    f.frequency.linearRampToValueAtTime(520, c.t + c.len);
    g.gain.setValueAtTime(0, c.t);
    g.gain.linearRampToValueAtTime(c.gain, c.t + c.len * 0.35);
    g.gain.linearRampToValueAtTime(0, c.t + c.len);
  } else {
    f.frequency.setValueAtTime(500, c.t);
    f.frequency.exponentialRampToValueAtTime(3200, c.t + c.len * 0.45);
    f.frequency.exponentialRampToValueAtTime(700, c.t + c.len);
    g.gain.setValueAtTime(0, c.t);
    g.gain.linearRampToValueAtTime(c.gain, c.t + c.len * 0.4);
    g.gain.linearRampToValueAtTime(0, c.t + c.len);
  }
  src.connect(f).connect(g).connect(out);
  src.start(c.t);
}

async function addVoice(ctx: OfflineAudioContext): Promise<void> {
  const response = await fetch(VOICE_URL);
  if (!response.ok) throw new Error(`${VOICE_URL}: ${response.status}`);
  const voice = ctx.createBufferSource();
  voice.buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  voice.connect(ctx.destination);
  voice.start(0);
}

export async function renderFlyingSnakeAudio(start = 0): Promise<Blob> {
  const { ctx, master, play: playSfx } = offlineMix(LOOP_S + TAIL_S, SFX_GAIN);
  for (const cue of SOUNDS) playSfx(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
  SYNTHS.forEach((c, i) => play(ctx, master, c, i));
  const bedOnly = new URLSearchParams(location.search).has('bed');
  if (!bedOnly) await addVoice(ctx);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const peak = Math.max(...loop.map((ch) => ch.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
  if (peak <= 0) throw new Error('flyingsnake: silent soundtrack');
  const scale = bedOnly ? 1 : PEAK / peak;
  return rotatedWav(loop.map((ch) => ch.map((v) => v * scale)), LOOP_S, start);
}
