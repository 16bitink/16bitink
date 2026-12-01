import bayAlert from './cut/bay-alert.png?url';
import bayShock from './cut/bay-shock.png?url';
import chestnutAlert from './cut/chestnut-alert.png?url';
import chestnutShock from './cut/chestnut-shock.png?url';

/**
 * The painted horses: cut-outs (art/cut.py) from one generated sheet (art/raw/sheet-d.png), a bay and a
 * chestnut, each alert and startled, side on, facing left, standing square. Drawn with the pool's surface
 * at the knees (WATER_ROW), placed by the near foreleg's front edge, so the chin of an eel lands on it.
 * The startled pose is shifted so its legs stand where the alert pose's did; a jolt tips the whole horse
 * back on its hind hooves (its forehand lifts) and shakes it.
 */

export type Coat = 'bay' | 'chestnut';
type PoseKey = `${Coat}-${'alert' | 'shock'}`;

/** The cut-out's row (px) where the pool's surface sits: just under the knees. */
export const WATER_ROW = 505;
/** The hind hooves, the pivot the horse tips back on (cut-out px, alert pose). */
const HIND: Readonly<{ x: number; y: number }> = { x: 520, y: 640 };

/** Near foreleg's front edge at the forearm (cut-out row 420) in each cut-out, measured from its alpha. */
const LEG_X: Readonly<Record<PoseKey, number>> = { 'bay-alert': 162, 'bay-shock': 132, 'chestnut-alert': 175, 'chestnut-shock': 132 };
const URLS: Readonly<Record<PoseKey, string>> = { 'bay-alert': bayAlert, 'bay-shock': bayShock, 'chestnut-alert': chestnutAlert, 'chestnut-shock': chestnutShock };

export type HorseArt = Readonly<Record<PoseKey, HTMLImageElement>>;

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function loadHorses(): Promise<HorseArt> {
  const keys = Object.keys(URLS) as PoseKey[];
  const imgs = await Promise.all(keys.map((k) => loadImage(URLS[k])));
  return Object.fromEntries(keys.map((k, i) => [k, imgs[i]!])) as Record<PoseKey, HTMLImageElement>;
}

export interface PaintedHorse {
  readonly coat: Coat;
  /** Screen x of the near foreleg's front edge (at the forearm). */
  readonly leg: number;
  /** Screen y of the pool's surface at its knees. */
  readonly water: number;
  /** Screen px per cut-out px. */
  readonly scale: number;
  /** Startled: head flung up, mouth open. */
  readonly shock: boolean;
  /** Radians tipped back on the hind hooves (forehand up). */
  readonly tip?: number;
  /** A shake, screen px. */
  readonly dx?: number;
  readonly dy?: number;
  /** 0 .. 1: the dusk's shade over the coat. */
  readonly dusk?: number;
}

/** The forelegs' centres at the water row (near, far), cut-out columns of the alert pose: where the wet rings go. */
export const FORELEGS: Readonly<Record<Coat, readonly [number, number]>> = { bay: [190, 249], chestnut: [200, 260] };

/** Screen x of a cut-out column of the alert pose (for the legs' wet rings). */
export function columnX(h: Pick<PaintedHorse, 'coat' | 'leg' | 'scale'>, col: number): number {
  return h.leg + (col - LEG_X[`${h.coat}-alert`]) * h.scale;
}

const TINTS = new Map<HTMLImageElement, Map<number, HTMLCanvasElement>>();

/** The cut-out under the dusk: a warm-dark shade over the coat, lighter up the back (built once per pose and amount). */
function tinted(img: HTMLImageElement, dusk: number): HTMLCanvasElement {
  const byAmount = TINTS.get(img) ?? new Map<number, HTMLCanvasElement>();
  TINTS.set(img, byAmount);
  const hit = byAmount.get(dusk);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  const shade = g.createLinearGradient(0, 0, 0, img.height);
  shade.addColorStop(0, `rgba(60,24,40,${0.12 * dusk})`);
  shade.addColorStop(1, `rgba(30,12,20,${0.4 * dusk})`);
  g.fillStyle = shade;
  g.fillRect(0, 0, img.width, img.height);
  byAmount.set(dusk, c);
  return c;
}

export function drawPaintedHorse(ctx: CanvasRenderingContext2D, art: HorseArt, h: PaintedHorse): void {
  const key: PoseKey = `${h.coat}-${h.shock ? 'shock' : 'alert'}`;
  const img = art[key];
  const s = h.scale;
  // The cut-out's top-left so its near foreleg's front edge (alert pose's) is at `leg`, the knees at `water`.
  const x0 = h.leg - LEG_X[`${h.coat}-alert`] * s + (h.dx ?? 0);
  const y0 = h.water - WATER_ROW * s + (h.dy ?? 0);
  const shift = (LEG_X[`${h.coat}-alert`] - LEG_X[key]) * s;
  ctx.save();
  const px = x0 + HIND.x * s;
  const py = y0 + HIND.y * s;
  ctx.translate(px, py);
  ctx.rotate(h.tip ?? 0);
  ctx.translate(-px, -py);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(h.dusk ? tinted(img, h.dusk) : img, x0 + shift, y0, img.width * s, img.height * s);
  ctx.restore();
}
