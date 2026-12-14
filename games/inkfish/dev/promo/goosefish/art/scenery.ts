import type { Pt } from '../../../../src/art/pen';
import { dab, mix } from '../../seal/art/paint';
import { VIDEO } from '../../short';

/**
 * The short's painted backdrops, laid in code as soft watercolour washes
 * (gradients and airbrushed dabs) with thin ink where an edge needs one: the
 * deep dark water of frame 1, a grey winter sea for the boat, the deck, the
 * bright count, the cross-section from the surface to the seabed, the sunlit
 * surface seen from below; and the small things on top (marine snow, bubbles,
 * spray, the burp's puff, a dashed arrow).
 */

const W = VIDEO.width;
const H = VIDEO.height;

/** A cheap repeatable hash in 0..1. */
const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function vertical(ctx: CanvasRenderingContext2D, y0: number, y1: number, stops: readonly (readonly [number, string])[]): void {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, c] of stops) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, W, y1 - y0);
}

/** Washes laid over a backdrop so it isn't a flat gradient: big soft blooms at fixed places. */
function blooms(ctx: CanvasRenderingContext2D, seed: number, n: number, y0: number, y1: number, rgb: string, alpha: number): void {
  for (let i = 0; i < n; i++) {
    const x = hash(seed + i) * W;
    const y = y0 + hash(seed + i + 50) * (y1 - y0);
    dab(ctx, x, y, 180 + 260 * hash(seed + i + 90), rgb, alpha * (0.5 + 0.5 * hash(seed + i + 130)));
  }
}

