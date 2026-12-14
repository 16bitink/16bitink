/**
 * The painted cut-outs (art/cut/*.png, cut by art/cut.py from one generated
 * sheet): the couple, her hand with a golf ball (and without it), the hen walking, looking
 * down, sitting and startled, the nest box, and the vet with the four balls
 * in a steel dish. Loaded once before the short draws.
 */
export const PART_KEYS = ['couple', 'hand', 'hand-empty', 'hen-walk', 'hen-look', 'hen-sit', 'hen-startle', 'nestbox', 'vet'] as const;

export type PartKey = (typeof PART_KEYS)[number];
export type Art = Readonly<Record<PartKey, HTMLImageElement>>;

/** The golf ball in hand.png (px): where its centre is and its radius. */
export const HAND_BALL = { x: 535, y: 1140, r: 44 } as const;

const URLS = import.meta.glob<string>('./art/cut/*.png', { eager: true, query: '?url', import: 'default' });

function urlOf(key: PartKey): string {
  const url = URLS[`./art/cut/${key}.png`];
  if (!url) throw new Error(`golfballs: no art/cut/${key}.png`);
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
