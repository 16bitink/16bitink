import { addVoice, foldLoop, offlineMix, RATE, rotatedWav } from '../audioKit';
import { LOOP_S, SOUNDS, type SynthCue, SYNTHS } from './story';

/**
 * The soundtrack: the narrator (voice.mp3, starting with the loop) on top,
 * InkSnake's own effects quiet under him (story.ts SOUNDS: the lumps' bumps,
 * the balls' plops, the hen's clucks, the slither, four gulps, the win), plus
 * a few the game hasn't got, synthesized here (story.ts SYNTHS): birdsong
 * outside the coop, the tongue's hiss, the balls' twinkle, a worried
 * stomach gurgle and the vet's bright ding. Folded into a loop and set to
 * peak at −4 dB. His last words ("and got") end about 0.4 s before the loop
 * point and the loop's first line finishes the sentence.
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

/** One sine note with a quick attack and an exponential fade, from f0 gliding to f1. */
function tone(ctx: OfflineAudioContext, out: AudioNode, t: number, len: number, f0: number, f1: number, gain: number, type: OscillatorType = 'sine'): void {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + len);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
}

function play(ctx: OfflineAudioContext, out: AudioNode, c: SynthCue, i: number): void {
  if (c.id === 'chirp') {
    tone(ctx, out, c.t, c.len * 0.55, 4200, 5600, c.gain);
    tone(ctx, out, c.t + 0.06, c.len * 0.55, 5000, 3900, c.gain);
    return;
  }
  if (c.id === 'ding') {
    // A bright bell: a fundamental and two inharmonic partials, ringing out.
    for (const [f, g] of [[1568, 1], [3920, 0.4], [5270, 0.2]] as const) tone(ctx, out, c.t, c.len, f, f * 0.998, c.gain * g);
    return;
  }
  if (c.id === 'twinkle') {
    const notes = [2637, 3136, 3951, 4699];
    notes.forEach((f, k) => tone(ctx, out, c.t + (k * c.len) / 6, c.len * 0.45, f, f, c.gain * (1 - k * 0.15)));
    return;
  }
  if (c.id === 'gurgle') {
    // A low wobbling bubble: a sine sliding about under a quick tremolo.
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, c.t);
    o.frequency.linearRampToValueAtTime(90, c.t + c.len * 0.4);
    o.frequency.linearRampToValueAtTime(170, c.t + c.len * 0.7);
    o.frequency.linearRampToValueAtTime(80, c.t + c.len);
    const trem = ctx.createOscillator();
    trem.frequency.value = 16;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    const amp = ctx.createGain();
    amp.gain.value = 0.5;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, c.t);
    env.gain.linearRampToValueAtTime(c.gain, c.t + 0.05);
    env.gain.setValueAtTime(c.gain, c.t + c.len - 0.1);
    env.gain.linearRampToValueAtTime(0, c.t + c.len);
    trem.connect(depth).connect(amp.gain);
    o.connect(amp).connect(env).connect(out);
    o.start(c.t);
    o.stop(c.t + c.len);
    trem.start(c.t);
    trem.stop(c.t + c.len);
    return;
  }
  // The hiss: filtered noise.
  const src = noise(ctx, c.len, 5309 + i * 17);
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 5200;
  const g = ctx.createGain();
  g.gain.setValueAtTime(c.gain, c.t);
  g.gain.exponentialRampToValueAtTime(0.0001, c.t + c.len);
  src.connect(f).connect(g).connect(out);
  src.start(c.t);
}

export async function renderGolfBallsAudio(start = 0): Promise<Blob> {
  const { ctx, master, play: playSfx } = offlineMix(LOOP_S + TAIL_S, SFX_GAIN);
  for (const cue of SOUNDS) playSfx(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
  SYNTHS.forEach((c, i) => play(ctx, master, c, i));
  await addVoice(ctx, VOICE_URL);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const peak = Math.max(...loop.map((ch) => ch.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
  if (peak <= 0) throw new Error('golfballs: silent soundtrack');
  return rotatedWav(loop.map((ch) => ch.map((v) => (v * PEAK) / peak)), LOOP_S, start);
}
