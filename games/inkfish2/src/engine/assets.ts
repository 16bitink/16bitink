import * as THREE from 'three';
import { recolor } from './dye';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { picturesOf, type BiomeName } from './biomes';
import { shared } from './sea';

const urls = (files: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.split('.')[0]!, url as string]));
const TEX = urls(import.meta.glob('../art/tex/*.webp', { eager: true, query: '?url', import: 'default' }));
const GLB = urls(import.meta.glob('../art/models/*.glb', { eager: true, query: '?url&inline', import: 'default' }));
/** Pictures that tile, and pictures that hold numbers instead of colours. */
const TILES = new Set(['sand', 'rock', 'caustic', 'bark', 'moss', 'ice', 'frost', 'masonry', 'mosaic', 'quartz', 'polyps']);
const isData = (name: string): boolean => name.endsWith('_n') || name === 'caustic';

const textures = new Map<string, THREE.Texture>();
const shapes = new Map<string, THREE.BufferGeometry>();

function need<T>(from: Map<string, T>, name: string): T {
  const v = from.get(name);
  if (!v) throw new Error(`Not loaded: ${name}`);
  return v;
}
export const tex = (name: string): THREE.Texture => need(textures, name);
/** Where a picture lies, for pages that show it outside the sea. */
export const pictureUrl = (name: string): string => TEX[name] ?? '';
export const shape = (name: string): THREE.BufferGeometry => need(shapes, name);

async function loadTexture(name: string, url: string): Promise<void> {
  const t = await new THREE.TextureLoader().loadAsync(url);
  if (!isData(name)) t.colorSpace = THREE.SRGBColorSpace;
  if (TILES.has(name)) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  textures.set(name, t);
}

async function loadShape(name: string, url: string): Promise<void> {
  // Small models travel inside the script, so the game also runs where pages may not fetch files.
  const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  const { scene } = await new GLTFLoader().parseAsync(bytes.buffer, '');
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh) shapes.set(name, (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(o.matrixWorld));
  });
}

/** Pictures that wait until the game runs, with the skies that belong to them. */
const LATER: Readonly<Partial<Record<BiomeName, readonly string[]>>> = { forest: [...picturesOf('forest'), 'sky_canopy', 'sky_fireflies', 'sky_rain', 'sky_moon'], ice: [...picturesOf('ice'), 'sky_aurora', 'sky_halo', 'sky_comet', 'sky_snowstorm'], city: [...picturesOf('city'), 'door', 'door_n', 'crown', 'cup', 'sundisc', 'idol', 'sky_ringed', 'sky_galaxy', 'sky_twinsuns', 'sky_meteors'], heart: picturesOf('heart') };
/** Pictures that only one level needs. It asks for them itself. */
const ON_CALL = ['moonback', 'moonback_n', 'duskmane', 'duskmane_n', 'snapopen', 'snapopen_n', 'snapshut', 'snapshut_n'] as const;
const loads = new Map<BiomeName, Promise<void>>();
const ready = new Set<BiomeName>(['reef']);
export const hasBiome = (name: BiomeName): boolean => ready.has(name);

/** The picture in another colour, with its pattern kept. */
function dye(image: HTMLImageElement | ImageBitmap, color: string, width = image.width): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, Math.round((image.height * width) / image.width)];
  const { width: w, height: h } = canvas;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, 0, 0, w, h);
  const picture = g.getImageData(0, 0, w, h);
  recolor(picture.data, color);
  g.putImageData(picture, 0, 0);
  return canvas;
}

const SMALL = 320;
const portraits = new Map<string, string>();
/** Shows a fish in this colour on a page. The fish need not be loaded for the sea. */
export function showDyed(img: HTMLImageElement, name: string, color: string): void {
  const id = `${name} ${color}`;
  const known = portraits.get(id);
  img.src = known ?? pictureUrl(name);
  if (known) return;
  const from = new Image();
  from.src = pictureUrl(name);
  from.decode().then(() => {
    const url = dye(from, color, SMALL).toDataURL();
    portraits.set(id, url);
    img.src = url;
  }).catch((err: unknown) => console.warn('[inkfish2] could not colour a picture', err));
}

/** A skin in another colour for the sea. Returns its name for `tex`. Made once. */
export function dyed(name: string, color: string, width?: number): string {
  const id = `${name} ${color}${width ? ` ${width}` : ''}`;
  if (textures.has(id)) return id;
  const from = tex(name);
  const t = new THREE.CanvasTexture(dye(from.image as HTMLImageElement | ImageBitmap, color, width));
  t.colorSpace = from.colorSpace;
  t.anisotropy = from.anisotropy;
  textures.set(id, t);
  return id;
}

/** Fetches a later chapter's pictures once. After a failure it can be asked again. */
export function loadBiome(name: BiomeName): Promise<void> {
  const names = (LATER[name] ?? []).filter((n) => !textures.has(n));
  const load = loads.get(name) ?? Promise.all(names.map((n) => loadTexture(n, TEX[n]!))).then(() => void ready.add(name), (err: unknown) => {
    loads.delete(name);
    throw err;
  });
  if (!ready.has(name)) loads.set(name, load);
  return load;
}

/** Fetches a few pictures of another chapter. */
export async function loadPictures(names: readonly string[]): Promise<void> {
  await Promise.all(names.filter((n) => !textures.has(n)).map((n) => loadTexture(n, TEX[n]!)));
}

/** Everything chapter 1 needs. `progress` hears how much is here, from 0 to 1. */
export async function loadAssets(progress: (done: number) => void = () => undefined): Promise<void> {
  // The landmarks of the open sea load with their region.
  const later = new Set([...Object.values(LATER).flat(), ...ON_CALL, ...Object.keys(TEX).filter((n) => n.startsWith('sight_') || n.startsWith('fig_'))]);
  const all = [...Object.entries(TEX).filter(([n]) => !later.has(n) && !textures.has(n)).map(([n, u]) => loadTexture(n, u)), ...Object.entries(GLB).map(([n, u]) => loadShape(n, u))];
  let here = 0;
  await Promise.all(all.map((p) => p.then(() => progress(++here / all.length))));
  shared.uCaustic.value = tex('caustic');
}
