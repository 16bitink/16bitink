import { drawGuides } from '../thumbnailKit';
import { drawGotoutThumbnail, GOTOUT_THUMBNAILS, type GotoutThumbnail } from './thumbnails';

/**
 * Dev-only page for the fourteenth long-form video's thumbnails (1280x720):
 * /promo/gotout/thumbnail.html?v=exit|xray|face, ?guides outlines the duration
 * badge's corner. `node dev/promo/gotout/saveThumbnails.mjs` saves all three as
 * PNGs with a check sheet.
 */
const canvas = document.getElementById('thumbnail') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingQuality = 'high';

const params = new URLSearchParams(location.search);
const requested = params.get('v') ?? GOTOUT_THUMBNAILS[0];
if (!(GOTOUT_THUMBNAILS as readonly string[]).includes(requested)) throw new Error(`Unknown thumbnail "${requested}": use one of ${GOTOUT_THUMBNAILS.join(', ')}`);

const fonts = ['400 200px "Luckiest Guy"'];
await Promise.all(fonts.map((f) => document.fonts.load(f)));
if (!fonts.every((f) => document.fonts.check(f))) throw new Error('Thumbnail fonts did not load');

drawGotoutThumbnail(ctx, requested as GotoutThumbnail);
if (params.has('guides')) drawGuides(ctx);

declare global {
  interface Window { thumbnailReady?: boolean }
}
window.thumbnailReady = true;
