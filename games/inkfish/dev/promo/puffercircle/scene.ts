import { INK, PAPER } from '../../../src/art/pen';
import { makePaper } from '../backdrop';
import { CAPTION_FONT } from '../captions';
import { VIDEO } from '../short';
import { RADIUS, type Mood } from './story';

/**
 * The pen-and-ink pieces of the picture, drawn in code with the game's ink
 * and paper: the sand seen from above, the circle of ridges the fish builds,
 * and the little drawings (eggs, hearts, sun and moon, chips, dust, a
 * magnifying glass). All in world units under the camera, line widths
 * divided by the zoom so the pen stays the same thickness on screen.
 */

export const SAND = '#d8bf86';
const SAND_LIGHT = '#f0e2b4';
const SAND_SHADE = '#a68a52';
const WATER = 'rgba(70,150,170,0.1)';
export const GOLD = '#f6c85a';
export const HEART = '#e0507a';
const RIDGES = 28;
const STEP = (Math.PI * 2) / RIDGES;

/** A cheap hash noise in 0 .. 1 (the same every run, so the picture is the same every take). */
export const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const pol = (r: number, a: number): { x: number; y: number } => ({ x: r * Math.cos(a), y: r * Math.sin(a) });

/** The sand floor and the water over it: paper with a sandy wash. */
export function makeSea(): HTMLCanvasElement {
  const canvas = makePaper();
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(216,191,134,0.62)';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.fillStyle = WATER;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  return canvas;
}

