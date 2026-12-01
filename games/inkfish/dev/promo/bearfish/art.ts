import grab from './art/cut/grab.png?url';
import think from './art/cut/think.png?url';
import smart from './art/cut/smart.png?url';
import amazed from './art/cut/amazed.png?url';
import shocked from './art/cut/shocked.png?url';
import dopey from './art/cut/dopey.png?url';
import swipe from './art/cut/swipe.png?url';
import neutral from './art/cut/neutral.png?url';
import fishOpen from './art/cut/fish-open.png?url';
import fishShut from './art/cut/fish-shut.png?url';
import fishWorried from './art/cut/fish-worried.png?url';
import fishHorrified from './art/cut/fish-horrified.png?url';
import fishGrant from './art/cut/fish-grant.png?url';
import fishSly from './art/cut/fish-sly.png?url';
import salmon from './art/cut/salmon.png?url';
import salmonFlop from './art/cut/salmon-flop.png?url';
import river from './art/raw/river-tall.png?url';
import mouthMeta from './art/cut/mouth/mouths.json';
import { faceAt, type SpeechWord } from '../devstory/lipsync';
import { BEAR_BASE, BEAR_SCALE, BEAR_X, H, W, WATERLINE, type BearKey, type BearState, type FishKey, type FishState, type SalmonState } from './story';

/**
 * The painted cut-outs (art/cut.py, from the generated sheets in art/raw) and how they are drawn.
 * The bear: one PNG per pose, bottom-centre at BEAR_X/BEAR_BASE; poses with a mouth set (art/mouths.py) lip-sync
 * like Dewy (devstory/lipsync.ts). The fish and the salmon: one PNG per face, drawn centred and rotated.
 */

const MOUTH_URLS = import.meta.glob('./art/cut/mouth/*.png', { eager: true, query: '?url', import: 'default' });

export type ArtKey = BearKey | 'neutral' | FishKey | 'salmon' | 'salmon-flop' | 'river';
const URLS: Readonly<Record<ArtKey, string>> = {
  grab, think, smart, amazed, shocked, dopey, swipe, neutral,
  'fish-open': fishOpen, 'fish-shut': fishShut, 'fish-worried': fishWorried, 'fish-horrified': fishHorrified, 'fish-grant': fishGrant, 'fish-sly': fishSly,
  salmon, 'salmon-flop': salmonFlop, river,
};

type Placement = readonly [number, number, number, number];
interface MouthMeta {
  readonly mouth: Placement;
  readonly eye: Placement | null;
}
const MOUTHS = mouthMeta as unknown as Readonly<Record<string, MouthMeta>>;
export const TALKING_POSES: readonly string[] = Object.keys(MOUTHS);

