/**
 * The master: lifts the finished loop by `gain` and holds its peaks under
 * `ceiling` by turning it down just round each peak (both channels together,
 * so nothing shifts sideways). It works round the loop point, so the end still
 * flows into the start.
 */
export function limitLoop(channels: readonly Float32Array[], gain: number, ceiling: number, window: number): Float32Array[] {
  const n = channels[0]!.length;
  const block = Math.max(1, Math.round(window / 4));
  const blocks = Math.ceil(n / block);
  // What each block needs, then the least of it and its neighbours, so the gain is down before the peak comes.
  const need = Array.from({ length: blocks }, (_, b) => {
    let peak = 0;
    for (const ch of channels) for (let i = b * block; i < Math.min(n, (b + 1) * block); i++) peak = Math.max(peak, Math.abs(ch[i]! * gain));
    return peak > ceiling ? ceiling / peak : 1;
  });
  const at = (list: readonly number[], b: number): number => list[((b % blocks) + blocks) % blocks]!;
  const REACH = 4;
  const around = Array.from({ length: 2 * REACH + 1 }, (_, i) => i - REACH);
  const held = need.map((_, b) => Math.min(...around.map((d) => at(need, b + d))));
  // An average of held values can't rise above what any block in its reach needs.
  const inner = around.filter((d) => Math.abs(d) < REACH);
  const eased = held.map((_, b) => inner.reduce((s, d) => s + at(held, b + d), 0) / inner.length);
  return channels.map((ch) => ch.map((v, i) => {
    const p = i / block - 0.5;
    const b = Math.floor(p);
    const g = at(eased, b) + (at(eased, b + 1) - at(eased, b)) * (p - b);
    return v * gain * g;
  }));
}
