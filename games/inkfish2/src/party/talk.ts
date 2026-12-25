/** Louder than this is somebody talking, not a quiet room. */
const VOICE = 0.012;
/** People pause between words. Only after this many milliseconds of silence somebody counts as quiet. */
export const QUIET_AFTER = 500;

/** Decides from the loudness of a microphone, 0 to 1, whether somebody is talking. */
export function makeEar(): { talks(level: number, now: number): boolean } {
  let heard = -Infinity;
  return {
    talks(level, now) {
      if (level > VOICE) heard = now;
      return now - heard <= QUIET_AFTER;
    },
  };
}
