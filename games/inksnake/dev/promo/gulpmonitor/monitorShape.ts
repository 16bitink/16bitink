/** The water monitor's width (art units) at `a` units from its nose, from the game's own build table (rainforestCrittersMonitor.ts). */
const WIDTH: readonly (readonly [number, number])[] = [
  [0, 2], [2.5, 4.6], [7, 6.6], [11.5, 8.4], [14.5, 8.6], [17.5, 7], [21, 7.6], [26, 13.6], [33, 21], [43, 20.4], [50, 14.6], [54, 10.4], [65, 7.4], [80, 4.8], [100, 2.4], [116, 0.6],
];

export function monitorWidth(a: number): number {
  if (a <= 0) return WIDTH[0]![1];
  for (let i = 1; i < WIDTH.length; i++) {
    const [s1, w1] = WIDTH[i]!;
    if (a > s1) continue;
    const [s0, w0] = WIDTH[i - 1]!;
    return w0 + ((w1 - w0) * (a - s0)) / (s1 - s0);
  }
  return WIDTH[WIDTH.length - 1]![1];
}
