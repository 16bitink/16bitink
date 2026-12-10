import { drawGuides } from '../thumbnailKit';
import { drawOrcapodThumbnail, ORCAPOD_THUMBNAILS, type OrcapodThumbnail } from './thumbnails';

/**
 * Dev-only page for the thirteenth long-form video's thumbnails (1280x720):
 * /promo/orcapod/thumbnail.html?v=lineup|boss|lvl, ?guides outlines the duration
 * badge's corner. `node dev/promo/orcapod/saveThumbnails.mjs` saves all three as
 * PNGs with a check sheet.
 */
const canvas = document.getElementById('thumbnail') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingQuality = 'high';

const params = new URLSearchParams(location.search);
const requested = params.get('v') ?? ORCAPOD_THUMBNAILS[0];
if (!(ORCAPOD_THUMBNAILS as readonly string[]).includes(requested)) throw new Error(`Unknown thumbnail "${requested}": use one of ${ORCAPOD_THUMBNAILS.join(', ')}`);

const fonts = ['400 200px "Luckiest Guy"'];
await Promise.all(fonts.map((f) => document.fonts.load(f)));
if (!fonts.every((f) => document.fonts.check(f))) throw new Error('Thumbnail fonts did not load');

await drawOrcapodThumbnail(ctx, requested as OrcapodThumbnail);
if (params.has('guides')) drawGuides(ctx);

declare global {
  interface Window { thumbnailReady?: boolean }
}
window.thumbnailReady = true;
