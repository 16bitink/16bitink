import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { shared } from './sea';

const urls = (files: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.split('.')[0]!, url as string]));
const TEX = urls(import.meta.glob('../art/tex/*.webp', { eager: true, query: '?url', import: 'default' }));
const GLB = urls(import.meta.glob('../art/models/*.glb', { eager: true, query: '?url&inline', import: 'default' }));
/** Pictures that tile, and pictures that hold numbers instead of colours. */
const TILES = new Set(['sand', 'rock', 'caustic']);
const isData = (name: string): boolean => name.endsWith('_n') || name === 'caustic';

const textures = new Map<string, THREE.Texture>();
const shapes = new Map<string, THREE.BufferGeometry>();

function need<T>(from: Map<string, T>, name: string): T {
  const v = from.get(name);
  if (!v) throw new Error(`Not loaded: ${name}`);
  return v;
}
export const tex = (name: string): THREE.Texture => need(textures, name);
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

export async function loadAssets(): Promise<void> {
  await Promise.all([...Object.entries(TEX).map(([n, u]) => loadTexture(n, u)), ...Object.entries(GLB).map(([n, u]) => loadShape(n, u))]);
  shared.uCaustic.value = tex('caustic');
}
