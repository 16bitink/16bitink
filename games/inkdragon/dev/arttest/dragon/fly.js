// Dragon flight test: one plain red dragon, animated and recoloured in code.
// Layers are found by comparing each frame with the bare (wingless, tailless) body:
//   tail = what dragon-0 adds outside the wing area; wing frames = what up/mid/down add; blink = what closed eyes change.
// Coat colour and pattern are applied in code to coat pixels only, before the layers are cut, so every frame matches.
// ?capture=1: no loop; render.mjs drives window.tick(ms).

const SIZE = 128;
const PAPER = '#f4eddc';
const FLAP = ['up', 'mid', 'down', 'mid'];
const FLAP_MS = 110;
const BOB = { up: 1, mid: 0, down: -2 };
const TAIL_PIVOT = 72;
const WING_AREA = (x, y) => y < 38 || (y < 56 && x >= 28); // in dragon-0, diff pixels here are the wing, the rest is the tail
// coat colour: hue shift (deg), saturation factor, value factor
const COATS = [[0, 1, 1], [210, 0.7, 0.95], [120, 0.6, 0.9], [270, 0.55, 0.9], [35, 1, 1.15], [180, 0.5, 1.05], [0, 0.15, 1.25], [300, 0.6, 0.8]];
const PATTERNS = ['plain', 'stripes', 'spots', 'saddle', 'socks', 'mask', 'stripes', 'spots'];

const loadImage = (src) => new Promise((ok, fail) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = () => fail(new Error(`cannot load ${src}`));
  im.src = src;
});

function pixels(img) {
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, SIZE, SIZE);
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

// the red coat ramp (incl. its dark outline); horns, spikes, belly and eyes are other hues or unsaturated
const isCoat = (h, s, v) => (h >= 335 || h <= 22) && s > 0.35 && v > 0.12;

const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function patternAt(name, x, y) {
  switch (name) {
    case 'stripes': return ((x + Math.round(Math.sin(y / 7) * 3) + 40) % 12) < 4 && y < 96;
    case 'spots': {
      const cx = Math.floor(x / 11), cy = Math.floor(y / 11);
      const ox = cx * 11 + 3 + Math.floor(hash(cx, cy) * 5), oy = cy * 11 + 3 + Math.floor(hash(cy, cx) * 5);
      return hash(cx + 7, cy + 3) > 0.35 && (x - ox) ** 2 + (y - oy) ** 2 <= 5;
    }
    case 'saddle': return y < 62 + Math.round(Math.sin(x / 9) * 3);
    case 'socks': return y > 98;
    case 'mask': return x > 76 && y > 34 && y < 58;
    default: return false;
  }
}

function colour(src, [shift, sat, val], pattern) {
  const out = new ImageData(new Uint8ClampedArray(src.data), SIZE, SIZE);
  const p = out.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const [h, s, v] = rgbToHsv(p[i] / 255, p[i + 1] / 255, p[i + 2] / 255);
    if (!isCoat(h, s, v)) continue;
    const x = (i / 4) % SIZE, y = Math.floor(i / 4 / SIZE);
    const dark = v > 0.3 && patternAt(pattern, x, y) ? 0.68 : 1;
    const [r, g, b] = hsvToRgb((h + shift + 360) % 360, Math.min(1, s * sat), Math.min(1, v * val * dark));
    p[i] = Math.round(r * 255);
    p[i + 1] = Math.round(g * 255);
    p[i + 2] = Math.round(b * 255);
  }
  return out;
}

const differs = (a, b, i) => a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3];

// pixels of `frame` that differ from `bare` (raw, before colouring) and pass `keep`, taken from the coloured frame
function layer(frameRaw, bareRaw, frameColoured, keep = () => true) {
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext('2d');
  const out = ctx.createImageData(SIZE, SIZE);
  for (let i = 0; i < out.data.length; i += 4) {
    const x = (i / 4) % SIZE, y = Math.floor(i / 4 / SIZE);
    if (!differs(frameRaw.data, bareRaw.data, i) || !keep(x, y)) continue;
    out.data.set(frameColoured.data.subarray(i, i + 4), i);
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

function toCanvas(data) {
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  c.getContext('2d').putImageData(data, 0, 0);
  return c;
}

export function buildDragon(raw, coat, pattern) {
  const col = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, colour(v, coat, pattern)]));
  const plain = Object.fromEntries(['up', 'mid', 'down'].map((k) => [k, colour(raw[k], coat, 'plain')])); // wings: coat colour, no pattern
  return {
    body: toCanvas(col.bare),
    tail: layer(raw.up, raw.bare, col.up, (x, y) => !WING_AREA(x, y)),
    wings: {
      up: layer(raw.up, raw.bare, plain.up, WING_AREA),
      mid: layer(raw.mid, raw.bare, plain.mid),
      down: layer(raw.down, raw.bare, plain.down),
    },
    blink: layer(raw.blink, raw.bare, col.blink),
  };
}

export function drawDragon(ctx, d, t, ox, oy, zoom) {
  const wing = FLAP[Math.floor(t / FLAP_MS) % FLAP.length];
  const bob = BOB[wing];
  const sway = 3 * Math.sin((t / 900) * Math.PI * 2);
  const blinking = t % 3300 < 140;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(ox, oy);
  ctx.scale(zoom, zoom);
  for (let y = 0; y < SIZE; y++) {
    const shift = y < TAIL_PIVOT ? Math.round(sway * ((TAIL_PIVOT - y) / 32) ** 1.3) : 0;
    ctx.drawImage(d.tail, 0, y, SIZE, 1, shift, y + bob, SIZE, 1);
  }
  ctx.drawImage(d.body, 0, bob);
  ctx.drawImage(d.wings[wing], 0, bob);
  if (blinking) ctx.drawImage(d.blink, 0, bob);
  ctx.restore();
}

async function main() {
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  const names = { bare: 'bare', up: 'dragon-0', mid: 'wings-mid', down: 'wings-down', blink: 'blink' };
  const raw = Object.fromEntries(await Promise.all(Object.entries(names).map(async ([k, n]) => [k, pixels(await loadImage(`raw/${n}.png`))])));
  const zoom = 2, cell = SIZE * zoom + 16;
  const dragons = COATS.map((coat, i) => ({ d: buildDragon(raw, coat, PATTERNS[i]), offset: i * 37 }));
  canvas.width = cell * 4;
  canvas.height = cell * 2;
  let t = 0;
  window.tick = (dt) => {
    t += dt;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    dragons.forEach(({ d, offset }, i) => drawDragon(ctx, d, t + offset, (i % 4) * cell + 8, Math.floor(i / 4) * cell + 8, zoom));
  };
  window.tick(0);
  if (!new URLSearchParams(location.search).has('capture')) {
    let last = performance.now();
    const loop = (now) => {
      window.tick(now - last);
      last = now;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

main().then(() => { window.__ready = true; }, (e) => {
  window.__error = String(e?.stack ?? e);
  window.__ready = true;
});
