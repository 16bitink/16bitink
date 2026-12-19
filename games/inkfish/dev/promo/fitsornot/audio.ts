import { ambience, foldLoop, offlineMix, rotatedWav } from '../audioKit';
import type { SoundCue } from '../gape/story';

/** An episode's soundtrack from the game's own effects (its sounds.ts lists the cues), over a faint hum, folded so it loops like the picture. */
const TAIL_S = 1.5;

export function episodeAudio(sounds: readonly SoundCue[], loopS: number, gain: number): (start?: number) => Promise<Blob> {
  return async (start = 0) => {
    const { ctx, play } = offlineMix(loopS + TAIL_S, gain);
    for (const cue of sounds) play(cue.id, cue.t, cue.pitch, cue.gain, cue.pan);
    const loop = foldLoop(await ctx.startRendering(), loopS);
    const hum = ambience(loop[0]!.length, 4);
    return rotatedWav(loop.map((ch, c) => ch.map((v, i) => v + hum[c]![i]!)), loopS, start);
  };
}
