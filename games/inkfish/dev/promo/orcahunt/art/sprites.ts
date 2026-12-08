import { placeholderWhale, type Build, type RawWhale } from '../../whalesize/art/contract';
import type { WhaleId } from '../../whalesize/art/ids';
import { fromRaw, mouthOf, withFace, type AnimalArt, type AnimalId } from './animal';
import { PLACEHOLDER_LOOKS, type SpriteId } from './spriteIds';

/**
 * The new painted animals: PNGs in art/cut/<id>.png (facing RIGHT) with
 * art/sprites.json (the painter's measures: snout tip, body length in px,
 * pixel box, belly). Placed by snout tip + real length, mirrored to face
 * left. Until a PNG lands, a labelled silhouette stands in, so the video
 * always renders. A PNG without measures is measured like a painting
 * (rightmost opaque column = snout, opaque width = length).
 */

const PNGS = import.meta.glob('./cut/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const META_TEXT = import.meta.glob('./sprites.json', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;

/** sprites.json, parsed; {} until the painter writes it (or if it doesn't parse). */
const META: Record<string, unknown> = Object.fromEntries(
  Object.entries(META_TEXT).flatMap(([k, text]) => {
    try {
      return [[k, JSON.parse(text) as unknown]];
    } catch (e: unknown) {
      console.warn('orcahunt: sprites.json does not parse, using placeholders', e);
      return [];
    }
  }),
);

interface Measures {
  readonly snoutX: number;
  readonly snoutY: number;
  readonly lengthPx: number;
  readonly boxTop: number;
  readonly boxBottom: number;
}

type Loose = Readonly<Record<string, unknown>>;
const isObj = (v: unknown): v is Loose => typeof v === 'object' && v !== null;
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const first = (o: Loose, keys: readonly string[]): unknown => keys.map((k) => o[k]).find((v) => v !== undefined);

/** [x, y] or {x, y}. */
function point(v: unknown): { x: number; y: number } | undefined {
  if (Array.isArray(v) && v.length >= 2) return num(v[0]) !== undefined && num(v[1]) !== undefined ? { x: v[0] as number, y: v[1] as number } : undefined;
  if (isObj(v) && num(v.x) !== undefined && num(v.y) !== undefined) return { x: v.x as number, y: v.y as number };
  return undefined;
}

/** [x, y, w, h], {x, y, w, h}, {x, y, width, height} or {left, top, right, bottom}. */
function box(v: unknown): { top: number; bottom: number } | undefined {
  if (Array.isArray(v) && v.length >= 4) return { top: Number(v[1]), bottom: Number(v[1]) + Number(v[3]) };
  if (!isObj(v)) return undefined;
  const top = num(v.y) ?? num(v.top);
  const h = num(v.h) ?? num(v.height);
  const bottom = num(v.bottom) ?? (top !== undefined && h !== undefined ? top + h : undefined);
  return top !== undefined && bottom !== undefined ? { top, bottom } : undefined;
}

/** The painter's entry for `id`, whichever shape sprites.json takes ({id: {...}}, {sprites: {...}} or [{id, ...}]). */
function entryOf(id: SpriteId): Loose | undefined {
  const raw = Object.values(META)[0];
  const root = isObj(raw) && isObj(raw.sprites) ? raw.sprites : raw;
  if (Array.isArray(root)) return root.find((e): e is Loose => isObj(e) && e.id === id);
  return isObj(root) && isObj(root[id]) ? (root[id] as Loose) : undefined;
}

function measuresOf(id: SpriteId, img: HTMLImageElement): Measures | null {
  const e = entryOf(id);
  if (!e) return null;
  const snout = point(first(e, ['snout', 'snoutTip', 'snout_tip', 'tip', 'bow']));
  const lengthPx = num(first(e, ['length', 'bodyLength', 'body_length', 'lengthPx', 'bodyLengthPx', 'body_length_px', 'length_px']));
  if (!snout || !lengthPx) return null;
  const b = box(first(e, ['box', 'bbox', 'pixelBox', 'pixel_box'])) ?? { top: 0, bottom: img.naturalHeight };
  const belly = num(first(e, ['belly', 'bellyY', 'belly_y']));
  return { snoutX: snout.x, snoutY: snout.y, lengthPx, boxTop: b.top, boxBottom: Math.max(b.bottom, belly ?? 0) };
}

async function load(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

/** A measured PNG, placed directly from the painter's numbers. */
function measuredSprite(id: SpriteId, name: string, img: HTMLImageElement, m: Measures): AnimalArt {
  const mouth = PLACEHOLDER_LOOKS[id].mouth;
  return {
    id, name, painted: true,
    depth: (m.boxBottom - m.boxTop) / m.lengthPx,
    top: (m.snoutY - m.boxTop) / m.lengthPx,
    draw: (ctx, p) => {
      if (p.length < 1 || (p.alpha ?? 1) <= 0) return;
      const k = p.length / m.lengthPx;
      withFace(ctx, p, (c) => {
        c.save();
        c.globalAlpha *= p.alpha ?? 1;
        c.translate(p.x, p.y);
        c.rotate(p.tilt ?? 0);
        c.scale(-k, k);
        c.drawImage(img, -m.snoutX, -m.snoutY);
        c.restore();
      });
    },
    mouthAt: (p) => mouthOf(p, mouth.along, mouth.below),
  };
}

/** A PNG with no measures yet: drawn facing right around the origin and measured by the contract. */
function rawSprite(id: SpriteId, name: string, img: HTMLImageElement): Omit<RawWhale, 'id'> {
  const look = PLACEHOLDER_LOOKS[id];
  return {
    name, painted: true, build: look.build, mouth: look.mouth,
    draw: (c, len) => {
      const k = len / img.naturalWidth;
      c.drawImage(img, -len / 2, (-img.naturalHeight * k) / 2, len, img.naturalHeight * k);
    },
  };
}

/** The labelled stand-in until the painting lands. */
function placeholder(id: SpriteId, name: string): Omit<RawWhale, 'id'> {
  const look = PLACEHOLDER_LOOKS[id];
  const { id: _drop, ...rest } = placeholderWhale(id as unknown as WhaleId, name, look.build as Build, look.look, look.mouth);
  return rest;
}

/** Loads (or stands in for) one painted animal. */
export async function loadSprite(id: SpriteId, name: string): Promise<AnimalArt> {
  const url = PNGS[`./cut/${id}.png`];
  if (!url) return fromRaw(id as AnimalId, placeholder(id, name));
  try {
    const img = await load(url);
    const m = measuresOf(id, img);
    return m ? measuredSprite(id, name, img, m) : fromRaw(id as AnimalId, rawSprite(id, name, img));
  } catch (e: unknown) {
    console.warn(`orcahunt: ${id}.png didn't load, using its placeholder`, e);
    return fromRaw(id as AnimalId, placeholder(id, name));
  }
}
