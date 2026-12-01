import { clamp01, smooth } from '../short';
import { SALMON, salmonAt, WATERLINE, wrap, type SalmonState } from '../bearfish/story';
import { SALMON_MID_Y } from './parts';

/**
 * The holy salmon of the second wish ("Holy SALMON... I'm SMART!" answered literally): the painted salmon gilded (its
 * ink and scales kept), a warm aura following its bent body, a tilted halo, god-rays as it appears out of the poof
 * fading to a shimmer, sparkles drifting off it, a last sparkle where it enters the river (its glow dimming under the
 * water), and a warm light on the bear's face (head.ts). Everything is a pure, seeded function of loop time.
 */

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// ------------------------------------------------------------------ the gilded picture

const gilded = new WeakMap<CanvasImageSource, HTMLCanvasElement>();

/**
 * The salmon gilded: its brightness mapped onto a gold ramp (deep bronze in the ink and shadows, warm gold in the
 * body, pale gold in the lights), so lines and scales stay readable, plus a specular band along its back.
 */
export function gildedSalmon(img: HTMLImageElement): HTMLCanvasElement {
  const have = gilded.get(img);
  if (have) return have;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('bearanim: no 2d context');
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  const px = d.data;
  const W = c.width;
  // each column's top edge (for the back's highlight)
  const top = new Int32Array(W).fill(-1);
  for (let x = 0; x < W; x++) for (let y = 0; y < c.height; y++) if (px[(y * W + x) * 4 + 3]! > 120) {
    top[x] = y;
    break;
  }
  const ramp = (l: number): readonly [number, number, number] => {
    // 0 ink .. 1 white: bronze -> gold -> pale gold
    const stops: readonly (readonly [number, number, number, number])[] = [[0, 58, 30, 8], [0.35, 150, 92, 22], [0.62, 228, 168, 52], [0.85, 255, 222, 120], [1, 255, 246, 200]];
    let i = 0;
    while (i < stops.length - 2 && l > stops[i + 1]![0]) i++;
    const [a, b] = [stops[i]!, stops[i + 1]!];
    const u = clamp01((l - a[0]) / (b[0] - a[0]));
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u];
  };
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (px[i + 3] === 0) continue;
      const l = (0.3 * px[i]! + 0.55 * px[i + 1]! + 0.15 * px[i + 2]!) / 255;
      const spec = top[x]! < 0 ? 0 : Math.exp(-(((y - top[x]! - 26) / 11) ** 2)) * clamp01((l - 0.25) / 0.3);
      const [r, g, b] = ramp(Math.min(1, l * 1.08 + 0.42 * spec));
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;
    }
  }
  ctx.putImageData(d, 0, 0);
  gilded.set(img, c);
  return c;
}

// ------------------------------------------------------------------ effects

/** Star sparkle in bearfish/fx.ts's style: an eight-point star, cream with a thin gold rim. */
export function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number): void {
  if (alpha <= 0 || r <= 0) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, alpha);
  ctx.translate(x, y);
  ctx.fillStyle = '#fff3b8';
  ctx.strokeStyle = 'rgba(160, 110, 20, 0.7)';
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? r : r * 0.28;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** How much of the holy light is above water (1) or drowned (0) at the salmon's height. */
export const aboveWater = (s: SalmonState): number => 1 - smooth(clamp01((s.y - (WATERLINE - 70)) / 110));

/** The god-rays' strength: bright as it comes out of the poof, then a faint shimmer while it lies there. */
function raysAt(t: number): number {
  if (t < SALMON.appear - 0.05 || t > SALMON.gone) return 0;
  const burst = clamp01((t - (SALMON.appear - 0.05)) / 0.15) * (1 - smooth(clamp01((t - 11.45) / 0.5)));
  const shimmer = 0.14 + 0.05 * Math.sin(2 * Math.PI * 1.5 * t);
  return Math.max(burst, shimmer * clamp01((SALMON.slide + 0.2 - t) / 0.3));
}

