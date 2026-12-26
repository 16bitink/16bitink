import { INK, type Pt } from '../../../src/art/pen';
import type { Ramp } from '../inky/colour';
import { rgb } from '../inky/paint';
import { createRng } from '../../../src/logic/rng';
import { spline } from '../octopus/geom';
import { clamp01, lerp } from '../short';
import { ball, limb, penOf, pt, shape, speckle } from './ink';

/** The snail whose shell falls apart like a nut, and the crab who loses a chip and takes offence. Neither is hurt. */

const SHELL: Ramp = [[44, 20, 16], [96, 48, 30], [160, 92, 50], [212, 146, 84], [244, 200, 136], [255, 238, 200]];
const FLESH: Ramp = [[70, 48, 48], [126, 92, 84], [184, 146, 126], [220, 188, 160], [242, 220, 194], [255, 244, 226]];
const RUST: Ramp = [[60, 14, 12], [122, 34, 22], [186, 66, 34], [226, 106, 58], [250, 158, 102], [255, 214, 170]];

/** A round cartoon eye, white, with a pupil. */
function dotEye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, look: Pt, lid: number, boil: number, seed: number): void {
  const pen = penOf(ctx, seed, boil, 0.6);
  const ring = Array.from({ length: 24 }, (_, i) => pt(x + Math.cos((i / 24) * Math.PI * 2) * r, y + Math.sin((i / 24) * Math.PI * 2) * r));
  pen.fill(ring, '#fffaf0', 1);
  pen.clipped(ring, () => {
    pen.dot(x + look.x * r * 0.4, y + look.y * r * 0.4, r * 0.5, INK);
    pen.dot(x + look.x * r * 0.4 + r * 0.18, y + look.y * r * 0.4 - r * 0.2, r * 0.16, '#ffffff');
    if (lid > 0) {
      const cap = [pt(x - r * 1.2, y - r * 1.2), pt(x + r * 1.2, y - r * 1.2), pt(x + r * 1.2, y - r + 2 * r * lid), pt(x - r * 1.2, y - r + 2 * r * lid)];
      pen.fill(cap, rgb(RUST[2]!), 1);
      pen.stroke([cap[3]!, cap[2]!], r * 0.16, INK, 1, false);
    }
  });
  pen.stroke([...ring, ring[0]!], Math.max(2.6, r * 0.13), INK, 1, false);
}

const R = 170;
/** The coiled shell, whole, round (0, 0). */
function drawShell(ctx: CanvasRenderingContext2D, boil: number): void {
  const pen = penOf(ctx, 900, boil, 1);
  const rim = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2;
    const lip = Math.max(0, Math.cos(a - 0.75)) ** 6 * 46;
    return pt(Math.cos(a) * (R + lip), Math.sin(a) * (R * 0.95 + lip * 0.6));
  });
  shape(ctx, pen, rim, ball(ctx, 0, 0, R * 1.1, SHELL), 6);
  pen.clipped(rim, () => {
    // The growth lines, then the coil.
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const [r0, r1] = [R * (0.62 + 0.05 * Math.sin(i * 3)), R * 1.2];
      pen.hair([pt(Math.cos(a) * r0, Math.sin(a) * r0), pt(Math.cos(a + 0.1) * (r0 + r1) * 0.5, Math.sin(a + 0.1) * (r0 + r1) * 0.5), pt(Math.cos(a + 0.12) * r1, Math.sin(a + 0.12) * r1)], 3, i % 3 ? '#5c2a18' : '#ffe6b4', i % 3 ? 0.45 : 0.6);
    }
    const coil = Array.from({ length: 90 }, (_, i) => {
      const u = i / 89;
      const a = 0.75 + u * Math.PI * 4.6;
      const q = R * 1.02 * (1 - u) ** 1.1 + 6;
      return pt(Math.cos(a) * q, Math.sin(a) * q * 0.95);
    });
    pen.stroke(coil, 7, INK, 1, false);
    pen.hair(coil.map((p) => pt(p.x * 0.93 - 3, p.y * 0.93 - 4)), 6, '#ffe2ac', 0.55);
    speckle(ctx, 0, R * 0.45, R, R * 0.5, 50, 3.4, '#3c1810', 0.5, 901);
  });
}

