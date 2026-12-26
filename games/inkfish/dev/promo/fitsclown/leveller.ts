import { RATE } from '../audioKit';

/**
 * Evens out a looping mix so it is loud on a phone: quiet sounds and the bed
 * come up a lot, the hits hardly at all, then the whole is set to its peak.
 * The level is followed twice round, so the gain flows across the loop point.
 */
const ATTACK_S = 0.002;
const RELEASE_S = 0.09;
/** Output level = input level to this power: 1 leaves the dynamics, 0 flattens them. */
const KEEP = 0.38;
/** Below this the bed is left as quiet as it is. */
const FLOOR = 0.012;
/** Highest sample, about -5 dB: room for the video's lossy audio. */
const PEAK = 0.56;

const fall = (seconds: number): number => Math.exp(-1 / (seconds * RATE));

/** The loudest channel's level at every sample, quick to rise and slow to fall. */
function follow(channels: readonly Float32Array[]): Float32Array {
  const n = channels[0]!.length;
  const env = new Float32Array(n);
  const [up, down] = [fall(ATTACK_S), fall(RELEASE_S)];
  let e = 0;
  for (let i = 0; i < 2 * n; i++) {
    const now = Math.max(...channels.map((ch) => Math.abs(ch[i % n]!)));
    const k = now > e ? up : down;
    e = now + (e - now) * k;
    env[i % n] = e;
  }
  return env;
}

export function level(channels: readonly Float32Array[]): Float32Array[] {
  const env = follow(channels);
  const raised = channels.map((ch) => ch.map((v, i) => v * Math.max(FLOOR, env[i]!) ** (KEEP - 1)));
  // Attacks slip past the follower: round those tips off softly.
  const soft = raised.map((ch) => ch.map((v) => Math.tanh(v * 1.5)));
  const top = soft.reduce((m, ch) => ch.reduce((a, v) => Math.max(a, Math.abs(v)), m), 1e-6);
  return soft.map((ch) => ch.map((v) => (v * PEAK) / top));
}
