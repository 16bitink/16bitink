/** The skies over the water. A level names one; the colours carry it onto the rock and the water below. */
type Rgb = readonly [number, number, number];

export interface SkyLook {
  /** Picture in art/tex. */
  readonly picture: string;
  /** Where the horizon lies in the picture, 0 at its lower edge. */
  readonly horizon: number;
  /** Size of the picture against the usual one. */
  readonly scale?: number;
  /** Light on rock that stands out of the water. */
  readonly light: Rgb;
  /** Water seen from above: far away, and where it glints. */
  readonly far: Rgb;
  readonly glint: Rgb;
  /** Lightning: the same picture with the bolts in it, and about how many seconds lie between two strikes. */
  readonly bolts?: { readonly picture: string; readonly every: number };
}

const LOOKS = {
  sunset: { picture: 'sky', horizon: 0.045, light: [1.15, 0.55, 0.5], far: [1, 0.36, 0.5], glint: [1, 0.75, 0.6] },
  morning: { picture: 'sky_morning', horizon: 0.055, light: [1.15, 1, 0.75], far: [0.95, 0.62, 0.3], glint: [0.75, 0.55, 0.3] },
  night: { picture: 'sky_night', horizon: 0.142, scale: 0.62, light: [0.3, 0.6, 0.95], far: [0.05, 0.3, 0.45], glint: [0.08, 0.32, 0.36] },
  storm: { picture: 'sky_storm', horizon: 0.095, light: [0.55, 0.45, 0.85], far: [0.04, 0.2, 0.32], glint: [0.08, 0.24, 0.3], bolts: { picture: 'sky_bolts', every: 8 } },
  canopy: { picture: 'sky_canopy', horizon: 0.13, scale: 0.8, light: [1.25, 0.85, 0.42], far: [0.62, 0.34, 0.1], glint: [0.42, 0.28, 0.1] },
  fireflies: { picture: 'sky_fireflies', horizon: 0.172, scale: 0.8, light: [0.55, 0.8, 0.6], far: [0.3, 0.2, 0.17], glint: [0.18, 0.26, 0.2] },
  rain: { picture: 'sky_rain', horizon: 0.05, scale: 0.8, light: [0.85, 0.95, 0.85], far: [0.4, 0.5, 0.3], glint: [0.4, 0.42, 0.24] },
  moon: { picture: 'sky_moon', horizon: 0.094, scale: 0.72, light: [0.75, 0.42, 0.95], far: [0.42, 0.12, 0.42], glint: [0.42, 0.18, 0.4] },
  aurora: { picture: 'sky_aurora', horizon: 0.1, scale: 0.8, light: [0.42, 0.85, 0.9], far: [0.1, 0.36, 0.42], glint: [0.16, 0.42, 0.36] },
  halo: { picture: 'sky_halo', horizon: 0.055, scale: 0.8, light: [1.15, 0.85, 0.8], far: [0.85, 0.5, 0.45], glint: [0.7, 0.5, 0.4] },
  comet: { picture: 'sky_comet', horizon: 0.042, scale: 0.8, light: [0.35, 0.6, 0.95], far: [0.06, 0.24, 0.42], glint: [0.12, 0.4, 0.46] },
  snowstorm: { picture: 'sky_snowstorm', horizon: 0.04, scale: 0.8, light: [1.15, 0.72, 0.6], far: [0.8, 0.36, 0.26], glint: [0.75, 0.42, 0.26] },
  ringed: { picture: 'sky_ringed', horizon: 0.055, scale: 0.8, light: [1.2, 0.78, 0.5], far: [0.9, 0.44, 0.2], glint: [0.7, 0.45, 0.24] },
  galaxy: { picture: 'sky_galaxy', horizon: 0.11, scale: 0.8, light: [0.42, 0.55, 0.95], far: [0.06, 0.12, 0.3], glint: [0.24, 0.24, 0.5] },
  twinsuns: { picture: 'sky_twinsuns', horizon: 0.073, scale: 0.8, light: [1.1, 0.86, 0.72], far: [0.62, 0.42, 0.32], glint: [0.6, 0.44, 0.34] },
  meteors: { picture: 'sky_meteors', horizon: 0.076, scale: 0.8, light: [0.85, 0.42, 0.75], far: [0.55, 0.12, 0.28], glint: [0.6, 0.22, 0.3] },
} as const satisfies Record<string, SkyLook>;

export type SkyName = keyof typeof LOOKS;
export const skyLook = (name: SkyName = 'sunset'): SkyLook => LOOKS[name];
