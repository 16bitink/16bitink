import { noise, type Voice } from '../../../src/audio/synth';
import { foldLoop, offlineMix, rotatedWav } from '../audioKit';
import { LOOP_S, RATTLES, type RattleCue, SOUNDS } from './story';

/**
 * The soundtrack: InkSnake's own effects, no voice, folded into a loop and
 * set to peak at −4 dB. The game has no rattle, so the rattle is made from
 * its own noise burst (src/audio/synth.ts noise): a hiss band-passed high
 * and chopped about 55 times a second, the way a rattle's segments knock;
 * from inside the lump the same buzz is muffled (low-passed, slower).
 */
const TAIL_S = 2;
const SFX_GAIN = 2.2;
const PEAK = 10 ** (-4 / 20);

function rattle(ctx: OfflineAudioContext, master: AudioNode, cue: RattleCue): void {
  const chop = ctx.createGain();
  chop.gain.value = 0.5;
  const lfo = ctx.createOscillator();
  lfo.type = 'square';
  lfo.frequency.setValueAtTime(cue.muffled ? 38 : 56, cue.t);
  const depth = ctx.createGain();
  depth.gain.value = 0.5;
  lfo.connect(depth).connect(chop.gain);
  lfo.start(cue.t);
  lfo.stop(cue.t + cue.dur + 0.1);
  const level = ctx.createGain();
  level.gain.value = cue.gain;
  chop.connect(level).connect(master);
  // The game's noise buffer is a second long, so a long buzz is laid as overlapping half-second bursts.
  for (let at = 0; at < cue.dur - 0.05; at += CHUNK - OVERLAP) {
    const dur = Math.min(CHUNK, cue.dur - at);
    const v: Voice = { ctx: ctx as unknown as AudioContext, out: chop, t: cue.t + at, pitch: 1 };
    const shape = { dur, gain: 0.32, attack: OVERLAP, hold: Math.max(0, dur - 2 * OVERLAP) };
    if (cue.muffled) noise(v, { ...shape, filter: 'lowpass', from: 700, q: 2.5 });
    else {
      noise(v, { ...shape, filter: 'bandpass', from: 5200, q: 1.2 });
      noise(v, { ...shape, gain: 0.12, filter: 'bandpass', from: 2400, q: 2 });
    }
  }
}

const CHUNK = 0.5;
const OVERLAP = 0.06;

export async function renderGulpRattleAudio(start = 0): Promise<Blob> {
  const { ctx, master, play } = offlineMix(LOOP_S + TAIL_S + 5, SFX_GAIN);
  for (const cue of SOUNDS) play(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
  for (const cue of RATTLES) rattle(ctx, master, cue);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const peak = Math.max(...loop.map((ch) => ch.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
  if (peak <= 0) throw new Error('gulprattle: silent soundtrack');
  return rotatedWav(loop.map((ch) => ch.map((v) => (v * PEAK) / peak)), LOOP_S, start);
}
