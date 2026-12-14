import { createRng } from '../../../src/logic/rng';
import { CAPTION_FONT } from '../captions';
import { VIDEO } from '../short';
import type { Cast } from './art/cast';
import { HERO, type Pt } from './art/geometry';
import { BURSTS, burpAge, burstAge, type Camera, cycles, type Grade, SIGN_AT, SILT_LIFE } from './story';

/** The river around the turtle: the painted riverbed, drifting silt, puffs, bubbles, the chalk, the sign, the grade. */

export const INK_BG = '#0b120d';
export const SPOKEN = '#f5c84a';
const CHALK = '#f3efe2';

/** The painted riverbed behind, drifting a third as fast as the turtle (it's far behind), always covering the frame. */
export function drawRiverBed(ctx: CanvasRenderingContext2D, cast: Cast, cam: Camera): void {
  const img = cast.river;
  const k = Math.max(VIDEO.width / img.width, VIDEO.height / img.height) * (1.08 + 0.3 * (cam.zoom - 1));
  const w = img.width * k;
  const h = img.height * k;
  // The image point at the screen's middle: the floor's open middle in the wide shot, drifting with the camera.
  const fx = img.width * 0.5 + (cam.x - 492) * 0.3;
  const fy = img.height * 0.5 + (cam.y - 520) * 0.3;
  let x = VIDEO.width / 2 - fx * k;
  let y = VIDEO.height / 2 - fy * k;
  x = Math.min(0, Math.max(VIDEO.width - w, x));
  y = Math.min(0, Math.max(VIDEO.height - h, y));
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x, y, w, h);
  ctx.restore();
}

/** Sets the camera's transform (world px to screen), shaken by `shake` screen px. */
export function worldTransform(ctx: CanvasRenderingContext2D, cam: Camera, shake: Pt): void {
  ctx.setTransform(cam.zoom, 0, 0, cam.zoom, 540 - cam.x * cam.zoom + shake.x, 960 - cam.y * cam.zoom + shake.y);
}

