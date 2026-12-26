/** The promo page. `?short=<key>` picks the short; `&record` leaves the drawing to snap.mjs and record.mjs. */
import { loadAssets } from '../../src/engine/assets';
import { loadLettering } from './lettering';
import type { Short } from './timing';

type Make = (host: HTMLElement, ctx: CanvasRenderingContext2D) => Short;
const SHORTS: Readonly<Record<string, () => Promise<Make>>> = {
  foodchain3d: async () => (await import('./foodchain3d/render')).createFoodChain3d,
};

const asked = new URLSearchParams(location.search);
const key = asked.get('short') ?? 'foodchain3d';
const load = SHORTS[key];
if (!load) throw new Error(`Unknown short "${key}": use one of ${Object.keys(SHORTS).join(', ')}`);
const [make] = await Promise.all([load(), loadAssets(), loadLettering()]);
const canvas = document.getElementById('promo') as HTMLCanvasElement;
const host = document.getElementById('sea')!;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingQuality = 'high';
const short = make(host, ctx);

async function audioBase64(): Promise<string> {
  const bytes = new Uint8Array(await (await short.audio()).arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
function gpuName(): string {
  const gl = host.querySelector('canvas')!.getContext('webgl2')!;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'unknown';
}
Object.assign(window, { promo: { loopSeconds: short.loopSeconds, draw: short.draw, audioBase64, gpu: gpuName() } });

if (!asked.has('record')) {
  const start = performance.now();
  const tick = (now: number): void => {
    short.draw((now - start) / 1000);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
