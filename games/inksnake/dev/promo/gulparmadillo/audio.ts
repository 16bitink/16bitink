import type { SfxId } from '../../../src/audio/recipes';
import { noise, tone, type Voice } from '../../../src/audio/synth';
import { foldLoop, offlineMix, rotatedWav } from '../audioKit';
import { ALARM_AT, APEX_AT, BOING_AT, CLONKS, FALL_AT, GULP_AT, HOPS, LAND_AT, LOOP_S, LUNGE_AT, OFF_AT, POP_AT, POP_END, REGRIP_AT, THUD_AT, WHISTLE_AT } from './story';

/** The soundtrack: InkSnake's own effects, and on its synth a xylophone, a spring and a falling whistle. No voice; folded into a loop, peaking at −3 dB. */
const TAIL_S = 2;
const SFX_GAIN = 2.2;
const PEAK = 10 ** (-3 / 20);

interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}
const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

export const SOUNDS: readonly SoundCue[] = [
  cue('squeak', 0.12, 0.45, 0.4, -0.3), cue('steps', 0.3, 1.8, 0.4, -0.3),
  cue('strike', LUNGE_AT, 0.8, 0.7), cue('squeeze', LUNGE_AT + 0.25, 0.7, 0.8),
  cue('plop', OFF_AT, 0.8, 1.1), cue('appear', ALARM_AT, 1.3, 0.8, -0.2), cue('squeak', ALARM_AT, 0.7, 0.8, -0.2),
  cue('dive', BOING_AT - 0.1, 1.1, 0.5, -0.1),
  cue('appear', APEX_AT + 0.05, 1.7, 0.45), cue('tick', APEX_AT + 0.4, 0.8, 0.5), cue('squeak', APEX_AT + 0.65, 1.1, 0.6), cue('steps', APEX_AT + 0.7, 2.2, 0.4), cue('steps', APEX_AT + 1.05, 2.4, 0.4), cue('squeak', FALL_AT - 0.1, 0.8, 0.7),
  cue('gulp', LAND_AT, 0.6, 0.9), cue('bump', LAND_AT + 0.02, 1.1, 0.6), cue('bump', THUD_AT, 0.55, 0.75), cue('miss', THUD_AT, 0.6, 0.6), cue('swallow', GULP_AT, 0.7, 1), cue('gulp', GULP_AT + 0.05, 0.5, 0.8),
  cue('steps', 7.4, 0.6, 0.6, -0.2), cue('growl', 7.75, 1.4, 0.35, -0.3), cue('steps', 8.45, 2, 0.35, -0.5), cue('steps', 10.2, 2.1, 0.35, -0.5), cue('squeak', 9.35, 0.6, 0.4, -0.3),
  ...HOPS.map((h, i) => cue('bump', h.at + h.dur, 0.8 - 0.09 * i, 0.4 + 0.18 * i)),
  cue('squeeze', POP_AT - 0.05, 1.1, 0.8), cue('plop', POP_AT + 0.22, 0.6, 1.2, -0.1), cue('bump', POP_END - 0.05, 0.9, 0.7, -0.2), cue('strike', REGRIP_AT, 0.9, 0.7), cue('squeeze', REGRIP_AT + 0.12, 0.8, 0.7), cue('knot', 13.3, 1.2, 0.4, 0.1),
];

/** Down the ribs: a pentatonic run, a wooden bar struck for each band. */
export const XYLOPHONE: readonly number[] = [1568, 1319, 1175, 1047, 880, 784, 659, 587, 523];

/** The armour settling inside: a few bars again, muffled, through the fact. */
const INSIDE: readonly (readonly [number, number])[] = [[8.3, 659], [8.5, 523], [9.68, 587], [9.84, 440], [10, 523]];

function bar(v: Voice, hz: number, loud = 1): void {
  tone(v, { from: hz, dur: 0.32, gain: 0.3 * loud, attack: 0.002 });
  tone(v, { from: hz * 3.93, dur: 0.09, gain: 0.09 * loud ** 2, attack: 0.001 });
  tone(v, { type: 'triangle', from: hz / 2, dur: 0.12, gain: 0.12 * loud, attack: 0.002 });
  noise(v, { dur: 0.018, gain: 0.35 * loud ** 2, filter: 'bandpass', from: 2100, q: 3, attack: 0.001 });
}

/** A jaw-harp spring: a low twang bending up, wobbling as it dies. */
function boing(v: Voice, size: number, muffled = false): void {
  const dur = 0.4 + 0.35 * size;
  tone(v, { type: 'triangle', from: 105, to: 330, dur, gain: 0.36 * (0.7 + 0.3 * size), attack: 0.004, vibrato: { depth: 46, rate: 17 } });
  if (muffled) return;
  tone(v, { type: 'sawtooth', from: 210, to: 640, dur: dur * 0.8, gain: 0.07, attack: 0.004, vibrato: { depth: 90, rate: 17 } });
  noise(v, { dur: 0.03, gain: 0.2, filter: 'bandpass', from: 900, q: 2, attack: 0.001 });
}

function whistle(v: Voice, dur: number): void {
  tone(v, { from: 2500, to: 720, dur, gain: 0.11, attack: 0.08, hold: dur * 0.8, vibrato: { depth: 26, rate: 7 } });
  tone(v, { from: 5000, to: 1440, dur, gain: 0.02, attack: 0.08, hold: dur * 0.8 });
}

export async function renderGulpArmadilloAudio(start = 0): Promise<Blob> {
  const { ctx, master, play } = offlineMix(LOOP_S + TAIL_S, SFX_GAIN);
  const voice = (t: number, pitch = 1): Voice => ({ ctx: ctx as unknown as AudioContext, out: master, t, pitch });
  for (const c of SOUNDS) play(c.id, c.t, c.pitch, c.gain, c.pan);
  CLONKS.forEach((t, k) => bar(voice(t), XYLOPHONE[k]!));
  INSIDE.forEach(([t, hz]) => bar(voice(t), hz, 0.3));
  boing(voice(BOING_AT), 1);
  HOPS.forEach((h, i) => boing(voice(h.at, 0.72 + 0.12 * i), 0.3 + 0.22 * i, i === 0));
  whistle(voice(WHISTLE_AT), LAND_AT - WHISTLE_AT);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const peak = Math.max(...loop.map((ch) => ch.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
  if (peak <= 0) throw new Error('gulparmadillo: silent soundtrack');
  return rotatedWav(loop.map((ch) => ch.map((v) => (v * PEAK) / peak)), LOOP_S, start);
}
