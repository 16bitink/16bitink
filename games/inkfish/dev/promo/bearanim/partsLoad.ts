import salmon from '../bearink/art/cut/salmon.png?url';
import { buildSkins, setSkins } from './meshes';
import { FORE, PAWS, SIZES, UPPER, setParts, type LoadedParts, type PartKey } from './parts';

/**
 * Loads the cut-out parts (art/cut/*.png and bearink's salmon) and builds the derived pieces: each forearm without
 * its paw and its paw alone (so an open or gripping paw can take the paw's place), and each upper arm with its shoulder end
 * feathered into the torso; then the skinned meshes (meshes.ts).
 */

const URLS = import.meta.glob('./art/cut/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** The torso is drawn from its cleaned copy (art/clean_torso.py: no painted hanging arms down its flanks). */
const FILE: Partial<Record<PartKey, string>> = { torso: 'torso-clean' };

function urlOf(key: PartKey): string {
  if (key === 'salmon') return salmon;
  const url = URLS[`./art/cut/${FILE[key] ?? key}.png`];
  if (!url) throw new Error(`bearanim: no art/cut/${key}.png`);
  return url;
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('bearanim: no 2d context');
  return [c, ctx];
}

/** The forearm faded out past its wrist (keep = 'arm'), or only its paw, faded in before the wrist (keep = 'paw'). */
function splitFore(img: HTMLImageElement, side: 'l' | 'r', keep: 'arm' | 'paw'): HTMLCanvasElement {
  const [c, ctx] = canvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  const f = FORE[side];
  const dx = f.paw.x - f.b.x;
  const sgn = Math.sign(dx);
  // the fade runs along the forearm, from just before the wrist to just past it
  const g = keep === 'arm' ? ctx.createLinearGradient(f.b.x + sgn * 18, 0, f.b.x + sgn * 52, 0) : ctx.createLinearGradient(f.b.x - sgn * 14, 0, f.b.x + sgn * 22, 0);
  if (keep === 'arm') {
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.35, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
  }
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

/**
 * The upper arm with both ends feathered: the shoulder end fades into the torso's fur, the elbow end into the forearm
 * (drawn under it), so neither joint shows a seam. Each fade is a soft disc centred past the joint, out on the cap.
 */
function endsFaded(img: HTMLImageElement, side: 'l' | 'r'): HTMLCanvasElement {
  const [c, ctx] = canvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  const { a, b } = UPPER[side];
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  ctx.globalCompositeOperation = 'destination-out';
  for (const [p, sgn] of [[a, -1], [b, 1]] as const) {
    const cx = p.x + sgn * ux * 58;
    const cy = p.y + sgn * uy * 58;
    const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, 56);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  return c;
}

/** The forearm (paw already faded off) with its elbow end feathered too: laid over a folded arm's upper arm. */
function elbowFaded(bare: HTMLCanvasElement, side: 'l' | 'r'): HTMLCanvasElement {
  const [c, ctx] = canvas(bare.width, bare.height);
  ctx.drawImage(bare, 0, 0);
  const { a, b } = FORE[side];
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const cx = a.x - ((b.x - a.x) / len) * 40;
  const cy = a.y - ((b.y - a.y) / len) * 40;
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 110);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

/** An extra paw with its wrist stub fading out past the wrist point (away from the paw), into the forearm under it. */
function stubFaded(img: HTMLImageElement, key: keyof typeof PAWS): HTMLCanvasElement {
  const [c, ctx] = canvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  const { wrist, c: pc } = PAWS[key];
  const len = Math.hypot(wrist.x - pc.x, wrist.y - pc.y);
  const ux = (wrist.x - pc.x) / len;
  const uy = (wrist.y - pc.y) / len;
  const g = ctx.createLinearGradient(wrist.x - ux * 16, wrist.y - uy * 16, wrist.x + ux * 34, wrist.y + uy * 34);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

export async function loadParts(): Promise<LoadedParts> {
  const keys = Object.keys(SIZES) as PartKey[];
  const imgs = await Promise.all(keys.map((k) => loadImage(urlOf(k))));
  const img = Object.fromEntries(keys.map((k, i) => [k, imgs[i]!])) as Record<PartKey, HTMLImageElement>;
  const bare = { l: splitFore(img['fore-l'], 'l', 'arm'), r: splitFore(img['fore-r'], 'r', 'arm') };
  const loaded: LoadedParts = {
    img,
    bare,
    paws: { 'paw-open': stubFaded(img['paw-open'], 'paw-open'), 'paw-grip': stubFaded(img['paw-grip'], 'paw-grip'), 'paw-chin': stubFaded(img['paw-chin'], 'paw-chin') },
    foreTop: { l: elbowFaded(bare.l, 'l'), r: elbowFaded(bare.r, 'r') },
    pawOf: { l: splitFore(img['fore-l'], 'l', 'paw'), r: splitFore(img['fore-r'], 'r', 'paw') },
    upper: { l: endsFaded(img['upper-l'], 'l'), r: endsFaded(img['upper-r'], 'r') },
  };
  setParts(loaded);
  setSkins(buildSkins(loaded));
  return loaded;
}
