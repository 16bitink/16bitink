/**
 * Soft radial lights, baked once as small canvases and scaled in the scene:
 * the night's light pool (white, used to erase the darkness), a Glowbug's
 * blue flash, a vent's warm glow and a Sparker's charge. Gradients only, no
 * per-frame canvas work.
 */
export const LIGHT_PX = 128;
/**
 * The rim stop is black as well as clear: textures upload unpremultiplied, so
 * under ADD a clear-but-coloured rim would still add its colour and show the
 * sprite's square.
 */
const CLEAR = 'rgba(0,0,0,0)';

export const LIGHT_KEYS = {
  pool: 'light-pool',
  blue: 'light-blue',
  warm: 'light-warm',
  spark: 'light-spark',
  heat: 'light-heat',
} as const;

function radial(stops: readonly (readonly [number, string])[]): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = LIGHT_PX;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const h = LIGHT_PX / 2;
  const g = ctx.createRadialGradient(h, h, 0, h, h, h);
  for (const [at, col] of stops) g.addColorStop(at, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LIGHT_PX, LIGHT_PX);
  return c;
}

export function lightBakes(): readonly { readonly key: string; readonly make: () => HTMLCanvasElement }[] {
  return [
    // smooth falloff (no hard rim): a pool of lamp light
    { key: LIGHT_KEYS.pool, make: () => radial([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,0.92)'], [0.75, 'rgba(255,255,255,0.45)'], [1, CLEAR]]) },
    { key: LIGHT_KEYS.blue, make: () => radial([[0, 'rgba(120,200,255,0.6)'], [0.3, 'rgba(80,165,250,0.42)'], [0.65, 'rgba(60,130,235,0.16)'], [1, CLEAR]]) },
    { key: LIGHT_KEYS.warm, make: () => radial([[0, 'rgba(255,214,140,0.85)'], [0.35, 'rgba(246,160,80,0.45)'], [0.7, 'rgba(226,112,52,0.16)'], [1, CLEAR]]) },
    // a vent's hot plume, drawn with normal blending so it reads on the amber water: deep madder, flat to the rim
    { key: LIGHT_KEYS.heat, make: () => radial([[0, 'rgba(206,70,34,0.62)'], [0.55, 'rgba(214,88,44,0.4)'], [0.85, 'rgba(220,100,50,0.22)'], [1, 'rgba(220,100,50,0)']]) },
    { key: LIGHT_KEYS.spark, make: () => radial([[0, 'rgba(255,250,200,0.95)'], [0.3, 'rgba(250,220,90,0.55)'], [1, CLEAR]]) },
  ];
}

/** Scale that makes a light texture `radiusPx` in radius. */
export const lightScale = (radiusPx: number): number => (radiusPx * 2) / LIGHT_PX;
