import { pt } from '../../../src/art/kit';
import { mix } from '../../../src/art/wash';

/**
 * The spectacled cobra's colours (Naja naja, the tan-brown form common in
 * peninsular India): a glossy mid-brown back, darker at the scale edges; the
 * belly and the front of the hood pale cream, buff towards the hood's rims;
 * the throat's dark spots and band near black-brown.
 */
export const C = {
  /** The body's round, from the side away from the light to the lit side. */
  body: ['#33210c', '#432c12', '#533818', '#62441f', '#715026', '#7f5c2d', '#8d6835', '#9a743e', '#a68048', '#b08b52'],
  shine: '#f6e2b6', bounce: '#7a5a34',
  /** The hood's front, from its rim in to the middle of the throat. */
  front: ['#46301a', '#5c4020', '#70502a', '#835f33', '#94703f', '#a3804c', '#b4935e', '#c6a874', '#d6bc8a', '#e2cc9d', '#ead8ad', '#efe0b8'],
  band: '#2b1c0b', plate: '#8a7148',
  head: '#8a6634', headLit: '#b48d55', headDeep: '#5c4120',
  lip: '#ead8a8', lipDeep: '#c2a874',
  iris: '#8a5a26', mouth: '#efc3bc', mouthDeep: '#c98f8a', fang: '#fbf6ea', tongue: '#17120e',
  line: '#1c140b', light: '#fff3d6', shade: '#24170a',
} as const;

/** The light comes from the upper left (a unit vector). */
export const LIGHT = pt(-0.42, -0.91);

/** `stops` spread out to `n` colours, so bands painted with them step too finely to see. */
export function ramp(stops: readonly string[], n: number): string[] {
  return Array.from({ length: n }, (_, i) => {
    const u = (i / (n - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(u));
    return mix(stops[k]!, stops[k + 1]!, u - k);
  });
}