export interface Art {
  readonly img: Readonly<Record<ArtKey, HTMLImageElement>>;
  readonly patches: Readonly<Record<string, HTMLImageElement>>;
  /** The river below the waterline, faded in from it: drawn over the bear's legs. */
  readonly waterFront: HTMLCanvasElement;
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

/** River below the waterline with a soft top edge, so the bear stands knee-deep in it. */
function makeWaterFront(bg: HTMLImageElement): HTMLCanvasElement {
  const top = WATERLINE - 16;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H - top;
  const g = c.getContext('2d')!;
  g.drawImage(bg, 0, -top, W, H);
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createLinearGradient(0, 0, 0, c.height);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(28 / c.height, 'rgba(0,0,0,0.55)');
  fade.addColorStop(70 / c.height, 'rgba(0,0,0,0.82)');
  fade.addColorStop(1, 'rgba(0,0,0,0.94)');
  g.fillStyle = fade;
  g.fillRect(0, 0, W, c.height);
  return c;
}

export async function loadArt(): Promise<Art> {
  const entries = await Promise.all((Object.keys(URLS) as ArtKey[]).map(async (k) => [k, await loadImage(URLS[k])] as const));
  const img = Object.fromEntries(entries) as Record<ArtKey, HTMLImageElement>;
  const patchEntries = await Promise.all(
    Object.entries(MOUTH_URLS).map(async ([path, url]) => [path.replace(/^.*\/|\.png$/g, ''), await loadImage(url)] as const),
  );
  return { img, patches: Object.fromEntries(patchEntries), waterFront: makeWaterFront(img.river) };
}

export function drawRiver(ctx: CanvasRenderingContext2D, art: Art): void {
  ctx.drawImage(art.img.river, 0, 0, W, H);
}

export function drawWaterFront(ctx: CanvasRenderingContext2D, art: Art): void {
  ctx.drawImage(art.waterFront, 0, WATERLINE - 16);
}

export interface BearSpeech {
  readonly words: readonly SpeechWord[];
  readonly envelope: readonly number[];
}

/** Moves the context into pose-pixel space for `key` (bottom-centre anchor, body offset and tilt about the base). */
function enterPose(ctx: CanvasRenderingContext2D, img: HTMLImageElement, s: BearState, lift: number): void {
  ctx.translate(BEAR_X + s.dx, BEAR_BASE + s.dy - lift);
  ctx.rotate(s.tilt);
  ctx.scale(BEAR_SCALE, BEAR_SCALE);
  ctx.translate(-img.naturalWidth / 2, -img.naturalHeight);
}

/** Pastes one mouth (A-F) or eye (G, H) patch, in pose pixels. */
export function drawPatch(ctx: CanvasRenderingContext2D, art: Art, key: string, part: 'mouth' | 'eye', letter: string): void {
  const place = MOUTHS[key]?.[part];
  const patch = art.patches[`${key}-${letter}`];
  if (place && patch) ctx.drawImage(patch, place[0], place[1], place[2], place[3]);
}

function drawPose(ctx: CanvasRenderingContext2D, art: Art, key: BearKey, s: BearState, t: number, alpha: number, speech: BearSpeech): void {
  const img = art.img[key];
  const level = speech.envelope[Math.floor(t * 30)] ?? 0;
  ctx.save();
  ctx.globalAlpha = alpha;
  enterPose(ctx, img, s, level * 7);
  ctx.drawImage(img, 0, 0);
  if (MOUTHS[key]) {
    const face = faceAt(speech.words, speech.envelope, t, 3);
    drawPatch(ctx, art, key, 'mouth', face.mouth);
    if (face.eyes) drawPatch(ctx, art, key, 'eye', face.eyes === 'blink' ? 'G' : 'H');
  }
  ctx.restore();
}

/** The bear at loop time t: the pose (crossfading into the next), lip-synced where the pose has a mouth set. */
export function drawBear(ctx: CanvasRenderingContext2D, art: Art, s: BearState, t: number, speech: BearSpeech): void {
  if (s.mix < 1) drawPose(ctx, art, s.from, s, t, 1, speech);
  drawPose(ctx, art, s.to, s, t, s.mix < 1 ? s.mix : 1, speech);
}

/** The grab pose's right paw and wrist (an ellipse in pose pixels), drawn again over the fish's tail and lower fin so he holds it; the head stays in front of the left paw, so its mouth shows. */
const PAWS: readonly (readonly [number, number, number, number])[] = [[398, 96, 62, 96]];

export function drawGrabPaws(ctx: CanvasRenderingContext2D, art: Art, s: BearState, alpha: number): void {
  if (alpha <= 0) return;
  const img = art.img.grab;
  ctx.save();
  ctx.globalAlpha = alpha;
  enterPose(ctx, img, s, 0);
  ctx.beginPath();
  for (const [x, y, rx, ry] of PAWS) {
    ctx.moveTo(x + rx, y);
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }
  ctx.clip();
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

export function drawFish(ctx: CanvasRenderingContext2D, art: Art, f: FishState): void {
  if (f.alpha <= 0 || f.width <= 0) return;
  const img = art.img[f.key];
  const h = (img.naturalHeight / img.naturalWidth) * f.width;
  ctx.save();
  ctx.globalAlpha = f.alpha;
  ctx.translate(f.x, f.y);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, f.width * 0.7);
  glow.addColorStop(0, `rgba(255, 214, 102, ${0.42 * f.glow})`);
  glow.addColorStop(0.5, `rgba(255, 196, 70, ${0.18 * f.glow})`);
  glow.addColorStop(1, 'rgba(255, 196, 70, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-f.width, -f.width, f.width * 2, f.width * 2);
  ctx.rotate(f.rot);
  ctx.drawImage(img, -f.width / 2, -h / 2, f.width, h);
  ctx.restore();
}

export function drawSalmon(ctx: CanvasRenderingContext2D, art: Art, s: SalmonState | null): void {
  if (!s || s.alpha <= 0) return;
  const img = art.img[s.key];
  const h = (img.naturalHeight / img.naturalWidth) * s.width;
  ctx.save();
  ctx.globalAlpha = s.alpha;
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);
  ctx.drawImage(img, -s.width / 2, -h / 2, s.width, h);
  ctx.restore();
}
