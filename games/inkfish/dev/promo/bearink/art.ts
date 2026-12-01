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
import mouthMeta from './art/cut/mouth/mouths.json';
import { faceAt, type SpeechWord } from '../devstory/lipsync';
import { BEAR_BASE, BEAR_X, WATERLINE, type BearKey, type BearState, type FishKey, type FishState, type SalmonState } from '../bearfish/story';
import { BEAR_SCALE, PAWS } from './hold';
import { makeScenery, makeWaterFront } from './scenery';

/**
 * The pen-and-ink cut-outs (art/cut.py, from #173's sheets restyled into the InkFish look) and how they are drawn:
 * the same drawing rules as bearfish/art.ts, with bearink's own art, mouth sets, paw mask and the scenery drawn in code.
 * The bear: one PNG per pose, bottom-centre at BEAR_X/BEAR_BASE; poses with a mouth set (art/mouths.py) lip-sync
 * like Dewy (devstory/lipsync.ts). The fish and the salmon: one PNG per face, drawn centred and rotated.
 */


const MOUTH_URLS = import.meta.glob('./art/cut/mouth/*.png', { eager: true, query: '?url', import: 'default' });

export type ArtKey = BearKey | 'neutral' | FishKey | 'salmon' | 'salmon-flop';
const URLS: Readonly<Record<ArtKey, string>> = {
  grab, think, smart, amazed, shocked, dopey, swipe, neutral,
  'fish-open': fishOpen, 'fish-shut': fishShut, 'fish-worried': fishWorried, 'fish-horrified': fishHorrified, 'fish-grant': fishGrant, 'fish-sly': fishSly,
  salmon, 'salmon-flop': salmonFlop,
};
export const ART_KEYS = Object.keys(URLS) as readonly ArtKey[];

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
  /** Sky, treelines, rocks and river, drawn once. */
  readonly scenery: HTMLCanvasElement;
  /** The river below the waterline, faded in from it: drawn over the bear's legs. */
  readonly waterFront: HTMLCanvasElement;
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function loadArt(): Promise<Art> {
  const entries = await Promise.all(ART_KEYS.map(async (k) => [k, await loadImage(URLS[k])] as const));
  const patchEntries = await Promise.all(
    Object.entries(MOUTH_URLS).map(async ([path, url]) => [path.replace(/^.*\/|\.png$/g, ''), await loadImage(url as string)] as const),
  );
  const scenery = makeScenery();
  return {
    img: Object.fromEntries(entries) as Record<ArtKey, HTMLImageElement>,
    patches: Object.fromEntries(patchEntries),
    scenery,
    waterFront: makeWaterFront(scenery),
  };
}

export function drawScenery(ctx: CanvasRenderingContext2D, art: Art): void {
  ctx.drawImage(art.scenery, 0, 0);
}

export function drawWaterFront(ctx: CanvasRenderingContext2D, art: Art): void {
  ctx.drawImage(art.waterFront, 0, WATERLINE - 16);
}

export interface BearSpeech {
  readonly words: readonly SpeechWord[];
  readonly envelope: readonly number[];
}

/** Moves the context into pose-pixel space for `img` (bottom-centre anchor, body offset and tilt about the base). */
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

/** Redraws the grab pose's paw (PAWS, hold.ts) over the held fish. */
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
  glow.addColorStop(0, `rgba(255, 220, 110, ${0.4 * f.glow})`);
  glow.addColorStop(0.5, `rgba(255, 204, 80, ${0.16 * f.glow})`);
  glow.addColorStop(1, 'rgba(255, 204, 80, 0)');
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