/** Specks of marine snow drifting down slowly (looping every `period` s). */
export function drawSnow(ctx: CanvasRenderingContext2D, t: number, y0: number, y1: number, alpha: number, period = 22.5): void {
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const v = ((t / period + hash(i + 7)) % 1 + 1) % 1;
    const x = hash(i + 3) * W + 18 * Math.sin(t * 0.6 + i);
    const y = y0 + v * (y1 - y0);
    const r = 1.2 + 2.6 * hash(i + 11);
    ctx.globalAlpha = alpha * (0.25 + 0.6 * hash(i + 19));
    ctx.fillStyle = '#d8e4e0';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Frame 1's deep water: near-black blue, a faint glow far above, a few slanting rays. `light` 0..1 lifts it a little. */
export function drawDeep(ctx: CanvasRenderingContext2D, t: number, light = 0): void {
  vertical(ctx, 0, H, [[0, mix('#13293a', '#2b5a72', light)], [0.45, mix('#0a1824', '#1a3a50', light)], [1, mix('#03080d', '#0b1c28', light)]]);
  blooms(ctx, 11, 7, 0, H, '30,62,84', 0.18 + 0.1 * light);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const x = 160 + i * 260 + 30 * Math.sin(t * 0.3 + i);
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.75);
    g.addColorStop(0, `rgba(120,170,190,${0.06 + 0.05 * light})`);
    g.addColorStop(1, 'rgba(120,170,190,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 40, 0);
    ctx.lineTo(x + 50, 0);
    ctx.lineTo(x + 230, H * 0.75);
    ctx.lineTo(x + 60, H * 0.75);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  drawSnow(ctx, t, -20, H + 20, 0.55);
}

/** A grey winter sea under an overcast sky, swell lines to the horizon. */
export function drawWinterSea(ctx: CanvasRenderingContext2D, t: number, horizon: number): void {
  vertical(ctx, 0, horizon, [[0, '#a9b6bd'], [0.7, '#d2d6d2'], [1, '#e4e1d6']]);
  blooms(ctx, 31, 6, 0, horizon - 120, '150,162,170', 0.35);
  vertical(ctx, horizon, H, [[0, '#56707c'], [0.25, '#3e5866'], [1, '#22374a']]);
  ctx.save();
  ctx.lineCap = 'round';
  for (let row = 0; row < 26; row++) {
    const d = row / 25;
    const y = horizon + 6 + d * d * (H - horizon);
    const amp = 2 + 12 * d;
    ctx.strokeStyle = row % 2 ? 'rgba(220,230,232,0.35)' : 'rgba(18,34,46,0.35)';
    ctx.lineWidth = 1 + 3 * d;
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 24) {
      const yy = y + amp * Math.sin(x * (0.012 - 0.006 * d) + t * (1.2 + d) + row * 1.7);
      if (x === -20) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** The sea's surface in front of the boat's waterline: a band of swell that hides the hull's straight bottom edge. */
export function drawSwellFront(ctx: CanvasRenderingContext2D, t: number, y: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-20, H);
  for (let x = -20; x <= W + 20; x += 16) ctx.lineTo(x, y + 10 * Math.sin(x * 0.011 + t * 1.6) + 6 * Math.sin(x * 0.031 - t * 2.3));
  ctx.lineTo(W + 20, H);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, y - 10, 0, y + 260);
  g.addColorStop(0, '#4a6672');
  g.addColorStop(1, '#2a4152');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,236,236,0.7)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** The deck shot's backdrop, scrolled by the camera: the sea past the rail, the bulwark, the wet deck. */
export function drawDeck(ctx: CanvasRenderingContext2D, t: number, cam: number, rail: number): void {
  drawWinterSea(ctx, t, 520);
  ctx.save();
  // The bulwark: a white-painted wall with a blue cap rail, scuffed, its posts scrolling with the camera.
  vertical(ctx, rail - 230, rail, [[0, '#e8e6de'], [1, '#c4c4bc']]);
  ctx.fillStyle = '#2c4f7a';
  ctx.fillRect(0, rail - 250, W, 26);
  ctx.strokeStyle = 'rgba(30,34,40,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-4, rail - 250, W + 8, 26);
  for (let i = -1; i < 8; i++) {
    const x = i * 260 - (cam % 260);
    ctx.fillStyle = 'rgba(120,120,112,0.35)';
    ctx.fillRect(x, rail - 224, 14, 224);
    dab(ctx, x + 90, rail - 60, 70, '150,90,50', 0.18);
  }
  // The deck: grey-green boards running away, wet sheen.
  vertical(ctx, rail, H, [[0, '#6c7468'], [1, '#3e463e']]);
  ctx.strokeStyle = 'rgba(25,30,26,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = rail + 30 + i * i * 9;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Wooden deck boards seen close, warm and bright: the burp's stage. Each board its own shade, dark gaps, grain and a few nail heads. */
export function drawPlanks(ctx: CanvasRenderingContext2D): void {
  const BOARD = 170;
  ctx.save();
  for (let i = 0; i * BOARD < W + BOARD; i++) {
    const x = i * BOARD - 40;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const tone = 0.85 + 0.25 * hash(i + 700);
    const c = (r: number, gg: number, b: number): string => `rgb(${Math.round(r * tone)},${Math.round(gg * tone)},${Math.round(b * tone)})`;
    g.addColorStop(0, c(214, 186, 140));
    g.addColorStop(0.55, c(190, 154, 108));
    g.addColorStop(1, c(132, 100, 66));
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, BOARD, H);
    ctx.strokeStyle = 'rgba(105,70,40,0.22)';
    ctx.lineWidth = 2;
    for (let j = 0; j < 5; j++) {
      const gx = x + 20 + j * 30 + 8 * hash(i * 9 + j);
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      for (let y = 0; y <= H; y += 60) ctx.lineTo(gx + 6 * Math.sin(y * 0.004 + i + j), y);
      ctx.stroke();
    }
    // The joint where two boards butt end to end.
    const jy = 200 + hash(i + 740) * 1300;
    ctx.strokeStyle = 'rgba(60,38,20,0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, jy);
    ctx.lineTo(x + BOARD, jy);
    ctx.stroke();
    for (const ny of [jy - 22, jy + 22]) {
      ctx.fillStyle = 'rgba(50,40,34,0.6)';
      ctx.beginPath();
      ctx.arc(x + 30, ny, 5, 0, Math.PI * 2);
      ctx.arc(x + BOARD - 30, ny, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(40,24,12,0.75)';
    ctx.fillRect(x - 3, 0, 6, H);
  }
  ctx.restore();
  blooms(ctx, 71, 7, 0, H, '255,236,190', 0.22);
}

/** The count's bright backdrop: clear sunlit shallow water. */
export function drawBright(ctx: CanvasRenderingContext2D, t: number): void {
  vertical(ctx, 0, H, [[0, '#cfe6e2'], [0.5, '#9ccbd0'], [1, '#5e9cab']]);
  blooms(ctx, 91, 8, 0, H, '255,255,240', 0.3);
  drawSnow(ctx, t, 0, H, 0.35);
}

/** A wavy water surface line between `y` air above and water below. */
function surfacePath(ctx: CanvasRenderingContext2D, t: number, y: number, amp: number): void {
  ctx.beginPath();
  for (let x = -20; x <= W + 20; x += 12) {
    const yy = y + amp * Math.sin(x * 0.018 + t * 2.1) + amp * 0.5 * Math.sin(x * 0.047 - t * 3.2);
    if (x === -20) ctx.moveTo(x, yy);
    else ctx.lineTo(x, yy);
  }
}

/**
 * The cross-section: winter sky, the surface, water darkening with depth, the
 * sandy seabed (a soft mound line with pebbles). `dim` 0..1 sinks it into
 * a cooler, darker blue.
 */
export function drawSection(ctx: CanvasRenderingContext2D, t: number, surface: number, seabed: number): void {
  vertical(ctx, 0, surface + 20, [[0, '#b9c6cc'], [1, '#e2e2da']]);
  ctx.save();
  surfacePath(ctx, t, surface, 5);
  ctx.lineTo(W + 20, H);
  ctx.lineTo(-20, H);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, surface, 0, seabed);
  g.addColorStop(0, '#5f97a8');
  g.addColorStop(0.4, '#2e5f78');
  g.addColorStop(1, '#0f2638');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  blooms(ctx, 51, 6, surface, seabed, '20,50,70', 0.25);
  ctx.restore();
  ctx.save();
  surfacePath(ctx, t, surface, 5);
  ctx.strokeStyle = 'rgba(240,246,244,0.85)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  drawSnow(ctx, t, surface + 40, seabed, 0.4);
  drawSeabed(ctx, seabed);
}

/** Sand from `y` to the bottom of the frame: a soft wavy top, darker ripples, pebbles. */
export function drawSeabed(ctx: CanvasRenderingContext2D, y: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-20, H + 20);
  for (let x = -20; x <= W + 20; x += 20) ctx.lineTo(x, y + 18 * Math.sin(x * 0.006 + 1) + 8 * Math.sin(x * 0.021));
  ctx.lineTo(W + 20, H + 20);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, y - 20, 0, H);
  g.addColorStop(0, '#8a7a5c');
  g.addColorStop(0.3, '#6a5c44');
  g.addColorStop(1, '#3a3226');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,24,16,0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.clip();
  for (let i = 0; i < 26; i++) {
    const x = hash(i + 200) * W;
    const yy = y + 40 + hash(i + 230) * 500;
    ctx.fillStyle = 'rgba(40,32,22,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, yy, 8 + 14 * hash(i + 260), 4 + 6 * hash(i + 290), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Looking up from under the surface: a bright, wobbling silver band at
 * `surface` with pale sky above, light rays fanning down into blue that
 * darkens to the deep. `dark` 0..1 sinks it toward frame 1's deep water.
 */
export function drawUnderSurface(ctx: CanvasRenderingContext2D, t: number, surface: number, dark = 0): void {
  vertical(ctx, 0, surface + 20, [[0, mix('#c7d6da', '#0d1e2a', dark)], [1, mix('#eef0e8', '#16303f', dark)]]);
  ctx.save();
  surfacePath(ctx, t, surface, 7);
  ctx.lineTo(W + 20, H);
  ctx.lineTo(-20, H);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, surface, 0, H);
  g.addColorStop(0, mix('#8fc4cc', '#1c3a4c', dark));
  g.addColorStop(0.35, mix('#3f7d95', '#0e2232', dark));
  g.addColorStop(1, mix('#0d2232', '#03080d', dark));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 60 + i * 190 + 40 * Math.sin(t * 0.5 + i * 1.3);
    const rg = ctx.createLinearGradient(0, surface, 0, surface + 1100);
    rg.addColorStop(0, `rgba(200,235,240,${0.16 * (1 - dark)})`);
    rg.addColorStop(1, 'rgba(200,235,240,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x - 30, surface);
    ctx.lineTo(x + 40, surface);
    ctx.lineTo(x + 140 + i * 10, surface + 1100);
    ctx.lineTo(x - 40 + i * 10, surface + 1100);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  surfacePath(ctx, t, surface, 7);
  ctx.strokeStyle = `rgba(250,252,248,${0.9 - 0.5 * dark})`;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
  drawSnow(ctx, t, surface + 30, H, 0.4);
}

/** Bubbles rising from points along a trail (pairs of x, y), each a ring with a catchlight. */
export function drawBubbles(ctx: CanvasRenderingContext2D, t: number, trail: readonly Pt[], alpha = 1): void {
  ctx.save();
  trail.forEach((p, i) => {
    const r = 5 + 11 * hash(i + 400);
    const x = p.x + 10 * Math.sin(t * 6 + i);
    ctx.globalAlpha = alpha * 0.8;
    ctx.strokeStyle = 'rgba(225,240,240,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(225,240,240,0.15)';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(x - r * 0.35, p.y - r * 0.35, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

/** Spray thrown up and falling round a point, `age` s after it began (gone by 1.4 s). */
export function drawSpray(ctx: CanvasRenderingContext2D, x: number, y: number, age: number, spread: number): void {
  if (age < 0 || age > 1.4) return;
  ctx.save();
  for (let i = 0; i < 40; i++) {
    const a = -Math.PI / 2 + (hash(i + 500) - 0.5) * 2.4;
    const v = (500 + 700 * hash(i + 530)) * spread;
    const px = x + Math.cos(a) * v * age;
    const py = y + Math.sin(a) * v * age + 1300 * age * age;
    const r = 4 + 9 * hash(i + 560);
    ctx.globalAlpha = Math.max(0, 1 - age / 1.4) * 0.85;
    ctx.fillStyle = '#eef6f6';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The burp's puff: a ring of soft white cloud swelling and fading out of the mouth (`age` 0..1). */
export function drawPuff(ctx: CanvasRenderingContext2D, x: number, y: number, age: number): void {
  if (age < 0) return;
  const a = 1 - age;
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2;
    const r = 40 + 170 * Math.sqrt(age);
    dab(ctx, x + Math.cos(ang) * r, y + Math.sin(ang) * r * 0.55 - 60 * age, 70 + 60 * age, '250,248,240', 0.85 * a);
  }
  dab(ctx, x, y - 40 * age, 120 * (0.6 + age), '255,255,250', 0.7 * a);
}

/** A dashed arrow from `a` to `b`, drawn as far as `u` (0..1), with a head once complete. */
export function drawDashedArrow(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, u: number, colour: string): void {
  if (u <= 0) return;
  const e = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.setLineDash([26, 26]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(e.x, e.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(e.x + Math.cos(ang) * 40, e.y + Math.sin(ang) * 40);
  ctx.lineTo(e.x + Math.cos(ang + 2.4) * 40, e.y + Math.sin(ang + 2.4) * 40);
  ctx.lineTo(e.x + Math.cos(ang - 2.4) * 40, e.y + Math.sin(ang - 2.4) * 40);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A vertical depth bracket (ticks at both ends) at x from y0 to y1. */
export function drawDepthBar(ctx: CanvasRenderingContext2D, x: number, y0: number, y1: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#f4eddc';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.moveTo(x - 24, y0);
  ctx.lineTo(x + 24, y0);
  ctx.moveTo(x - 24, y1);
  ctx.lineTo(x + 24, y1);
  ctx.stroke();
  ctx.restore();
}

/** A four-point sparkle (the binoculars' glint). */
export function drawGlint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = i % 2 ? r * 0.18 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  dab(ctx, x, y, r * 0.8, '255,255,255', 0.6);
  ctx.restore();
}