/** Side-on water for the floor shot: lighter and bluer, deeper towards the sand. */
export function makeShallows(): HTMLCanvasElement {
  const canvas = makePaper();
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
  g.addColorStop(0, 'rgba(150,215,225,0.7)');
  g.addColorStop(0.7, 'rgba(70,150,180,0.8)');
  g.addColorStop(1, 'rgba(40,100,140,0.85)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  return canvas;
}

/** Specks and little ripple dashes on the open sand round the circle (world units). */
export function drawGrain(ctx: CanvasRenderingContext2D, z: number, boil: number): void {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.5 / z;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  for (let i = 0; i < 420; i++) {
    const a = hash(i * 3.1) * Math.PI * 2;
    const r = RADIUS * (0.1 + 1.9 * Math.sqrt(hash(i * 7.7)));
    const p = pol(r, a);
    const len = 6 + 18 * hash(i * 1.9);
    const j = (hash(i + boil * 31) - 0.5) * 2;
    ctx.moveTo(p.x, p.y);
    if (i % 3 === 0) ctx.lineTo(p.x + len * 0.3, p.y + j);
    else ctx.quadraticCurveTo(p.x + len * 0.5, p.y - 5 + j, p.x + len, p.y + j);
  }
  ctx.stroke();
  ctx.restore();
}

/** Ridge i's crest, as points from the inner ring to the rim, wobbling a little with the boil. */
function crest(i: number, boil: number): { x: number; y: number; r: number; a: number }[] {
  const pts: { x: number; y: number; r: number; a: number }[] = [];
  for (let r = 0.17 * RADIUS; r <= 0.92 * RADIUS + 1; r += 38) {
    const a = -Math.PI / 2 + (i + 0.5) * STEP + 0.012 * Math.sin(r * 0.012 + i) + 0.0035 * (hash(i * 13 + r + boil * 17) - 0.5);
    pts.push({ ...pol(r, a), r, a });
  }
  return pts;
}

/**
 * The circle seen from above: radial ridges and valleys of sand (crest line,
 * pale flank, hatched shadow flank), a ring round the middle and a rim.
 * `built` is how much has been swept clockwise from the top, 0 .. 1.
 */
export function drawCircle(ctx: CanvasRenderingContext2D, built: number, boil: number, z: number): void {
  if (built <= 0.002) return;
  const end = -Math.PI / 2 + Math.min(1, built) * Math.PI * 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, RADIUS * 1.02, -Math.PI / 2, end);
  ctx.closePath();
  ctx.clip();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // The disc of tamped sand, paler in the middle.
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, RADIUS);
  g.addColorStop(0, '#ecdcaa');
  g.addColorStop(1, '#d9c088');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, RADIUS * 0.97, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < RIDGES; i++) {
    const c = crest(i, boil);
    // The pale flank of the ridge (a wedge each side of the crest), then the shadow flank.
    ctx.fillStyle = SAND_LIGHT;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    for (const p of c) ctx.lineTo(p.x, p.y);
    for (let k = c.length - 1; k >= 0; k--) {
      const q = pol(c[k]!.r, c[k]!.a - 0.055);
      ctx.lineTo(q.x, q.y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = SAND_SHADE;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    for (const p of c) ctx.lineTo(p.x, p.y);
    for (let k = c.length - 1; k >= 0; k--) {
      const q = pol(c[k]!.r, c[k]!.a + 0.075);
      ctx.lineTo(q.x, q.y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    // Hatching on the shadow flank.
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.7 / z;
    ctx.beginPath();
    for (let r = 0.19 * RADIUS; r < 0.91 * RADIUS; r += 21) {
      const a0 = -Math.PI / 2 + (i + 0.5) * STEP + 0.012 * Math.sin(r * 0.012 + i);
      const j = hash(i * 29 + r + boil * 5);
      const p0 = pol(r, a0 + 0.004);
      const p1 = pol(r + 7 + 5 * j, a0 + (0.05 + 0.03 * j));
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
    }
    ctx.stroke();
    // The crest line.
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.6 / z;
    ctx.beginPath();
    c.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
  }
  drawRings(ctx, boil, z);
  ctx.restore();
}

/** The ring round the middle, a fainter one between, and the rim with its ticks. */
function drawRings(ctx: CanvasRenderingContext2D, boil: number, z: number): void {
  ctx.strokeStyle = INK;
  const ring = (r: number, w: number, alpha: number, wobble: number): void => {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = w / z;
    ctx.beginPath();
    for (let k = 0; k <= 96; k++) {
      const a = (k / 96) * Math.PI * 2;
      const rr = r * (1 + wobble * Math.sin(a * 7 + boil) + 0.002 * (hash(k + boil * 11) - 0.5));
      const p = pol(rr, a);
      if (k === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  };
  // The middle: a small smooth disc inside the first ring.
  ctx.fillStyle = '#f4e8c0';
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(0, 0, RADIUS * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ring(0.17 * RADIUS, 2.8, 1, 0.004);
  ring(0.105 * RADIUS, 1.6, 0.5, 0.006);
  ring(0.56 * RADIUS, 1.6, 0.5, 0.008);
  // The rim: a pale raised band with an ink edge each side and ticks outwards.
  ctx.fillStyle = SAND_LIGHT;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(0, 0, RADIUS * 0.985, 0, Math.PI * 2);
  ctx.arc(0, 0, RADIUS * 0.93, 0, Math.PI * 2, true);
  ctx.fill();
  ring(0.93 * RADIUS, 2.4, 1, 0.003);
  ring(0.985 * RADIUS, 2.8, 1, 0.003);
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1.7 / z;
  ctx.beginPath();
  for (let k = 0; k < 120; k++) {
    const a = (k / 120) * Math.PI * 2 + 0.01 * hash(k + boil);
    const p0 = pol(RADIUS * 0.987, a);
    const p1 = pol(RADIUS * (1.012 + 0.012 * hash(k * 3)), a + 0.012);
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A pearl-white egg with a pink blush and a catchlight (world units; `s` is its scale). */
export function drawEgg(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, s: number, z: number): void {
  if (s <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#fffaf0');
  g.addColorStop(0.7, '#f8e6d6');
  g.addColorStop(1, '#efb9b0');
  ctx.fillStyle = g;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4 / z / s;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 3 / z / s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.66, Math.PI * 1.1, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
}

/** A heart in screen px (hearts live above the world, so the pen stays the same size). */
export function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, tilt: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(size / 100, size / 100);
  ctx.beginPath();
  ctx.moveTo(0, 38);
  ctx.bezierCurveTo(-70, -8, -40, -62, 0, -26);
  ctx.bezierCurveTo(40, -62, 70, -8, 0, 38);
  ctx.closePath();
  ctx.fillStyle = HEART;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ffd3de';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-20, -16, 14, Math.PI * 1.05, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

/** The sun (rayed, gold) by day, the moon (a crescent) by night, in a ringed window (screen px). */
export function drawSky(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, night: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = night > 0.5 ? '#1c2a52' : '#9fd8ec';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (night < 0.5) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + 0.05 * boil;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
      ctx.lineTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02);
      ctx.stroke();
    }
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#efe9cf';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c2a52';
    ctx.beginPath();
    ctx.arc(r * 0.32, -r * 0.18, r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#efe9cf';
    for (const [sx, sy] of [[-0.95, -0.5], [0.75, 0.55], [0.9, -0.7]] as const) {
      ctx.beginPath();
      ctx.arc(sx * r, sy * r, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** A paper label with an ink edge and the text in the handwriting font (screen px; `s` is its pop-in scale). */
export function drawChip(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, s: number, fill = PAPER): void {
  if (s <= 0.02) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const w = ctx.measureText(text).width + size * 0.7;
  const h = size * 1.05;
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h * 0.78, w, h, size * 0.28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, 0, size * 0.1);
  ctx.restore();
}

const ramp01 = (v: number, a: number, b: number): number => Math.min(1, Math.max(0, (v - a) / (b - a)));

/** A puff of sand: round cream clouds with a pen edge (screen px; `age` 0 .. 1 grows and fades it). */
export function drawDust(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, age: number, seed: number): void {
  if (age <= 0 || age >= 1) return;
  ctx.save();
  ctx.globalAlpha = 1 - ramp01(age, 0.6, 1);
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#efe0b6';
  ctx.lineJoin = 'round';
  const puffs = Array.from({ length: 9 }, (_, k) => {
    const a = hash(seed + k * 5.3) * Math.PI * 2;
    const d = size * (0.2 + 0.7 * age) * (0.4 + hash(seed + k * 2.1));
    return {
      x: x + Math.cos(a) * d,
      y: y + Math.sin(a) * d * 0.8 - age * size * 0.3,
      r: size * (0.22 + 0.2 * hash(seed + k * 9.1)) * (0.6 + 0.6 * age),
    };
  });
  // Edge first, then the fills over it: one cloud outline, not nine circles.
  for (const pass of ['stroke', 'fill'] as const) {
    ctx.lineWidth = 9;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      if (pass === 'stroke') ctx.stroke();
      else ctx.fill();
    }
  }
  ctx.restore();
}

/** A magnifying glass over a spot (screen px), tilted, with a glint. */
export function drawLens(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(-0.15);
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(r * 0.72, r * 0.72);
  ctx.lineTo(r * 1.7, r * 1.7);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(r * 0.76, r * 0.76);
  ctx.lineTo(r * 1.68, r * 1.68);
  ctx.stroke();
  ctx.fillStyle = 'rgba(200,235,245,0.35)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, Math.PI * 1.1, Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();
}

/** The mood: a flat tint over the frame and dark corners. */
export function drawMood(ctx: CanvasRenderingContext2D, m: Mood): void {
  ctx.save();
  ctx.fillStyle = `rgba(${Math.round(m.r)},${Math.round(m.g)},${Math.round(m.b)},${m.a})`;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  const g = ctx.createRadialGradient(VIDEO.width / 2, 760, 330, VIDEO.width / 2, 760, 1250);
  g.addColorStop(0, 'rgba(5,9,26,0)');
  g.addColorStop(1, `rgba(5,9,26,${m.vignette})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
}

/** A night wash over the frame (the dark half of each day). */
export function drawNight(ctx: CanvasRenderingContext2D, night: number): void {
  if (night <= 0.01) return;
  ctx.save();
  ctx.fillStyle = `rgba(8,18,56,${0.42 * night})`;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
}

/** The measure across the circle: an ink line with an end tick and an arrow-head each side, drawn out from the middle (screen px). */
export function drawMeasure(ctx: CanvasRenderingContext2D, y: number, halfLen: number, line: number): void {
  if (line <= 0.01) return;
  const cx = VIDEO.width / 2;
  const h = halfLen * line;
  const stroke = (color: string, w: number): void => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - h, y);
    ctx.lineTo(cx + h, y);
    for (const s of [-1, 1]) {
      ctx.moveTo(cx + s * h, y - 34);
      ctx.lineTo(cx + s * h, y + 34);
      ctx.moveTo(cx + s * (h - 34), y - 20);
      ctx.lineTo(cx + s * h, y);
      ctx.lineTo(cx + s * (h - 34), y + 20);
    }
    ctx.stroke();
  };
  ctx.save();
  stroke(PAPER, 15);
  stroke(INK, 7);
  ctx.restore();
}
