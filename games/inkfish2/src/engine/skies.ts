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
} as const satisfies Record<string, SkyLook>;

export type SkyName = keyof typeof LOOKS;
export const skyLook = (name: SkyName = 'sunset'): SkyLook => LOOKS[name];
