import { foldLoop, offlineMix, RATE, rotatedWav } from '../audioKit';
import { LINES, type LineId } from './lines';
import { CLOUD, LOOP_S, POOFS, SALMON, SPLASHES } from './story';

/**
 * The soundtrack: the two voices (voice/<line>.mp3 laid at each line's `at`), a sparkly "poof" for every wish,
 * the game's splash for the river hits, a slap when the salmon lands, a pop for the thought cloud, and a soft river
 * under it all. Everything past the loop point folds back to the start; the mix is scaled to peak at -4 dBFS.
 */

const TAIL_S = 2;
const PEAK_DB = -4;
const VOICE_URLS: Readonly<Record<LineId, string>> = {
  fish: new URL('./voice/fish.mp3', import.meta.url).href,
  smart: new URL('./voice/smart.mp3', import.meta.url).href,
  holy: new URL('./voice/holy.mp3', import.meta.url).href,
  mind: new URL('./voice/mind.mp3', import.meta.url).href,
  fishies: new URL('./voice/fishies.mp3', import.meta.url).href,
};
const VOICE_GAIN = 0.62;
const RIVER_GAIN = 0.05;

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

/** A wish: a breathy whoosh (noise through a falling band-pass) and a few bright chimes. */
function poof(ctx: OfflineAudioContext, out: AudioNode, t: number, seed: number): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, 0.9, seed);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 0.9;
  band.frequency.setValueAtTime(3200, t);
  band.frequency.exponentialRampToValueAtTime(420, t + 0.7);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.55, t + 0.05);
  env.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
  src.connect(band).connect(env).connect(out);
  src.start(t);
  const notes = [1568, 2093, 2637, 3136];
  notes.forEach((f, i) => {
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

/** A soft, even river: band-limited noise with a slow babble, built at the loop's length and run round twice so it loops. */
function riverBed(frames: number): Float32Array[] {
  return [0, 1].map((c) => {
    let seed = 4242 + c * 91;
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
        lo += (noise[i]! - lo) * 0.18;
        lo2 += (lo - lo2) * 0.05;
        out[i] = lo - lo2;
      }
    }
    const turn = (2 * Math.PI) / frames;
    return out.map((v, i) => v * (0.8 + 0.12 * Math.sin(i * turn * 9 + c) + 0.08 * Math.sin(i * turn * 23 + 2 * c)));
  });
}

export async function renderBearFishAudio(start = 0): Promise<Blob> {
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
  sfx.gain.value = 0.55;
  sfx.connect(master);
  POOFS.forEach((p, i) => poof(ctx, sfx, p, 17 + i * 31));
  for (const s of SPLASHES) play('splash', s.t, 0.9 + 0.15 * (1.3 - s.size), 0.5 * s.size, s.x > 540 ? 0.3 : -0.2);
  play('smash', SALMON.lands, 1.5, 0.35);
  play('splash', SALMON.lands, 1.6, 0.3);
  play('eat', CLOUD.pop, 1.8, 0.4, -0.3);
  const mixed = foldLoop(await ctx.startRendering(), LOOP_S);
  const river = riverBed(mixed[0]!.length);
  const summed = mixed.map((ch, c) => ch.map((v, i) => v + RIVER_GAIN * river[c]![i]!));
  const peak = summed.reduce((m, ch) => ch.reduce((mm, v) => Math.max(mm, Math.abs(v)), m), 1e-6);
  const k = 10 ** (PEAK_DB / 20) / peak;
  return rotatedWav(summed.map((ch) => ch.map((v) => v * k)), LOOP_S, start);
}
