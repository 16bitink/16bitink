/** The small map in the corner. On a phone it is a round lens on the water around you, and a tap shows all of it. */
import type { Chart } from './chart';
import { pressButton } from './dom';

/** Screens lower or narrower than this get the lens. */
const SMALL = 600;

export interface MapButton { readonly root: HTMLElement; dispose(): void }

export function mapButton(host: HTMLElement, chart: Chart): MapButton {
  let wide = false;
  const set = (): void => {
    const lens = host.classList.contains('touch') && Math.min(window.innerWidth, window.innerHeight) < SMALL;
    root.classList.toggle('lens', lens);
    root.classList.toggle('wide', lens && wide);
    root.disabled = !lens;
    chart.lens = lens && !wide;
    root.setAttribute('aria-label', !lens ? 'Map' : wide ? 'Show only the water around you' : 'Show the whole map');
  };
  const root = pressButton('chart', '', () => {
    wide = !wide;
    // Or the space bar would press it again instead of dashing.
    root.blur();
    set();
  });
  root.append(chart.canvas);
  set();
  // The first touch on a laptop, or a turned phone, changes what fits.
  const touched = new MutationObserver(set);
  touched.observe(host, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', set);
  return {
    root,
    dispose() {
      touched.disconnect();
      window.removeEventListener('resize', set);
    },
  };
}
