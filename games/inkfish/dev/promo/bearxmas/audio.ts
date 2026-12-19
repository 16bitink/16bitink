import { ambience, foldLoop, offlineMix, RATE, rotatedWav } from '../audioKit';
import { LINES, type LineId } from './lines';
import { GIFT, HEAP, LOOP_S, ORNAMENT, POOF_TIMES, TREE } from './story';

/**
 * The soundtrack: the two voices (voice/<line>.mp3 at each line's `at`), bearfish's sparkly "poof" for every wish
 * with a synthesized sleigh-bell jingle on top, a soft whump when the heap lands, the gift's drop and the lid's pop,
 * a whoosh as he tosses the socks, the brrr of his shake, a little jingle when he plucks the ornament, under a soft
 * river and a cold wind (both built at the loop's length, so they loop). Everything past the loop point folds back
 * to the start; the mix is scaled to peak at -4 dBFS.
 */

const TAIL_S = 2;
const PEAK_DB = -4;
const VOICE_URLS: Readonly<Record<LineId, string>> = {
  notyou: new URL('./voice/notyou.mp3', import.meta.url).href,
  christmas: new URL('./voice/christmas.mp3', import.meta.url).href,
  fine: new URL('./voice/fine.mp3', import.meta.url).href,
  white: new URL('./voice/white.mp3', import.meta.url).href,
  notme: new URL('./voice/notme.mp3', import.meta.url).href,
  present: new URL('./voice/present.mp3', import.meta.url).href,
  socks: new URL('./voice/socks.mp3', import.meta.url).href,
  forever: new URL('./voice/forever.mp3', import.meta.url).href,
  merry: new URL('./voice/merry.mp3', import.meta.url).href,
};
const VOICE_GAIN = 0.62;
const RIVER_GAIN = 0.014; // owner 2026-12-19: water was too loud (was 0.045, about -10 dB)
const WIND_GAIN = 0.16; // owner 2026-12-19: the wind bed read as loud water (was 0.5, about -10 dB)

async function decode(ctx: OfflineAudioContext, url: string): Promise<AudioBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return ctx.decodeAudioData(await response.arrayBuffer());
}

function noiseBuffer(ctx: OfflineAudioContext, seconds: number, seed: number): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.ceil(seconds * RATE), RATE);
  const data = buf.getChannelData(0);
  let s = seed >>> 0;
  for (let i = 0; i < data.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    data[i] = s / 2 ** 31 - 1;
  }
  return buf;
}

/** Noise through a band-pass whose centre glides from f0 to f1, under an attack/decay envelope. */
function noiseBurst(ctx: OfflineAudioContext, out: AudioNode, t: number, d: number, f0: number, f1: number, q: number, peak: number, seed: number): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, d + 0.05, seed);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = q;
  band.frequency.setValueAtTime(f0, t);
  band.frequency.exponentialRampToValueAtTime(f1, t + d);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(peak, t + Math.min(0.05, d * 0.2));
  env.gain.exponentialRampToValueAtTime(0.001, t + d);
  src.connect(band).connect(env).connect(out);
  src.start(t);
}

/** bearfish's wish: a breathy whoosh and a few bright chimes. */
function poof(ctx: OfflineAudioContext, out: AudioNode, t: number, seed: number): void {
  noiseBurst(ctx, out, t, 0.85, 3200, 420, 0.9, 0.55, seed);
  [1568, 2093, 2637, 3136].forEach((f, i) => {
    const at = t + 0.04 + i * 0.07;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f * (1 + ((seed + i) % 3) * 0.003);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.09, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, at + 0.5);
    osc.connect(g).connect(out);
    osc.start(at);
    osc.stop(at + 0.55);
  });
}

/** One small bell: inharmonic partials with a fast decay, and a tick of metal. */
function bell(ctx: OfflineAudioContext, out: AudioNode, t: number, f: number, gain: number, seed: number): void {
  [[1, 1], [2.76, 0.55], [5.4, 0.3], [8.93, 0.15]].forEach(([m, a]) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f * m!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain * a!, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0003, t + 0.22 / Math.sqrt(m!));
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.3);
  });
  noiseBurst(ctx, out, t, 0.04, 7000, 6000, 2, gain * 0.5, seed);
}

