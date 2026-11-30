/// <reference types="vite/client" />
import waterUrl from '../img/water-tile.png?url';
import dryUrl from '../img/dry-glass.png?url';
import edgeUrl from '../img/drop-edge.png?url';
import menuUrl from '../img/menu-title.webp?url';
import whirlyIdle from '../img/whirly-idle.png?url';
import whirlyPulling from '../img/whirly-pulling.png?url';
import whirlyTired from '../img/whirly-tired.png?url';
import whirlyDefeated from '../img/whirly-defeated.png?url';
import dParamecium from '../img/depth-paramecium.png?url';
import dRotifer from '../img/depth-rotifer.png?url';
import dWaterflea from '../img/depth-waterflea.png?url';
import dCopepod from '../img/depth-copepod.png?url';
import dHydra from '../img/depth-hydra.png?url';
import dVorticella from '../img/depth-vorticella.png?url';

/**
 * The generated images (src/art/img, see manifest.json), loaded once as
 * HTMLImageElements: the backdrop and editor draw them on 2D canvases and
 * the play scene adds them to Phaser as textures.
 */
export const MENU_URL = menuUrl;

export const WHIRLY_POSES = ['idle', 'pulling', 'tired', 'defeated'] as const;
export type WhirlyPose = (typeof WHIRLY_POSES)[number];
const WHIRLY_URLS: Readonly<Record<WhirlyPose, string>> = { idle: whirlyIdle, pulling: whirlyPulling, tired: whirlyTired, defeated: whirlyDefeated };
const DEPTH_URLS = [dParamecium, dRotifer, dWaterflea, dCopepod, dHydra, dVorticella] as const;
/** Whirly's anchor (manifest: foot at the bottom centre). */
export const WHIRLY_ANCHOR = { x: 0.5, y: 1 } as const;

export interface WorldImages {
  readonly water: HTMLImageElement;
  readonly dry: HTMLImageElement;
  readonly edge: HTMLImageElement;
  readonly menu: HTMLImageElement;
  readonly whirly: Readonly<Record<WhirlyPose, HTMLImageElement>>;
  readonly depth: readonly HTMLImageElement[];
}

function load(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`could not load ${url}`));
    img.src = url;
  });
}

/** Loads every image; `progress` gets 0..1 as they arrive. Rejects if one fails. */
export async function loadWorldImages(progress: (f: number) => void): Promise<WorldImages> {
  const urls = [waterUrl, dryUrl, edgeUrl, menuUrl, ...WHIRLY_POSES.map((p) => WHIRLY_URLS[p]), ...DEPTH_URLS];
  let done = 0;
  const imgs = await Promise.all(urls.map((u) => load(u).then((img) => {
    done += 1;
    progress(done / urls.length);
    return img;
  })));
  const [water, dry, edge, menu, wi, wp, wt, wd, ...depth] = imgs as [HTMLImageElement, ...HTMLImageElement[]];
  return { water, dry: dry!, edge: edge!, menu: menu!, whirly: { idle: wi!, pulling: wp!, tired: wt!, defeated: wd! }, depth };
}

export const whirlyKey = (pose: string): string => `whirly-${(WHIRLY_POSES as readonly string[]).includes(pose) ? pose : 'idle'}`;
