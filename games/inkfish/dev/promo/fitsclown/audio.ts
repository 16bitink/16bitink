import { ambience, foldLoop, offlineMix, rotatedWav } from '../audioKit';
import { level } from './leveller';
import type { SoundCue } from '../gape/story';
import { BACK_OUT_AT, CHARGE_AT, DREAM, FREE_AT, HIDDEN_AT, LOOP_S, LOUNGE_AT, POP_AT, SNAP_AT, STROLL_AT, ZAP_AT } from './story';

const MIX_GAIN = 3.2;
const TAIL_S = 1.5;
/** The water's bed: slow, low washes from the game's own rush of water, one every 0.75 s. */
const WASH: readonly SoundCue[] = Array.from({ length: 18 }, (_, i): SoundCue => ({ id: 'suck', t: i * 0.75, pitch: 0.6 + 0.08 * (i % 3), gain: 0.05, pan: 0.4 * Math.sin(i * 2) }));

/** The soundtrack's cues, from the game's own effects. */
export const SOUNDS: readonly SoundCue[] = [
  { id: 'eat', t: 0, pitch: 0.55, gain: 0.6, pan: 0.1 },
  // Wriggling, then the pop.
  { id: 'rustle', t: 0.9, pitch: 0.7, gain: 0.3, pan: 0.2 },
  { id: 'rustle', t: 1.35, pitch: 0.85, gain: 0.4, pan: 0.2 },
  { id: 'free', t: POP_AT, pitch: 1.5, gain: 0.7, pan: 0.2 },
  { id: 'drop', t: POP_AT + 0.04, pitch: 0.8, gain: 0.8, pan: 0.2 },
  { id: 'click', t: FREE_AT + 0.04, pitch: 0.7, gain: 0.9, pan: -0.1 },
  { id: 'dash', t: 2.2, pitch: 1.2, gain: 0.45, pan: 0.35 },
  { id: 'rustle', t: HIDDEN_AT - 0.08, pitch: 1.1, gain: 0.5, pan: 0.3 },
  // Two eyes, blinking, and the camera creeping up on them.
  { id: 'suck', t: 2.75, pitch: 0.8, gain: 0.2, pan: 0.2 },
  { id: 'drop', t: 2.95, pitch: 1.1, gain: 0.35, pan: 0.3 },
  { id: 'click', t: 3.34, pitch: 1.5, gain: 0.5, pan: 0.3 },
  // The charge and the sting.
  { id: 'suck', t: 3.35, pitch: 1.5, gain: 0.35, pan: -0.2 },
  { id: 'lunge', t: CHARGE_AT, pitch: 0.9, gain: 0.8, pan: 0 },
  { id: 'zap', t: ZAP_AT, pitch: 1.3, gain: 1, pan: 0.15 },
  { id: 'smash', t: ZAP_AT, pitch: 1.6, gain: 0.25, pan: 0.15 },
  { id: 'zap', t: ZAP_AT + 0.26, pitch: 1.7, gain: 0.8, pan: 0.2 },
  { id: 'zap', t: ZAP_AT + 0.48, pitch: 1.45, gain: 0.6, pan: 0.1 },
  // The camera's rush at his face.
  { id: 'dash', t: 4.86, pitch: 1.4, gain: 0.5, pan: 0 },
  // Lips up like balloons, and a huff.
  { id: 'dash', t: BACK_OUT_AT, pitch: 0.8, gain: 0.4, pan: -0.2 },
  { id: 'free', t: 4.78, pitch: 0.6, gain: 0.6, pan: -0.2 },
  { id: 'yuck', t: 5.1, pitch: 0.8, gain: 0.45, pan: -0.2 },
  { id: 'frenzy', t: 6.5, pitch: 1.1, gain: 0.7, pan: 0.3 },
  // The sofa, and giggling tentacles.
  { id: 'rustle', t: LOUNGE_AT, pitch: 0.9, gain: 0.4, pan: 0.3 },
  { id: 'drop', t: LOUNGE_AT + 0.42, pitch: 0.6, gain: 0.4, pan: 0.3 },
  ...[8.7, 9.03, 9.37, 9.7, 10.03, 10.37].map((t, i): SoundCue => ({ id: i % 2 ? 'drop' : 'rustle', t, pitch: i % 2 ? 1.3 + 0.08 * i : 1.5, gain: 0.22, pan: 0.3 })),
  // The dream, the stroll, the snap across the loop point.
  { id: 'powerup', t: DREAM.from + 0.05, pitch: 0.75, gain: 0.35, pan: 0 },
  { id: 'burp', t: 11.55, pitch: 1.5, gain: 0.3, pan: -0.2 },
  { id: 'rustle', t: STROLL_AT + 0.05, pitch: 1.2, gain: 0.35, pan: 0.3 },
  { id: 'dash', t: STROLL_AT + 0.35, pitch: 1.5, gain: 0.25, pan: 0.3 },
  { id: 'suck', t: 12.45, pitch: 1.2, gain: 0.45, pan: -0.1 },
  { id: 'lunge', t: SNAP_AT - 0.03, pitch: 0.7, gain: 0.8, pan: 0.1 },
];

export async function renderFitsClownAudio(start = 0): Promise<Blob> {
  const { ctx, play } = offlineMix(LOOP_S + TAIL_S, MIX_GAIN);
  for (const cue of [...WASH, ...SOUNDS]) play(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
  const loop = foldLoop(await ctx.startRendering(), LOOP_S);
  const hum = ambience(loop[0]!.length, 4);
  return rotatedWav(level(loop.map((ch, c) => ch.map((v, i) => v + hum[c]![i]!))), LOOP_S, start);
}