/** Jagged slices of the shell, as angles; each keeps its bit of the picture. */
const PIECES = (() => {
  const cuts = [-2.7, -1.75, -0.7, 0.45, 1.5, 2.45];
  return cuts.map((a, i) => ({ from: a, to: i + 1 < cuts.length ? cuts[i + 1]! : cuts[0]! + Math.PI * 2 }));
})();
const HEART = pt(18, -12);
const jag = (a: number): Pt[] => [0, 0.3, 0.55, 0.8, 1.5].map((u, i) => {
  const w = a + (i % 2 ? 0.14 : -0.1) * (i ? 1 : 0);
  return pt(HEART.x + Math.cos(w) * R * u, HEART.y + Math.sin(w) * R * u);
});

/** The snail, facing left, its foot's middle at (0, 0) on the floor. `broken` seconds since the club landed (< 0: whole). */
export function drawSnail(ctx: CanvasRenderingContext2D, broken: number, sway: number, boil: number): void {
  const pen = penOf(ctx, 910, boil, 0.9);
  const hit = broken >= 0;
  const shock = hit ? 1 : 0;
  const squash = hit ? 1 - 0.16 * Math.exp(-broken * 7) * Math.cos(broken * 26) : 1;
  const home = pt(62, -190);
  // Hit, the shell drops apart in slices behind it.
  if (hit) PIECES.forEach((p, i) => {
    const a = (p.from + p.to) / 2;
    const v = 520 + 110 * ((i * 7) % 4);
    const s = broken;
    // Each falls to the floor and stays there.
    const x = Math.cos(a) * v * Math.min(s, 0.62) + 60 * Math.min(s, 0.62);
    const fall = Math.sin(a) * v * 0.9 * s - 260 * s + 1500 * s * s;
    const y = Math.min(fall, -home.y - R * 0.62);
    ctx.save();
    ctx.translate(home.x + x, home.y + y);
    ctx.rotate((i % 2 ? 1 : -1) * 2.2 * Math.min(s, 0.5));
    const outline = [...jag(p.from), ...jag(p.to).reverse()];
    ctx.beginPath();
    outline.forEach((q, k) => (k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.save();
    ctx.clip();
    drawShell(ctx, boil);
    ctx.restore();
    const edge = penOf(ctx, 920 + i, boil, 0.8);
    edge.stroke(jag(p.from).slice(0, 4), 5, '#fff0cc', 1, false);
    edge.stroke(jag(p.from).slice(0, 4), 2.6, INK, 1, false);
    edge.stroke(jag(p.to).slice(0, 4), 3.6, INK, 1, false);
    ctx.restore();
  });
  ctx.save();
  ctx.scale(1, squash);
  // The foot, the bare rounded back once the shell is gone, the neck and head.
  const back = hit ? 118 : 60;
  const foot = spline([pt(250, -4), pt(176, -34), pt(96, -back), pt(-10, -back - 12), pt(-104, -78), pt(-176, -122), pt(-236, -116), pt(-262, -72), pt(-246, -30), pt(-206, -4), pt(0, 0), pt(250, -4)], 8);
  const g = ctx.createLinearGradient(0, -140, 0, 0);
  for (const [u, k] of [[0, 5], [0.35, 4], [0.75, 3], [1, 2]] as const) g.addColorStop(u, rgb(FLESH[k]!));
  const horns = (far: boolean): void => {
    const root = pt(far ? -196 : -224, -112);
    const tip = pt(root.x - (far ? 4 : 34) + 5 * Math.sin(sway * 12 + (far ? 1 : 0)), root.y - 92 - 26 * shock);
    limb(ctx, spline([root, pt((root.x + tip.x) / 2 + 6, (root.y + tip.y) / 2), tip], 6), 15, 11, FLESH, 911 + (far ? 1 : 0), boil, 3.2);
    dotEye(ctx, tip.x, tip.y - 14, 27 + 12 * shock, pt(hit ? 0.85 : -0.6, 0.1), 0, boil, 913 + (far ? 1 : 0));
  };
  horns(true);
  shape(ctx, pen, foot, g, 5, { below: -26, gap: 9, angle: 0.2, alpha: 0.35 });
  if (hit) for (const x of [40, 90, 140]) pen.hair(spline([pt(x, -back + 18 + (x - 40) * 0.3), pt(x + 16, -70), pt(x + 12, -34)], 5), 2.4, INK, 0.45);
  // Blush and mouth.
  ctx.fillStyle = `rgba(240,120,110,${0.25 + 0.5 * shock})`;
  ctx.beginPath();
  ctx.ellipse(-206, -62, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  if (shock) {
    ctx.fillStyle = '#5a2220';
    ctx.beginPath();
    ctx.ellipse(-246, -56, 11, 15, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else pen.stroke([pt(-256, -58), pt(-240, -48), pt(-222, -52)], 4, INK, 1, false);
  horns(false);
  ctx.restore();
  if (hit) return;
  ctx.save();
  ctx.translate(home.x, home.y);
  ctx.rotate(0.03 * Math.sin(sway * 8));
  drawShell(ctx, boil);
  ctx.restore();
}

/** Little star-shaped puff where the club lands. `age` seconds. */
export function drawImpact(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, age: number, boil: number): void {
  if (age < 0 || age > 0.3) return;
  const u = age / 0.3;
  const pen = penOf(ctx, 930, boil, 1.4);
  const r = size * (0.7 + 0.6 * u);
  const burst = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2 + 0.2;
    const q = i % 2 ? 0.5 : i % 4 ? 0.86 : 1.1;
    return pt(x + Math.cos(a) * r * q, y + Math.sin(a) * r * q);
  });
  ctx.save();
  ctx.globalAlpha = 1 - u * u;
  pen.fill(burst, '#fff6d8', 0.95 * (1 - u * u));
  pen.fill(burst.map((p) => pt(x + (p.x - x) * 0.6, y + (p.y - y) * 0.6)), '#ffcf52', 0.95 * (1 - u * u));
  ctx.restore();
  pen.stroke([...burst, burst[0]!], 5, INK, 1 - u * u, false);
}

/** The crab, facing us, its feet's middle at (0, 0). `chipped` seconds since the club landed on its shell's left corner. */
export function drawCrab(ctx: CanvasRenderingContext2D, chipped: number, sway: number, scuttle: number, boil: number): void {
  const pen = penOf(ctx, 940, boil, 1);
  const hit = chipped >= 0;
  const cross = clamp01((chipped - 0.12) / 0.12);
  const walk = (i: number): number => scuttle * 24 * Math.sin(chipped * 34 + i * 1.7);
  const bob = 5 * Math.sin(sway * 14) - scuttle * 12 * Math.abs(Math.sin(chipped * 26)) + (hit ? 26 * Math.exp(-chipped * 8) : 0);
  const cy = -168 + bob;
  for (const s of [-1, 1]) {
    for (let i = 3; i >= 0; i--) {
      const hip = pt(s * (150 - i * 8), cy + 34 + i * 8);
      const foot = pt(s * (308 - i * 46) + walk(i + s), -2 - Math.max(0, walk(i + s)) * 0.6);
      limb(ctx, spline([hip, pt(s * (274 - i * 30) + walk(i + s) * 0.5, cy - 26 + i * 22), foot], 8), 22, 7, RUST, 941 + i, boil, 3.6);
    }
  }
  // The claws: up in a guard, then folded across in a huff.
  for (const s of [-1, 1]) {
    const palm = pt(s * lerp(252, 150, cross), cy + lerp(-104, 74, cross));
    limb(ctx, spline([pt(s * 150, cy + 6), pt(s * lerp(238, 232, cross), cy + lerp(6, 40, cross)), palm], 7), 26, 28, RUST, 950 + s, boil, 4);
    const up = lerp(-1.35, s < 0 ? 0.15 : Math.PI - 0.15, cross) + (s < 0 ? 0 : (1 - cross) * -0.44);
    const F = (f: number, h: number): Pt => pt(palm.x + Math.cos(up) * f - Math.sin(up) * h, palm.y + Math.sin(up) * f + Math.cos(up) * h);
    for (const h of [-1, 1]) shape(ctx, pen, spline([F(20, h * 40), F(78, h * 46), F(124, h * 14), F(84, h * 12), F(36, h * 4)], 6), rgb(RUST[3]!), 4);
    const hand = Array.from({ length: 26 }, (_, i) => F(4 + Math.cos((i / 26) * Math.PI * 2) * 54, Math.sin((i / 26) * Math.PI * 2) * 47));
    shape(ctx, pen, hand, ball(ctx, palm.x, palm.y, 62, RUST), 4.6);
  }
  // The shell: wide, notched along the front; hit, a chip is gone from its corner.
  const teeth = Array.from({ length: 19 }, (_, i) => {
    const a = Math.PI + (i / 18) * Math.PI;
    const q = i % 2 ? 0.955 : 1.02;
    return pt(Math.cos(a) * 212 * q, cy + 26 + Math.sin(a) * 118 * q);
  });
  const chip = [teeth[2]!, teeth[3]!, teeth[4]!, teeth[5]!, teeth[6]!, pt(-112, cy - 34), pt(-128, cy - 8), pt(-158, cy - 14)];
  const top = hit ? [...teeth.slice(0, 3), pt(-158, cy - 14), pt(-128, cy - 8), pt(-112, cy - 34), ...teeth.slice(6)] : teeth;
  const shell = [...top, ...spline([pt(214, cy + 28), pt(176, cy + 78), pt(80, cy + 98), pt(-80, cy + 98), pt(-176, cy + 78), pt(-214, cy + 28)], 6)];
  const g = ctx.createRadialGradient(-60, cy - 50, 12, 0, cy + 10, 230);
  for (const [u, k] of [[0, 5], [0.24, 4], [0.55, 3], [0.85, 2], [1, 1]] as const) g.addColorStop(u, rgb(RUST[k]!));
  shape(ctx, pen, shell, g, 5.6, { below: cy + 30, gap: 10, angle: 0.4, alpha: 0.35 });
  pen.clipped(shell, () => speckle(ctx, 0, cy - 10, 190, 84, 60, 4.4, '#7a1e12', 0.5, 955));
  if (hit) {
    pen.stroke([teeth[2]!, pt(-158, cy - 14), pt(-128, cy - 8), pt(-112, cy - 34), teeth[6]!], 9, '#ffe9d2', 1, false);
    pen.stroke([teeth[2]!, pt(-158, cy - 14), pt(-128, cy - 8), pt(-112, cy - 34), teeth[6]!], 3.6, INK, 1, false);
    pen.stroke([pt(-128, cy - 8), pt(-104, cy + 14), pt(-112, cy + 40)], 4, INK, 0.9, false);
    // The chip, spinning off.
    const s = chipped;
    if (s < 0.9) {
      const c = pt(-140, cy - 50);
      const turn = s * 13;
      const fly = chip.map((p) => pt(c.x + 330 * s + (p.x - c.x) * Math.cos(turn) - (p.y - c.y) * Math.sin(turn), c.y - 1250 * s + 1500 * s * s + (p.x - c.x) * Math.sin(turn) + (p.y - c.y) * Math.cos(turn)));
      shape(ctx, pen, fly, rgb(RUST[3]!), 4.4);
    }
  }
  // Eyes on stalks: startled, then narrowed.
  for (const s of [-1, 1]) {
    const eye = pt(s * 58, cy - 158 + 26 * cross);
    limb(ctx, [pt(s * 50, cy - 80), pt(s * 55, cy - 116), eye], 14, 13, RUST, 960 + s, boil, 3.4);
    dotEye(ctx, eye.x, eye.y - 12, 39 + (hit ? 9 * (1 - cross) : 0), pt(hit ? -0.8 : -0.65, 0.15), 0.46 * cross, boil, 962 + s);
  }
  if (cross > 0) pen.stroke([pt(-42, cy + 44), pt(-20, cy + 30), pt(20, cy + 30), pt(42, cy + 44)], 6, INK, cross, false);
  else pen.stroke([pt(-30, cy + 34), pt(0, cy + 40), pt(30, cy + 34)], 5, INK, 1, false);
}

/** Bubbles between club and shell: a boiling cluster that swells out from the contact point. */
export function drawBoil(ctx: CanvasRenderingContext2D, x: number, y: number, grow: number, clock: number, boil: number): void {
  if (grow <= 0) return;
  const rng = createRng(970);
  const pen = penOf(ctx, 971, boil, 0.7);
  for (let i = 0; i < 74; i++) {
    const a = rng() * Math.PI * 2;
    const q = 0.12 + rng() * 0.88;
    const big = rng() ** 2;
    const life = (rng() + clock * (0.5 + 0.7 * rng())) % 1;
    const d = 330 * q * grow * (0.75 + 0.35 * life);
    const r = (9 + 44 * big) * Math.min(1, grow * 1.5) * Math.sin(Math.PI * Math.min(1, 0.18 + life * 0.8));
    if (r < 2.5) continue;
    const c = pt(x + Math.cos(a) * d * 0.9, y + Math.sin(a) * d * 1.1 - 90 * life * grow);
    ctx.save();
    const g = ctx.createRadialGradient(c.x - r * 0.3, c.y - r * 0.35, r * 0.1, c.x, c.y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.55, 'rgba(206,246,250,0.5)');
    g.addColorStop(1, 'rgba(240,255,255,0.9)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    pen.circle(c.x, c.y, r, Math.max(2, r * 0.09));
    pen.dot(c.x - r * 0.35, c.y - r * 0.4, r * 0.16, '#ffffff');
  }
}