/** Soft god-rays fanning out behind the salmon. */
export function drawRays(ctx: CanvasRenderingContext2D, s: SalmonState, t: number): void {
  const k = raysAt(t) * aboveWater(s) * s.alpha;
  if (k <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.translate(s.x, s.y - 20);
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.25 * t + hash(i) * 0.3;
    const len = 330 + 160 * hash(i + 7);
    const half = 0.07 + 0.05 * hash(i + 3);
    const g = ctx.createRadialGradient(0, 0, 30, 0, 0, len);
    g.addColorStop(0, `rgba(255, 226, 140, ${0.55 * k})`);
    g.addColorStop(1, 'rgba(255, 210, 110, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, len, a - half, a + half);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** A warm aura round the salmon's bent body: its own picture blurred and added, gently pulsing. */
export function drawAura(ctx: CanvasRenderingContext2D, body: HTMLCanvasElement, bx: number, by: number, s: SalmonState, t: number): void {
  const k = aboveWater(s) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 1.2 * t)) * s.alpha;
  if (k <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.75 * k;
  ctx.filter = 'blur(26px) saturate(1.4)';
  ctx.drawImage(body, bx, by);
  ctx.globalAlpha = 0.5 * k;
  ctx.filter = 'blur(9px)';
  ctx.drawImage(body, bx, by);
  ctx.restore();
}

/** The halo: a thin glowing ring floating over the salmon's back, tilted in perspective, bobbing with its flops. */
export function drawHalo(ctx: CanvasRenderingContext2D, s: SalmonState, t: number, size: number): void {
  const k = aboveWater(s) * s.alpha;
  if (k <= 0.01) return;
  const bob = 7 * Math.sin(2 * Math.PI * 2 * t);
  const kk = s.width / 751;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot * 0.6);
  ctx.translate(-40 * kk, -(SALMON_MID_Y + 40) * kk - 26 - bob);
  ctx.rotate(-0.1 + 0.05 * Math.sin(2 * Math.PI * 1.3 * t));
  const rx = size;
  const ry = size * 0.26;
  ctx.globalAlpha = k;
  ctx.shadowColor = 'rgba(255, 200, 70, 0.95)';
  ctx.shadowBlur = 22;
  ctx.strokeStyle = '#f2b93a';
  ctx.lineWidth = Math.max(4, size * 0.11);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff4c4';
  ctx.lineWidth = Math.max(1.5, size * 0.035);
  ctx.beginPath();
  ctx.ellipse(0, -1, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.restore();
}

/** Sparkles drifting up off its body: one every 0.11 s, each placed from where the salmon was when it left. */
export function drawSparkles(ctx: CanvasRenderingContext2D, t: number): void {
  const every = 0.11;
  const life = 0.95;
  // from when it has come out below the wish bubble
  for (let i = Math.ceil((SALMON.appear + 0.18) / every); i * every < Math.min(t, SALMON.slide + 0.3); i++) {
    const born = i * every;
    const age = t - born;
    if (age < 0 || age > life) continue;
    const s = salmonAt(born);
    if (!s || aboveWater(s) < 0.5) continue;
    const kk = s.width / 751;
    const lx = (hash(i * 3.1) - 0.5) * 560 * kk;
    const ly = (hash(i * 5.7) - 0.6) * 160 * kk;
    const c = Math.cos(s.rot);
    const sn = Math.sin(s.rot);
    const x = s.x + lx * c - ly * sn + 30 * (hash(i + 9) - 0.5) * age;
    const y = s.y + lx * sn + ly * c - 90 * age;
    const u = age / life;
    star(ctx, x, y, (6 + 9 * hash(i + 2)) * (0.6 + 0.4 * Math.sin(u * 25 + i)), (1 - u) * 1.2);
  }
}

/** The tiny twinkle as it lands on his head, on top of the rays. */
export function drawAppearTwinkle(ctx: CanvasRenderingContext2D, s: SalmonState, t: number): void {
  const u = (t - SALMON.lands + 0.12) / 0.4;
  if (u < 0 || u > 1) return;
  const kk = s.width / 751;
  star(ctx, s.x + 150 * kk, s.y - 130 * kk, 22 * Math.sin(Math.PI * u), 1);
  star(ctx, s.x - 210 * kk, s.y - 40 * kk, 12 * Math.sin(Math.PI * clamp01(u * 1.4 - 0.2)), 1);
}

/** Its last sparkle as it slips into the river: a star popping on the surface where it went in. */
export function drawRiverSparkle(ctx: CanvasRenderingContext2D, time: number): void {
  const t = wrap(time);
  const u = (t - SALMON.gone + 0.06) / 0.55;
  if (u < 0 || u > 1) return;
  const end = salmonAt(SALMON.gone - 1e-3);
  if (!end) return;
  const x = end.x - 20;
  const y = WATERLINE + 4;
  star(ctx, x, y - 30 * u, 26 * Math.sin(Math.PI * Math.min(1, u * 1.3)), 1);
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i - 1.5) * 0.7;
    star(ctx, x + Math.cos(a) * 60 * u, y + Math.sin(a) * 50 * u, 9 * (1 - u), 1 - u);
  }
}
