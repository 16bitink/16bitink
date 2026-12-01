import { drawGuides } from '../thumbnailKit';
import { drawWhalesizeThumbnail, WHALESIZE_THUMBNAILS, type WhalesizeThumbnail } from './thumbnails';

/**
 * Dev-only page for the eleventh long-form video's thumbnails (1280x720), the
 * whalesize copy of dev/thumbnail.html: /promo/whalesize/thumbnail.html?v=A|B|C,
 * ?guides outlines the duration badge's corner. `node dev/promo/whalesize/saveThumbnails.mjs`
 * saves all three as PNGs with a check sheet.
 */
const canvas = document.getElementById('thumbnail') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingQuality = 'high';

const params = new URLSearchParams(location.search);
const requested = params.get('v') ?? WHALESIZE_THUMBNAILS[0];
if (!(WHALESIZE_THUMBNAILS as readonly string[]).includes(requested)) throw new Error(`Unknown thumbnail "${requested}": use one of ${WHALESIZE_THUMBNAILS.join(', ')}`);

const fonts = ['700 200px Silkscreen', '400 200px "Luckiest Guy"'];
await Promise.all(fonts.map((f) => document.fonts.load(f)));
if (!fonts.every((f) => document.fonts.check(f))) throw new Error('Thumbnail fonts did not load');

await drawWhalesizeThumbnail(ctx, requested as WhalesizeThumbnail);
if (params.has('guides')) drawGuides(ctx);

declare global {
  interface Window { thumbnailReady?: boolean }
}
window.thumbnailReady = true;
