/**
 * The painted cut-outs (art/cut/*.png, cut by art/cut.py from two generated sheets): the warthog's parts and its
 * lying pose, and six banded mongoose poses. Loaded once before the short draws.
 */

export const PART_KEYS = [
  'hog-lie', 'hog-body', 'hog-fore-near', 'hog-fore-far', 'hog-hind-near', 'hog-hind-far', 'hog-tail',
  'mon-trot', 'mon-stand', 'mon-pick', 'mon-chew', 'mon-chew-open', 'mon-look',
] as const;

export type PartKey = (typeof PART_KEYS)[number];
export type Art = Readonly<Record<PartKey, HTMLImageElement>>;

const URLS = import.meta.glob<string>('./art/cut/*.png', { eager: true, query: '?url', import: 'default' });

function urlOf(key: PartKey): string {
  const url = URLS[`./art/cut/${key}.png`];
  if (!url) throw new Error(`timon: no art/cut/${key}.png`);
  return url;
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function loadArt(): Promise<Art> {
  const imgs = await Promise.all(PART_KEYS.map((k) => loadImage(urlOf(k))));
  return Object.fromEntries(PART_KEYS.map((k, i) => [k, imgs[i]!])) as Record<PartKey, HTMLImageElement>;
}

/** A scratch canvas. */
export function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('timon: no 2d context');
  return [c, ctx];
}
