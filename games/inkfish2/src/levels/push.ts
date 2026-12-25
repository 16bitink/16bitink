/** Pushes a circle out of the rock, along the shortest way. `ox`, `oy` is where the circle sits, seen from `p`. */
export function pushOut(solid: (x: number, y: number) => number, p: { x: number; y: number }, ox: number, oy: number, r: number): void {
  for (let i = 0; i < 3; i++) {
    const x = p.x + ox;
    const y = p.y + oy;
    const d = solid(x, y);
    if (d >= r) return;
    const gx = solid(x + 0.08, y) - solid(x - 0.08, y);
    const gy = solid(x, y + 0.08) - solid(x, y - 0.08);
    const l = Math.hypot(gx, gy) || 1;
    p.x += (gx / l) * (r - d);
    p.y += (gy / l) * (r - d);
  }
}

/** Pushes a circle out of the crystals that are still whole. */
export function pushOffCrystals(crystals: readonly { readonly x: number; readonly y: number; readonly r: number; readonly broken: boolean }[], p: { x: number; y: number }, ox: number, oy: number, r: number): void {
  for (const c of crystals) {
    if (c.broken) continue;
    const dx = p.x + ox - c.x;
    const dy = p.y + oy - c.y;
    const d = Math.hypot(dx, dy) || 0.01;
    if (d >= c.r + r) continue;
    p.x += (dx / d) * (c.r + r - d);
    p.y += (dy / d) * (c.r + r - d);
  }
}

/** Nose and tail of a hunter, from its middle, and how thick it is there. For size 1. */
const ENDS = [[1.35, 0.4], [-1.3, 0.3], [0, 0.6]] as const;
/** Keeps a whole fish out of rock and crystals, not only its middle. */
export function pushFishOut(solid: (x: number, y: number) => number, p: { x: number; y: number }, dir: number, tilt: number, size: number, crystals: Parameters<typeof pushOffCrystals>[0] = []): void {
  for (const [at, r] of ENDS) {
    const [ox, oy] = [dir * Math.cos(tilt) * at * size, Math.sin(tilt) * at * size];
    pushOffCrystals(crystals, p, ox, oy, r * size);
    pushOut(solid, p, ox, oy, r * size);
  }
}
