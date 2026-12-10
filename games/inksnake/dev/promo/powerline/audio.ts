import { foldLoop, offlineMix, RATE, rotatedWav } from '../audioKit';
import { LOOP_S, SOUNDS, type SynthCue, SYNTHS, VOICE_LIFT } from './story';

/**
 * The soundtrack: the narrator (voice.mp3, starting with the loop) on top,
 * InkSnake's own effects quiet under him (story.ts SOUNDS), plus the few the
 * game hasn't got, synthesized here (story.ts SYNTHS): the power line's hum
 * (rising on "Closer… closer…"), the bird's chirps, the tongue's hiss, and
 * the zap's crack and buzz. Folded into a loop and set to peak at −4 dB.
 * His last words ("Like when") end about 0.3 s before the loop point and the
 * loop's first line finishes the sentence.
 */
const TAIL_S = 2;
const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const SFX_GAIN = 0.9;
const PEAK = 10 ** (-4 / 20);
const RAMP_S = 0.08;

const gainOf = (db: number): number => 10 ** (db / 20);

async function addLiftedVoice(ctx: OfflineAudioContext): Promise<void> {
  const response = await fetch(VOICE_URL);
  if (!response.ok) throw new Error(`${VOICE_URL}: ${response.status}`);
  const voice = ctx.createBufferSource();
  voice.buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  const level = ctx.createGain();
  const g = level.gain;
  g.setValueAtTime(1, 0);
  for (const lift of VOICE_LIFT) {
    const target = gainOf(lift.db);
    g.setValueAtTime(1, Math.max(0, lift.from - RAMP_S));
    g.linearRampToValueAtTime(target, lift.from);
    g.setValueAtTime(target, lift.to);
    g.linearRampToValueAtTime(1, lift.to + RAMP_S);
  }
  voice.connect(level).connect(ctx.destination);
  voice.start(0);
}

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

/** An envelope gain node: up over `attack`, held, down to silence at the cue's end. */
function envelope(ctx: OfflineAudioContext, out: AudioNode, c: SynthCue, attack: number): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, c.t);
  g.gain.linearRampToValueAtTime(c.gain, c.t + attack);
  g.gain.setValueAtTime(c.gain, Math.max(c.t + attack, c.t + c.len - 0.08));
  g.gain.linearRampToValueAtTime(0, c.t + c.len);
  g.connect(out);
  return g;
}

function play(ctx: OfflineAudioContext, out: AudioNode, c: SynthCue, i: number): void {
  if (c.id === 'chirp') {
    // Two quick falling-rising whistles.
    for (const [dt, f0, f1] of [[0, 4200, 5600], [0.06, 5000, 3900]] as const) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(f0, c.t + dt);
      o.frequency.exponentialRampToValueAtTime(f1, c.t + dt + c.len * 0.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, c.t + dt);
      g.gain.linearRampToValueAtTime(c.gain, c.t + dt + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, c.t + dt + c.len * 0.55);
      o.connect(g).connect(out);
      o.start(c.t + dt);
      o.stop(c.t + dt + c.len);
    }
    return;
  }
  if (c.id === 'hum') {
    // The line's hum: a buzzy low note and its harmonics through a filter that opens as it rises.
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(380, c.t);
    lp.frequency.linearRampToValueAtTime(c.gain > 0.1 ? 2400 : 520, c.t + c.len);
    const env = envelope(ctx, out, c, c.gain > 0.1 ? c.len * 0.9 : 0.3);
    lp.connect(env);
    for (const f of [100, 200, 300]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, c.t);
      if (c.gain > 0.1) o.frequency.linearRampToValueAtTime(f * 1.25, c.t + c.len);
      const g = ctx.createGain();
      g.gain.value = 0.4 / (f / 100);
      o.connect(g).connect(lp);
      o.start(c.t);
      o.stop(c.t + c.len);
    }
    return;
  }
  if (c.id === 'crack' || c.id === 'hiss') {
    const src = noise(ctx, c.len, 4211 + i * 17);
    const f = ctx.createBiquadFilter();
    f.type = c.id === 'crack' ? 'bandpass' : 'highpass';
    f.frequency.value = c.id === 'crack' ? 2600 : 5200;
    f.Q.value = c.id === 'crack' ? 0.6 : 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(c.gain, c.t);
    g.gain.exponentialRampToValueAtTime(0.0001, c.t + c.len);
    src.connect(f).connect(g).connect(out);
    src.start(c.t);
    return;
  }
  // The buzz: a harsh square note stuttering on and off.
  const o = ctx.createOscillator();
  o.type = 'square';
  o.frequency.setValueAtTime(120, c.t);
  o.frequency.linearRampToValueAtTime(70, c.t + c.len);
  const trem = ctx.createOscillator();
  trem.frequency.value = 28;
  const depth = ctx.createGain();
  depth.gain.value = 0.5;
  const g = envelope(ctx, out, c, 0.01);
  const amp = ctx.createGain();
  amp.gain.value = 0.5;
  trem.connect(depth).connect(amp.gain);
  o.connect(amp).connect(g);
  o.start(c.t);
  o.stop(c.t + c.len);
  trem.start(c.t);
  trem.stop(c.t + c.len);
}

export async function renderPowerlineAudio(start = 0): Promise<Blob> {
  const { ctx, master, play: playSfx } = offlineMix(LOOP_S + TAIL_S, SFX_GAIN);
  for (const cue of SOUNDS) playSfx(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
  SYNTHS.forEach((c, i) => play(ctx, master, c, i));
  await addLiftedVoice(ctx);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const peak = Math.max(...loop.map((ch) => ch.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
  if (peak <= 0) throw new Error('powerline: silent soundtrack');
  return rotatedWav(loop.map((ch) => ch.map((v) => (v * PEAK) / peak)), LOOP_S, start);
}