/** A sleigh-bell jingle: a shake of small bells, d seconds long. */
function jingle(ctx: OfflineAudioContext, out: AudioNode, t: number, d: number, seed: number): void {
  let s = seed;
  const rnd = (): number => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const shakes = Math.round(d / 0.075);
  for (let i = 0; i < shakes; i++) {
    const at = t + i * 0.075 + rnd() * 0.02;
    const fade = 1 - (i / shakes) * 0.7;
    for (let b = 0; b < 3; b++) bell(ctx, out, at + rnd() * 0.012, 2400 + rnd() * 1500, 0.035 * fade, seed + i * 7 + b);
  }
}

/** The heap landing: a low soft whump of snow. */
function whump(ctx: OfflineAudioContext, out: AudioNode, t: number): void {
  noiseBurst(ctx, out, t, 0.45, 520, 140, 0.7, 0.8, 77);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(110, t);
  osc.frequency.exponentialRampToValueAtTime(48, t + 0.3);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.5, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + 0.4);
}

/** The wet-dog shake: fur flapping (noise pulsed 13 times a second) and snow puffing off. */
function shakeSound(ctx: OfflineAudioContext, out: AudioNode, t: number, d: number): void {
  const flaps = Math.round(d * 13);
  for (let i = 0; i < flaps; i++) {
    const k = Math.sin((Math.PI * (i + 0.5)) / flaps);
    noiseBurst(ctx, out, t + i / 13, 0.07, 900 + (i % 2) * 300, 500, 1.2, 0.55 * k, 300 + i);
  }
  for (let i = 0; i < 5; i++) noiseBurst(ctx, out, t + 0.1 + i * 0.16, 0.3, 2600, 900, 0.8, 0.18, 400 + i);
}

/** A cold wind: high-passed hiss that swells twice a loop, built at the loop's length. */
function windBed(frames: number): Float32Array[] {
  return [0, 1].map((c) => {
    let seed = 777 + c * 53;
    const white = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 2 ** 31 - 1;
    };
    const noise = Float32Array.from({ length: frames }, white);
    const out = new Float32Array(frames);
    let lo = 0;
    let lo2 = 0;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < frames; i++) {
        lo += (noise[i]! - lo) * 0.06;
        lo2 += (lo - lo2) * 0.004;
        out[i] = lo - lo2;
      }
    }
    const turn = (2 * Math.PI) / frames;
    return out.map((v, i) => v * (0.55 + 0.45 * Math.sin(i * turn * 2 + c * 0.7) ** 2));
  });
}

export async function renderBearXmasAudio(start = 0): Promise<Blob> {
  const { ctx, play, master } = offlineMix(LOOP_S + TAIL_S, 1);
  const voices = await Promise.all(LINES.map(async (l) => [l, await decode(ctx, VOICE_URLS[l.id])] as const));
  for (const [line, buffer] of voices) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const g = ctx.createGain();
    g.gain.value = VOICE_GAIN * line.gain;
    const pan = ctx.createStereoPanner();
    pan.pan.value = line.speaker === 'fish' ? -0.08 : 0.05;
    src.connect(g).connect(pan).connect(master);
    src.start(line.at);
  }
  const sfx = ctx.createGain();
  sfx.gain.value = 0.3;
  sfx.connect(master);
  POOF_TIMES.forEach((p, i) => {
    poof(ctx, sfx, p, 17 + i * 31);
    jingle(ctx, sfx, p + 0.02, 0.6, 1234 + i * 99);
  });
  whump(ctx, sfx, HEAP.land);
  play('drop', GIFT.land, 1.3, 0.5);
  play('eat', GIFT.pop, 1.7, 0.45);
  play('dash', GIFT.toss, 0.9, 0.4, 0.3);
  play('splash', GIFT.toss + 0.75, 1.2, 0.25, 0.5);
  shakeSound(ctx, sfx, HEAP.shake, 0.85);
  jingle(ctx, sfx, ORNAMENT.grabAt, 0.25, 4321);
  play('grow', TREE.from + 0.02, 1.4, 0.18, -0.4);
  const mixed = foldLoop(await ctx.startRendering(), LOOP_S);
  const frames = mixed[0]!.length;
  const river = ambience(frames, 4);
  const wind = windBed(frames);
  const summed = mixed.map((ch, c) => ch.map((v, i) => v + RIVER_GAIN * 6 * river[c]![i]! + WIND_GAIN * wind[c]![i]!));
  const peak = summed.reduce((m, ch) => ch.reduce((mm, v) => Math.max(mm, Math.abs(v)), m), 1e-6);
  const k = 10 ** (PEAK_DB / 20) / peak;
  return rotatedWav(summed.map((ch) => ch.map((v) => v * k)), LOOP_S, start);
}