/** The turtle's shadow on the mud, and silt heaped round its claws (world px). */
export function drawContact(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  const g = ctx.createRadialGradient(HERO.width * 0.5, HERO.floorY, 40, HERO.width * 0.5, HERO.floorY, HERO.width * 0.62);
  g.addColorStop(0, 'rgba(12, 14, 8, 0.55)');
  g.addColorStop(1, 'rgba(12, 14, 8, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(HERO.width * 0.5, HERO.floorY, HERO.width * 0.62, 90, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Silt heaped in front of the claws, so they sink into the riverbed instead of standing on it (world px). */
export function drawSiltFront(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  const y = HERO.floorY + 18;
  const g = ctx.createLinearGradient(0, y - 40, 0, y + 30);
  g.addColorStop(0, 'rgba(92, 78, 50, 0)');
  g.addColorStop(0.55, 'rgba(92, 78, 50, 0.55)');
  g.addColorStop(1, 'rgba(70, 60, 38, 0.7)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-600, y + 2000);
  ctx.lineTo(-600, y - 6);
  for (let x = -600; x <= 1600; x += 40) ctx.lineTo(x, y - 14 + 8 * Math.sin(x * 0.031) + 6 * Math.sin(x * 0.083));
  ctx.lineTo(1600, y + 2000);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const SPECKS = (() => {
  const rng = createRng(183);
  return Array.from({ length: 90 }, () => ({ x: rng(), y: rng(), r: 0.8 + rng() * 2.4, drift: 1 + Math.floor(rng() * 3), phase: rng() * 6.28, depth: 0.3 + rng() * 0.7 }));
})();

/** Silt drifting in the water: screen px, nearer specks move more with the camera. Whole drift cycles a loop. */
export function drawSpecks(ctx: CanvasRenderingContext2D, cam: Camera, t: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  for (const s of SPECKS) {
    const px = (s.x * 1300 - (cam.x * cam.zoom * s.depth) * 0.35 + 60 * Math.sin(cycles(s.drift, t) + s.phase)) % 1300;
    const py = (s.y * 2100 - (cam.y * cam.zoom * s.depth) * 0.35 + 30 * Math.cos(cycles(s.drift, t) + s.phase)) % 2100;
    const x = ((px + 1300) % 1300) - 110;
    const y = ((py + 2100) % 2100) - 90;
    const r = s.r * (0.6 + 0.4 * cam.zoom) * s.depth;
    ctx.globalAlpha = alpha * (0.25 + 0.35 * s.depth);
    ctx.fillStyle = '#d8d0a8';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const GRAINS = BURSTS.map((b) => {
  const rng = createRng(b.seed);
  return Array.from({ length: b.count }, () => {
    const a = -Math.PI * (0.05 + 0.9 * rng());
    return { a, v: (260 + 620 * rng()) * b.power, r: 1.2 + 3.2 * rng(), tone: rng() };
  });
});

/** Silt bursting out round the jaws at the snap (world px): grains flung out and slowing, and soft clouds. */
export function drawBursts(ctx: CanvasRenderingContext2D, t: number): void {
  BURSTS.forEach((b, i) => {
    const age = burstAge(b, t);
    if (age === null) return;
    const u = age / SILT_LIFE;
    ctx.save();
    // Clouds.
    for (let k = 0; k < 5; k++) {
      const cx = b.x + (k - 2) * 95 * (0.4 + u);
      const cy = b.y - 30 * u - (k % 2) * 40 * u;
      const r = (90 + 60 * k % 3 * 20) * (0.5 + 1.4 * Math.sqrt(u)) * b.power;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(120, 104, 70, ${0.4 * (1 - u) ** 1.5 * b.power})`);
      g.addColorStop(1, 'rgba(120, 104, 70, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grains.
    for (const g of GRAINS[i]!) {
      const d = g.v * (1 - Math.exp(-age * 3)) / 3;
      const x = b.x + Math.cos(g.a) * d * 1.5;
      const y = b.y + Math.sin(g.a) * d + 40 * age * age;
      ctx.globalAlpha = (1 - u) * 0.65;
      ctx.fillStyle = g.tone < 0.5 ? '#5e5236' : '#8a7a52';
      ctx.beginPath();
      ctx.arc(x, y, g.r * (1 - 0.4 * u), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

const BURP = (() => {
  const rng = createRng(77);
  return Array.from({ length: 11 }, (_, i) => ({ delay: i * 0.07 + rng() * 0.05, dx: (rng() - 0.5) * 40, r: 6 + rng() * 12, wob: rng() * 6.28 }));
})();

/** The burp: bubbles rising from the shut beak (world px). */
export function drawBurp(ctx: CanvasRenderingContext2D, t: number, bob: number): void {
  const age = burpAge(t);
  if (age === null) return;
  ctx.save();
  for (const b of BURP) {
    const s = age - b.delay;
    if (s < 0) continue;
    const x = HERO.beak.x + b.dx + 10 * Math.sin(s * 7 + b.wob);
    const y = HERO.beak.y + 120 + bob - 210 * s - 40 * s * s;
    const r = b.r * (1 + 0.4 * s);
    ctx.globalAlpha = Math.min(1, 3 * s) * (1 - Math.max(0, (s - 1.4) / 0.6));
    ctx.strokeStyle = 'rgba(235, 240, 225, 0.9)';
    ctx.lineWidth = 1.6;
    ctx.fillStyle = 'rgba(220, 235, 225, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 250, 0.85)';
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A chalk line drawn round the tongue (world px): `drawn` 0 .. 1 of the way round, `alpha` how much shows. */
export function drawChalkTongue(ctx: CanvasRenderingContext2D, zoom: number, drawn: number, alpha: number): void {
  if (drawn <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = CHALK;
  ctx.lineWidth = 7 / zoom;
  ctx.lineCap = 'round';
  ctx.setLineDash([16 / zoom, 11 / zoom]);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 6;
  const steps = Math.ceil(80 * drawn);
  const a0 = Math.PI * 0.95;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (i / 80) * Math.PI * 2.08;
    const wob = 1 + 0.03 * Math.sin(a * 5 + 1);
    const x = HERO.tongue.x + Math.cos(a) * HERO.tongueRx * wob;
    const y = HERO.tongue.y + Math.sin(a) * HERO.tongueRy * wob;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** The "FREE WORM" sign stuck in the mud left of the turtle, an arrow pointing at the open mouth (world px). */
export function drawSign(ctx: CanvasRenderingContext2D, text: string, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(SIGN_AT.x, SIGN_AT.y);
  ctx.rotate(0.07);
  // The post.
  const post = ctx.createLinearGradient(-10, 0, 10, 0);
  post.addColorStop(0, '#4a3420');
  post.addColorStop(0.5, '#7a5a36');
  post.addColorStop(1, '#3d2a18');
  ctx.fillStyle = post;
  ctx.strokeStyle = 'rgba(30, 20, 12, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(-10, -330, 20, 340);
  ctx.fill();
  ctx.stroke();
  // The board.
  const bw = 300;
  const bh = 120;
  const by = -400;
  const wood = ctx.createLinearGradient(0, by - bh / 2, 0, by + bh / 2);
  wood.addColorStop(0, '#a98154');
  wood.addColorStop(0.5, '#8d6840');
  wood.addColorStop(1, '#6e4f2e');
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.moveTo(-bw / 2 + 6, by - bh / 2);
  ctx.lineTo(bw / 2 - 4, by - bh / 2 + 3);
  ctx.lineTo(bw / 2, by + bh / 2 - 2);
  ctx.lineTo(-bw / 2, by + bh / 2);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Grain.
  ctx.strokeStyle = 'rgba(60, 40, 22, 0.35)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const y = by - bh / 2 + 14 + i * 18;
    ctx.beginPath();
    ctx.moveTo(-bw / 2 + 8, y);
    ctx.bezierCurveTo(-40, y + 4, 40, y - 4, bw / 2 - 8, y + 2);
    ctx.stroke();
  }
  // Algae on its top edge: it's been down here a while.
  ctx.fillStyle = 'rgba(96, 120, 52, 0.7)';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.ellipse(-bw / 2 + 20 + i * 33, by - bh / 2 + 2, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f4ecd8';
  ctx.strokeStyle = 'rgba(30, 20, 12, 0.85)';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 64px ${CAPTION_FONT}`;
  ctx.strokeText(text, 0, by - 14);
  ctx.fillText(text, 0, by - 14);
  // An arrow to the mouth.
  ctx.strokeStyle = '#f4ecd8';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-60, by + 34);
  ctx.lineTo(70, by + 34);
  ctx.moveTo(48, by + 20);
  ctx.lineTo(72, by + 34);
  ctx.lineTo(48, by + 48);
  ctx.stroke();
  ctx.restore();
}

/** The mood's grade over the river: darkness, a green cast, warmth, light shafts, a red pulse and a vignette. */
export function drawGrade(ctx: CanvasRenderingContext2D, g: Grade, pulse: number, t: number): void {
  const W = VIDEO.width;
  const H = VIDEO.height;
  ctx.save();
  if (g.light > 0) {
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      const x0 = 120 + i * 280 + 40 * Math.sin(cycles(1, t) + i * 1.7);
      const beam = ctx.createLinearGradient(0, 0, 0, H * 0.9);
      beam.addColorStop(0, `rgba(230, 225, 170, ${0.14 * g.light})`);
      beam.addColorStop(1, 'rgba(230, 225, 170, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x0, -10);
      ctx.lineTo(x0 + 110, -10);
      ctx.lineTo(x0 + 420, H * 0.9);
      ctx.lineTo(x0 + 220, H * 0.9);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  if (g.green > 0) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgba(150, 190, 140, ${g.green})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (g.warm > 0) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = `rgba(255, 196, 120, ${g.warm})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (g.dark > 0) {
    ctx.fillStyle = `rgba(6, 12, 8, ${g.dark * 0.6})`;
    ctx.fillRect(0, 0, W, H);
  }
  const v = ctx.createRadialGradient(W / 2, H * 0.47, H * 0.22, W / 2, H * 0.5, H * 0.72);
  v.addColorStop(0, 'rgba(4, 8, 5, 0)');
  v.addColorStop(1, `rgba(4, 8, 5, ${0.85 * g.vignette})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  const red = g.red * (0.35 + 0.65 * pulse);
  if (red > 0.01) {
    const r = ctx.createRadialGradient(W / 2, H * 0.47, H * 0.25, W / 2, H * 0.5, H * 0.7);
    r.addColorStop(0, 'rgba(120, 10, 10, 0)');
    r.addColorStop(1, `rgba(120, 10, 10, ${red * 0.55})`);
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

/** A white flash over everything. */
export function drawFlash(ctx: CanvasRenderingContext2D, amount: number): void {
  if (amount <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(255, 252, 240, ${amount})`;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
}
