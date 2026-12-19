import { drawGuides } from '../thumbnailKit';
import { drawOrcahuntThumbnail, ORCAHUNT_CUT_THUMBNAILS, ORCAHUNT_THUMBNAILS, type OrcahuntThumbnail } from './thumbnails';

/**
 * Dev-only page for the twelfth long-form video's thumbnails (1280x720), the
 * orcahunt copy of whalesize/thumbnail.html: /promo/orcahunt/thumbnail.html?v=mouth|ends|never (allbutone: the ~4.5-minute cut's),
 * ?guides outlines the duration badge's corner. `node dev/promo/orcahunt/saveThumbnails.mjs`
 * saves all three as PNGs with a check sheet.
 */
const canvas = document.getElementById('thumbnail') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingQuality = 'high';

const params = new URLSearchParams(location.search);
const requested = params.get('v') ?? ORCAHUNT_THUMBNAILS[0];
const known: readonly string[] = [...ORCAHUNT_THUMBNAILS, ...ORCAHUNT_CUT_THUMBNAILS];
if (!known.includes(requested)) throw new Error(`Unknown thumbnail "${requested}": use one of ${known.join(', ')}`);

const fonts = ['400 200px "Luckiest Guy"'];
await Promise.all(fonts.map((f) => document.fonts.load(f)));
if (!fonts.every((f) => document.fonts.check(f))) throw new Error('Thumbnail fonts did not load');

await drawOrcahuntThumbnail(ctx, requested as OrcahuntThumbnail);
if (params.has('guides')) drawGuides(ctx);

declare global {
  interface Window { thumbnailReady?: boolean }
}
window.thumbnailReady = true;
