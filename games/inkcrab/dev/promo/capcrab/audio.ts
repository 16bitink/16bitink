import { addVoice, foldLoop, offlineMix, RATE, rotatedWav, surf } from '../audioKit';
import { AT, CROWD, LOOP_S, said } from './story';

/**
 * The soundtrack: the narrator (voice.mp3, starting with the loop) straight
 * to the output, the game's own effects quiet under him, a different mood
 * each sentence: tiny claw-ticks of a walking crab and the game's move-in on
 * "CAP!"; keyboard taps, photo flicks and a find chime on "world"; little
 * pops as the beach fills with crabs and the tide's swell on "nearly 400";
 * the light going (the game's cloud) and a low, sad note on "plastic"; a
 * plastic tok, a tinny knock and a glass tink for "caps, cans, glass"; the
 * crab hiding and coming out on its doormat; and a whoosh as the camera
 * looks again. Surf round the whole loop. The mix is normalised so its peak
 * sits at -4 dB.
 */
const TAIL_S = 2;
/** The end's steps run this far past the loop point (folded back onto the start); the hook's own steps carry on from there. */
const FOLD_S = 1.875;
const PEAK = 10 ** (-4 / 20);
const VOICE_URL = new URL('./voice.mp3', import.meta.url).href;
const UNDER_VOICE = 0.42;
const BED = 0.7;

function noiseBuffer(ctx: OfflineAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, RATE * 2, RATE);
  const data = buffer.getChannelData(0);
  let seed = 2024;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    data[i] = seed / 2 ** 31 - 1;
  }
  return buffer;
}

interface Burst {
  readonly t: number;
  readonly dur: number;
  readonly freq: number;
  readonly gain: number;
  readonly q?: number;
  readonly attack?: number;
  readonly pan?: number;
  readonly to?: number;
}

function burst(ctx: OfflineAudioContext, out: AudioNode, noise: AudioBuffer, b: Burst): void {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(b.freq, b.t);
  if (b.to) f.frequency.exponentialRampToValueAtTime(b.to, b.t + b.dur);
  f.Q.value = b.q ?? 1.2;
  const env = ctx.createGain();
  const attack = b.attack ?? 0.004;
  env.gain.setValueAtTime(0.0001, b.t);
  env.gain.exponentialRampToValueAtTime(b.gain, b.t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, b.t + b.dur);
  const pan = ctx.createStereoPanner();
  pan.pan.value = b.pan ?? 0;
  src.connect(f).connect(env).connect(pan).connect(out);
  src.start(b.t, (b.t * 3.7) % 1.8);
  src.stop(b.t + b.dur + 0.05);
}

function tone(ctx: OfflineAudioContext, out: AudioNode, t: number, from: number, to: number, dur: number, gain: number, type: OscillatorType = 'sine'): void {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Claw-tip ticks on the sand, two per leg cycle, from `from` to `to` (seconds may run past the loop: they fold back). */
function steps(ctx: OfflineAudioContext, out: AudioNode, noise: AudioBuffer, from: number, to: number, gain: number, pan = 0): void {
  for (let t = from; t < to; t += 3 / 16) burst(ctx, out, noise, { t, dur: 0.03, freq: 4200, gain, q: 3, pan });
}

export async function renderCapCrabAudio(start = 0): Promise<Blob> {
  const { ctx, master, play } = offlineMix(LOOP_S + TAIL_S, UNDER_VOICE);
  const noise = noiseBuffer(ctx);
  // The hook: the cap crab walking; the game's move-in on "CAP!". The end's steps run on past the loop point and fold back onto the start.
  steps(ctx, master, noise, FOLD_S, AT.lab - 0.05, 0.12, 0.1);
  play('movein', AT.cap + 0.05, 1.1, 0.7);
  // The lab: keys, the photos flicking, a find on "world".
  for (let t = AT.lab + 0.3; t < AT.photos - 0.1; t += 0.17) burst(ctx, master, noise, { t, dur: 0.025, freq: 3000 + ((t * 977) % 900), gain: 0.1, q: 4, pan: -0.2 });
  for (let t = AT.photos; t < AT.crowd - 0.05; t += 0.26) burst(ctx, master, noise, { t, dur: 0.06, freq: 2400, to: 900, gain: 0.12, q: 1.5, pan: 0.2 });
  play('find', AT.world + 0.05, 1, 0.6);
  // The crowd: a pop for every crab, the tide's swell on "nearly 400".
  for (const c of CROWD) tone(ctx, master, c.appear, 700 + c.k * 500, 1400 + c.k * 600, 0.06, 0.05);
  play('tide', AT.n400 - 0.1, 1, 0.55);
  play('join', AT.crabs, 1, 0.4);
  // Grey: the light goes, a low sad note on "plastic".
  play('dark', AT.grey + 0.05, 1, 0.6);
  play('lose', AT.plastic + 0.05, 0.8, 0.45);
  // "Caps, cans, bits of glass": plastic, tin, glass.
  play('tok', AT.caps + 0.02, 1.2, 0.7);
  play('knock', AT.cans + 0.02, 0.9, 0.7);
  tone(ctx, master, AT.cans + 0.05, 900, 860, 0.35, 0.06, 'triangle');
  tone(ctx, master, said('glass.') + 0.02, 2600, 2600, 0.5, 0.08);
  tone(ctx, master, said('glass.') + 0.06, 3900, 3900, 0.35, 0.04);
  // Home: it hides, the cap rocks, it comes out content.
  play('hide', AT.home + 0.4, 1, 0.6);
  for (let i = 0; i < 4; i++) burst(ctx, master, noise, { t: AT.home + 0.45 + i * 0.13, dur: 0.05, freq: 1800, gain: 0.1, q: 3 });
  play('out', AT.sweet + 0.45, 1, 0.6);
  // The end: the whelk crab walking, a whoosh as the camera looks again, then the cap crab's steps on into the loop.
  steps(ctx, master, noise, AT.end + 0.1, LOOP_S + FOLD_S, 0.12, 0.1);
  burst(ctx, master, noise, { t: AT.look - 0.05, dur: 0.9, freq: 500, to: 2600, gain: 0.22, q: 0.8, attack: 0.35 });
  play('jump', AT.because + 0.15, 1.2, 0.35);
  await addVoice(ctx, VOICE_URL);

  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const bed = surf(loop[0]!.length, 3);
  const mixed = loop.map((ch, c) => ch.map((v, i) => v + UNDER_VOICE * BED * bed[c]![i]!));
  const peak = mixed.reduce((m, ch) => ch.reduce((p, v) => Math.max(p, Math.abs(v)), m), 1e-6);
  return rotatedWav(mixed.map((ch) => ch.map((v) => (v * PEAK) / peak)), LOOP_S, start);
}
