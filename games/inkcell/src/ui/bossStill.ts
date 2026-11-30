import whirly from '../art/img/whirly-idle.png?url';
import zoe from '../art/img/zoe-idle.png?url';
import mossy from '../art/img/mossy-walking.png?url';
import hydra from '../art/img/hydra-idle.png?url';
import daff from '../art/img/daff-idle.png?url';

/** A boss's generated picture as a small round-friendly still for the chapter map (cropped to its pixels, cached). */
const URLS: Readonly<Record<string, string>> = { whirly, zoe, mossy, hydra, daff };
const STILL_PX = 192;
const cache = new Map<string, Promise<HTMLCanvasElement | null>>();

function load(kind: string): Promise<HTMLCanvasElement | null> {
  const hit = cache.get(kind);
  if (hit) return hit;
  const url = URLS[kind];
  const p = new Promise<HTMLCanvasElement | null>((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.onload = () => {
      const probe = document.createElement('canvas');
      const k = 160 / Math.max(img.width, img.height);
      probe.width = Math.max(1, Math.round(img.width * k)); probe.height = Math.max(1, Math.round(img.height * k));
      const pc = probe.getContext('2d', { willReadFrequently: true });
      if (!pc) return resolve(null);
      pc.drawImage(img, 0, 0, probe.width, probe.height);
      const px = pc.getImageData(0, 0, probe.width, probe.height).data;
      let x0 = probe.width, y0 = probe.height, x1 = 0, y1 = 0;
      for (let y = 0; y < probe.height; y++) for (let x = 0; x < probe.width; x++) {
        if (px[(y * probe.width + x) * 4 + 3]! > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      }
      if (x1 < x0) return resolve(null);
      const sx = x0 / k, sy = y0 / k, sw = (x1 - x0 + 1) / k, sh = (y1 - y0 + 1) / k;
      const out = document.createElement('canvas');
      out.width = out.height = STILL_PX;
      const fit = (STILL_PX * 0.92) / Math.max(sw, sh);
      out.getContext('2d')?.drawImage(img, sx, sy, sw, sh, (STILL_PX - sw * fit) / 2, (STILL_PX - sh * fit) / 2, sw * fit, sh * fit);
      resolve(out);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
  cache.set(kind, p);
  return p;
}

/** A canvas that fills in once the picture has loaded (blank until then; stays blank if it fails). */
export function bossThumb(kind: string, size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  void load(kind).then((still) => { if (still) c.getContext('2d')?.drawImage(still, 0, 0, size, size); });
  return c;
}
