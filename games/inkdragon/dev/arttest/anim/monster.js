// Builds one monster from the parts kit: base + one variant per slot + a fur recolour.
// Returns three finished 128x128 sprites (open eyes, blink, chomp), so animation only moves pieces of them.

export const SIZE = 128;
// fur colours: hue shift (degrees), saturation factor, value factor; same set as kit/kit.py
export const COATS = [[0, 1, 1], [-25, 0.25, 1.05], [180, 0.6, 0.95], [200, 0.5, 0.75], [-15, 1.1, 0.7],
  [90, 0.55, 1.0], [260, 0.45, 0.95], [30, 0.8, 1.1]];

const loadImage = (src) => new Promise((ok, fail) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = () => fail(new Error(`cannot load ${src}`));
  im.src = src;
});

export async function loadKit(dir = 'assets') {
  const res = await fetch(`${dir}/parts.json`);
  if (!res.ok) throw new Error(`parts.json: ${res.status}`);
  const meta = await res.json();
  const names = ['base', ...Object.values(meta.slots).flatMap((s) => s.variants), ...Object.keys(meta.poses)];
  const images = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await loadImage(`${dir}/${n}.png`)])));
  return { ...meta, images };
}

export function randomChoice(kit, rnd = Math.random) {
  const parts = Object.fromEntries(Object.entries(kit.slots).map(([slot, s]) => [slot, s.variants[Math.floor(rnd() * s.variants.length)]]));
  return { parts, coat: Math.floor(rnd() * COATS.length) };
}

function canvas(w = SIZE, h = SIZE) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function stamp(ctx, image, [x, y, w, h]) {
  ctx.clearRect(x, y, w, h);
  ctx.drawImage(image, x, y);
}

function rgbToHsv(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return [((h * 60) + 360) % 360, max ? d / max : 0, max];
}

function hsvToRgb(h, s, v) {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5), f(3), f(1)];
}

// Only the orange fur ramp moves (hue 10-50, saturated, not too dark): outline, cream, pink and eyes stay.
function recolour(c, [shift, sat, val]) {
  if (!shift && sat === 1 && val === 1) return;
  const ctx = c.getContext('2d');
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const [h, s, v] = rgbToHsv(p[i] / 255, p[i + 1] / 255, p[i + 2] / 255);
    if (h < 10 || h > 50 || s <= 0.3 || v <= 0.25) continue;
    const [r, g, b] = hsvToRgb((h + shift + 360) % 360, Math.min(1, s * sat), Math.min(1, v * val));
    p[i] = Math.round(r * 255);
    p[i + 1] = Math.round(g * 255);
    p[i + 2] = Math.round(b * 255);
  }
  ctx.putImageData(data, 0, 0);
}

function compose(kit, choice, poses) {
  const c = canvas();
  const ctx = c.getContext('2d');
  ctx.drawImage(kit.images.base, 0, 0);
  for (const [slot, s] of Object.entries(kit.slots)) stamp(ctx, kit.images[choice.parts[slot]], s.rect);
  for (const pose of poses) stamp(ctx, kit.images[pose], kit.poses[pose].rect);
  recolour(c, COATS[choice.coat]);
  return c;
}

// full = the finished sprite (legs and tail are cut from it); body = the same with the tailless rump,
// so the tail can sway behind it without leaving a seam.
const sprite = (kit, choice, poses) => ({ full: compose(kit, choice, poses), body: compose(kit, choice, [...poses, 'tailless']) });

export function buildMonster(kit, choice) {
  return {
    choice,
    tail: kit.slots.tail.rect,
    open: sprite(kit, choice, []),
    blink: sprite(kit, choice, ['eyes-closed']),
    chomp: sprite(kit, choice, ['mouth-open']),
  };
}
